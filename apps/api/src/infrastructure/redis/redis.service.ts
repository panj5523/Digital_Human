import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private client?: Redis;

  constructor(private readonly config: ConfigService) {}

  get connection(): Redis {
    this.client ??= new Redis(
      this.config.get<string>('REDIS_URL', 'redis://localhost:6379'),
      {
        lazyConnect: true,
        maxRetriesPerRequest: 1,
      },
    );
    return this.client;
  }

  async onModuleDestroy() {
    if (this.client?.status === 'ready') await this.client.quit();
    else this.client?.disconnect();
  }
}
