import { z } from 'zod';

const environmentSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  API_PORT: z.coerce.number().int().positive().default(3000),
  API_HOST: z.string().default('0.0.0.0'),
  WEB_ORIGIN: z.string().default('http://localhost:5174'),
  DATABASE_URL: z.string().optional(),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  AI_PROVIDER: z.string().default('mock'),
  AI_API_KEY: z.string().optional(),
  AI_BASE_URL: z.string().url().default('https://api.deepseek.com'),
  AI_MODEL: z.string().default('deepseek-chat'),
  AI_TEMPERATURE: z.coerce.number().min(0).max(2).default(0.8),
  VOLC_REALTIME_APP_ID: z.string().optional(),
  VOLC_REALTIME_ACCESS_KEY: z.string().optional(),
  VOLC_REALTIME_RESOURCE_ID: z.string().default('volc.speech.dialog'),
  VOLC_REALTIME_APP_KEY: z.string().default('PlgvMymc7f3tQnJ6'),
  VOLC_REALTIME_MODEL: z.string().default('1.2.1.1'),
  VOLC_REALTIME_WS_URL: z
    .string()
    .default('wss://openspeech.bytedance.com/api/v3/realtime/dialogue'),
});

export function validateEnvironment(config: Record<string, unknown>) {
  return environmentSchema.parse(config);
}
