import { Module } from '@nestjs/common';

import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { OrdersController } from './orders.controller';

@Module({
  controllers: [PaymentsController, OrdersController],
  providers: [PaymentsService],
})
export class PaymentsModule {}
