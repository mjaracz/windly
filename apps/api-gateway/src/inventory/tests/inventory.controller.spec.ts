import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { INVENTORY_PATTERNS } from '@windly/common/messaging/patterns';
import { fail, ok } from '@windly/common/messaging/rpc';
import { of } from 'rxjs';
import { INVENTORY_CLIENT } from '../../client-tokens';
import type { AdjustStockDto } from '../dto/adjust-stock.dto';
import { InventoryController } from '../inventory.controller';
import { GatewayClientMock } from '../../app/tests/api-gateway.mock';

describe('InventoryController', () => {
  let controller: InventoryController;
  let client: GatewayClientMock;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [InventoryController],
      providers: [{ provide: INVENTORY_CLIENT, useClass: GatewayClientMock }],
    }).compile();

    controller = moduleRef.get(InventoryController);
    client = moduleRef.get<GatewayClientMock>(INVENTORY_CLIENT);
    client.setResolver((pattern) => of(ok({ pattern, productId: 'ITEM-001' })));
  });

  it('adjusts and reads inventory stock through the inventory worker', async () => {
    const dto: AdjustStockDto = { productId: 'ITEM-001', availableUnits: 4 };

    await expect(controller.adjust(dto)).resolves.toMatchObject({
      pattern: INVENTORY_PATTERNS.ADJUST_STOCK,
    });
    await expect(controller.get('ITEM-001')).resolves.toMatchObject({
      pattern: INVENTORY_PATTERNS.GET_STOCK,
    });
    expect(client.sent).toEqual([
      { pattern: INVENTORY_PATTERNS.ADJUST_STOCK, payload: { payload: dto } },
      { pattern: INVENTORY_PATTERNS.GET_STOCK, payload: { payload: { productId: 'ITEM-001' } } },
    ]);
  });

  it('maps invalid inventory worker results to HTTP bad request', async () => {
    client.setResolver(() => of(fail('INVALID_PRODUCT_ID', 'productId is required.')));

    await expect(controller.adjust({ productId: '', availableUnits: 1 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
