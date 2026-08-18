import {
  ForbiddenException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MessageRole, MessageStatus } from '@prisma/client';

import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { DigitalHumansService } from '../digital-humans/digital-humans.service';
import { MemoriesService } from '../memories/memories.service';

const delay = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

interface ModelMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface StoredChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  status: 'sending' | 'streaming' | 'completed' | 'failed';
  createdAt: string;
}

@Injectable()
export class ChatService {
  constructor(
    private readonly digitalHumans: DigitalHumansService,
    private readonly memories: MemoriesService,
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async getMessages(
    conversationId: string,
    userId = 'demo-user',
  ): Promise<StoredChatMessage[]> {
    const conversation = await this.prisma.conversation.findFirst({
      where: { id: conversationId, userId },
      select: { id: true },
    });
    if (!conversation) return [];

    const messages = await this.prisma.message.findMany({
      where: {
        conversationId,
        role: { in: [MessageRole.USER, MessageRole.ASSISTANT] },
      },
      orderBy: { createdAt: 'asc' },
    });
    return messages
      .filter((message) => message.content.trim())
      .map((message) => ({
        id: message.id,
        role: message.role === MessageRole.USER ? 'user' : 'assistant',
        content: message.content,
        status: this.toClientStatus(message.status),
        createdAt: message.createdAt.toISOString(),
      }));
  }

  async getConversationContext(
    conversationId: string,
    userId = 'demo-user',
    limit = 20,
  ): Promise<ModelMessage[]> {
    const messages = await this.prisma.message.findMany({
      where: {
        conversation: { id: conversationId, userId },
        role: { in: [MessageRole.USER, MessageRole.ASSISTANT] },
        status: MessageStatus.COMPLETED,
        content: { not: '' },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      select: { role: true, content: true },
    });
    return messages.reverse().map((message) => ({
      role: message.role === MessageRole.USER ? 'user' : 'assistant',
      content: message.content,
    }));
  }

  async saveVoiceTurn(
    conversationId: string,
    digitalHumanId: string,
    userContent: string,
    assistantContent: string,
    userId = 'demo-user',
  ): Promise<void> {
    if (!userContent.trim() && !assistantContent.trim()) return;
    await this.ensureConversation(conversationId, digitalHumanId, userId);
    if (userContent.trim()) {
      await this.prisma.message.create({
        data: {
          conversationId,
          role: MessageRole.USER,
          content: userContent.trim(),
          status: MessageStatus.COMPLETED,
        },
      });
    }
    if (assistantContent.trim()) {
      await this.prisma.message.create({
        data: {
          conversationId,
          role: MessageRole.ASSISTANT,
          content: assistantContent.trim(),
          status: MessageStatus.COMPLETED,
        },
      });
    }
  }

  async *streamReply(
    conversationId: string,
    digitalHumanId: string,
    message: string,
    userId = 'demo-user',
  ): AsyncGenerator<string> {
    const digitalHuman = this.digitalHumans.findOne(digitalHumanId);
    await this.ensureConversation(conversationId, digitalHumanId, userId);
    await this.prisma.message.create({
      data: {
        conversationId,
        role: MessageRole.USER,
        content: message,
        status: MessageStatus.COMPLETED,
      },
    });
    const assistant = await this.prisma.message.create({
      data: {
        conversationId,
        role: MessageRole.ASSISTANT,
        content: '',
        status: MessageStatus.STREAMING,
      },
    });
    const history = await this.getConversationContext(conversationId, userId);
    const activeMemories = this.memories.findActive(userId);
    this.memories.markUsed(activeMemories);
    let answer = '';
    let completed = false;

    try {
      if (this.config.get<string>('AI_PROVIDER', 'mock') === 'deepseek') {
        for await (const content of this.streamDeepSeekReply(
          digitalHuman.realtime.systemRole,
          digitalHuman.realtime.speakingStyle,
          history,
          activeMemories.map((memory) => memory.content),
        )) {
          answer += content;
          yield content;
        }
      } else {
        const reply = this.buildReply(
          digitalHuman.id,
          message,
          activeMemories.map((memory) => memory.content),
        );
        for (const character of reply) {
          await delay(20);
          answer += character;
          yield character;
        }
      }
      completed = true;
    } finally {
      await this.prisma.message.update({
        where: { id: assistant.id },
        data: {
          content: answer,
          status: completed ? MessageStatus.COMPLETED : MessageStatus.FAILED,
        },
      });
    }
  }

  private async ensureConversation(
    conversationId: string,
    digitalHumanId: string,
    userId: string,
  ): Promise<void> {
    const profile = this.digitalHumans.findOne(digitalHumanId);
    const existing = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      select: { userId: true, digitalHumanId: true },
    });
    if (
      existing &&
      (existing.userId !== userId || existing.digitalHumanId !== digitalHumanId)
    ) {
      throw new ForbiddenException('Conversation does not belong to this user');
    }

    await this.prisma.$transaction([
      this.prisma.user.upsert({
        where: { id: userId },
        update: {},
        create: { id: userId, nickname: 'Demo user' },
      }),
      this.prisma.digitalHuman.upsert({
        where: { id: digitalHumanId },
        update: {
          name: profile.name,
          tagline: profile.tagline,
          description: profile.description,
          voiceId: profile.voice.voiceId,
          systemPrompt: profile.realtime.systemRole,
          isPremium: profile.isPremium,
          isPublished: true,
        },
        create: {
          id: profile.id,
          name: profile.name,
          tagline: profile.tagline,
          description: profile.description,
          voiceId: profile.voice.voiceId,
          systemPrompt: profile.realtime.systemRole,
          isPremium: profile.isPremium,
          isPublished: true,
        },
      }),
    ]);
    const conversation = await this.prisma.conversation.upsert({
      where: { id: conversationId },
      update: {},
      create: { id: conversationId, userId, digitalHumanId },
      select: { userId: true, digitalHumanId: true },
    });
    if (
      conversation.userId !== userId ||
      conversation.digitalHumanId !== digitalHumanId
    )
      throw new ForbiddenException('Conversation does not belong to this user');
  }

