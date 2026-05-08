import type { INestApplication } from '@nestjs/common';
import type { ClientProxy } from '@nestjs/microservices';
import { Test } from '@nestjs/testing';
import {
  CATALOG_CLIENT,
  COMMERCE_CLIENT,
  INVENTORY_CLIENT,
  PAYMENT_CLIENT,
} from '../src/client-tokens';
import { AppModule } from '../src/app.module';
import {
  CATALOG_PATTERNS,
  CATALOG_QUEUE,
  COMMERCE_PATTERNS,
  INVENTORY_PATTERNS,
  PAYMENT_PATTERNS,
} from '@windsurf/common/messaging/patterns';
import {
  rmqClientOptions,
  rmqServerOptions,
} from '@windsurf/common/messaging/client-options';
import { fail, ok } from '@windsurf/common/messaging/rpc';
import { NEVER, of } from 'rxjs';
import request from 'supertest';
import type { Response } from 'supertest';
import { configureApiGatewayApp } from '../src/configure-app';
import { sendRpc } from '@windsurf/common/messaging/send-rpc';

describe('api-gateway e2e', () => {
  let app: INestApplication | undefined;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(CATALOG_CLIENT)
      .useValue({ send: jest.fn((pattern: string) => of(resolveCatalog(pattern))) })
      .overrideProvider(INVENTORY_CLIENT)
      .useValue({
        send: jest.fn((pattern: string, payload: unknown) => of(resolveInventory(pattern, payload))),
      })
      .overrideProvider(COMMERCE_CLIENT)
      .useValue({ send: jest.fn((pattern: string) => of(resolveCommerce(pattern))) })
      .overrideProvider(PAYMENT_CLIENT)
      .useValue({ send: jest.fn((pattern: string) => of(resolvePayment(pattern))) })
      .compile();

    app = moduleRef.createNestApplication();
    configureApiGatewayApp(app);
    await app.init();
  });

  afterEach(async () => {
    await app?.close();
  });

  it('exposes health check', async () => {
    await request(app!.getHttpServer())
      .get('/health')
      .expect(200)
      .expect((response: Response) => {
        expect(response.body.status).toBe('ok');
      });
  });

  it('handles browser CORS requests', async () => {
    await request(app!.getHttpServer())
      .options('/catalog/items')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'GET')
      .expect(204)
      .expect('access-control-allow-origin', 'http://localhost:5173')
      .expect('access-control-allow-credentials', 'true');

    await request(app!.getHttpServer())
      .get('/health')
      .set('Origin', 'http://localhost:5173')
      .expect(200)
      .expect('access-control-allow-origin', 'http://localhost:5173')
      .expect('access-control-allow-credentials', 'true');
  });

  it('configures RMQ clients for direct reply-to responses', () => {
    expect(rmqClientOptions(CATALOG_QUEUE).options?.noAck).toBe(true);
    expect(rmqServerOptions(CATALOG_QUEUE).options?.noAck).toBe(true);
  });

  it('delegates catalog REST calls to the catalog worker', async () => {
    await request(app!.getHttpServer())
      .post('/catalog/items')
      .send(catalogPayload())
      .expect(201)
      .expect((response: Response) => {
        expect(response.body.productId).toBe('BOARD-FREERIDE-145');
      });

    await request(app!.getHttpServer())
      .get('/catalog/items')
      .expect(200)
      .expect((response: Response) => {
        expect(response.body).toHaveLength(1);
      });
  });

  it('delegates inventory, commerce, and payment endpoints to workers', async () => {
    await request(app!.getHttpServer())
      .post('/inventory/stock')
      .send({ productId: 'BOARD-FREERIDE-145', availableUnits: 6 })
      .expect(201)
      .expect((response: Response) => {
        expect(response.body.availableUnits).toBe(6);
      });

    await request(app!.getHttpServer())
      .post('/orders')
      .send({
        customerEmail: 'ada@example.com',
        lines: [{ productId: 'BOARD-FREERIDE-145', quantity: 1 }],
      })
      .expect(201)
      .expect((response: Response) => {
        expect(response.body.orderId).toBe('order_123');
      });

    await request(app!.getHttpServer())
      .post('/rentals')
      .send({
        productId: 'BOARD-FREERIDE-145',
        quantity: 1,
        startsOn: '2026-06-03',
        endsOn: '2026-06-10',
        customerEmail: 'ada@example.com',
      })
      .expect(201)
      .expect((response: Response) => {
        expect(response.body.rentalId).toBe('rental_123');
      });

    await request(app!.getHttpServer())
      .post('/payments/authorizations')
      .send({
        orderId: 'order_123',
        amountCents: 489_900,
        currency: 'PLN',
        paymentToken: 'tok_portfolio_success',
      })
      .expect(201)
      .expect((response: Response) => {
        expect(response.body.status).toBe('AUTHORIZED');
      });
  });

  it('returns 404 when inventory stock was not initialized yet', async () => {
    await request(app!.getHttpServer())
      .get('/inventory/stock/UNINITIALIZED-PRODUCT')
      .expect(404)
      .expect((response: Response) => {
        expect(response.body.message).toBe(
          'Inventory stock for UNINITIALIZED-PRODUCT was not found.',
        );
      });
  });

  it('times out worker calls instead of hanging the request', async () => {
    const previousTimeout = process.env.RPC_TIMEOUT_MS;
    process.env.RPC_TIMEOUT_MS = '1';

    try {
      await expect(
        sendRpc(
          { send: jest.fn(() => NEVER) } as unknown as ClientProxy,
          INVENTORY_PATTERNS.GET_STOCK,
          { payload: { productId: 'UNINITIALIZED-PRODUCT' } },
        ),
      ).rejects.toMatchObject({
        response: expect.objectContaining({
          statusCode: 504,
        }),
      });
    } finally {
      if (previousTimeout === undefined) {
        delete process.env.RPC_TIMEOUT_MS;
      } else {
        process.env.RPC_TIMEOUT_MS = previousTimeout;
      }
    }
  });

  it('maps worker NOT_FOUND responses to HTTP 404', async () => {
    await request(app!.getHttpServer()).get('/catalog/items/UNKNOWN').expect(404);
  });

  it('rejects invalid request bodies before reaching workers', async () => {
    await request(app!.getHttpServer())
      .post('/catalog/items')
      .send({ productId: 'BOARD-FREERIDE-145' })
      .expect(400);
  });
});

