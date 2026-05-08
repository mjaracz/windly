import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsString, Min } from 'class-validator';

export class AdjustStockDto {
  @ApiProperty({ example: 'ITEM-TRAIL-001' })
  @IsString()
  @IsNotEmpty()
  productId: string;

  @ApiProperty({ example: 6 })
  @IsInt()
  @Min(0)
  availableUnits: number;
}
