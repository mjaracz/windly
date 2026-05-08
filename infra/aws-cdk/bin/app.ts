import { App } from 'aws-cdk-lib';
import { WindsurfPlatformStack } from '../lib/windsurf-platform-stack';

const app = new App();

new WindsurfPlatformStack(app, 'WindsurfPlatformStack', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION ?? 'eu-central-1',
  },
});
