import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { INVENTORY_PATTERNS } from '@windsurf/common/messaging/patterns';
import { RpcEnvelope } from '@windsurf/common/messaging/rpc';
import {
  AdjustStockCommand,
  InventoryService,
  ReserveStockCommand,
} from './inventory.service';

@Controller()
export class InventoryController {
  constructor(private readonly inventory: InventoryService) {}

  @MessagePattern(INVENTORY_PATTERNS.ADJUST_STOCK)
  adjust(@Payload() envelope: RpcEnvelope<AdjustStockCommand>) {
    return this.inventory.adjustStock(envelope.payload);
  }

  @MessagePattern(INVENTORY_PATTERNS.GET_STOCK)
  get(@Payload() envelope: RpcEnvelope<{ productId: string }>) {
    return this.inventory.getStock(envelope.payload.productId);
  }

  @MessagePattern(INVENTORY_PATTERNS.RESERVE_STOCK)
  reserve(@Payload() envelope: RpcEnvelope<ReserveStockCommand>) {
    return this.inventory.reserve(envelope.payload);
  }
}
