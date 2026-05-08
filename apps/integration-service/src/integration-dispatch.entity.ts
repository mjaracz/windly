import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ name: 'integration_dispatches' })
export class IntegrationDispatchEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  eventId: string;

  @Column()
  eventType: string;

  @Column()
  target: 'SOAP_ERP' | 'S3_EXPORT';

  @Column()
  status: 'SENT' | 'SKIPPED' | 'FAILED';

  @Column({ default: '' })
  externalReference: string;

  @Column({ type: 'jsonb' })
  payload: Record<string, unknown>;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
