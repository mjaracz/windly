import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { TypeOrmModule } from '@nestjs/typeorm';
import { createTypeOrmOptions } from '@windsurf/common/config/typeorm-options';
import { EventSourcingModule } from '@windsurf/common/events/event-sourcing.module';
import {
  CATALOG_QUEUE,
  INVENTORY_QUEUE,
} from '@windsurf/common/messaging/patterns';
import { rmqClientOptions } from '@windsurf/common/messaging/client-options';
import { CommerceController } from './commerce.controller';
import { CommerceEventSubscriber } from './commerce-event.subscriber';
import { CommerceService } from './commerce.service';
import { CATALOG_CLIENT, INVENTORY_CLIENT } from './client-tokens';
import { PurchaseOrderEntity } from './purchase-order.entity';
import { RentalAgreementEntity } from './rental-agreement.entity';

@Module({
  imports: [
    TypeOrmModule.forRoot(createTypeOrmOptions('commerce', [PurchaseOrderEntity, RentalAgreementEntity])),
    TypeOrmModule.forFeature([PurchaseOrderEntity, RentalAgreementEntity]),
    ClientsModule.register([
      { name: CATALOG_CLIENT, ...rmqClientOptions(CATALOG_QUEUE) },
      { name: INVENTORY_CLIENT, ...rmqClientOptions(INVENTORY_QUEUE) },
    ]),
    EventSourcingModule,
  ],
  controllers: [CommerceController],
  providers: [CommerceService, CommerceEventSubscriber],
})
export class AppModule {}
