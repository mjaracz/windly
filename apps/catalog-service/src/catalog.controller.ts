import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { CATALOG_PATTERNS } from '@windsurf/common/messaging/patterns';
import { RpcEnvelope } from '@windsurf/common/messaging/rpc';
import { CatalogService, CreateCatalogItemCommand } from './catalog.service';

@Controller()
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @MessagePattern(CATALOG_PATTERNS.CREATE_ITEM)
  create(@Payload() envelope: RpcEnvelope<CreateCatalogItemCommand>) {
    return this.catalog.create(envelope.payload);
  }

  @MessagePattern(CATALOG_PATTERNS.GET_ITEM)
  get(@Payload() envelope: RpcEnvelope<{ productId: string }>) {
    return this.catalog.get(envelope.payload.productId);
  }

  @MessagePattern(CATALOG_PATTERNS.LIST_ITEMS)
  list() {
    return this.catalog.list();
  }
}
