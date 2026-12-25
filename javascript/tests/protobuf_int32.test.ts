import assert from 'node:assert/strict';
import { test } from 'node:test';
import { descriptorSet } from '../lib/generated/cp_sat_descriptors.ts';
import { nativeSchema, decodeNative, encodeNative } from '../lib/native_proto.ts';

const modelType = nativeSchema(descriptorSet)('operations_research.sat.CpModelProto');

test('CP-SAT serialization rejects overflowing and fractional int32 references', () => {
  for (const value of [2 ** 32, 2 ** 31, -(2 ** 31) - 1, 0.5, NaN, Infinity, -Infinity]) {
    for (const model of [
      { constraints: [{ boolOr: { literals: [0, value] } }] },
      { constraints: [{ linear: { vars: [0, value], coeffs: [1, 1], domain: [0, 1] } }] },
      { constraints: [{ enforcementLiteral: [value], boolOr: { literals: [0] } }] },
    ]) {
      assert.throws(() => encodeNative(modelType, model), {
        name: 'RangeError', message: /int32.*signed 32-bit range/,
      });
    }
  }
});

test('CP-SAT serialization preserves negative references and int32 wire boundaries', () => {
  const literals = [0, -1, -2, -2147483648, 2147483647];
  const bytes = encodeNative(modelType, { constraints: [{ boolOr: { literals } }] });
  const decoded = decodeNative<{ constraints: { boolOr: { literals: number[] } }[] }>(modelType, bytes);
  assert.deepEqual(decoded.constraints[0].boolOr.literals, literals);
});
