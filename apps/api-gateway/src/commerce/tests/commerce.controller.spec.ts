import { Test } from '@nestjs/testing';
import { COMMERCE_PATTERNS } from '@windly/common/messaging/patterns';
import { ok } from '@windly/common/messaging/rpc';
import { of } from 'rxjs';
import { COMMERCE_CLIENT } from '../../client-tokens';
import { CommerceController } from '../commerce.controller';
import type { CreateRentalDto } from '../dto/create-rental.dto';
import type { PlaceOrderDto } from '../dto/place-order.dto';
import { GatewayClientMock } from '../../app/tests/api-gateway.mock';

describe('CommerceController', () => {
  let controller: CommerceController;
  let client: GatewayClientMock;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [CommerceController],
      providers: [{ provide: COMMERCE_CLIENT, useClass: GatewayClientMock }],
    }).compile();

    controller = moduleRef.get(CommerceController);
    client = moduleRef.get<GatewayClientMock>(COMMERCE_CLIENT);
    client.setResolver((pattern) => of(ok({ pattern, orderId: 'order-1' })));
  });

  it('places orders, reads orders, and creates rentals through the commerce worker', async () => {
    const order = orderDto();
    const rental = rentalDto();

    await expect(controller.placeOrder(order)).resolves.toMatchObject({
      pattern: COMMERCE_PATTERNS.PLACE_ORDER,
    });
    await expect(controller.getOrder('order-1')).resolves.toMatchObject({
      pattern: COMMERCE_PATTERNS.GET_ORDER,
    });
    await expect(controller.createRental(rental)).resolves.toMatchObject({
      pattern: COMMERCE_PATTERNS.CREATE_RENTAL,
    });
    expect(client.sent).toEqual([
      { pattern: COMMERCE_PATTERNS.PLACE_ORDER, payload: { payload: order } },
      { pattern: COMMERCE_PATTERNS.GET_ORDER, payload: { payload: { orderId: 'order-1' } } },
      { pattern: COMMERCE_PATTERNS.CREATE_RENTAL, payload: { payload: rental } },
    ]);
  });
});

function orderDto(): PlaceOrderDto {
  return {
    customerEmail: 'customer@example.com',
    lines: [{ productId: 'ITEM-001', quantity: 1 }],
  };
}

function rentalDto(): CreateRentalDto {
  return {
    productId: 'ITEM-001',
    quantity: 1,
    startsOn: '2026-01-01',
    endsOn: '2026-01-04',
    customerEmail: 'customer@example.com',
  };
}
