import { Module } from '@nestjs/common';
import { KnexModule } from '@windly/common/database/knex.module';
import { EventSourcingModule } from '@windly/common/events/event-sourcing.module';
import { integrationDispatchesTable } from './integration-dispatch.entity';
import { IntegrationDispatchRepository } from './integration-dispatch.repository';
import { IntegrationSubscriber } from './integration.subscriber';
import { OrderExportService } from './order-export.service';
import { SoapErpClient } from './soap-erp.client';

@Module({
  imports: [
    KnexModule.forRoot('integrations', [integrationDispatchesTable]),
    EventSourcingModule,
  ],
  providers: [IntegrationSubscriber, IntegrationDispatchRepository, OrderExportService, SoapErpClient],
})
export class AppModule {}
