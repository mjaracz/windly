import {
  GatewayTimeoutException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { ClientProxy } from '@nestjs/microservices';
import {
  catchError,
  firstValueFrom,
  throwError,
  timeout,
  TimeoutError,
} from 'rxjs';
import type { RpcResult } from './rpc';

const DEFAULT_RPC_TIMEOUT_MS = 5_000;

export async function sendRpc<TPayload>(
  client: ClientProxy,
  pattern: string,
  payload: unknown,
): Promise<RpcResult<TPayload>> {
  return firstValueFrom(
    client.send<RpcResult<TPayload>>(pattern, payload).pipe(
      timeout(rpcTimeoutMs()),
      catchError((error: unknown) =>
        throwError(() => translateRpcError(pattern, error)),
      ),
    ),
  );
}

function translateRpcError(pattern: string, error: unknown): Error {
  if (error instanceof TimeoutError) {
    return new GatewayTimeoutException(
      `Timed out waiting for worker response to ${pattern}.`,
    );
  }

  return new ServiceUnavailableException(
    `Worker request failed for ${pattern}: ${errorMessage(error)}`,
  );
}

function rpcTimeoutMs(): number {
  const parsed = Number(process.env.RPC_TIMEOUT_MS);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : DEFAULT_RPC_TIMEOUT_MS;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
