# Domain Events

All domain services append events to their own `event_store` table before publishing integration
events through RabbitMQ.

| Event | Producer | Main consumers |
| --- | --- | --- |
| `catalog.item.created` | Catalog | Inventory |
| `inventory.stock.adjusted` | Inventory | Notifications |
| `inventory.stock.reserved` | Inventory | Notifications |
| `commerce.order.placed` | Commerce | Notifications, Integration |
| `commerce.order.paid` | Commerce | Notifications |
| `commerce.order.cancelled` | Commerce | Notifications |
| `commerce.rental.created` | Commerce | Notifications, Integration |
| `payment.authorized` | Payments | Notifications |
| `payment.declined` | Payments | Notifications |

AMQP exchange:

- Name: `windsurf.events`
- Type: `topic`
- Durability: `durable`

RPC queues:

- `catalog.commands`
- `inventory.commands`
- `commerce.commands`
- `payment.commands`
