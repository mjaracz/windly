import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { Inject, Injectable, Optional } from '@nestjs/common';
import { DomainEvent } from '@windly/common/events/domain-event';
import { S3_EXPORT_CLIENT } from './integration-tokens';

interface ExportResult {
  sent: boolean;
  reference: string;
}

export interface S3ExportClient {
  send(command: PutObjectCommand): Promise<unknown>;
}

@Injectable()
export class OrderExportService {
  private readonly bucket = process.env.AWS_EXPORT_BUCKET;

  constructor(
    @Optional()
    @Inject(S3_EXPORT_CLIENT)
    private readonly s3: S3ExportClient = new S3Client({
      region: process.env.AWS_REGION ?? 'eu-central-1',
    }),
  ) {}

  async writeCommerceExport(event: DomainEvent): Promise<ExportResult> {
    if (!this.bucket) {
      return { sent: false, reference: 'AWS_EXPORT_BUCKET not configured' };
    }

    const key = `commerce-events/${event.type}/${event.eventId}.json`;
    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: JSON.stringify(event, null, 2),
        ContentType: 'application/json',
      }),
    );

    return { sent: true, reference: `s3://${this.bucket}/${key}` };
  }
}
