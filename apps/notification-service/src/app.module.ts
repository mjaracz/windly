import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { createTypeOrmOptions } from '@windly/common/config/typeorm-options';
import { EventSourcingModule } from '@windly/common/events/event-sourcing.module';
import { NotificationLogEntity } from './notification-log.entity';
import { NotificationSubscriber } from './notification.subscriber';

@Module({
  imports: [
    TypeOrmModule.forRoot(createTypeOrmOptions('notifications', [NotificationLogEntity])),
    TypeOrmModule.forFeature([NotificationLogEntity]),
    EventSourcingModule,
  ],
  providers: [NotificationSubscriber],
})
export class AppModule {}
