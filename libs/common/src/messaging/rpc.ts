export interface RpcEnvelope<TPayload> {
  correlationId?: string;
  payload: TPayload;
}

export interface RpcError {
  code: string;
  message: string;
}

export interface RpcResult<TPayload> {
  ok: boolean;
  data?: TPayload;
  error?: RpcError;
}

export function ok<TPayload>(data: TPayload): RpcResult<TPayload> {
  return { ok: true, data };
}

export function fail(code: string, message: string): RpcResult<never> {
  return { ok: false, error: { code, message } };
}
