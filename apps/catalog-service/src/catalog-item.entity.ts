import { Column, CreateDateColumn, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

@Entity({ name: 'catalog_items' })
export class CatalogItemEntity {
  @PrimaryColumn({ name: 'sku' })
  productId: string;

  @Column()
  name: string;

  @Column({ default: '' })
  description: string;

  @Column()
  category: string;

  @Column()
  purchasePriceCents: number;

  @Column()
  rentalPricePerDayCents: number;

  @Column({ length: 3 })
  currency: string;

  @Column()
  rentable: boolean;

  @Column()
  purchasable: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
