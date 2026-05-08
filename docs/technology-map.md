# Technology Map

This file maps core backend and platform capabilities to concrete repository artefacts.

| Technology / capability | Repository coverage |
| --- | --- |
| Node.js, TypeScript, NestJS | `apps/*`, `libs/common`, root TypeScript build |
| REST APIs | `apps/api-gateway/src/**/*`, Swagger at `/docs` |
| SOAP services / integrations | `apps/integration-service/src/soap-erp.client.ts` |
| PostgreSQL | Dedicated Postgres service per worker in `docker-compose.yml` |
| Citus | `postgres-catalog` uses `citusdata/citus`, init SQL in `infra/postgres/catalog-init.sql` |
| TimescaleDB | `postgres-notifications` uses TimescaleDB, init SQL in `infra/postgres/notifications-init.sql` |
| Patroni | Reference config in `infra/patroni/patroni.yml` |
| Swagger / OpenAPI | `@nestjs/swagger` setup in `apps/api-gateway/src/main.ts` |
| Postman | `postman/windsurfing-platform.postman_collection.json` |
| GitHub / GitLab workflows | GitHub Actions in `.github/workflows/ci.yml`; GitLab-compatible flow can reuse Docker/Helm artefacts |
| GitHub Actions / Jenkins | `.github/workflows/ci.yml`, `Jenkinsfile` |
| SonarQube, ESLint, Prettier | `sonar-project.properties`, `eslint.config.js`, `.prettierrc` |
| AWS EC2 / EKS / Fargate | Terraform EKS managed node group and Fargate profile in `infra/terraform/aws/main.tf` |
| AWS Lambda | Event replay reference in `infra/lambda/event-replay/handler.mjs` |
| AWS S3 | Commerce event export in `apps/integration-service/src/order-export.service.ts` and Terraform bucket |
| AWS RDS | One RDS PostgreSQL instance per domain in `infra/terraform/aws/main.tf` |
| AWS CloudWatch | Per-service log groups in `infra/terraform/aws/main.tf` |
| AWS API Gateway | HTTP API Gateway resource in `infra/terraform/aws/main.tf` |
| Docker | `Dockerfile`, `docker-compose.yml` |
| Kubernetes / Helm | `deploy/helm/windsurf-platform` |
| Splunk | Compose profile and notes in `observability/splunk/README.md` |
| Prometheus / Grafana | `observability/prometheus`, `observability/grafana` |
| Spinnaker / ArgoCD | `deploy/spinnaker/pipeline.json`, `deploy/argocd/windsurf-platform-application.yaml` |
| Terraform / AWS CDK | `infra/terraform/aws`, `infra/aws-cdk` |
| CI/CD quality gates | CI runs install, lint, typecheck, build, Docker build |

The locally runnable backend focuses on the core domain and microservice requirements. Cloud services
are represented as deployable IaC/reference artefacts because real EKS/RDS/API Gateway provisioning
requires an AWS account, networking inputs, and secrets.
