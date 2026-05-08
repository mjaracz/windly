import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsString, Min } from 'class-validator';

export class AuthorizePaymentDto {
  @ApiProperty({ example: 'order_01HX2Q88RW8RJH7AB1E7WRQ8BJ' })
  @IsString()
  @IsNotEmpty()
  orderId: string;

  @ApiProperty({ example: 489900 })
  @IsInt()
  @Min(1)
  amountCents: number;

  @ApiProperty({ example: 'PLN' })
  @IsString()
  @IsNotEmpty()
  currency: string;

  @ApiProperty({ example: 'tok_portfolio_success' })
  @IsString()
  @IsNotEmpty()
  paymentToken: string;
}
