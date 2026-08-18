import { ChatService } from './chat.service';
import { DigitalHumansService } from '../digital-humans/digital-humans.service';
import { MemoriesService } from '../memories/memories.service';
import { ConfigService } from '@nestjs/config';
import { MessageRole, MessageStatus } from '@prisma/client';
import type { PrismaService } from '../../infrastructure/prisma/prisma.service';

describe('ChatService', () => {
  const service = new ChatService(
    new DigitalHumansService(),
    new MemoriesService(),
    new ConfigService({ AI_PROVIDER: 'mock' }),
    {} as PrismaService,
  );

  it('uses the selected digital human persona', () => {
    expect(service.buildReply('lin-xi', '你好')).toContain('慢慢聊起');
    expect(service.buildReply('a-che', '工作选择')).toContain(
      '目标、阻碍和下一步',
    );
    expect(service.buildReply('nova', 'coffee')).toContain(
      'natural English sentence',
    );
  });

  it('adds active user memories to the reply context', () => {
    expect(service.buildReply('lin-xi', '你好', ['我喜欢喝茶'])).toContain(
      '我喜欢喝茶',
    );
  });

  it('restores persisted user and assistant messages', async () => {
    const prisma = {
      conversation: {
        findFirst: jest.fn().mockResolvedValue({ id: 'conversation-1' }),
      },
      message: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'message-1',
            role: MessageRole.USER,
            content: '你好',
            status: MessageStatus.COMPLETED,
            createdAt: new Date('2026-08-08T00:00:00.000Z'),
          },
          {
            id: 'message-2',
            role: MessageRole.ASSISTANT,
            content: '我在听',
            status: MessageStatus.COMPLETED,
            createdAt: new Date('2026-08-08T00:00:01.000Z'),
          },
        ]),
      },
    } as unknown as PrismaService;
    const persistentService = new ChatService(
      new DigitalHumansService(),
      new MemoriesService(),
      new ConfigService({ AI_PROVIDER: 'mock' }),
      prisma,
    );

    await expect(
      persistentService.getMessages('conversation-1', 'demo-user'),
    ).resolves.toMatchObject([
      { role: 'user', content: '你好', status: 'completed' },
      { role: 'assistant', content: '我在听', status: 'completed' },
    ]);
  });
});
