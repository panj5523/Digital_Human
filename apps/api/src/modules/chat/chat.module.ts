import { Module } from '@nestjs/common';

import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { DigitalHumansModule } from '../digital-humans/digital-humans.module';
import { MemoriesModule } from '../memories/memories.module';

@Module({
  imports: [DigitalHumansModule, MemoriesModule],
  controllers: [ChatController],
  providers: [ChatService],
  exports: [ChatService],
})
export class ChatModule {}
