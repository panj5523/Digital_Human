import { gunzipSync } from 'node:zlib';

export const VolcEvent = {
  StartConnection: 1,
  FinishConnection: 2,
  StartSession: 100,
  FinishSession: 102,
  TaskRequest: 200,
  EndAsr: 400,
  ClientInterrupt: 515,
  ConnectionStarted: 50,
  ConnectionFailed: 51,
  ConnectionFinished: 52,
  SessionStarted: 150,
  SessionFinished: 152,
  SessionFailed: 153,
  TtsSentenceStart: 350,
  TtsSentenceEnd: 351,
  TtsResponse: 352,
  TtsEnded: 359,
  AsrInfo: 450,
  AsrResponse: 451,
  AsrEnded: 459,
  ChatResponse: 550,
  ChatEnded: 559,
  DialogCommonError: 599,
} as const;

const MessageType = {
  FullClientRequest: 0x1,
  AudioOnlyRequest: 0x2,
  FullServerResponse: 0x9,
  AudioOnlyResponse: 0xb,
  Error: 0xf,
} as const;

interface EncodeOptions {
  event: number;
  payload?: Buffer | object;
  sessionId?: string;
  audio?: boolean;
}

export interface DecodedVolcMessage {
  messageType: number;
  event?: number;
  connectId?: string;
  sessionId?: string;
  payload: Buffer;
  json?: Record<string, unknown>;
  errorCode?: number;
}

function uint32(value: number): Buffer {
  const buffer = Buffer.allocUnsafe(4);
  buffer.writeUInt32BE(value);
  return buffer;
}

function int32(value: number): Buffer {
  const buffer = Buffer.allocUnsafe(4);
  buffer.writeInt32BE(value);
  return buffer;
}

export function encodeVolcEvent(options: EncodeOptions): Buffer {
  const isAudio = options.audio === true;
  const payload = Buffer.isBuffer(options.payload)
    ? options.payload
    : Buffer.from(JSON.stringify(options.payload ?? {}));
  const header = Buffer.from([
    0x11,
    ((isAudio ? MessageType.AudioOnlyRequest : MessageType.FullClientRequest) <<
      4) |
      0x04,
    isAudio ? 0x00 : 0x10,
    0x00,
  ]);
  const parts = [header, int32(options.event)];

  if (options.sessionId) {
    const sessionId = Buffer.from(options.sessionId);
    parts.push(uint32(sessionId.length), sessionId);
  }
  parts.push(uint32(payload.length), payload);
  return Buffer.concat(parts);
}

export function decodeVolcMessage(data: Buffer): DecodedVolcMessage {
  if (data.length < 8) throw new Error('Invalid Volcengine frame');
  const headerSize = (data[0] & 0x0f) * 4;
  const messageType = data[1] >> 4;
  const flags = data[1] & 0x0f;
  const serialization = data[2] >> 4;
  const compression = data[2] & 0x0f;
  let offset = headerSize;
  let event: number | undefined;
  let connectId: string | undefined;
  let sessionId: string | undefined;
  let errorCode: number | undefined;

  if (messageType === MessageType.Error) {
    errorCode = data.readUInt32BE(offset);
    offset += 4;
  } else {
    if ((flags & 0x03) !== 0) offset += 4;
    if ((flags & 0x04) !== 0) {
      event = data.readInt32BE(offset);
      offset += 4;
    }
    if (event !== undefined) {
      const idLength = data.readUInt32BE(offset);
      const remainingAfterLength = data.length - (offset + 4);
      const hasIdField =
        !isConnectionEvent(event) || idLength <= remainingAfterLength - 4;
      if (hasIdField) {
        offset += 4;
        const id = data.subarray(offset, offset + idLength).toString();
        offset += idLength;
        if (isConnectionEvent(event)) connectId = id;
        else sessionId = id;
      }
    }
  }

  if (offset + 4 > data.length) throw new Error('Missing Volcengine payload');
  const payloadLength = data.readUInt32BE(offset);
  offset += 4;
  let payload = data.subarray(offset, offset + payloadLength);
  if (compression === 1) payload = gunzipSync(payload);

  let json: Record<string, unknown> | undefined;
  if (serialization === 1 && payload.length) {
    json = JSON.parse(payload.toString()) as Record<string, unknown>;
  }
  return {
    messageType,
    event,
    connectId,
    sessionId,
    payload,
    json,
    errorCode,
  };
}

function isConnectionEvent(event: number): boolean {
  return [
    VolcEvent.ConnectionStarted,
    VolcEvent.ConnectionFailed,
    VolcEvent.ConnectionFinished,
  ].includes(event as 50 | 51 | 52);
}
