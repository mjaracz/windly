import { getRepositoryToken } from '@nestjs/typeorm';
import { Test } from '@nestjs/testing';
import { AmqpEventBusService } from '@windly/common/amqp/amqp-event-bus.service';
import type { DomainEvent } from '@windly/common/events/domain-event';
import { EventStoreService } from '@windly/common/events/event-store.service';
import {
  CATALOG_PATTERNS,
  DOMAIN_EVENTS,
  INVENTORY_PATTERNS,
} from '@windly/common/messaging/patterns';
import { fail, ok } from '@windly/common/messaging/rpc';
import { of } from 'rxjs';
import { ClientProxyMock } from '../../../testing/src/tests/client-proxy.mock';
import { EventBusMock } from '../../../testing/src/tests/event-bus.mock';
import { EventStoreMock } from '../../../testing/src/tests/event-store.mock';
import { CATALOG_CLIENT, INVENTORY_CLIENT } from '../client-tokens';
import { CommerceController } from '../commerce.controller';
import { CommerceEventSubscriber } from '../commerce-event.subscriber';
import {
  CommerceService,
  type CreateRentalCommand,
  type PlaceOrderCommand,
} from '../commerce.service';
import { PurchaseOrderEntity } from '../purchase-order.entity';
import { RentalAgreementEntity } from '../rental-agreement.entity';
import {
  CommerceServiceMock,
  purchaseOrder,
  PurchaseOrderRepositoryMock,
  rentalAgreement,
  RentalAgreementRepositoryMock,
} from './commerce.mock';

const orderCommand: PlaceOrderCommand = {
  customerEmail: 'customer@example.com',
  lines: [{ productId: 'ITEM-001', quantity: 2 }],
};

const rentalCommand: CreateRentalCommand = {
  productId: 'ITEM-001',
  quantity: 2,
  startsOn: '2026-01-01',
  endsOn: '2026-01-04',
  customerEmail: 'customer@example.com',
};

