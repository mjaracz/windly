import { Module } from '@nestjs/common';
import { AmqpEventBusService } from '../amqp/amqp-event-bus.service';
import { EventStoreService } from './event-store.service';

@Module({
  providers: [AmqpEventBusService, EventStoreService],
  exports: [AmqpEventBusService, EventStoreService],
})
export class EventSourcingModule {}
