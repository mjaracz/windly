output "ecr_repository_url" {
  value = aws_ecr_repository.platform.repository_url
}

output "eks_cluster_name" {
  value = module.eks.cluster_name
}

output "commerce_export_bucket" {
  value = aws_s3_bucket.commerce_exports.bucket
}

output "rds_endpoints" {
  value = {
    for name, instance in aws_db_instance.service : name => instance.address
  }
}

output "api_gateway_endpoint" {
  value = aws_apigatewayv2_api.http.api_endpoint
}
