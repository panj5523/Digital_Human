import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('realtime-voice')
@Controller('realtime/voice')
export class RealtimeVoiceController {
  constructor(private readonly config: ConfigService) {}

  @Get('status')
  @ApiOperation({ summary: '查询端到端实时语音是否已配置' })
  status() {
    return {
      configured: Boolean(
        this.config.get<string>('VOLC_REALTIME_APP_ID') &&
        this.config.get<string>('VOLC_REALTIME_ACCESS_KEY'),
      ),
      provider: 'volcengine',
      input: { format: 'pcm_s16le', sampleRate: 16000, channels: 1 },
      output: { format: 'pcm_s16le', sampleRate: 24000, channels: 1 },
    };
  }
}
