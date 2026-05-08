# Event Replay Lambda

This is a small serverless reference for the AWS Lambda requirement. In a production setup it would
be subscribed to S3 object-created events from the commerce export bucket and republish events to
RabbitMQ or an AWS-native event bus after validation.
