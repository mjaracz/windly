import { Column, CreateDateColumn, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

@Entity({ name: 'rental_agreements' })
export class RentalAgreementEntity {
  @PrimaryColumn()
  rentalId: string;

  @Column()
  customerEmail: string;

  @Column()
  productId: string;

  @Column()
  quantity: number;

  @Column({ type: 'date' })
  startsOn: Date;

  @Column({ type: 'date' })
  endsOn: Date;

  @Column()
  status: 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';

  @Column({ length: 3 })
  currency: string;

  @Column()
  rentalPricePerDayCents: number;

  @Column()
  totalAmountCents: number;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