describe('CommerceService', () => {
  let service: CommerceService;
  let orders: PurchaseOrderRepositoryMock;
  let rentals: RentalAgreementRepositoryMock;
  let catalogClient: ClientProxyMock;
  let inventoryClient: ClientProxyMock;
  let events: EventStoreMock;
  let eventBus: EventBusMock;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        CommerceService,
        {
          provide: getRepositoryToken(PurchaseOrderEntity),
          useClass: PurchaseOrderRepositoryMock,
        },
        {
          provide: getRepositoryToken(RentalAgreementEntity),
          useClass: RentalAgreementRepositoryMock,
        },
        { provide: CATALOG_CLIENT, useClass: ClientProxyMock },
        { provide: INVENTORY_CLIENT, useClass: ClientProxyMock },
        { provide: EventStoreService, useClass: EventStoreMock },
        { provide: AmqpEventBusService, useClass: EventBusMock },
      ],
    }).compile();

    service = moduleRef.get(CommerceService);
    orders = moduleRef.get<PurchaseOrderRepositoryMock>(getRepositoryToken(PurchaseOrderEntity));
    rentals = moduleRef.get<RentalAgreementRepositoryMock>(
      getRepositoryToken(RentalAgreementEntity),
    );
    catalogClient = moduleRef.get<ClientProxyMock>(CATALOG_CLIENT);
    inventoryClient = moduleRef.get<ClientProxyMock>(INVENTORY_CLIENT);
    events = moduleRef.get<EventStoreMock>(EventStoreService);
    eventBus = moduleRef.get<EventBusMock>(AmqpEventBusService);

    catalogClient.setResolver((pattern, payload) => {
      if (pattern !== CATALOG_PATTERNS.GET_ITEM) {
        return of(fail('UNKNOWN_PATTERN', 'Unknown catalog pattern.'));
      }

      const productId = (payload as { payload: { productId: string } }).payload.productId;
      return of(
        ok({
          productId,
          name: 'Trail Bike',
          purchasePriceCents: 12_000,
          rentalPricePerDayCents: 2_500,
          currency: 'PLN',
          rentable: true,
          purchasable: true,
        }),
      );
    });
    inventoryClient.setResolver(() => of(ok({ reserved: true })));
  });

  it('places a priced order, reserves stock, and publishes an order event', async () => {
    const result = await service.placeOrder(orderCommand);

    expect(result.ok).toBe(true);
    expect(result.data).toMatchObject({
      customerEmail: 'customer@example.com',
      status: 'PENDING_PAYMENT',
      totalAmountCents: 24_000,
      currency: 'PLN',
      lines: [
        {
          productId: 'ITEM-001',
          quantity: 2,
          unitPriceCents: 12_000,
          lineTotalCents: 24_000,
        },
      ],
    });
    expect(result.data?.orderId).toMatch(/^order_/);
    expect(inventoryClient.sent).toMatchObject([
      {
        pattern: INVENTORY_PATTERNS.RESERVE_STOCK,
        payload: { payload: { productId: 'ITEM-001', quantity: 2, reason: 'purchase' } },
      },
    ]);
    expect(orders.all()).toHaveLength(1);
    expect(events.appended).toMatchObject([{ type: DOMAIN_EVENTS.COMMERCE_ORDER_PLACED }]);
    expect(eventBus.published).toEqual(events.appended);
  });

  it('rejects empty orders before calling downstream workers', async () => {
    const result = await service.placeOrder({ customerEmail: 'customer@example.com', lines: [] });

    expect(result).toMatchObject({ ok: false, error: { code: 'EMPTY_ORDER' } });
    expect(catalogClient.sent).toHaveLength(0);
    expect(inventoryClient.sent).toHaveLength(0);
    expect(orders.all()).toHaveLength(0);
  });

  it('returns catalog and product eligibility failures without reserving stock', async () => {
    catalogClient.setResolver(() => of(fail('NOT_FOUND', 'Catalog item missing.')));

    await expect(service.placeOrder(orderCommand)).resolves.toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });
    expect(inventoryClient.sent).toHaveLength(0);

    catalogClient.setResolver(() =>
      of(
        ok({
          productId: 'ITEM-001',
          name: 'Trail Bike',
          purchasePriceCents: 12_000,
          rentalPricePerDayCents: 2_500,
          currency: 'PLN',
          rentable: true,
          purchasable: false,
        }),
      ),
    );

    await expect(service.placeOrder(orderCommand)).resolves.toMatchObject({
      ok: false,
      error: { code: 'ITEM_NOT_PURCHASABLE' },
    });
    expect(orders.all()).toHaveLength(0);
  });

  it('does not create an order when stock reservation fails', async () => {
    inventoryClient.setResolver(() => of(fail('INSUFFICIENT_STOCK', 'No stock.')));

    const result = await service.placeOrder(orderCommand);

    expect(result).toMatchObject({ ok: false, error: { code: 'INSUFFICIENT_STOCK' } });
    expect(orders.all()).toHaveLength(0);
    expect(events.appended).toHaveLength(0);
  });

  it('creates rental agreements with day-based pricing', async () => {
    const result = await service.createRental(rentalCommand);

    expect(result).toMatchObject({
      ok: true,
      data: {
        customerEmail: 'customer@example.com',
        productId: 'ITEM-001',
        quantity: 2,
        status: 'CONFIRMED',
        currency: 'PLN',
        totalAmountCents: 15_000,
      },
    });
    expect(result.data?.rentalId).toMatch(/^rental_/);
    expect(rentals.all()).toHaveLength(1);
    expect(events.appended).toMatchObject([{ type: DOMAIN_EVENTS.COMMERCE_RENTAL_CREATED }]);
    expect(eventBus.published).toEqual(events.appended);
  });

  it('rejects invalid rental dates and non-rentable products', async () => {
    await expect(
      service.createRental({ ...rentalCommand, startsOn: '2026-01-04', endsOn: '2026-01-01' }),
    ).resolves.toMatchObject({ ok: false, error: { code: 'INVALID_RENTAL_DATES' } });

    catalogClient.setResolver(() =>
      of(
        ok({
          productId: 'ITEM-001',
          name: 'Trail Bike',
          purchasePriceCents: 12_000,
          rentalPricePerDayCents: 2_500,
          currency: 'PLN',
          rentable: false,
          purchasable: true,
        }),
      ),
    );

    await expect(service.createRental(rentalCommand)).resolves.toMatchObject({
      ok: false,
      error: { code: 'ITEM_NOT_RENTABLE' },
    });
    expect(rentals.all()).toHaveLength(0);
  });

  it('returns order lookups through RPC results', async () => {
    orders.seed(purchaseOrder({ orderId: 'order-1' }));

    await expect(service.getOrder('order-1')).resolves.toMatchObject({
      ok: true,
      data: { orderId: 'order-1' },
    });
    await expect(service.getOrder('missing')).resolves.toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });
  });

  it('marks orders paid or cancelled from payment events and publishes commerce events', async () => {
    orders.seed(
      purchaseOrder({ orderId: 'order-paid' }),
      purchaseOrder({ orderId: 'order-cancelled' }),
    );

    await service.markOrderPaid({
      eventId: 'payment-authorized-1',
      payload: { orderId: 'order-paid', paymentId: 'payment-1' },
    });
    await service.markOrderCancelled({
      eventId: 'payment-declined-1',
      payload: { orderId: 'order-cancelled', paymentId: 'payment-2' },
    });
    await service.markOrderPaid({
      eventId: 'payment-authorized-2',
      payload: { orderId: 'order-paid', paymentId: 'payment-1' },
    });

    expect(await orders.findOneBy({ orderId: 'order-paid' })).toMatchObject({ status: 'PAID' });
    expect(await orders.findOneBy({ orderId: 'order-cancelled' })).toMatchObject({
      status: 'CANCELLED',
    });
    expect(events.appended).toMatchObject([
      {
        type: DOMAIN_EVENTS.COMMERCE_ORDER_PAID,
        metadata: { causationId: 'payment-authorized-1' },
      },
      {
        type: DOMAIN_EVENTS.COMMERCE_ORDER_CANCELLED,
        metadata: { causationId: 'payment-declined-1' },
      },
    ]);
  });
});

