terraform {
  required_version = ">= 1.8.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.80"
    }
  }
}

provider "aws" {
  region = var.aws_region
}

locals {
  service_names = [
    "catalog",
    "inventory",
    "commerce",
    "payments",
    "notifications",
    "integrations",
  ]
}

resource "aws_ecr_repository" "platform" {
  name                 = "${var.project_name}/backend"
  image_tag_mutability = "MUTABLE"

  image_scanning_configuration {
    scan_on_push = true
  }
}

resource "aws_cloudwatch_log_group" "services" {
  for_each          = toset(concat(["api-gateway"], local.service_names))
  name              = "/aws/eks/${var.project_name}/${each.key}"
  retention_in_days = 30
}

resource "aws_s3_bucket" "commerce_exports" {
  bucket = "${var.project_name}-${var.environment}-commerce-exports"
}

resource "aws_s3_bucket_server_side_encryption_configuration" "commerce_exports" {
  bucket = aws_s3_bucket.commerce_exports.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_db_subnet_group" "services" {
  name       = "${var.project_name}-${var.environment}-db"
  subnet_ids = var.db_subnet_ids
}

resource "aws_security_group" "rds" {
  name        = "${var.project_name}-${var.environment}-rds"
  description = "RDS access for windsurfing platform services"
  vpc_id      = var.vpc_id
}

resource "aws_security_group_rule" "rds_ingress" {
  type              = "ingress"
  from_port         = 5432
  to_port           = 5432
  protocol          = "tcp"
  security_group_id = aws_security_group.rds.id
  cidr_blocks       = var.private_cidr_blocks
}

resource "aws_db_instance" "service" {
  for_each               = toset(local.service_names)
  identifier             = "${var.project_name}-${var.environment}-${each.key}"
  engine                 = "postgres"
  engine_version         = "16.4"
  instance_class         = var.rds_instance_class
  allocated_storage      = 20
  max_allocated_storage  = 100
  db_name                = replace(each.key, "-", "_")
  username               = var.db_username
  password               = var.db_password
  db_subnet_group_name   = aws_db_subnet_group.services.name
  vpc_security_group_ids = [aws_security_group.rds.id]
  multi_az               = true
  storage_encrypted      = true
  skip_final_snapshot    = true
}

module "eks" {
  source  = "terraform-aws-modules/eks/aws"
  version = "~> 20.0"

  cluster_name                   = "${var.project_name}-${var.environment}"
  cluster_version                = "1.31"
  cluster_endpoint_public_access = true
  enable_irsa                    = true

  vpc_id     = var.vpc_id
  subnet_ids = var.private_subnet_ids

  eks_managed_node_groups = {
    platform = {
      min_size       = 2
      max_size       = 5
      desired_size   = 2
      instance_types = ["t3.large"]
    }
  }

  fargate_profiles = {
    workers = {
      selectors = [
        {
          namespace = "windsurf-platform"
          labels = {
            workload = "worker"
          }
        }
      ]
    }
  }
}

resource "aws_apigatewayv2_api" "http" {
  name          = "${var.project_name}-${var.environment}"
  protocol_type = "HTTP"
}

resource "aws_apigatewayv2_stage" "default" {
  api_id      = aws_apigatewayv2_api.http.id
  name        = "$default"
  auto_deploy = true
}
