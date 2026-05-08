import { Column, CreateDateColumn, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

export interface PurchaseOrderLine {
  productId: string;
  name: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
}

@Entity({ name: 'purchase_orders' })
export class PurchaseOrderEntity {
  @PrimaryColumn()
  orderId: string;

  @Column()
  customerEmail: string;

  @Column()
  status: 'PENDING_PAYMENT' | 'PAID' | 'CANCELLED';

  @Column({ length: 3 })
  currency: string;

  @Column()
  totalAmountCents: number;

  @Column({ type: 'jsonb' })
  lines: PurchaseOrderLine[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
