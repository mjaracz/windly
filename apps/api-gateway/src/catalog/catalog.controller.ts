import { Body, Controller, Get, Inject, Param, Post } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CATALOG_PATTERNS } from '@windsurf/common/messaging/patterns';
import { sendRpc } from '@windsurf/common/messaging/send-rpc';
import { unwrapRpc } from '@windsurf/common/messaging/unwrap-rpc';
import { CATALOG_CLIENT } from '../client-tokens';
import { CreateCatalogItemDto } from './dto/create-catalog-item.dto';

@ApiTags('catalog')
@Controller('catalog/items')
export class CatalogController {
  constructor(@Inject(CATALOG_CLIENT) private readonly catalogClient: ClientProxy) {}

  @Post()
  @ApiCreatedResponse({ description: 'Creates a windsurfing equipment catalog item.' })
  async create(@Body() dto: CreateCatalogItemDto): Promise<unknown> {
    return unwrapRpc(
      await sendRpc(this.catalogClient, CATALOG_PATTERNS.CREATE_ITEM, { payload: dto }),
    );
  }

  @Get()
  @ApiOkResponse({ description: 'Lists sellable and rentable catalog items.' })
  async list(): Promise<unknown> {
    return unwrapRpc(await sendRpc(this.catalogClient, CATALOG_PATTERNS.LIST_ITEMS, {}));
  }

  @Get(':productId')
  @ApiOkResponse({ description: 'Returns a single catalog item by product ID.' })
  async get(@Param('productId') productId: string): Promise<unknown> {
    return unwrapRpc(
      await sendRpc(this.catalogClient, CATALOG_PATTERNS.GET_ITEM, { payload: { productId } }),
    );
  }
}
