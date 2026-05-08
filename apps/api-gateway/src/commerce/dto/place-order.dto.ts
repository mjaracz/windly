import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsEmail, IsInt, IsNotEmpty, IsString, Min, ValidateNested } from 'class-validator';

class PlaceOrderLineDto {
  @ApiProperty({ example: 'BOARD-FREERIDE-145' })
  @IsString()
  @IsNotEmpty()
  productId: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  quantity: number;
}

export class PlaceOrderDto {
  @ApiProperty({ example: 'ada@example.com' })
  @IsEmail()
  customerEmail: string;

  @ApiProperty({ type: [PlaceOrderLineDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PlaceOrderLineDto)
  lines: PlaceOrderLineDto[];
}
