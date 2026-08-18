/// <reference types="vite/client" />

import type { DigitalHumanState } from "./modules/digital-human/types/digital-human";

interface Live2DInstance {
  setState: (state: DigitalHumanState) => void;
  destroy: () => void;
}

declare global {
  interface Window {
    DigitalHumanLive2D?: {
      mount: (options: {
        canvas: HTMLCanvasElement;
        modelUrl: string;
      }) => Promise<Live2DInstance>;
    };
  }
}

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
