type Where<T extends object> = Partial<T>;
type SortDirection = 'ASC' | 'DESC';

export class RepositoryMock<T extends object> {
  private rows: T[] = [];
  private generatedId = 0;

  constructor(private readonly primaryKey?: keyof T) {}

  create(input: Partial<T>): T {
    return { ...input } as T;
  }

  async save(entity: T): Promise<T> {
    if (this.primaryKey && entity[this.primaryKey] === undefined) {
      Object.assign(entity, { [this.primaryKey]: `mock-${++this.generatedId}` });
    }

    const primaryKey = this.primaryKey;
    if (!primaryKey) {
      this.rows.push(entity);
      return entity;
    }

    const existingIndex = this.rows.findIndex(
      (row) => row[primaryKey] === entity[primaryKey],
    );

    if (existingIndex >= 0) {
      this.rows[existingIndex] = { ...this.rows[existingIndex], ...entity };
      return this.rows[existingIndex];
    }

    this.rows.push(entity);
    return entity;
  }

  async findOneBy(where: Where<T>): Promise<T | null> {
    return this.rows.find((row) => matchesWhere(row, where)) ?? null;
  }

  async findOne(options: {
    where: Where<T>;
    order?: Partial<Record<keyof T, SortDirection>>;
  }): Promise<T | null> {
    const found = this.rows.filter((row) => matchesWhere(row, options.where));

    return sortRows(found, options.order)[0] ?? null;
  }

  async find(options?: { order?: Partial<Record<keyof T, SortDirection>> }): Promise<T[]> {
    return sortRows([...this.rows], options?.order);
  }

  seed(...rows: T[]): void {
    this.rows = [...rows];
  }

  all(): T[] {
    return [...this.rows];
  }
}

function matchesWhere<T extends object>(row: T, where: Where<T>): boolean {
  return Object.entries(where).every(([key, value]) => row[key as keyof T] === value);
}

function sortRows<T extends object>(
  rows: T[],
  order?: Partial<Record<keyof T, SortDirection>>,
): T[] {
  if (!order) {
    return rows;
  }

  const entries = Object.entries(order) as Array<[keyof T, SortDirection]>;
  return rows.sort((left, right) => {
    for (const [key, direction] of entries) {
      const leftValue = left[key];
      const rightValue = right[key];
      if (leftValue === rightValue) {
        continue;
      }

      const comparison = String(leftValue).localeCompare(String(rightValue));
      return direction === 'ASC' ? comparison : -comparison;
    }

    return 0;
  });
}
