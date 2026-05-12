import { Inject, Injectable, Optional } from '@nestjs/common';
import { DomainEvent } from '@windly/common/events/domain-event';
import soap from 'soap';
import { SOAP_CLIENT_FACTORY } from './integration-tokens';

interface SoapPushResult {
  sent: boolean;
  reference: string;
}

interface SoapCommerceClient {
  SubmitCommerceEventAsync(input: Record<string, unknown>): Promise<unknown[]>;
}

export interface SoapClientFactory {
  createClient(wsdlUrl: string): Promise<SoapCommerceClient>;
}

@Injectable()
export class SoapErpClient {
  private readonly wsdlUrl = process.env.SOAP_ERP_WSDL_URL;

  constructor(
    @Optional()
    @Inject(SOAP_CLIENT_FACTORY)
    private readonly clientFactory: SoapClientFactory = {
      createClient: (wsdlUrl) =>
        soap.createClientAsync(wsdlUrl) as unknown as Promise<SoapCommerceClient>,
    },
  ) {}

  async pushCommerceEvent(event: DomainEvent): Promise<SoapPushResult> {
    if (!this.wsdlUrl) {
      return { sent: false, reference: 'SOAP_ERP_WSDL_URL not configured' };
    }

    const client = await this.clientFactory.createClient(this.wsdlUrl);
    const response = await client.SubmitCommerceEventAsync({
      eventId: event.eventId,
      eventType: event.type,
      aggregateId: event.aggregateId,
      occurredAt: event.occurredAt,
      payloadJson: JSON.stringify(event.payload),
    });

    return {
      sent: true,
      reference: JSON.stringify(response[0] ?? {}),
    };
  }
}
