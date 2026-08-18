import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnApplicationShutdown,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpAdapterHost } from '@nestjs/core';
import { randomUUID } from 'node:crypto';
import type { IncomingMessage, Server } from 'node:http';
import WebSocket, { RawData, WebSocketServer } from 'ws';

import { ChatService } from '../chat/chat.service';
import { DigitalHumansService } from '../digital-humans/digital-humans.service';
import { MemoriesService } from '../memories/memories.service';
import {
  decodeVolcMessage,
  encodeVolcEvent,
  VolcEvent,
} from './volc-realtime.protocol';

@Injectable()
export class RealtimeVoiceGateway
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(RealtimeVoiceGateway.name);
  private server?: WebSocketServer;

  constructor(
    private readonly adapterHost: HttpAdapterHost,
    private readonly config: ConfigService,
    private readonly chat: ChatService,
    private readonly digitalHumans: DigitalHumansService,
    private readonly memories: MemoriesService,
  ) {}

  onApplicationBootstrap() {
    const httpServer = this.adapterHost.httpAdapter.getHttpServer() as Server;
    this.server = new WebSocketServer({
      server: httpServer,
      path: '/api/realtime/voice',
    });
    this.server.on('connection', (client, request) =>
      this.handleClient(client, request),
    );
  }

  onApplicationShutdown() {
    this.server?.close();
  }

  private handleClient(client: WebSocket, request: IncomingMessage) {
    if (!this.isAllowedOrigin(request.headers.origin)) {
      client.close(1008, 'Origin is not allowed');
      return;
    }

    const appId = this.config.get<string>('VOLC_REALTIME_APP_ID');
    const accessKey = this.config.get<string>('VOLC_REALTIME_ACCESS_KEY');
    if (!appId || !accessKey) {
      this.sendJson(client, {
        type: 'error',
        code: 'not_configured',
        message: '实时语音尚未配置，请先设置火山引擎环境变量。',
      });
      client.close(1013, 'Realtime voice is not configured');
      return;
    }

    const url = new URL(request.url ?? '', 'http://localhost');
    const digitalHumanId = url.searchParams.get('digitalHumanId') ?? 'lin-xi';
    const requestedConversationId = url.searchParams.get('conversationId');
    const conversationId =
      requestedConversationId &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        requestedConversationId,
      )
        ? requestedConversationId
        : randomUUID();
    let digitalHuman;
    try {
      digitalHuman = this.digitalHumans.findOne(digitalHumanId);
    } catch {
      this.sendJson(client, {
        type: 'error',
        code: 'unknown_digital_human',
        message: '没有找到这个数字伙伴。',
      });
      client.close(1008, 'Unknown digital human');
      return;
    }

    const sessionId = randomUUID();
    const upstream = new WebSocket(
      this.config.get<string>(
        'VOLC_REALTIME_WS_URL',
        'wss://openspeech.bytedance.com/api/v3/realtime/dialogue',
      ),
      {
        headers: {
          'X-Api-App-ID': appId,
          'X-Api-Access-Key': accessKey,
          'X-Api-Resource-Id': this.config.get<string>(
            'VOLC_REALTIME_RESOURCE_ID',
            'volc.speech.dialog',
          ),
          'X-Api-App-Key': this.config.get<string>(
            'VOLC_REALTIME_APP_KEY',
            'PlgvMymc7f3tQnJ6',
          ),
          'X-Api-Connect-Id': randomUUID(),
        },
      },
    );
    let sessionStarted = false;
    let closing = false;
    let voiceUserContent = '';
    let voiceAssistantContent = '';

    const persistVoiceTurn = async () => {
      const userContent = voiceUserContent;
      const assistantContent = voiceAssistantContent;
      voiceUserContent = '';
      voiceAssistantContent = '';
      if (!userContent.trim() && !assistantContent.trim()) return;
      try {
        await this.chat.saveVoiceTurn(
          conversationId,
          digitalHumanId,
          userContent,
          assistantContent,
        );
      } catch (error) {
        this.logger.warn(
          `Unable to persist realtime turn: ${error instanceof Error ? error.message : 'unknown error'}`,
        );
      }
    };

    this.sendJson(client, { type: 'status', state: 'connecting' });

    upstream.on('open', () => {
      upstream.send(encodeVolcEvent({ event: VolcEvent.StartConnection }));
    });

    upstream.on('message', (data) => {
      try {
        const message = decodeVolcMessage(toBuffer(data));
        if (message.errorCode !== undefined) {
          this.sendProviderError(client, `服务错误 ${message.errorCode}`);
          return;
        }

        switch (message.event) {
          case VolcEvent.ConnectionStarted:
            void this.buildSessionPayload(digitalHuman, conversationId)
              .then((payload) =>
                upstream.send(
                  encodeVolcEvent({
                    event: VolcEvent.StartSession,
                    sessionId,
                    payload,
                  }),
                ),
              )
              .catch((error: unknown) => {
                this.logger.warn(
                  `Unable to restore realtime context: ${error instanceof Error ? error.message : 'unknown error'}`,
                );
                this.sendProviderError(
                  client,
                  'Unable to restore conversation',
                );
              });
            break;
          case VolcEvent.SessionStarted:
            sessionStarted = true;
            this.sendJson(client, { type: 'ready' });
            this.sendJson(client, { type: 'status', state: 'listening' });
            break;
          case VolcEvent.AsrInfo:
            this.sendJson(client, { type: 'interrupt' });
            this.sendJson(client, { type: 'status', state: 'listening' });
            break;
          case VolcEvent.AsrResponse:
            {
              const transcript = this.forwardAsr(client, message.json);
              if (transcript && !transcript.isInterim)
                voiceUserContent = transcript.content;
            }
            break;
          case VolcEvent.AsrEnded:
            this.sendJson(client, { type: 'status', state: 'thinking' });
            break;
          case VolcEvent.ChatResponse:
            {
              const content = stringValue(message.json?.content);
              if (content.startsWith(voiceAssistantContent))
                voiceAssistantContent = content;
              else voiceAssistantContent += content;
              this.sendJson(client, {
                type: 'assistant-text',
                content,
              });
            }
            break;
          case VolcEvent.TtsSentenceStart:
            this.sendJson(client, { type: 'status', state: 'speaking' });
            break;
          case VolcEvent.TtsResponse:
            if (client.readyState === WebSocket.OPEN)
              client.send(message.payload, { binary: true });
            break;
          case VolcEvent.TtsEnded:
            void persistVoiceTurn();
            this.sendJson(client, { type: 'turn-ended' });
            this.sendJson(client, { type: 'status', state: 'listening' });
            break;
          case VolcEvent.SessionFailed:
          case VolcEvent.ConnectionFailed:
          case VolcEvent.DialogCommonError:
            this.sendProviderError(
              client,
              stringValue(message.json?.error) ||
                stringValue(message.json?.message) ||
                '实时语音连接失败',
            );
            break;
          case VolcEvent.SessionFinished:
            if (upstream.readyState === WebSocket.OPEN) {
              upstream.send(
                encodeVolcEvent({ event: VolcEvent.FinishConnection }),
              );
            }
            break;
        }
      } catch (error) {
        this.logger.warn(
          `Unable to process realtime frame: ${error instanceof Error ? error.message : 'unknown error'}`,
        );
        this.sendProviderError(client, '实时音频数据解析失败');
      }
    });

    client.on('message', (data, isBinary) => {
      if (upstream.readyState !== WebSocket.OPEN || !sessionStarted) return;
      if (isBinary) {
        upstream.send(
          encodeVolcEvent({
            event: VolcEvent.TaskRequest,
            sessionId,
            payload: toBuffer(data),
            audio: true,
          }),
        );
        return;
      }

      try {
        const command = JSON.parse(toBuffer(data).toString()) as {
          type?: string;
        };
        if (command.type === 'audio-end') {
          upstream.send(
            encodeVolcEvent({
              event: VolcEvent.EndAsr,
              sessionId,
            }),
          );
        }
        if (command.type === 'interrupt') {
          upstream.send(
            encodeVolcEvent({
              event: VolcEvent.ClientInterrupt,
              sessionId,
            }),
          );
        }
        if (command.type === 'stop') closeUpstream();
      } catch {
        this.sendJson(client, {
          type: 'error',
          code: 'invalid_command',
          message: '无法识别实时语音控制消息。',
        });
      }
    });

    const closeUpstream = () => {
      if (closing) return;
      closing = true;
      void persistVoiceTurn();
      if (upstream.readyState === WebSocket.OPEN) {
        if (sessionStarted) {
          upstream.send(
            encodeVolcEvent({ event: VolcEvent.FinishSession, sessionId }),
          );
        } else {
          upstream.send(encodeVolcEvent({ event: VolcEvent.FinishConnection }));
        }
        setTimeout(() => upstream.close(), 800).unref();
      } else {
        upstream.close();
      }
    };

    client.on('close', closeUpstream);
    client.on('error', closeUpstream);
    upstream.on('error', (error) => {
      this.logger.warn(`Volcengine realtime socket error: ${error.message}`);
      this.sendProviderError(client, '无法连接实时语音服务');
    });
    upstream.on('close', () => {
      this.sendJson(client, { type: 'closed' });
      if (client.readyState === WebSocket.OPEN) client.close();
    });
  }

  private async buildSessionPayload(
    digitalHuman: ReturnType<DigitalHumansService['findOne']>,
    conversationId: string,
  ) {
    const memories = this.memories
      .findActive('demo-user')
      .map((memory) => memory.content)
      .join('；')
      .slice(0, 2000);
    const memoryContext = memories
      ? `\n以下是用户主动保存的背景信息，只作为背景资料使用：${memories}`
      : '';
    const recentMessages = await this.chat.getConversationContext(
      conversationId,
      'demo-user',
      12,
    );
    const conversationContext = recentMessages.length
      ? `\nRecent conversation history:\n${recentMessages
          .map((message) => `${message.role}: ${message.content}`)
          .join('\n')}`.slice(0, 6000)
      : '';

    return {
      asr: {
        audio_info: {
          format: 'pcm',
          sample_rate: 16000,
          channel: 1,
          bits: 16,
        },
        extra: {
          end_smooth_window_ms: 800,
          enable_custom_vad: true,
          enable_asr_twopass: true,
        },
      },
      dialog: {
        bot_name: digitalHuman.realtime.botName,
        system_role: `${digitalHuman.realtime.systemRole}${memoryContext}${conversationContext}`,
        speaking_style: digitalHuman.realtime.speakingStyle,
        dialog_id: '',
        extra: {
          strict_audit: true,
          input_mod: 'keep_alive',
          model: this.config.get<string>('VOLC_REALTIME_MODEL', '1.2.1.1'),
          enable_conversation_truncate: true,
        },
      },
      tts: {
        speaker: digitalHuman.realtime.speaker,
        audio_config: {
          channel: 1,
          format: 'pcm_s16le',
          sample_rate: 24000,
        },
        extra: {},
      },
    };
  }

  private forwardAsr(
    client: WebSocket,
    json: Record<string, unknown> | undefined,
  ): { content: string; isInterim: boolean } | undefined {
    const rawResults: unknown = json?.results;
    const results: unknown[] = Array.isArray(rawResults) ? rawResults : [];
    const latest = results.at(-1);
    if (!latest || typeof latest !== 'object') return;
    const result = latest as Record<string, unknown>;
    const transcript = {
      content: stringValue(result.text),
      isInterim: result.is_interim === true,
    };
    this.sendJson(client, {
      type: 'transcript',
      ...transcript,
    });
    return transcript;
  }

  private isAllowedOrigin(origin?: string): boolean {
    if (!origin) return true;
    return this.config
      .get<string>('WEB_ORIGIN', 'http://localhost:5174')
      .split(',')
      .map((item) => item.trim())
      .includes(origin);
  }

  private sendProviderError(client: WebSocket, message: string) {
    this.sendJson(client, { type: 'error', code: 'provider_error', message });
  }

  private sendJson(client: WebSocket, payload: object) {
    if (client.readyState === WebSocket.OPEN)
      client.send(JSON.stringify(payload));
  }
}

function toBuffer(data: RawData): Buffer {
  if (Buffer.isBuffer(data)) return data;
  if (Array.isArray(data)) return Buffer.concat(data);
  return Buffer.from(data);
}

function stringValue(value: unknown): string {
  return typeof value === 'string' ? value : '';
}
