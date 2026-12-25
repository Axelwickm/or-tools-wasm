import { type DescMessage } from '@bufbuild/protobuf';
import { encodeNormalized, nativeSchema, normalizeProtobufInput } from '../native_proto.js';
import { descriptorSet } from '../generated/routing_descriptors.js';
import type { RoutingSearchParameters, RoutingModelParameters } from '../generated/routing_parameters.js';

const lookup = nativeSchema(descriptorSet);
const parametersType = lookup('operations_research.RoutingSearchParameters');
const modelParametersType = lookup('operations_research.RoutingModelParameters');

export type EncodedRoutingSearchParameters = { proto: Uint8Array; fields: string[] };

/** Encodes a sparse override and its supplied fields; native code applies it to solver defaults. */
export function encodeRoutingSearchParameters(parameters: RoutingSearchParameters): EncodedRoutingSearchParameters & { numWorkers: number } {
  const captured = normalizeProtobufInput(parameters, parametersType) as RoutingSearchParameters;
  if (captured.satParameters?.numSearchWorkers) throw new TypeError('Routing CP-SAT numSearchWorkers is not supported; use numWorkers.');
  if (captured.satParameters?.numWorkers !== undefined && captured.satParameters.numWorkers < 0) throw new TypeError('Routing CP-SAT numWorkers must be nonnegative.');
  return { ...encodeRoutingParameters(captured, parametersType), numWorkers: captured.satParameters?.numWorkers ?? 1 };
}

export function encodeRoutingModelParameters(parameters: RoutingModelParameters): EncodedRoutingSearchParameters {
  return encodeRoutingParameters(normalizeProtobufInput(parameters, modelParametersType), modelParametersType);
}

function encodeRoutingParameters(normalized: Record<string, unknown>, parametersType: DescMessage): EncodedRoutingSearchParameters {
  const fields: string[] = [];
  function collectFields(value: Record<string, unknown>, type: DescMessage, prefix: string): void {
    for (const [key, entry] of Object.entries(value)) {
      const field = type.field[key];
      // Native descriptors use protobuf JSON names, including camelCase digit segments.
      const name = prefix + field.jsonName;
      if (field.fieldKind === 'message') {
        const nested = entry as Record<string, unknown>;
        if (Object.keys(nested).length === 0) fields.push(name);
        else collectFields(nested, field.message, `${name}.`);
      } else fields.push(name);
    }
  }
  collectFields(normalized, parametersType, '');
  return { proto: encodeNormalized(parametersType, normalized), fields };
}

/** Encode validation input without rejecting solver parameter values in JavaScript. */
export function encodeRoutingSearchParametersForValidation(parameters: RoutingSearchParameters): EncodedRoutingSearchParameters {
  return encodeRoutingParameters(normalizeProtobufInput(parameters, parametersType), parametersType);
}
