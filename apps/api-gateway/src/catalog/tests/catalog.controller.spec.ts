import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { CATALOG_PATTERNS } from '@windly/common/messaging/patterns';
import { fail, ok } from '@windly/common/messaging/rpc';
import { of } from 'rxjs';
import { CATALOG_CLIENT } from '../../client-tokens';
import { CatalogController } from '../catalog.controller';
import type { CreateCatalogItemDto } from '../dto/create-catalog-item.dto';
import { GatewayClientMock } from '../../app/tests/api-gateway.mock';

describe('CatalogController', () => {
  let controller: CatalogController;
  let client: GatewayClientMock;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [CatalogController],
      providers: [{ provide: CATALOG_CLIENT, useClass: GatewayClientMock }],
    }).compile();

    controller = moduleRef.get(CatalogController);
    client = moduleRef.get<GatewayClientMock>(CATALOG_CLIENT);
    client.setResolver((pattern) => of(ok({ pattern, productId: 'ITEM-001' })));
  });

  it('creates catalog items through the catalog worker', async () => {
    const dto = catalogDto();

    await expect(controller.create(dto)).resolves.toEqual({
      pattern: CATALOG_PATTERNS.CREATE_ITEM,
      productId: 'ITEM-001',
    });
    expect(client.sent).toEqual([
      { pattern: CATALOG_PATTERNS.CREATE_ITEM, payload: { payload: dto } },
    ]);
  });

  it('lists and reads catalog items through RPC results', async () => {
    await expect(controller.list()).resolves.toMatchObject({
      pattern: CATALOG_PATTERNS.LIST_ITEMS,
    });
    await expect(controller.get('ITEM-001')).resolves.toMatchObject({
      pattern: CATALOG_PATTERNS.GET_ITEM,
    });
    expect(client.sent).toMatchObject([
      { pattern: CATALOG_PATTERNS.LIST_ITEMS, payload: {} },
      { pattern: CATALOG_PATTERNS.GET_ITEM, payload: { payload: { productId: 'ITEM-001' } } },
    ]);
  });

  it('maps missing worker results to HTTP not found', async () => {
    client.setResolver(() => of(fail('NOT_FOUND', 'Catalog item missing.')));

    await expect(controller.get('missing')).rejects.toBeInstanceOf(NotFoundException);
  });
});

function catalogDto(): CreateCatalogItemDto {
  return {
    productId: 'ITEM-001',
    name: 'Trail Bike',
    category: 'cycling',
    purchasePriceCents: 120_000,
    rentalPricePerDayCents: 2_500,
    currency: 'PLN',
    rentable: true,
    purchasable: true,
  };
}
