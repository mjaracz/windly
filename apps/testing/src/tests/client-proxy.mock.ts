import type { ClientProxy } from '@nestjs/microservices';
import { of, type Observable } from 'rxjs';

type RpcResolver = (pattern: string, payload: unknown) => Observable<unknown>;

export class ClientProxyMock implements Pick<ClientProxy, 'send'> {
  readonly sent: Array<{ pattern: string; payload: unknown }> = [];
  private resolver: RpcResolver = () => of({ ok: true, data: undefined });

  setResolver(resolver: RpcResolver): void {
    this.resolver = resolver;
  }

  send<TResult = unknown, TInput = unknown>(pattern: unknown, payload: TInput): Observable<TResult> {
    const patternText = typeof pattern === 'string' ? pattern : JSON.stringify(pattern);
    this.sent.push({ pattern: patternText, payload });

    return this.resolver(patternText, payload) as Observable<TResult>;
  }
}
