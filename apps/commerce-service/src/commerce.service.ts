import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { InjectRepository } from '@nestjs/typeorm';
import { AmqpEventBusService } from '@windsurf/common/amqp/amqp-event-bus.service';
import { EventStoreService } from '@windsurf/common/events/event-store.service';
import {
  CATALOG_PATTERNS,
  DOMAIN_EVENTS,
  INVENTORY_PATTERNS,
} from '@windsurf/common/messaging/patterns';
import { fail, ok, RpcResult } from '@windsurf/common/messaging/rpc';
import { firstValueFrom } from 'rxjs';
import { Repository } from 'typeorm';
import { CATALOG_CLIENT, INVENTORY_CLIENT } from './client-tokens';
import { PurchaseOrderEntity, PurchaseOrderLine } from './purchase-order.entity';
import { RentalAgreementEntity } from './rental-agreement.entity';

interface CatalogItemProjection {
  productId: string;
  name: string;
  purchasePriceCents: number;
  rentalPricePerDayCents: number;
  currency: string;
  rentable: boolean;
  purchasable: boolean;
}

export interface PlaceOrderCommand {
  customerEmail: string;
  lines: Array<{
    productId: string;
    quantity: number;
  }>;
}

export interface CreateRentalCommand {
  productId: string;
  quantity: number;
  startsOn: string;
  endsOn: string;
  customerEmail: string;
}

@Injectable()
export class CommerceService {
  constructor(
    @InjectRepository(PurchaseOrderEntity)
    private readonly orders: Repository<PurchaseOrderEntity>,
    @InjectRepository(RentalAgreementEntity)
    private readonly rentals: Repository<RentalAgreementEntity>,
    @Inject(CATALOG_CLIENT)
    private readonly catalogClient: ClientProxy,
    @Inject(INVENTORY_CLIENT)
    private readonly inventoryClient: ClientProxy,
    private readonly events: EventStoreService,
    private readonly eventBus: AmqpEventBusService,
  ) {}

  async placeOrder(command: PlaceOrderCommand): Promise<RpcResult<PurchaseOrderEntity>> {
    if (!command.lines.length) {
      return fail('EMPTY_ORDER', 'Order must contain at least one line.');
    }

    const orderId = `order_${randomUUID()}`;
    const pricedLines: PurchaseOrderLine[] = [];
    let totalAmountCents = 0;
    let currency = 'PLN';

    for (const line of command.lines) {
      const itemResult = await this.getCatalogItem(line.productId);
      if (!itemResult.ok || !itemResult.data) {
        return fail(itemResult.error?.code ?? 'CATALOG_ERROR', itemResult.error?.message ?? 'Catalog lookup failed.');
      }

      const item = itemResult.data;
      if (!item.purchasable) {
        return fail('ITEM_NOT_PURCHASABLE', `${line.productId} is not configured for purchase.`);
      }

      currency = item.currency;
      const lineTotalCents = item.purchasePriceCents * line.quantity;
      totalAmountCents += lineTotalCents;
      pricedLines.push({
        productId: line.productId,
        name: item.name,
        quantity: line.quantity,
        unitPriceCents: item.purchasePriceCents,
        lineTotalCents,
      });
    }

    for (const line of command.lines) {
      const reservation = await this.reserveStock(line.productId, line.quantity, 'purchase', orderId);
      if (!reservation.ok) {
        return fail(
          reservation.error?.code ?? 'RESERVATION_FAILED',
          reservation.error?.message ?? 'Inventory reservation failed.',
        );
      }
    }

    const order = this.orders.create({
      orderId,
      customerEmail: command.customerEmail,
      status: 'PENDING_PAYMENT',
      currency,
      totalAmountCents,
      lines: pricedLines,
    });

    const event = await this.events.append({
      type: DOMAIN_EVENTS.COMMERCE_ORDER_PLACED,
      aggregateId: orderId,
      aggregateType: 'purchase_order',
      payload: order,
    });

    await this.orders.save(order);
    await this.eventBus.publish(event);

    return ok(order);
  }

