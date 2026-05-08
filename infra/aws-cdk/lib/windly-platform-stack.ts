import { RemovalPolicy, Stack, StackProps } from 'aws-cdk-lib';
import { Repository } from 'aws-cdk-lib/aws-ecr';
import { LogGroup, RetentionDays } from 'aws-cdk-lib/aws-logs';
import { Bucket, BucketEncryption } from 'aws-cdk-lib/aws-s3';
import { Construct } from 'constructs';

export class WindlyPlatformStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    new Repository(this, 'BackendRepository', {
      repositoryName: 'windly-platform/backend',
      imageScanOnPush: true,
    });

    new Bucket(this, 'CommerceExportsBucket', {
      encryption: BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      removalPolicy: RemovalPolicy.RETAIN,
    });

    for (const serviceName of [
      'api-gateway',
      'catalog',
      'inventory',
      'commerce',
      'payments',
      'notifications',
      'integrations',
    ]) {
      new LogGroup(this, `${serviceName}LogGroup`, {
        logGroupName: `/aws/eks/windly-platform/${serviceName}`,
        retention: RetentionDays.ONE_MONTH,
      });
    }
  }
}
