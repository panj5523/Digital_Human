import type { MemoryItem } from "../types";
import { apiRequest } from "./http";

export const getMemories = () => apiRequest<MemoryItem[]>("/memories");

export const createMemory = (payload: { category: string; content: string }) =>
  apiRequest<MemoryItem>("/memories", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const updateMemory = (
  id: string,
  payload: Partial<Pick<MemoryItem, "category" | "content" | "isActive">>,
) =>
  apiRequest<MemoryItem>(`/memories/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });

export const deleteMemory = (id: string) =>
  apiRequest<void>(`/memories/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
