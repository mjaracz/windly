import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { RpcResult } from './rpc';

export function unwrapRpc<TPayload>(result: RpcResult<TPayload>): TPayload {
  if (result.ok && result.data !== undefined) {
    return result.data;
  }

  const code = result.error?.code ?? 'RPC_ERROR';
  const message = result.error?.message ?? 'Worker returned an empty response';

  if (code === 'NOT_FOUND') {
    throw new NotFoundException(message);
  }

  throw new BadRequestException(message);
}
