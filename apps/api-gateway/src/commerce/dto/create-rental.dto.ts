import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsEmail, IsInt, IsNotEmpty, IsString, Min } from 'class-validator';

export class CreateRentalDto {
  @ApiProperty({ example: 'BOARD-FREERIDE-145' })
  @IsString()
  @IsNotEmpty()
  productId: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  quantity: number;

  @ApiProperty({ example: '2026-06-03' })
  @IsDateString()
  startsOn: string;

  @ApiProperty({ example: '2026-06-10' })
  @IsDateString()
  endsOn: string;

  @ApiProperty({ example: 'ada@example.com' })
  @IsEmail()
  customerEmail: string;
}
