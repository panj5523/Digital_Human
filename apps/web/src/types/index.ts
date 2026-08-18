export interface DigitalHuman {
  id: string;
  name: string;
  englishName: string;
  tagline: string;
  description: string;
  greeting: string;
  statusText: string;
  inputPlaceholder: string;
  voiceName: string;
  tags: string[];
  capabilities: string[];
  isPremium: boolean;
  renderer: {
    type: "live2d" | "fallback";
    modelUrl?: string;
    fallbackVariant: "companion" | "advisor" | "coach";
  };
  voice: {
    provider: "mock" | "openai" | "volcengine" | "custom";
    voiceId: string;
  };
  realtime: {
    botName: string;
    systemRole: string;
    speakingStyle: string;
    speaker: string;
  };
  theme: {
    primary: string;
    secondary: string;
    glow: string;
    portraitGradient: string;
  };
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  status: "sending" | "streaming" | "completed" | "failed";
}

export interface CreateOrderResult {
  orderId: string;
  productId: string;
  productName: string;
  status: "pending";
  amount: number;
  currency: "CNY";
  paymentMode: "mock";
  createdAt: string;
  paidAt: null;
}

export interface OrderRecord extends Omit<
  CreateOrderResult,
  "status" | "paidAt"
> {
  status: "pending" | "paid";
  paidAt: string | null;
}

export interface MemoryItem {
  id: string;
  userId: string;
  category: string;
  content: string;
  isActive: boolean;
  lastUsedAt: string | null;
  createdAt: string;
  updatedAt: string;
}
