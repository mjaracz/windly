import { AmqpEventBusService } from '@windly/common/amqp/amqp-event-bus.service';
import { EventStoreService } from '@windly/common/events/event-store.service';
import type { DomainEvent } from '@windly/common/events/domain-event';
import {
  CATALOG_PATTERNS,
  DOMAIN_EVENTS,
  INVENTORY_PATTERNS,
  COMMERCE_PATTERNS,
} from '@windly/common/messaging/patterns';
import { ok, fail, type RpcResult } from '@windly/common/messaging/rpc';
import { of } from 'rxjs';
import { firstValueFrom } from 'rxjs';
import {
  createTestingModule,
  FakeEventBus,
  FakeEventStore,
  InMemoryRepository,
  rpcClient,
  type StartedMicroservice,
  startTcpMicroservice,
} from '../../testing/e2e/fakes';
import { CATALOG_CLIENT, INVENTORY_CLIENT } from '../src/client-tokens';
import { CommerceController } from '../src/commerce.controller';
import { CommerceEventSubscriber } from '../src/commerce-event.subscriber';
import { CommerceService } from '../src/commerce.service';
import type { PurchaseOrderEntity } from '../src/purchase-order.entity';
import { PurchaseOrdersRepository } from '../src/purchase-orders.repository';
import type { RentalAgreementEntity } from '../src/rental-agreement.entity';
import { RentalAgreementsRepository } from '../src/rental-agreements.repository';

describe('commerce-service e2e', () => {
  let started: StartedMicroservice | undefined;
  let eventBus: FakeEventBus;

  beforeEach(async () => {
    eventBus = new FakeEventBus();

    started = await startTcpMicroservice(
      createTestingModule({
        controllers: [CommerceController],
        providers: [
          CommerceService,
          CommerceEventSubscriber,
          { provide: PurchaseOrdersRepository, useValue: new InMemoryRepository('orderId') },
          { provide: RentalAgreementsRepository, useValue: new InMemoryRepository('rentalId') },
          {
            provide: CATALOG_CLIENT,
            useValue: rpcClient((pattern, payload) => of(resolveCatalog(pattern, payload))),
          },
          {
            provide: INVENTORY_CLIENT,
            useValue: rpcClient((pattern, payload) => of(resolveInventory(pattern, payload))),
          },
          { provide: EventStoreService, useValue: new FakeEventStore() },
          { provide: AmqpEventBusService, useValue: eventBus },
        ],
      }),
    );
  });

  afterEach(async () => {
    await started?.close();
  });

  it('places a purchase order and marks it paid from a payment event', async () => {
    const placed = await firstValueFrom(
      started!.client.send<RpcResult<PurchaseOrderEntity>>(COMMERCE_PATTERNS.PLACE_ORDER, {
        payload: {
          customerEmail: 'ada@example.com',
          lines: [{ productId: 'ITEM-TRAIL-001', quantity: 1 }],
        },
      }),
    );

    expect(placed.ok).toBe(true);
    expect(placed.data?.status).toBe('PENDING_PAYMENT');
    expect(placed.data?.totalAmountCents).toBe(489_900);
    expect(eventBus.published[0].type).toBe(DOMAIN_EVENTS.COMMERCE_ORDER_PLACED);

    await eventBus.emit(paymentEvent(DOMAIN_EVENTS.PAYMENT_AUTHORIZED, placed.data!.orderId));

    const read = await firstValueFrom(
      started!.client.send<RpcResult<PurchaseOrderEntity>>(COMMERCE_PATTERNS.GET_ORDER, {
        payload: { orderId: placed.data!.orderId },
      }),
    );

    expect(read.ok).toBe(true);
    expect(read.data?.status).toBe('PAID');
    expect(eventBus.published.map((event) => event.type)).toContain(DOMAIN_EVENTS.COMMERCE_ORDER_PAID);
  });

  it('creates a rental agreement and reserves inventory', async () => {
    const result = await firstValueFrom(
      started!.client.send<RpcResult<RentalAgreementEntity>>(COMMERCE_PATTERNS.CREATE_RENTAL, {
        payload: {
          productId: 'ITEM-TRAIL-001',
          quantity: 1,
          startsOn: '2026-06-03',
          endsOn: '2026-06-10',
          customerEmail: 'ada@example.com',
        },
      }),
    );

    expect(result.ok).toBe(true);
    expect(result.data?.status).toBe('CONFIRMED');
    expect(result.data?.totalAmountCents).toBe(125_300);
    expect(eventBus.published[0].type).toBe(DOMAIN_EVENTS.COMMERCE_RENTAL_CREATED);
  });

  it('rejects orders for unknown catalog items', async () => {
    const result = await firstValueFrom(
      started!.client.send<RpcResult<PurchaseOrderEntity>>(COMMERCE_PATTERNS.PLACE_ORDER, {
        payload: {
          customerEmail: 'ada@example.com',
          lines: [{ productId: 'UNKNOWN', quantity: 1 }],
        },
      }),
    );

    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe('NOT_FOUND');
  });
});

function resolveCatalog(pattern: string, payload: unknown): RpcResult<unknown> {
  if (pattern !== CATALOG_PATTERNS.GET_ITEM) {
    return fail('UNSUPPORTED_PATTERN', pattern);
  }

  const productId = (payload as { payload?: { productId?: string } }).payload?.productId;
  if (productId !== 'ITEM-TRAIL-001') {
    return fail('NOT_FOUND', `Catalog item ${productId} was not found.`);
  }

  return ok({
    productId,
    name: 'Trail camera kit',
    purchasePriceCents: 489_900,
    rentalPricePerDayCents: 17_900,
    currency: 'PLN',
    rentable: true,
    purchasable: true,
  });
}

function resolveInventory(pattern: string, payload: unknown): RpcResult<unknown> {
  if (pattern !== INVENTORY_PATTERNS.RESERVE_STOCK) {
    return fail('UNSUPPORTED_PATTERN', pattern);
  }

  return ok({
    productId: (payload as { payload?: { productId?: string } }).payload?.productId,
    availableUnits: 10,
    reservedUnits: 1,
  });
}

function paymentEvent(type: string, orderId: string): DomainEvent {
  return {
    eventId: `event_${type}`,
    type,
    aggregateId: 'payment_123',
    aggregateType: 'payment',
    version: 1,
    occurredAt: new Date().toISOString(),
    payload: {
      paymentId: 'payment_123',
      orderId,
    },
  };
}
