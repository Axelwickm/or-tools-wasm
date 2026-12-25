import { fromBinary } from '@bufbuild/protobuf';
import { decodeNative, encodeNative, omitAbsentProtobufMessages } from '../native_proto.js';
import { mathOptProtoType } from './result_proto.js';
import { synchronousCallbackResult } from '../callback_validation.js';
import type { MathOptCallbackDataProto, MathOptCallbackRegistrationProto, MathOptCallbackResultProto } from '../generated/mathopt_callback_types.js';

export type MathOptCallbackData = MathOptCallbackDataProto;
export type MathOptCallbackRegistration = MathOptCallbackRegistrationProto;
export type MathOptCallbackResult = MathOptCallbackResultProto;
export type MathOptCallback = (data: MathOptCallbackData) => MathOptCallbackResult | Uint8Array | void;


function encode(name: string, input: object | Uint8Array): Uint8Array {
  if (input instanceof Uint8Array) return new Uint8Array(input);
  const type = mathOptProtoType(`operations_research.math_opt.${name}`);
  return encodeNative(type, input);
}
export const encodeMathOptCallbackRegistration = (input: MathOptCallbackRegistration | Uint8Array) => encode('CallbackRegistrationProto', input);
export const decodeMathOptCallbackData = (bytes: Uint8Array): MathOptCallbackData =>
  omitAbsentProtobufMessages(decodeNative<MathOptCallbackData>(mathOptProtoType('operations_research.math_opt.CallbackDataProto'), bytes, Number));
export const encodeMathOptCallbackResult = (input: MathOptCallbackResult | Uint8Array) => {
  if (input instanceof Uint8Array) fromBinary(mathOptProtoType('CallbackResultProto'), input);
  return encode('CallbackResultProto', input);
};

export function callbackHandler(callback: MathOptCallback): (payload: Uint8Array) => Uint8Array {
  return payload => {
    const result = synchronousCallbackResult(callback(decodeMathOptCallbackData(payload)), 'MathOpt callbacks must return synchronously.');
    return encodeMathOptCallbackResult(result ?? {});
  };
}
