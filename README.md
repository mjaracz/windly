# Windly

The domain is buying and renting windsurfing equipment. The backend is intentionally split into
domain-oriented NestJS microservices:

- `api-gateway` exposes REST and Swagger only.
- `catalog-service` owns windsurfing equipment catalog data.
- `inventory-service` owns stock and reservations.
- `commerce-service` owns purchases and rentals.
- `payment-service` owns payment authorizations.
- `notification-service` reacts to events and stores notification work.
- `integration-service` reacts to commerce events and demonstrates SOAP ERP and AWS S3 exports.

Every worker has a dedicated PostgreSQL database instance in `docker-compose.yml`. Commands and
queries use RabbitMQ queues, while domain events are event-sourced locally and published through an
AMQP topic exchange.

## Local Run

```bash
corepack enable
pnpm install
pnpm test:e2e
pnpm build
docker compose up --build
```

API:

- Swagger/OpenAPI: http://localhost:3000/docs
- Health: http://localhost:3000/health
- Prometheus metrics: http://localhost:3000/metrics
- RabbitMQ Management: http://localhost:15672

Observability profile:

```bash
docker compose --profile observability up --build
```

Grafana runs at http://localhost:3001, Prometheus at http://localhost:9090, and Splunk at
http://localhost:8000.

## Example Flow

1. Create a rentable and purchasable board: `POST /catalog/items`.
2. Set board inventory: `POST /inventory/stock`.
3. Create a board rental: `POST /rentals`.
4. Place a purchase order: `POST /orders`.
5. Authorize payment for the purchase order: `POST /payments/authorizations`.
6. Check event-driven side effects in notification and integration databases.

The Postman collection includes a ready board rental request for `BOARD-FREERIDE-145` from
`2026-06-03` to `2026-06-10`. With a rental price of `17900` cents per day and quantity `1`,
the expected rental total is `125300` cents and the agreement status is `CONFIRMED`.

Postman collection: `postman/windsurfing-platform.postman_collection.json`.

## Architecture

```mermaid
flowchart LR
  api["API Gateway REST + Swagger"]
  rabbit["RabbitMQ AMQP"]
  events["AMQP topic exchange: windsurf.events"]

  catalog["Catalog worker + PostgreSQL/Citus"]
  inventory["Inventory worker + PostgreSQL"]
  commerce["Commerce worker + PostgreSQL"]
  payments["Payment worker + PostgreSQL"]
  notifications["Notification worker + PostgreSQL/TimescaleDB"]
  integrations["Integration worker + PostgreSQL"]

  api -->|"RPC commands/queries"| rabbit
  rabbit --> catalog
  rabbit --> inventory
  rabbit --> commerce
  rabbit --> payments

  catalog -->|"event store + publish"| events
  inventory -->|"event store + publish"| events
  commerce -->|"event store + publish"| events
  payments -->|"event store + publish"| events

  events --> inventory
  events --> notifications
  events --> integrations
```

## Production-Oriented Artefacts

- Docker and Docker Compose for local runtime.
- Helm chart for Kubernetes/EKS.
- Terraform AWS module for EKS, RDS, S3, ECR, CloudWatch, and API Gateway.
- AWS CDK reference stack and Lambda event replay example.
- GitHub Actions and Jenkins pipelines.
- SonarQube, ESLint, Prettier.
- ArgoCD and Spinnaker deployment examples.
- Prometheus, Grafana, and Splunk observability setup.

See `docs/technology-map.md` for the full technical capability map.
