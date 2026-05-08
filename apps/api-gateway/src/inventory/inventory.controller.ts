import { Body, Controller, Get, Inject, Param, Post } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { INVENTORY_PATTERNS } from '@windsurf/common/messaging/patterns';
import { sendRpc } from '@windsurf/common/messaging/send-rpc';
import { unwrapRpc } from '@windsurf/common/messaging/unwrap-rpc';
import { INVENTORY_CLIENT } from '../client-tokens';
import { AdjustStockDto } from './dto/adjust-stock.dto';

@ApiTags('inventory')
@Controller('inventory')
export class InventoryController {
  constructor(@Inject(INVENTORY_CLIENT) private readonly inventoryClient: ClientProxy) {}

  @Post('stock')
  @ApiOkResponse({ description: 'Adjusts stock for a product ID through the inventory worker.' })
  async adjust(@Body() dto: AdjustStockDto): Promise<unknown> {
    return unwrapRpc(
      await sendRpc(this.inventoryClient, INVENTORY_PATTERNS.ADJUST_STOCK, { payload: dto }),
    );
  }

  @Get('stock/:productId')
  @ApiOkResponse({ description: 'Returns current stock projection for a product ID.' })
  async get(@Param('productId') productId: string): Promise<unknown> {
    return unwrapRpc(
      await sendRpc(this.inventoryClient, INVENTORY_PATTERNS.GET_STOCK, { payload: { productId } }),
    );
  }
}
