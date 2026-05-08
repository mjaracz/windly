import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { Injectable } from '@nestjs/common';
import { DomainEvent } from '@windsurf/common/events/domain-event';

interface ExportResult {
  sent: boolean;
  reference: string;
}

@Injectable()
export class OrderExportService {
  private readonly bucket = process.env.AWS_EXPORT_BUCKET;
  private readonly s3 = new S3Client({
    region: process.env.AWS_REGION ?? 'eu-central-1',
  });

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
