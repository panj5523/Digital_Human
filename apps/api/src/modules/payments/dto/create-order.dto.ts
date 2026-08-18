import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString } from 'class-validator';

export class CreateOrderDto {
  @ApiProperty({ enum: ['monthly-vip', 'yearly-vip', 'chat-pack-100'] })
  @IsString()
  @IsIn(['monthly-vip', 'yearly-vip', 'chat-pack-100'])
  productId!: 'monthly-vip' | 'yearly-vip' | 'chat-pack-100';
}
