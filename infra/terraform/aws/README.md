# AWS Terraform

This module is intentionally portfolio-oriented. It models the production target from the offer:

- EKS with managed nodes and a Fargate profile.
- One encrypted RDS PostgreSQL instance per domain service.
- ECR image repository.
- S3 bucket for commerce event exports.
- CloudWatch log groups per service.
- HTTP API Gateway placeholder for exposing the API Gateway through AWS edge services.

Run with a real VPC input file:

```bash
terraform init
terraform plan -var-file=dev.tfvars
```

Do not commit `*.tfvars` with real passwords.
