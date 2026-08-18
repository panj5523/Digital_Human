import {
  decodeVolcMessage,
  encodeVolcEvent,
  VolcEvent,
} from './volc-realtime.protocol';

describe('Volc realtime protocol', () => {
  it('encodes the documented StartConnection frame', () => {
    expect([...encodeVolcEvent({ event: VolcEvent.StartConnection })]).toEqual([
      17, 20, 16, 0, 0, 0, 0, 1, 0, 0, 0, 2, 123, 125,
    ]);
  });

  it('decodes a JSON session event', () => {
    const sessionId = 'session-1';
    const payload = Buffer.from(JSON.stringify({ dialog_id: 'dialog-1' }));
    const frame = Buffer.concat([
      Buffer.from([0x11, 0x94, 0x10, 0x00]),
      int32(VolcEvent.SessionStarted),
      uint32(Buffer.byteLength(sessionId)),
      Buffer.from(sessionId),
      uint32(payload.length),
      payload,
    ]);

    expect(decodeVolcMessage(frame)).toMatchObject({
      event: VolcEvent.SessionStarted,
      sessionId,
      json: { dialog_id: 'dialog-1' },
    });
  });

  it('decodes a connection event carrying a connect id', () => {
    const connectId = 'connection-1';
    const payload = Buffer.from('{}');
    const frame = Buffer.concat([
      Buffer.from([0x11, 0x94, 0x10, 0x00]),
      int32(VolcEvent.ConnectionStarted),
      uint32(Buffer.byteLength(connectId)),
      Buffer.from(connectId),
      uint32(payload.length),
      payload,
    ]);

    expect(decodeVolcMessage(frame)).toMatchObject({
      event: VolcEvent.ConnectionStarted,
      connectId,
      json: {},
    });
  });
});

function uint32(value: number) {
  const buffer = Buffer.alloc(4);
  buffer.writeUInt32BE(value);
  return buffer;
}

function int32(value: number) {
  const buffer = Buffer.alloc(4);
  buffer.writeInt32BE(value);
  return buffer;
}
