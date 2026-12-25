import { decodeNative, encodeNative } from '../native_proto.js';
import { mathOptProtoType as mathOptRpcType } from './result_proto.js';
import type { math_opt_SolveRequest } from '../generated/mathopt_result_types.js';
export { mathOptRpcType };

const opaqueType = (name: string) => mathOptRpcType('opaque.' + name);

export function encodeMathOptRpc(name: string, input: object, opaque = false): Uint8Array {
  const type = opaque ? opaqueType(name) : mathOptRpcType(name);
  return encodeNative(type, input);
}

// Admission only needs parameters; decoding the model here would duplicate
// large model allocations before native execution.
export function decodeMathOptRequestParameters(bytes: Uint8Array): Pick<math_opt_SolveRequest, 'solverType' | 'parameters'> {
  const request = decodeNative<{ solverType?: number; parameters?: Uint8Array }>(opaqueType('SolveRequest'), bytes, Number, false);
  const type = mathOptRpcType('SolveParametersProto');
  return { solverType: request.solverType,
    parameters: request.parameters?.length ? decodeNative(type, request.parameters, Number, false) : undefined };
}

export function decodeMathOptResponse(bytes: Uint8Array, label: string): { resultBytes?: Uint8Array; messages: string[] } {
  const response = decodeNative<{
    result?: Uint8Array; status?: Uint8Array; messages?: string[];
  }>(opaqueType('SolveResponse'), bytes, Number, false);
  if (response.status !== undefined && Object.prototype.hasOwnProperty.call(response, 'status')) {
    const type = opaqueType('StatusProto');
    const status = decodeNative<{ message?: string }>(type, response.status, Number, false);
    throw new Error(status.message ?? `${label} failed.`);
  }
  return { resultBytes: Object.prototype.hasOwnProperty.call(response, 'result') ? response.result : undefined, messages: response.messages ?? [] };
}

export function mathOptDuration(seconds: number | undefined): { seconds: bigint; nanos?: number } | undefined {
  if (seconds === undefined) return undefined;
  let wholeSeconds = Math.trunc(seconds);
  let nanos = Math.round((seconds - wholeSeconds) * 1_000_000_000);
  if (Math.abs(nanos) === 1_000_000_000) { wholeSeconds += Math.sign(nanos); nanos = 0; }
  if (!Number.isSafeInteger(wholeSeconds)) throw new RangeError('MathOpt duration seconds must be a safe integer.');
  return { seconds: BigInt(wholeSeconds), nanos: nanos || undefined };
}