  async createRental(command: CreateRentalCommand): Promise<RpcResult<RentalAgreementEntity>> {
    const startsOn = new Date(command.startsOn);
    const endsOn = new Date(command.endsOn);
    if (Number.isNaN(startsOn.getTime()) || Number.isNaN(endsOn.getTime()) || endsOn <= startsOn) {
      return fail('INVALID_RENTAL_DATES', 'Rental end date must be after start date.');
    }

    const itemResult = await this.getCatalogItem(command.productId);
    if (!itemResult.ok || !itemResult.data) {
      return fail(itemResult.error?.code ?? 'CATALOG_ERROR', itemResult.error?.message ?? 'Catalog lookup failed.');
    }

    const item = itemResult.data;
    if (!item.rentable) {
      return fail('ITEM_NOT_RENTABLE', `${command.productId} is not configured for rental.`);
    }

    const rentalId = `rental_${randomUUID()}`;
    const reservation = await this.reserveStock(command.productId, command.quantity, 'rental', rentalId);
    if (!reservation.ok) {
      return fail(
        reservation.error?.code ?? 'RESERVATION_FAILED',
        reservation.error?.message ?? 'Inventory reservation failed.',
      );
    }

    const rentalDays = Math.ceil((endsOn.getTime() - startsOn.getTime()) / 86_400_000);
    const totalAmountCents = item.rentalPricePerDayCents * command.quantity * rentalDays;
    const rental = this.rentals.create({
      rentalId,
      customerEmail: command.customerEmail,
      productId: command.productId,
      quantity: command.quantity,
      startsOn,
      endsOn,
      status: 'CONFIRMED',
      currency: item.currency,
      rentalPricePerDayCents: item.rentalPricePerDayCents,
      totalAmountCents,
    });

    const event = await this.events.append({
      type: DOMAIN_EVENTS.COMMERCE_RENTAL_CREATED,
      aggregateId: rentalId,
      aggregateType: 'rental_agreement',
      payload: rental,
    });

    await this.rentals.save(rental);
    await this.eventBus.publish(event);

    return ok(rental);
  }

  async getOrder(orderId: string): Promise<RpcResult<PurchaseOrderEntity>> {
    const order = await this.orders.findOneBy({ orderId });
    if (!order) {
      return fail('NOT_FOUND', `Order ${orderId} was not found.`);
    }

    return ok(order);
  }

  async markOrderPaid(paymentEvent: { payload: unknown; eventId: string }): Promise<void> {
    await this.applyPaymentOutcome(paymentEvent, 'PAID', DOMAIN_EVENTS.COMMERCE_ORDER_PAID);
  }

  async markOrderCancelled(paymentEvent: { payload: unknown; eventId: string }): Promise<void> {
    await this.applyPaymentOutcome(paymentEvent, 'CANCELLED', DOMAIN_EVENTS.COMMERCE_ORDER_CANCELLED);
  }

  private async getCatalogItem(productId: string): Promise<RpcResult<CatalogItemProjection>> {
    return firstValueFrom(
      this.catalogClient.send<RpcResult<CatalogItemProjection>>(CATALOG_PATTERNS.GET_ITEM, {
        payload: { productId },
      }),
    );
  }

  private async reserveStock(
    productId: string,
    quantity: number,
    reason: 'purchase' | 'rental',
    referenceId: string,
  ): Promise<RpcResult<unknown>> {
    return firstValueFrom(
      this.inventoryClient.send<RpcResult<unknown>>(INVENTORY_PATTERNS.RESERVE_STOCK, {
        payload: { productId, quantity, reason, referenceId },
      }),
    );
  }

  private async applyPaymentOutcome(
    paymentEvent: { payload: unknown; eventId: string },
    status: 'PAID' | 'CANCELLED',
    eventType: string,
  ): Promise<void> {
    const payload = paymentEvent.payload as { orderId?: string; paymentId?: string };
    if (!payload.orderId) {
      return;
    }

    const order = await this.orders.findOneBy({ orderId: payload.orderId });
    if (!order || order.status === status) {
      return;
    }

    order.status = status;

    const event = await this.events.append({
      type: eventType,
      aggregateId: order.orderId,
      aggregateType: 'purchase_order',
      payload: {
        orderId: order.orderId,
        paymentId: payload.paymentId,
        status,
      },
      metadata: {
        causationId: paymentEvent.eventId,
      },
    });

    await this.orders.save(order);
    await this.eventBus.publish(event);
  }
}
