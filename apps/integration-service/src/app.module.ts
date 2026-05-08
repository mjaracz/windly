import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { createTypeOrmOptions } from '@windsurf/common/config/typeorm-options';
import { EventSourcingModule } from '@windsurf/common/events/event-sourcing.module';
import { IntegrationDispatchEntity } from './integration-dispatch.entity';
import { IntegrationSubscriber } from './integration.subscriber';
import { OrderExportService } from './order-export.service';
import { SoapErpClient } from './soap-erp.client';

@Module({
  imports: [
    TypeOrmModule.forRoot(createTypeOrmOptions('integrations', [IntegrationDispatchEntity])),
    TypeOrmModule.forFeature([IntegrationDispatchEntity]),
    EventSourcingModule,
  ],
  providers: [IntegrationSubscriber, OrderExportService, SoapErpClient],
})
export class AppModule {}
