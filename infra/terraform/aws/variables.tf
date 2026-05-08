variable "project_name" {
  type    = string
  default = "windly-platform"
}

variable "environment" {
  type    = string
  default = "dev"
}

variable "aws_region" {
  type    = string
  default = "eu-central-1"
}

variable "vpc_id" {
  type = string
}

variable "private_subnet_ids" {
  type = list(string)
}

variable "db_subnet_ids" {
  type = list(string)
}

variable "private_cidr_blocks" {
  type = list(string)
}

variable "rds_instance_class" {
  type    = string
  default = "db.t4g.micro"
}

variable "db_username" {
  type    = string
  default = "windly"
}

variable "db_password" {
  type      = string
  sensitive = true
}
