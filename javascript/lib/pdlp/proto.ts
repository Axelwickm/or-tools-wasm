import { type DescMessage } from '@bufbuild/protobuf';
import { decodeNative, encodeNative, nativeSchema, omitAbsentProtobufMessages } from '../native_proto.js';
import { descriptorSet } from '../generated/pdlp_descriptors.js';
import type { pdlp_PrimalDualHybridGradientParams, pdlp_SolveLog, glop_GlopParameters } from '../generated/pdlp_types.js';

const lookup = nativeSchema(descriptorSet);
const parametersType = lookup('operations_research.pdlp.PrimalDualHybridGradientParams');
const solveLogType = lookup('operations_research.pdlp.SolveLog');

export function encodePdlpParameters(params: pdlp_PrimalDualHybridGradientParams): Uint8Array {
  return encodeParameters(params, parametersType);
}

export function encodeGlopParameters(params: glop_GlopParameters): Uint8Array {
  return encodeParameters(params, lookup('operations_research.glop.GlopParameters'));
}

function encodeParameters(params: object, parametersType: DescMessage): Uint8Array {
  return encodeNative(parametersType, params);
}

export function decodePdlpSolveLog(bytes: Uint8Array): pdlp_SolveLog {
  return decodeNativeProto<pdlp_SolveLog>(solveLogType, bytes);
}

function decodeNativeProto<T>(type: DescMessage, bytes: Uint8Array): T {
  const decoded = decodeNative<T>(type, bytes);
  return omitAbsentProtobufMessages(decoded);
}

export function decodePdlpIterationStats(bytes: Uint8Array) {
  return decodeNativeProto<import('../generated/pdlp_types.js').pdlp_IterationStats>(
    lookup('operations_research.pdlp.IterationStats'), bytes);
}
export function decodePdlpTerminationCriteria(bytes: Uint8Array) {
  return decodeNativeProto<import('../generated/pdlp_types.js').pdlp_TerminationCriteria>(
    lookup('operations_research.pdlp.TerminationCriteria'), bytes);
}
