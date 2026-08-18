import type { DigitalHuman } from "../types";
import { apiRequest } from "./http";

export const getDigitalHumans = () =>
  apiRequest<DigitalHuman[]>("/digital-humans");

export const getDigitalHuman = (id: string) =>
  apiRequest<DigitalHuman>(`/digital-humans/${encodeURIComponent(id)}`);
