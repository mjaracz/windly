import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

export class CreateCatalogItemDto {
  @ApiProperty({ example: 'ITEM-TRAIL-001' })
  @IsString()
  @IsNotEmpty()
  productId: string;

  @ApiProperty({ example: 'Trail camera kit' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'Portable equipment kit for field teams and rental customers.' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: 'equipment' })
  @IsString()
  @IsNotEmpty()
  category: string;

  @ApiProperty({ example: 489900 })
  @IsInt()
  @Min(0)
  purchasePriceCents: number;

  @ApiProperty({ example: 17900 })
  @IsInt()
  @Min(0)
  rentalPricePerDayCents: number;

  @ApiProperty({ example: 'PLN' })
  @IsString()
  @IsNotEmpty()
  currency: string;

  @ApiProperty({ example: true })
  @IsBoolean()
  rentable: boolean;

  @ApiProperty({ example: true })
  @IsBoolean()
  purchasable: boolean;
}
