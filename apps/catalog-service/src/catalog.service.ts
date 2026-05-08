import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AmqpEventBusService } from '@windsurf/common/amqp/amqp-event-bus.service';
import { EventStoreService } from '@windsurf/common/events/event-store.service';
import { DOMAIN_EVENTS } from '@windsurf/common/messaging/patterns';
import { fail, ok, RpcResult } from '@windsurf/common/messaging/rpc';
import { Repository } from 'typeorm';
import { CatalogItemEntity } from './catalog-item.entity';

export interface CreateCatalogItemCommand {
  productId: string;
  name: string;
  description?: string;
  category: string;
  purchasePriceCents: number;
  rentalPricePerDayCents: number;
  currency: string;
  rentable: boolean;
  purchasable: boolean;
}

@Injectable()
export class CatalogService {
  constructor(
    @InjectRepository(CatalogItemEntity)
    private readonly items: Repository<CatalogItemEntity>,
    private readonly events: EventStoreService,
    private readonly eventBus: AmqpEventBusService,
  ) {}

  async create(command: CreateCatalogItemCommand): Promise<RpcResult<CatalogItemEntity>> {
    const existing = await this.items.findOneBy({ productId: command.productId });
    if (existing) {
      return fail('DUPLICATE_PRODUCT_ID', `Catalog item ${command.productId} already exists.`);
    }

    const item = this.items.create({
      ...command,
      description: command.description ?? '',
      currency: command.currency.toUpperCase(),
    });

    const event = await this.events.append({
      type: DOMAIN_EVENTS.CATALOG_ITEM_CREATED,
      aggregateId: command.productId,
      aggregateType: 'catalog_item',
      payload: item,
    });

    await this.items.save(item);
    await this.eventBus.publish(event);

    return ok(item);
  }

  async get(productId: string): Promise<RpcResult<CatalogItemEntity>> {
    const item = await this.items.findOneBy({ productId });
    if (!item) {
      return fail('NOT_FOUND', `Catalog item ${productId} was not found.`);
    }

    return ok(item);
  }

  async list(): Promise<RpcResult<CatalogItemEntity[]>> {
    return ok(await this.items.find({ order: { category: 'ASC', name: 'ASC' } }));
  }
}
