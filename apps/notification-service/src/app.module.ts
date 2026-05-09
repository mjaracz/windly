import { Module } from '@nestjs/common';
import { KnexModule } from '@windly/common/database/knex.module';
import { EventSourcingModule } from '@windly/common/events/event-sourcing.module';
import { notificationLogTable } from './notification-log.entity';
import { NotificationLogRepository } from './notification-log.repository';
import { NotificationSubscriber } from './notification.subscriber';

@Module({
  imports: [
    KnexModule.forRoot('notifications', [notificationLogTable]),
    EventSourcingModule,
  ],
  providers: [NotificationSubscriber, NotificationLogRepository],
})
export class AppModule {}
