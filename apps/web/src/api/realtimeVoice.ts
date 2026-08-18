import { apiRequest } from "./http";

export interface RealtimeVoiceStatus {
  configured: boolean;
  provider: "volcengine";
  input: { format: string; sampleRate: number; channels: number };
  output: { format: string; sampleRate: number; channels: number };
}

export const getRealtimeVoiceStatus = () =>
  apiRequest<RealtimeVoiceStatus>("/realtime/voice/status");
