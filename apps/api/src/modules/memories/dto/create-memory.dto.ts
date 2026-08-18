import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateMemoryDto {
  @ApiProperty({ example: '个人信息' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  category!: string;

  @ApiProperty({ example: '希望别人叫我小雨，我正在学习产品设计。' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  content!: string;
}
