import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';

import type { CreateOrderDto } from './dto/create-order.dto';

const productPrices: Record<CreateOrderDto['productId'], number> = {
  'monthly-vip': 29.9,
  'yearly-vip': 199,
  'chat-pack-100': 19.9,
};

const productNames: Record<CreateOrderDto['productId'], string> = {
  'monthly-vip': '月度会员',
  'yearly-vip': '年度会员',
  'chat-pack-100': '100次对话包',
};

export interface MockOrder {
  orderId: string;
  productId: CreateOrderDto['productId'];
  productName: string;
  status: 'pending' | 'paid';
  amount: number;
  currency: 'CNY';
  paymentMode: 'mock';
  createdAt: string;
  paidAt: string | null;
}

@Injectable()
export class PaymentsService {
  private readonly orders: MockOrder[] = [];

  createOrder(productId: CreateOrderDto['productId']): MockOrder {
    const amount = productPrices[productId];
    if (!amount) throw new BadRequestException('Product is unavailable');

    const order: MockOrder = {
      orderId: randomUUID(),
      productId,
      productName: productNames[productId],
      status: 'pending' as const,
      amount,
      currency: 'CNY' as const,
      paymentMode: 'mock' as const,
      createdAt: new Date().toISOString(),
      paidAt: null,
    };
    this.orders.unshift(order);
    return order;
  }

  findAll(): MockOrder[] {
    return this.orders;
  }

  pay(orderId: string): MockOrder {
    const order = this.orders.find((item) => item.orderId === orderId);
    if (!order) throw new NotFoundException('Order not found');
    if (order.status === 'paid') return order;
    order.status = 'paid';
    order.paidAt = new Date().toISOString();
    return order;
  }
}
