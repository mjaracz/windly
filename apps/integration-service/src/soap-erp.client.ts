import { Injectable } from '@nestjs/common';
import { DomainEvent } from '@windsurf/common/events/domain-event';
import soap from 'soap';

interface SoapPushResult {
  sent: boolean;
  reference: string;
}

@Injectable()
export class SoapErpClient {
  private readonly wsdlUrl = process.env.SOAP_ERP_WSDL_URL;

  async pushCommerceEvent(event: DomainEvent): Promise<SoapPushResult> {
    if (!this.wsdlUrl) {
      return { sent: false, reference: 'SOAP_ERP_WSDL_URL not configured' };
    }

    const client = await soap.createClientAsync(this.wsdlUrl);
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