  private async *streamDeepSeekReply(
    systemRole: string,
    speakingStyle: string,
    history: ModelMessage[],
    memoryContents: string[],
  ): AsyncGenerator<string> {
    const apiKey = this.config.get<string>('AI_API_KEY');
    if (!apiKey) {
      throw new ServiceUnavailableException(
        'DeepSeek API key is not configured',
      );
    }

    const baseUrl = this.config
      .get<string>('AI_BASE_URL', 'https://api.deepseek.com')
      .replace(/\/$/, '');
    const systemContent = [
      systemRole,
      speakingStyle,
      memoryContents.length
        ? `The user explicitly saved these memories: ${memoryContents.join('; ')}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.config.get<string>('AI_MODEL', 'deepseek-chat'),
        messages: [{ role: 'system', content: systemContent }, ...history],
        temperature: this.config.get<number>('AI_TEMPERATURE', 0.8),
        stream: true,
      }),
    });

    if (!response.ok || !response.body) {
      const details = await response.text();
      throw new ServiceUnavailableException(
        `DeepSeek request failed (${response.status}): ${details.slice(0, 300)}`,
      );
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    while (true) {
      const { done, value } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith('data:')) continue;
        const data = line.slice(5).trim();
        if (data === '[DONE]') return;
        try {
          const chunk = JSON.parse(data) as {
            choices?: Array<{ delta?: { content?: string } }>;
          };
          const content = chunk.choices?.[0]?.delta?.content;
          if (content) yield content;
        } catch {
          // Ignore incomplete or non-JSON SSE metadata lines.
        }
      }
      if (done) return;
    }
  }

  private toClientStatus(status: MessageStatus): StoredChatMessage['status'] {
    if (status === MessageStatus.FAILED) return 'failed';
    if (
      status === MessageStatus.PROCESSING ||
      status === MessageStatus.STREAMING
    )
      return 'streaming';
    if (status === MessageStatus.SENDING) return 'sending';
    return 'completed';
  }

  buildReply(
    digitalHumanId: string,
    message: string,
    memoryContents: string[] = [],
  ): string {
    const memoryContext = memoryContents.length
      ? ` 我也读到了你主动保存的背景信息：${memoryContents.join('；')}。`
      : '';
    if (digitalHumanId === 'a-che') {
      return `我先抓重点：你提到“${message}”。${memoryContext}我们把它拆成目标、阻碍和下一步三个部分。你最想先解决哪一个？`;
    }
    if (digitalHumanId === 'nova') {
      return `Got it. You said: “${message}”.${memoryContext} Let's turn that into a natural English sentence, and then practice it in a short conversation.`;
    }
    return `我听见了。你说“${message}”。${memoryContext}先不用急着解决，我们可以从最让你在意的部分慢慢聊起。`;
  }
}
