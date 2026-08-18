import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { DigitalHumansService } from './digital-humans.service';

@ApiTags('digital-humans')
@Controller('digital-humans')
export class DigitalHumansController {
  constructor(private readonly digitalHumans: DigitalHumansService) {}

  @Get()
  @ApiOperation({ summary: '获取已上架数字人列表' })
  findAll() {
    return this.digitalHumans.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: '获取数字人完整人设' })
  findOne(@Param('id') id: string) {
    return this.digitalHumans.findOne(id);
  }
}
