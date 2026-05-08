import { Body, Controller, Get, Inject, Param, Post } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { COMMERCE_PATTERNS } from '@windsurf/common/messaging/patterns';
import { sendRpc } from '@windsurf/common/messaging/send-rpc';
import { unwrapRpc } from '@windsurf/common/messaging/unwrap-rpc';
import { COMMERCE_CLIENT } from '../client-tokens';
import { CreateRentalDto } from './dto/create-rental.dto';
import { PlaceOrderDto } from './dto/place-order.dto';

@ApiTags('commerce')
@Controller()
export class CommerceController {
  constructor(@Inject(COMMERCE_CLIENT) private readonly commerceClient: ClientProxy) {}

  @Post('orders')
  @ApiCreatedResponse({ description: 'Places an equipment purchase order.' })
  async placeOrder(@Body() dto: PlaceOrderDto): Promise<unknown> {
    return unwrapRpc(
      await sendRpc(this.commerceClient, COMMERCE_PATTERNS.PLACE_ORDER, { payload: dto }),
    );
  }

  @Get('orders/:orderId')
  @ApiOkResponse({ description: 'Returns a purchase order.' })
  async getOrder(@Param('orderId') orderId: string): Promise<unknown> {
    return unwrapRpc(
      await sendRpc(this.commerceClient, COMMERCE_PATTERNS.GET_ORDER, { payload: { orderId } }),
    );
  }

  @Post('rentals')
  @ApiCreatedResponse({ description: 'Creates an equipment rental agreement.' })
  async createRental(@Body() dto: CreateRentalDto): Promise<unknown> {
    return unwrapRpc(
      await sendRpc(this.commerceClient, COMMERCE_PATTERNS.CREATE_RENTAL, { payload: dto }),
    );
  }
}
