import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Res,
} from '@nestjs/common';
import { ApiOperation, ApiProduces, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';

import { ChatService } from './chat.service';
import { StreamChatDto } from './dto/stream-chat.dto';

@ApiTags('chat')
@Controller('chat')
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @Get('conversations/:conversationId/messages')
  @ApiOperation({ summary: 'Get the persisted messages for a conversation' })
  getMessages(
    @Param('conversationId', ParseUUIDPipe) conversationId: string,
    @Headers('x-user-id') userId = 'demo-user',
  ) {
    return this.chat.getMessages(conversationId, userId);
  }

  @Post('stream')
  @HttpCode(200)
  @ApiProduces('text/event-stream')
  @ApiOperation({ summary: '流式AI对话（当前为模拟实现）' })
  async stream(
    @Body() payload: StreamChatDto,
    @Res() response: Response,
    @Headers('x-user-id') userId = 'demo-user',
  ) {
    response.set({
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'Content-Type': 'text/event-stream; charset=utf-8',
      'X-Accel-Buffering': 'no',
    });
    response.flushHeaders();

    for await (const content of this.chat.streamReply(
      payload.conversationId,
      payload.digitalHumanId,
      payload.message,
      userId,
    )) {
      if (response.destroyed) return;
      response.write(`data: ${JSON.stringify({ content })}\n\n`);
    }
    response.end('data: [DONE]\n\n');
  }
}
