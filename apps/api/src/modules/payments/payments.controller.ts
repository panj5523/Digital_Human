import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { CreateOrderDto } from './dto/create-order.dto';
import { PaymentsService } from './payments.service';

@ApiTags('payments')
@Controller('pay')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post('create-order')
  @ApiOperation({ summary: '创建支付订单（当前为模拟实现）' })
  createOrder(@Body() payload: CreateOrderDto) {
    return this.payments.createOrder(payload.productId);
  }

  @Post('notify')
  @HttpCode(204)
  @ApiOperation({ summary: '支付渠道回调占位接口' })
  notify() {}
}
