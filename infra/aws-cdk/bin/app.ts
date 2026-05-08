import { App } from 'aws-cdk-lib';
import { WindlyPlatformStack } from '../lib/windly-platform-stack';

const app = new App();

new WindlyPlatformStack(app, 'WindlyPlatformStack', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION ?? 'eu-central-1',
  },
});
