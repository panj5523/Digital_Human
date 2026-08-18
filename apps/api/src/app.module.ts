import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { validateEnvironment } from './common/config/environment';
import { PrismaModule } from './infrastructure/prisma/prisma.module';
import { RedisModule } from './infrastructure/redis/redis.module';
import { AuthModule } from './modules/auth/auth.module';
import { ChatModule } from './modules/chat/chat.module';
import { DigitalHumansModule } from './modules/digital-humans/digital-humans.module';
import { EntitlementsModule } from './modules/entitlements/entitlements.module';
import { HealthModule } from './modules/health/health.module';
import { MemoriesModule } from './modules/memories/memories.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { RealtimeVoiceModule } from './modules/realtime-voice/realtime-voice.module';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../.env'],
      validate: validateEnvironment,
    }),
    PrismaModule,
    RedisModule,
    HealthModule,
    AuthModule,
    UsersModule,
    DigitalHumansModule,
    ChatModule,
    MemoriesModule,
    EntitlementsModule,
    PaymentsModule,
    RealtimeVoiceModule,
  ],
})
export class AppModule {}
