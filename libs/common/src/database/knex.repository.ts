import { randomUUID } from 'node:crypto';
import type { Knex } from 'knex';

export type SortDirection = 'ASC' | 'DESC';
export type Where<TEntity extends object> = Partial<TEntity>;
export type ColumnMap<TEntity extends object> = Readonly<
  Record<Extract<keyof TEntity, string>, string>
>;

export interface FindOneOptions<TEntity extends object> {
  readonly where: Where<TEntity>;
  readonly order?: Partial<Record<keyof TEntity, SortDirection>>;
}

export interface FindOptions<TEntity extends object> {
  readonly order?: Partial<Record<keyof TEntity, SortDirection>>;
}

export interface EntityMapping<TEntity extends object, TRow extends object> {
  readonly tableName: string;
  readonly primaryKey: Extract<keyof TEntity, string>;
  readonly primaryColumn: string;
  readonly generatedPrimaryKey?: boolean;
  readonly createdAtKey?: Extract<keyof TEntity, string>;
  readonly updatedAtKey?: Extract<keyof TEntity, string>;
  readonly columns: ColumnMap<TEntity>;
  readonly toRow: (entity: TEntity) => TRow;
  readonly toEntity: (row: TRow) => TEntity;
}

export abstract class KnexEntityRepository<
  TEntity extends object,
  TRow extends object,
> {
  protected constructor(
    protected readonly db: Knex,
    private readonly mapping: EntityMapping<TEntity, TRow>,
  ) {}

  create(input: Partial<TEntity>): TEntity {
    return input as TEntity;
  }

  async insert(entity: TEntity): Promise<TEntity> {
    this.prepareForInsert(entity);
    const [row] = await this.table()
      .insert(this.mapping.toRow(entity) as object)
      .returning('*');

    return this.mapping.toEntity(row as TRow);
  }

  async insertIfAbsent(entity: TEntity): Promise<TEntity | null> {
    this.prepareForInsert(entity);
    const [row] = await this.table()
      .insert(this.mapping.toRow(entity) as object)
      .onConflict(this.mapping.primaryColumn)
      .ignore()
      .returning('*');

    return row ? this.mapping.toEntity(row as TRow) : null;
  }

  async save(entity: TEntity): Promise<TEntity> {
    this.prepareForUpdate(entity);
    const row = this.mapping.toRow(entity);
    const updateRow = omitColumns(row, [
      this.mapping.primaryColumn,
      this.createdAtColumn(),
    ]);

    const [saved] = await this.table()
      .insert(row as object)
      .onConflict(this.mapping.primaryColumn)
      .merge(updateRow as object)
      .returning('*');

    return this.mapping.toEntity(saved as TRow);
  }

  async findOneBy(where: Where<TEntity>): Promise<TEntity | null> {
    return this.findOne({ where });
  }

  async findOne(options: FindOneOptions<TEntity>): Promise<TEntity | null> {
    const query = this.table();
    this.applyWhere(query, options.where);
    this.applyOrder(query, options.order);

    const row = await query.first();
    return row ? this.mapping.toEntity(row as TRow) : null;
  }

  async find(options?: FindOptions<TEntity>): Promise<TEntity[]> {
    const query = this.table();
    this.applyOrder(query, options?.order);

    const rows = await query;
    return rows.map((row: unknown) => this.mapping.toEntity(row as TRow));
  }

  private table(): Knex.QueryBuilder {
    return this.db(this.mapping.tableName).queryContext({});
  }

  private prepareForInsert(entity: TEntity): void {
    const now = new Date();
    if (this.mapping.generatedPrimaryKey && isNil(entity[this.mapping.primaryKey])) {
      Object.assign(entity, { [this.mapping.primaryKey]: randomUUID() });
    }

    this.assignIfMissing(entity, this.mapping.createdAtKey, now);
    this.assignIfMissing(entity, this.mapping.updatedAtKey, now);
  }

  private prepareForUpdate(entity: TEntity): void {
    this.prepareForInsert(entity);
    if (this.mapping.updatedAtKey) {
      Object.assign(entity, { [this.mapping.updatedAtKey]: new Date() });
    }
  }

  private assignIfMissing(
    entity: TEntity,
    key: Extract<keyof TEntity, string> | undefined,
    value: Date,
  ): void {
    if (key && isNil(entity[key])) {
      Object.assign(entity, { [key]: value });
    }
  }

  private applyWhere(
    query: Knex.QueryBuilder,
    where: Where<TEntity>,
  ): void {
    for (const [key, value] of Object.entries(where)) {
      if (isNil(value)) {
        continue;
      }

      query.where(this.columnFor(key), value as Knex.Value);
    }
  }

  private applyOrder(
    query: Knex.QueryBuilder,
    order?: Partial<Record<keyof TEntity, SortDirection>>,
  ): void {
    if (!order) {
      return;
    }

    for (const [key, direction] of Object.entries(order)) {
      const normalizedDirection = String(direction).toUpperCase();
      if (normalizedDirection !== 'ASC' && normalizedDirection !== 'DESC') {
        throw new Error(`Unsupported sort direction "${direction}" for ${this.mapping.tableName}.`);
      }

      query.orderBy(this.columnFor(key), normalizedDirection);
    }
  }

  private columnFor(key: string): string {
    const column = this.mapping.columns[key as Extract<keyof TEntity, string>];
    if (!column) {
      throw new Error(`Unsupported column "${key}" for ${this.mapping.tableName}.`);
    }

    return column;
  }

  private createdAtColumn(): string | undefined {
    return this.mapping.createdAtKey
      ? this.mapping.columns[this.mapping.createdAtKey]
      : undefined;
  }
}

export function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === '23505'
  );
}

export function toDate(value: unknown): Date {
  return value instanceof Date ? value : new Date(String(value));
}

export function toJsonb(value: unknown): string {
  return JSON.stringify(value ?? null);
}

export function fromJsonb<TValue>(value: TValue | string): TValue {
  return typeof value === 'string' ? (JSON.parse(value) as TValue) : value;
}

function omitColumns<TRow extends object>(
  row: TRow,
  columns: Array<string | undefined>,
): Partial<TRow> {
  const blocked = new Set(columns.filter(Boolean));
  return Object.fromEntries(
    Object.entries(row).filter(([column]) => !blocked.has(column)),
  ) as Partial<TRow>;
}

function isNil(value: unknown): value is null | undefined {
  return value === null || value === undefined;
}
