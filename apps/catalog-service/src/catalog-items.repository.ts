import { Inject, Injectable } from '@nestjs/common';
import {
  ColumnMap,
  EntityMapping,
  KnexEntityRepository,
  toDate,
} from '@windly/common/database/knex.repository';
import { KNEX, KNEX_SCHEMA_READY } from '@windly/common/database/knex.tokens';
import { DATABASE_TABLES } from '@windly/common/database/schema';
import type { Knex } from 'knex';
import { CatalogItemEntity } from './catalog-item.entity';

interface CatalogItemRow {
  sku: string;
  name: string;
  description: string;
  category: string;
  purchasePriceCents: number;
  rentalPricePerDayCents: number;
  currency: string;
  rentable: boolean;
  purchasable: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const catalogColumns = {
  productId: 'sku',
  name: 'name',
  description: 'description',
  category: 'category',
  purchasePriceCents: 'purchasePriceCents',
  rentalPricePerDayCents: 'rentalPricePerDayCents',
  currency: 'currency',
  rentable: 'rentable',
  purchasable: 'purchasable',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
} satisfies ColumnMap<CatalogItemEntity>;

const catalogMapping: EntityMapping<CatalogItemEntity, CatalogItemRow> = {
  tableName: DATABASE_TABLES.catalogItems,
  primaryKey: 'productId',
  primaryColumn: 'sku',
  createdAtKey: 'createdAt',
  updatedAtKey: 'updatedAt',
  columns: catalogColumns,
  toRow: (entity) => ({
    sku: entity.productId,
    name: entity.name,
    description: entity.description,
    category: entity.category,
    purchasePriceCents: entity.purchasePriceCents,
    rentalPricePerDayCents: entity.rentalPricePerDayCents,
    currency: entity.currency,
    rentable: entity.rentable,
    purchasable: entity.purchasable,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
  }),
  toEntity: (row) => ({
    productId: row.sku,
    name: row.name,
    description: row.description,
    category: row.category,
    purchasePriceCents: row.purchasePriceCents,
    rentalPricePerDayCents: row.rentalPricePerDayCents,
    currency: row.currency,
    rentable: row.rentable,
    purchasable: row.purchasable,
    createdAt: toDate(row.createdAt),
    updatedAt: toDate(row.updatedAt),
  }),
};

@Injectable()
export class CatalogItemsRepository extends KnexEntityRepository<
  CatalogItemEntity,
  CatalogItemRow
> {
  constructor(
    @Inject(KNEX)
    db: Knex,
    @Inject(KNEX_SCHEMA_READY)
    schemaReady: true,
  ) {
    void schemaReady;
    super(db, catalogMapping);
  }
}
