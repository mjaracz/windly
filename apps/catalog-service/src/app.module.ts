import { Module } from '@nestjs/common';
import { KnexModule } from '@windly/common/database/knex.module';
import { EventSourcingModule } from '@windly/common/events/event-sourcing.module';
import { CatalogController } from './catalog.controller';
import { catalogItemsTable } from './catalog-item.entity';
import { CatalogItemsRepository } from './catalog-items.repository';
import { CatalogService } from './catalog.service';

@Module({
  imports: [
    KnexModule.forRoot('catalog', [catalogItemsTable]),
    EventSourcingModule,
  ],
  controllers: [CatalogController],
  providers: [CatalogService, CatalogItemsRepository],
})
export class AppModule {}
