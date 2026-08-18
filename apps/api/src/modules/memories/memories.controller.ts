import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { CreateMemoryDto } from './dto/create-memory.dto';
import { UpdateMemoryDto } from './dto/update-memory.dto';
import { MemoriesService } from './memories.service';

const demoUserId = 'demo-user';

@ApiTags('memories')
@Controller('memories')
export class MemoriesController {
  constructor(private readonly memories: MemoriesService) {}

  @Get()
  @ApiOperation({ summary: '查询当前用户记忆（骨架阶段使用体验用户）' })
  findAll(@Headers('x-user-id') userId = demoUserId) {
    return this.memories.findAll(userId);
  }

  @Post()
  @ApiOperation({ summary: '添加一条用户记忆' })
  create(
    @Body() payload: CreateMemoryDto,
    @Headers('x-user-id') userId = demoUserId,
  ) {
    return this.memories.create(userId, payload);
  }

  @Patch(':id')
  @ApiOperation({ summary: '编辑或启停一条用户记忆' })
  update(
    @Param('id') id: string,
    @Body() payload: UpdateMemoryDto,
    @Headers('x-user-id') userId = demoUserId,
  ) {
    return this.memories.update(userId, id, payload);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: '删除一条用户记忆' })
  remove(@Param('id') id: string, @Headers('x-user-id') userId = demoUserId) {
    this.memories.remove(userId, id);
  }
}
