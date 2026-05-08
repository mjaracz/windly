import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { COMMERCE_PATTERNS } from '@windsurf/common/messaging/patterns';
import { RpcEnvelope } from '@windsurf/common/messaging/rpc';
import {
  CommerceService,
  CreateRentalCommand,
  PlaceOrderCommand,
} from './commerce.service';

@Controller()
export class CommerceController {
  constructor(private readonly commerce: CommerceService) {}

  @MessagePattern(COMMERCE_PATTERNS.PLACE_ORDER)
  placeOrder(@Payload() envelope: RpcEnvelope<PlaceOrderCommand>) {
    return this.commerce.placeOrder(envelope.payload);
  }

  @MessagePattern(COMMERCE_PATTERNS.CREATE_RENTAL)
  createRental(@Payload() envelope: RpcEnvelope<CreateRentalCommand>) {
    return this.commerce.createRental(envelope.payload);
  }

  @MessagePattern(COMMERCE_PATTERNS.GET_ORDER)
  getOrder(@Payload() envelope: RpcEnvelope<{ orderId: string }>) {
    return this.commerce.getOrder(envelope.payload.orderId);
  }
}