function resolveCatalog(pattern: string) {
  if (pattern === CATALOG_PATTERNS.GET_ITEM) {
    return fail('NOT_FOUND', 'Catalog item UNKNOWN was not found.');
  }

  const item = catalogPayload();
  if (pattern === CATALOG_PATTERNS.LIST_ITEMS) {
    return ok([item]);
  }

  return ok(item);
}

function resolveInventory(pattern: string, payload: unknown) {
  if (pattern === INVENTORY_PATTERNS.GET_STOCK) {
    const productId = (payload as { payload?: { productId?: string } }).payload?.productId;
    if (productId === 'UNINITIALIZED-PRODUCT') {
      return fail('NOT_FOUND', `Inventory stock for ${productId} was not found.`);
    }

    return ok({ productId: 'BOARD-FREERIDE-145', availableUnits: 6, reservedUnits: 0 });
  }

  if (pattern === INVENTORY_PATTERNS.GET_STOCK || pattern === INVENTORY_PATTERNS.ADJUST_STOCK) {
    return ok({ productId: 'BOARD-FREERIDE-145', availableUnits: 6, reservedUnits: 0 });
  }

  return fail('UNSUPPORTED_PATTERN', pattern);
}

function resolveCommerce(pattern: string) {
  if (pattern === COMMERCE_PATTERNS.PLACE_ORDER) {
    return ok({ orderId: 'order_123', status: 'PENDING_PAYMENT' });
  }

  if (pattern === COMMERCE_PATTERNS.CREATE_RENTAL) {
    return ok({ rentalId: 'rental_123', status: 'CONFIRMED' });
  }

  if (pattern === COMMERCE_PATTERNS.GET_ORDER) {
    return ok({ orderId: 'order_123', status: 'PENDING_PAYMENT' });
  }

  return fail('UNSUPPORTED_PATTERN', pattern);
}

function resolvePayment(pattern: string) {
  if (pattern === PAYMENT_PATTERNS.AUTHORIZE) {
    return ok({ paymentId: 'payment_123', status: 'AUTHORIZED' });
  }

  return fail('UNSUPPORTED_PATTERN', pattern);
}

function catalogPayload() {
  return {
    productId: 'BOARD-FREERIDE-145',
    name: 'Freeride board 145L',
    description: 'Stable freeride board for intermediate windsurfers.',
    category: 'board',
    purchasePriceCents: 489_900,
    rentalPricePerDayCents: 17_900,
    currency: 'PLN',
    rentable: true,
    purchasable: true,
  };
}