describe('CommerceController', () => {
  let controller: CommerceController;
  let commerce: CommerceServiceMock;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [CommerceController],
      providers: [{ provide: CommerceService, useClass: CommerceServiceMock }],
    }).compile();

    controller = moduleRef.get(CommerceController);
    commerce = moduleRef.get<CommerceServiceMock>(CommerceService);
  });

  it('passes order envelopes to the commerce service', async () => {
    const response = ok(purchaseOrder());
    commerce.placeOrder.mockResolvedValue(response);

    await expect(controller.placeOrder({ payload: orderCommand })).resolves.toBe(response);
    expect(commerce.placeOrder).toHaveBeenCalledWith(orderCommand);
  });

  it('passes rental envelopes to the commerce service', async () => {
    const response = ok(rentalAgreement());
    commerce.createRental.mockResolvedValue(response);

    await expect(controller.createRental({ payload: rentalCommand })).resolves.toBe(response);
    expect(commerce.createRental).toHaveBeenCalledWith(rentalCommand);
  });

  it('passes order lookup envelopes to the commerce service', async () => {
    const response = ok(purchaseOrder({ orderId: 'order-lookup' }));
    commerce.getOrder.mockResolvedValue(response);

    await expect(controller.getOrder({ payload: { orderId: 'order-lookup' } })).resolves.toBe(
      response,
    );
    expect(commerce.getOrder).toHaveBeenCalledWith('order-lookup');
  });
});

describe('CommerceEventSubscriber', () => {
  let subscriber: CommerceEventSubscriber;
  let eventBus: EventBusMock;
  let commerce: CommerceServiceMock;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        CommerceEventSubscriber,
        { provide: AmqpEventBusService, useClass: EventBusMock },
        { provide: CommerceService, useClass: CommerceServiceMock },
      ],
    }).compile();

    subscriber = moduleRef.get(CommerceEventSubscriber);
    eventBus = moduleRef.get<EventBusMock>(AmqpEventBusService);
    commerce = moduleRef.get<CommerceServiceMock>(CommerceService);
  });

  it('routes payment outcomes to commerce order state transitions', async () => {
    await subscriber.onModuleInit();

    const authorized = domainEvent(DOMAIN_EVENTS.PAYMENT_AUTHORIZED, 'payment-1');
    const declined = domainEvent(DOMAIN_EVENTS.PAYMENT_DECLINED, 'payment-2');
    await eventBus.emit(authorized);
    await eventBus.emit(declined);
    await eventBus.emit(domainEvent(DOMAIN_EVENTS.CATALOG_ITEM_CREATED, 'item-1'));

    expect(commerce.markOrderPaid).toHaveBeenCalledTimes(1);
    expect(commerce.markOrderPaid).toHaveBeenCalledWith(authorized);
    expect(commerce.markOrderCancelled).toHaveBeenCalledTimes(1);
    expect(commerce.markOrderCancelled).toHaveBeenCalledWith(declined);
  });
});

function domainEvent(type: string, aggregateId: string): DomainEvent {
  return {
    eventId: `${type}-event`,
    type,
    aggregateId,
    aggregateType: 'test',
    version: 1,
    occurredAt: '2026-01-01T00:00:00.000Z',
    payload: { orderId: 'order-1' },
  };
}
