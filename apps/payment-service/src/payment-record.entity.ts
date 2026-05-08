import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

@Entity({ name: 'payment_records' })
export class PaymentRecordEntity {
  @PrimaryColumn()
  paymentId: string;

  @Column()
  orderId: string;

  @Column()
  amountCents: number;

  @Column({ length: 3 })
  currency: string;

  @Column()
  status: 'AUTHORIZED' | 'DECLINED';

  @Column()
  providerReference: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
