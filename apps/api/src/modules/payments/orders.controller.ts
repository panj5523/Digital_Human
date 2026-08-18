import { Controller, Get, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { PaymentsService } from './payments.service';

@ApiTags('orders')
@Controller('orders')
export class OrdersController {
  constructor(private readonly payments: PaymentsService) {}

  @Get()
  @ApiOperation({ summary: '查询体验用户的全部模拟订单' })
  findAll() {
    return this.payments.findAll();
  }

  @Post(':id/pay')
  @ApiOperation({ summary: '模拟支付一个待支付订单' })
  pay(@Param('id') id: string) {
    return this.payments.pay(id);
  }
}
