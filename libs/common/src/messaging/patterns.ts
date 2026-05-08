export const CATALOG_QUEUE = 'catalog.commands';
export const INVENTORY_QUEUE = 'inventory.commands';
export const COMMERCE_QUEUE = 'commerce.commands';
export const PAYMENT_QUEUE = 'payment.commands';

export const CATALOG_PATTERNS = {
  CREATE_ITEM: 'catalog.create_item',
  GET_ITEM: 'catalog.get_item',
  LIST_ITEMS: 'catalog.list_items',
} as const;

export const INVENTORY_PATTERNS = {
  ADJUST_STOCK: 'inventory.adjust_stock',
  GET_STOCK: 'inventory.get_stock',
  RESERVE_STOCK: 'inventory.reserve_stock',
} as const;

export const COMMERCE_PATTERNS = {
  PLACE_ORDER: 'commerce.place_order',
  CREATE_RENTAL: 'commerce.create_rental',
  GET_ORDER: 'commerce.get_order',
} as const;

export const PAYMENT_PATTERNS = {
  AUTHORIZE: 'payment.authorize',
} as const;

export const DOMAIN_EVENTS = {
  CATALOG_ITEM_CREATED: 'catalog.item.created',
  INVENTORY_STOCK_ADJUSTED: 'inventory.stock.adjusted',
  INVENTORY_STOCK_RESERVED: 'inventory.stock.reserved',
  COMMERCE_ORDER_PLACED: 'commerce.order.placed',
  COMMERCE_ORDER_PAID: 'commerce.order.paid',
  COMMERCE_ORDER_CANCELLED: 'commerce.order.cancelled',
  COMMERCE_RENTAL_CREATED: 'commerce.rental.created',
  PAYMENT_AUTHORIZED: 'payment.authorized',
  PAYMENT_DECLINED: 'payment.declined',
  INTEGRATION_ERP_SYNCED: 'integration.erp.synced',
} as const;
