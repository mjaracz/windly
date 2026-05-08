import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ name: 'event_store' })
@Index(['aggregateType', 'aggregateId', 'version'], { unique: true })
@Index(['type', 'occurredAt'])
export class StoredEventEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  eventId: string;

  @Column()
  type: string;

  @Column()
  aggregateId: string;

  @Column()
  aggregateType: string;

  @Column()
  version: number;

  @Column({ type: 'jsonb' })
  payload: Record<string, unknown>;

  @Column({ type: 'jsonb', default: {} })
  metadata: Record<string, unknown>;

  @Column({ type: 'timestamptz' })
  occurredAt: Date;
}
