export type DigitalHumanState =
  | "loading"
  | "greeting"
  | "idle"
  | "listening"
  | "thinking"
  | "speaking"
  | "interrupted"
  | "error";

export const digitalHumanStateCopy: Record<DigitalHumanState, string> = {
  loading: "正在唤醒",
  greeting: "正在和你打招呼",
  idle: "在线陪伴",
  listening: "正在倾听",
  thinking: "正在思考",
  speaking: "正在回应",
  interrupted: "已暂停回应",
  error: "连接异常",
};
