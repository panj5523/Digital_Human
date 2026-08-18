import { onBeforeUnmount, ref } from "vue";

import type { DigitalHumanState } from "../types/digital-human";

interface RealtimeVoiceCallbacks {
  onState: (state: DigitalHumanState) => void;
  onTranscript: (content: string, isInterim: boolean) => void;
  onAssistantText: (content: string) => void;
  onTurnEnded: () => void;
  onError: (message: string) => void;
}

interface ServerMessage {
  type: string;
  state?: DigitalHumanState | "connecting";
  content?: string;
  isInterim?: boolean;
  message?: string;
}

export function useRealtimeVoice(callbacks: RealtimeVoiceCallbacks) {
  const active = ref(false);
  const connecting = ref(false);
  let socket: WebSocket | undefined;
  let stream: MediaStream | undefined;
  let captureContext: AudioContext | undefined;
  let playbackContext: AudioContext | undefined;
  let recorder: AudioWorkletNode | undefined;
  let silentGain: GainNode | undefined;
  let pendingPcm = new Int16Array(0);
  let resampleInput = new Float32Array(0);
  let resamplePosition = 0;
  let nextPlayTime = 0;
  const playingSources = new Set<AudioBufferSourceNode>();

  async function connect(digitalHumanId: string, conversationId: string) {
    if (active.value || connecting.value) return;
    connecting.value = true;
    callbacks.onState("loading");

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      captureContext = new AudioContext();
      await captureContext.audioWorklet.addModule("/pcm-recorder.worklet.js");
      await captureContext.resume();

      recorder = new AudioWorkletNode(captureContext, "pcm-recorder");
      const source = captureContext.createMediaStreamSource(stream);
      silentGain = captureContext.createGain();
      silentGain.gain.value = 0;
      source.connect(recorder);
      recorder.connect(silentGain).connect(captureContext.destination);
      recorder.port.onmessage = (event: MessageEvent<Float32Array>) => {
        queueMicrophoneSamples(event.data, captureContext?.sampleRate ?? 48000);
      };

      socket = new WebSocket(buildSocketUrl(digitalHumanId, conversationId));
      socket.binaryType = "arraybuffer";
      socket.onmessage = handleMessage;
      socket.onerror = () => callbacks.onError("实时语音连接失败");
      socket.onclose = cleanup;
    } catch (error) {
      cleanup();
      const message =
        error instanceof DOMException && error.name === "NotAllowedError"
          ? "需要允许麦克风权限才能开始实时对话"
          : "无法启动实时语音，请检查麦克风和网络";
      callbacks.onError(message);
      throw error;
    }
  }

  function disconnect() {
    if (socket?.readyState === WebSocket.OPEN)
      socket.send(JSON.stringify({ type: "stop" }));
    socket?.close();
    cleanup();
  }

  function handleMessage(event: MessageEvent) {
    if (event.data instanceof ArrayBuffer) {
      playPcm(event.data);
      return;
    }

    const message = JSON.parse(String(event.data)) as ServerMessage;
    if (message.type === "ready") {
      active.value = true;
      connecting.value = false;
      callbacks.onState("listening");
    }
    if (message.type === "status" && message.state !== "connecting")
      callbacks.onState(message.state ?? "idle");
    if (message.type === "transcript" && message.content)
      callbacks.onTranscript(message.content, message.isInterim === true);
    if (message.type === "assistant-text" && message.content)
      callbacks.onAssistantText(message.content);
    if (message.type === "interrupt") stopPlayback();
    if (message.type === "turn-ended") callbacks.onTurnEnded();
    if (message.type === "error") {
      callbacks.onState("error");
      callbacks.onError(message.message ?? "实时语音服务异常");
      disconnect();
    }
  }

  function queueMicrophoneSamples(samples: Float32Array, sourceRate: number) {
    if (socket?.readyState !== WebSocket.OPEN || !active.value) return;
    const resampled = resampleMicrophone(samples, sourceRate);
    const pcm = floatToPcm16(resampled);
    const combined = new Int16Array(pendingPcm.length + pcm.length);
    combined.set(pendingPcm);
    combined.set(pcm, pendingPcm.length);
    pendingPcm = combined;

    // 20 ms at 16 kHz is 320 int16 samples / 640 bytes.
    while (pendingPcm.length >= 320) {
      const frame = pendingPcm.slice(0, 320);
      pendingPcm = pendingPcm.slice(320);
      socket.send(frame.buffer);
    }
  }

  function playPcm(data: ArrayBuffer) {
    playbackContext ??= new AudioContext();
    void playbackContext.resume();
    const samples = new Int16Array(data);
    const buffer = playbackContext.createBuffer(1, samples.length, 24000);
    const channel = buffer.getChannelData(0);
    for (let index = 0; index < samples.length; index += 1)
      channel[index] = samples[index] / 32768;

    const source = playbackContext.createBufferSource();
    source.buffer = buffer;
    source.connect(playbackContext.destination);
    const startAt = Math.max(playbackContext.currentTime + 0.02, nextPlayTime);
    source.start(startAt);
    nextPlayTime = startAt + buffer.duration;
    playingSources.add(source);
    source.onended = () => playingSources.delete(source);
  }

  function stopPlayback() {
    for (const source of playingSources) {
      try {
        source.stop();
      } catch {
        // A source can already be stopped by the browser.
      }
    }
    playingSources.clear();
    nextPlayTime = playbackContext?.currentTime ?? 0;
  }

  function cleanup() {
    stopPlayback();
    recorder?.disconnect();
    silentGain?.disconnect();
    stream?.getTracks().forEach((track) => track.stop());
    void captureContext?.close();
    void playbackContext?.close();
    recorder = undefined;
    silentGain = undefined;
    stream = undefined;
    captureContext = undefined;
    playbackContext = undefined;
    socket = undefined;
    pendingPcm = new Int16Array(0);
    resampleInput = new Float32Array(0);
    resamplePosition = 0;
    active.value = false;
    connecting.value = false;
  }

  onBeforeUnmount(disconnect);
  return { active, connecting, connect, disconnect };

  function resampleMicrophone(input: Float32Array, sourceRate: number) {
    if (sourceRate === 16000) return input;
    const combined = new Float32Array(resampleInput.length + input.length);
    combined.set(resampleInput);
    combined.set(input, resampleInput.length);
    const ratio = sourceRate / 16000;
    const output: number[] = [];

    while (resamplePosition + 1 < combined.length) {
      const left = Math.floor(resamplePosition);
      const right = left + 1;
      const weight = resamplePosition - left;
      output.push(combined[left] * (1 - weight) + combined[right] * weight);
      resamplePosition += ratio;
    }

    const consumed = Math.min(
      Math.floor(resamplePosition),
      Math.max(0, combined.length - 1),
    );
    resampleInput = combined.slice(consumed);
    resamplePosition -= consumed;
    return Float32Array.from(output);
  }
}

function buildSocketUrl(digitalHumanId: string, conversationId: string) {
  const configuredUrl = import.meta.env.VITE_REALTIME_WS_URL as
    string | undefined;
  const base =
    configuredUrl ??
    `${window.location.protocol === "https:" ? "wss" : "ws"}://${window.location.host}/api/realtime/voice`;
  const url = new URL(base);
  url.searchParams.set("digitalHumanId", digitalHumanId);
  url.searchParams.set("conversationId", conversationId);
  return url.toString();
}

function floatToPcm16(input: Float32Array) {
  const output = new Int16Array(input.length);
  for (let index = 0; index < input.length; index += 1) {
    const value = Math.max(-1, Math.min(1, input[index]));
    output[index] = value < 0 ? value * 32768 : value * 32767;
  }
  return output;
}
