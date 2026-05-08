import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

export class CreateCatalogItemDto {
  @ApiProperty({ example: 'BOARD-FREERIDE-145' })
  @IsString()
  @IsNotEmpty()
  productId: string;

  @ApiProperty({ example: 'Freeride board 145L' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'Stable freeride board for intermediate windsurfers.' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: 'board' })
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
