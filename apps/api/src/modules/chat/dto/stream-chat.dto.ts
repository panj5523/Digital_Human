import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsUUID, MaxLength } from 'class-validator';

export class StreamChatDto {
  @ApiProperty({ example: '00000000-0000-4000-8000-000000000000' })
  @IsUUID()
  conversationId!: string;

  @ApiProperty({ example: 'lin-xi' })
  @IsString()
  @IsNotEmpty()
  digitalHumanId!: string;

  @ApiProperty({ example: '今天有点累，想和你聊聊。' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(4000)
  message!: string;
}
