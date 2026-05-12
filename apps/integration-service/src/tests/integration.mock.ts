import type { PutObjectCommand } from '@aws-sdk/client-s3';
import { RepositoryMock } from '../../../testing/src/tests/repository.mock';
import type { IntegrationDispatchEntity } from '../integration-dispatch.entity';
import type { OrderExportService, S3ExportClient } from '../order-export.service';
import type { SoapClientFactory, SoapErpClient } from '../soap-erp.client';

export class IntegrationDispatchRepositoryMock extends RepositoryMock<IntegrationDispatchEntity> {
  constructor() {
    super('id');
  }
}

export class SoapErpClientMock implements Pick<SoapErpClient, 'pushCommerceEvent'> {
  readonly pushCommerceEvent = jest.fn();
}

export class OrderExportServiceMock implements Pick<OrderExportService, 'writeCommerceExport'> {
  readonly writeCommerceExport = jest.fn();
}

export class S3ExportClientMock implements S3ExportClient {
  readonly send = jest.fn<Promise<unknown>, [PutObjectCommand]>().mockResolvedValue({});
}

export class SoapClientFactoryMock implements SoapClientFactory {
  readonly submitCommerceEvent = jest
    .fn<Promise<unknown[]>, [Record<string, unknown>]>()
    .mockResolvedValue([{ accepted: true }]);

  readonly createClient = jest.fn(async () => ({
    SubmitCommerceEventAsync: this.submitCommerceEvent,
  }));
}
