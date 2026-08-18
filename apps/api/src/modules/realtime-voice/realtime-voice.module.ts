import { Module } from '@nestjs/common';

import { DigitalHumansModule } from '../digital-humans/digital-humans.module';
import { MemoriesModule } from '../memories/memories.module';
import { ChatModule } from '../chat/chat.module';
import { RealtimeVoiceController } from './realtime-voice.controller';
import { RealtimeVoiceGateway } from './realtime-voice.gateway';

@Module({
  imports: [ChatModule, DigitalHumansModule, MemoriesModule],
  controllers: [RealtimeVoiceController],
  providers: [RealtimeVoiceGateway],
})
export class RealtimeVoiceModule {}
