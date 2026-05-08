import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { createTypeOrmOptions } from '@windsurf/common/config/typeorm-options';
import { EventSourcingModule } from '@windsurf/common/events/event-sourcing.module';
import { CatalogController } from './catalog.controller';
import { CatalogItemEntity } from './catalog-item.entity';
import { CatalogService } from './catalog.service';

@Module({
  imports: [
    TypeOrmModule.forRoot(createTypeOrmOptions('catalog', [CatalogItemEntity])),
    TypeOrmModule.forFeature([CatalogItemEntity]),
    EventSourcingModule,
  ],
  controllers: [CatalogController],
  providers: [CatalogService],
})
export class AppModule {}
