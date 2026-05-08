import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AmqpEventBusService } from '../amqp/amqp-event-bus.service';
import { EventStoreService } from './event-store.service';
import { StoredEventEntity } from './stored-event.entity';

@Module({
  imports: [TypeOrmModule.forFeature([StoredEventEntity])],
  providers: [AmqpEventBusService, EventStoreService],
  exports: [AmqpEventBusService, EventStoreService],
})
export class EventSourcingModule {}
