import { apiUrl } from "./http";
import { apiRequest } from "./http";
import type { ChatMessage } from "../types";

interface StreamChatPayload {
  conversationId: string;
  digitalHumanId: string;
  message: string;
}

export function getConversationMessages(conversationId: string) {
  return apiRequest<ChatMessage[]>(
    `/chat/conversations/${encodeURIComponent(conversationId)}/messages`,
  );
}

export async function streamChatMessage(
  payload: StreamChatPayload,
  onChunk: (content: string) => void,
) {
  const response = await fetch(apiUrl("/chat/stream"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok || !response.body)
    throw new Error(`Chat stream failed: ${response.status}`);

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { value, done } = await reader.read();
    buffer += decoder.decode(value, { stream: !done });
    const events = buffer.split("\n\n");
    buffer = events.pop() ?? "";
    for (const event of events) {
      const line = event.split("\n").find((item) => item.startsWith("data:"));
      if (!line) continue;
      const data = line.slice(5).trim();
      if (data === "[DONE]") return;
      const chunk = JSON.parse(data) as { content?: string };
      if (chunk.content) onChunk(chunk.content);
    }
    if (done) return;
  }
}
