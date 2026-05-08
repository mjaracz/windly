import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AmqpEventBusService } from '@windsurf/common/amqp/amqp-event-bus.service';
import { EventStoreService } from '@windsurf/common/events/event-store.service';
import { DOMAIN_EVENTS } from '@windsurf/common/messaging/patterns';
import { fail, ok, RpcResult } from '@windsurf/common/messaging/rpc';
import { Repository } from 'typeorm';
import { InventoryStockEntity } from './inventory-stock.entity';

export interface AdjustStockCommand {
  productId: string;
  availableUnits: number;
}

export interface ReserveStockCommand {
  productId: string;
  quantity: number;
  reason: 'purchase' | 'rental';
  referenceId: string;
}

@Injectable()
export class InventoryService {
  constructor(
    @InjectRepository(InventoryStockEntity)
    private readonly stocks: Repository<InventoryStockEntity>,
    private readonly events: EventStoreService,
    private readonly eventBus: AmqpEventBusService,
  ) {}

  async ensureProductId(productId: string): Promise<void> {
    if (!productId) {
      return;
    }

    const existing = await this.stocks.findOneBy({ productId });
    if (!existing) {
      await this.stocks.save(this.stocks.create({ productId, availableUnits: 0, reservedUnits: 0 }));
    }
  }

  async adjustStock(command: AdjustStockCommand): Promise<RpcResult<InventoryStockEntity>> {
    if (!command.productId) {
      return fail('INVALID_PRODUCT_ID', 'productId is required.');
    }

    const stock = await this.findOrCreate(command.productId);
    stock.availableUnits = command.availableUnits;

    const event = await this.events.append({
      type: DOMAIN_EVENTS.INVENTORY_STOCK_ADJUSTED,
      aggregateId: command.productId,
      aggregateType: 'inventory_stock',
      payload: command,
    });

    await this.stocks.save(stock);
    await this.eventBus.publish(event);

    return ok(stock);
  }

  async getStock(productId: string): Promise<RpcResult<InventoryStockEntity>> {
    if (!productId) {
      return fail('INVALID_PRODUCT_ID', 'productId is required.');
    }

    const stock = await this.stocks.findOneBy({ productId });
    if (!stock) {
      return fail('NOT_FOUND', `Inventory stock for ${productId} was not found.`);
    }

    return ok(stock);
  }

  async reserve(command: ReserveStockCommand): Promise<RpcResult<InventoryStockEntity>> {
    if (!command.productId) {
      return fail('INVALID_PRODUCT_ID', 'productId is required.');
    }

    const stock = await this.stocks.findOneBy({ productId: command.productId });
    if (!stock) {
      return fail('NOT_FOUND', `Inventory stock for ${command.productId} was not found.`);
    }

    const freeUnits = stock.availableUnits - stock.reservedUnits;
    if (freeUnits < command.quantity) {
      return fail(
        'INSUFFICIENT_STOCK',
        `Only ${freeUnits} units of ${command.productId} are available for reservation.`,
      );
    }

    stock.reservedUnits += command.quantity;

    const event = await this.events.append({
      type: DOMAIN_EVENTS.INVENTORY_STOCK_RESERVED,
      aggregateId: command.productId,
      aggregateType: 'inventory_stock',
      payload: command,
    });

    await this.stocks.save(stock);
    await this.eventBus.publish(event);

    return ok(stock);
  }

  private async findOrCreate(productId: string): Promise<InventoryStockEntity> {
    const stock = await this.stocks.findOneBy({ productId });
    if (stock) {
      return stock;
    }

    return this.stocks.create({ productId, availableUnits: 0, reservedUnits: 0 });
  }
}
