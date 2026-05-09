import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { KnexModule } from '@windly/common/database/knex.module';
import { EventSourcingModule } from '@windly/common/events/event-sourcing.module';
import {
  CATALOG_QUEUE,
  INVENTORY_QUEUE,
} from '@windly/common/messaging/patterns';
import { rmqClientOptions } from '@windly/common/messaging/client-options';
import { CommerceController } from './commerce.controller';
import { CommerceEventSubscriber } from './commerce-event.subscriber';
import { CommerceService } from './commerce.service';
import { CATALOG_CLIENT, INVENTORY_CLIENT } from './client-tokens';
import { purchaseOrdersTable } from './purchase-order.entity';
import { PurchaseOrdersRepository } from './purchase-orders.repository';
import { rentalAgreementsTable } from './rental-agreement.entity';
import { RentalAgreementsRepository } from './rental-agreements.repository';

@Module({
  imports: [
    KnexModule.forRoot('commerce', [purchaseOrdersTable, rentalAgreementsTable]),
    ClientsModule.register([
      { name: CATALOG_CLIENT, ...rmqClientOptions(CATALOG_QUEUE) },
      { name: INVENTORY_CLIENT, ...rmqClientOptions(INVENTORY_QUEUE) },
    ]),
    EventSourcingModule,
  ],
  controllers: [CommerceController],
  providers: [CommerceService, CommerceEventSubscriber, PurchaseOrdersRepository, RentalAgreementsRepository],
})
export class AppModule {}
