import { Column, CreateDateColumn, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

@Entity({ name: 'inventory_stock' })
export class InventoryStockEntity {
  @PrimaryColumn({ name: 'sku' })
  productId: string;

  @Column({ default: 0 })
  availableUnits: number;

  @Column({ default: 0 })
  reservedUnits: number;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
