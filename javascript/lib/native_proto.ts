import {
  create, createFileRegistry, fromBinary, isFieldSet, ScalarType, toBinary,
  type DescField, type DescMessage, type Message,
} from '@bufbuild/protobuf';
import { scalarZeroValue } from '@bufbuild/protobuf/reflect';
import { FileDescriptorSetSchema } from '@bufbuild/protobuf/wkt';
import { base64Decode } from '@bufbuild/protobuf/wire';

export function nativeSchema(data: string) {
  const registry = createFileRegistry(fromBinary(FileDescriptorSetSchema, base64Decode(data)));
  return (name: string): DescMessage => {
    const type = registry.getMessage(name);
    if (!type) throw new Error('Missing native protobuf message ' + name);
    return type;
  };
}

// Public proto objects predate the Buf representation. Keep their flat oneofs,
// enum spellings, and digit-bearing aliases separate from Buf's local names.
const fieldAliases = new WeakMap<DescMessage, Map<string, DescField>>();
function publicName(field: DescField): string {
  return field.name.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
}

function aliases(type: DescMessage) {
  let fields = fieldAliases.get(type);
  if (!fields) {
    fields = new Map<string, DescField>();
    for (const field of type.fields) {
      fields.set(field.name, field);
      fields.set(field.jsonName, field);
      fields.set(publicName(field), field);
    }
    fieldAliases.set(type, fields);
  }
  return fields;
}

function int64(value: unknown, unsigned: boolean): bigint {
  if (typeof value === 'object' && value !== null && 'low' in value && 'high' in value) {
    const { low, high } = value;
    for (const bits of [low, high]) {
      if (typeof bits !== 'number' || !Number.isInteger(bits) || bits < -2147483648 || bits > 4294967295) {
        throw new RangeError('Protobuf Long low/high values must fit 32-bit words.');
      }
    }
    const raw = BigInt((high as number) >>> 0) << 32n | BigInt((low as number) >>> 0);
    value = 'unsigned' in value && value.unsigned ? raw : BigInt.asIntN(64, raw);
  }
  if (typeof value === 'number' && !Number.isSafeInteger(value)) {
    throw new RangeError('int64 value must be a safe integer number; use bigint for larger integers.');
  }
  if (typeof value !== 'bigint' && typeof value !== 'number') throw new TypeError('int64 integer expected');
  const n = BigInt(value);
  if (n !== (unsigned ? BigInt.asUintN(64, n) : BigInt.asIntN(64, n))) {
    throw new RangeError(`BigInt value ${n} is outside the ${unsigned ? 'unsigned' : 'signed'} 64-bit integer range.`);
  }
  return n;
}

function scalar(field: DescField, value: unknown, path: string): unknown {
  if (field.enum) {
    if (typeof value === 'string') {
      const match = field.enum.values.find(v => v.name === value);
      if (!match) throw new TypeError(`Unknown ${field.enum.typeName} enum name: ${value}`);
      return match.number;
    }
    if (typeof value !== 'number' || !field.enum.value[value]) throw new TypeError(path + ': enum value expected');
    return value;
  }
  switch (field.scalar) {
    case ScalarType.UINT64: case ScalarType.FIXED64: return int64(value, true);
    case ScalarType.INT64: case ScalarType.SINT64: case ScalarType.SFIXED64: return int64(value, false);
    case ScalarType.UINT32: case ScalarType.FIXED32:
      if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 4294967295)
        throw new RangeError(path + ': uint32 value must be an integer in the unsigned 32-bit range.');
      break;
    case ScalarType.INT32: case ScalarType.SINT32: case ScalarType.SFIXED32:
      if (typeof value !== 'number' || !Number.isInteger(value) || value < -2147483648 || value > 2147483647)
        throw new RangeError(path + ': int32 value must be an integer in the signed 32-bit range.');
      break;
    case ScalarType.FLOAT: case ScalarType.DOUBLE:
      if (typeof value !== 'number') throw new TypeError(path + ': number expected');
      break;
    case ScalarType.BOOL:
      if (typeof value !== 'boolean') throw new TypeError(path + ': boolean expected');
      break;
    case ScalarType.STRING:
      if (typeof value !== 'string') throw new TypeError(path + ': string expected');
      break;
    case ScalarType.BYTES:
      if (typeof value === 'string') return base64Decode(value);
      if (Array.isArray(value)) return Uint8Array.from(value);
      if (!(value instanceof Uint8Array)) throw new TypeError(path + ': bytes expected');
  }
  return value;
}

type Fields = Record<string, unknown>;
export function normalizeProtobufInput(value: unknown, type: DescMessage, path = type.name): Fields {
  if (!value || typeof value !== 'object' || Array.isArray(value) || value instanceof Uint8Array) {
    throw new TypeError(path + ' must be a protobuf message object.');
  }
  const fields = aliases(type);
  const normalized: Fields = {};
  for (const [key, entry] of Object.entries(value)) {
    if (entry === undefined) continue;
    const field = fields.get(key);
    const location = path + '.' + key;
    if (!field) throw new TypeError('Unknown protobuf field ' + location + '.');
    if (Object.prototype.hasOwnProperty.call(normalized, field.localName)) throw new TypeError('Duplicate protobuf field ' + location + '.');
    if (entry === null && field.fieldKind === 'message') continue;
    const convert = (v: unknown, name: string) => field.message
      ? normalizeProtobufInput(v, field.message, name) : scalar(field, v, name);
    if (field.fieldKind === 'list') {
      if (!Array.isArray(entry)) throw new TypeError(location + ' must be an array.');
      normalized[field.localName] = entry.map((v, i) => convert(v, location + '[' + i + ']'));
    } else if (field.fieldKind === 'map') {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) throw new TypeError(location + ' must be a map.');
      normalized[field.localName] = Object.fromEntries(Object.entries(entry).map(([k, v]) => {
        if (field.mapKey !== ScalarType.STRING) {
          if (!/^-?(0|[1-9]\d*)$/.test(k)) throw new TypeError(location + ': integer map key expected');
          int64(BigInt(k), field.mapKey === ScalarType.UINT64);
        }
        return [k, convert(v, location + '[' + k + ']')];
      }));
    } else normalized[field.localName] = convert(entry, location);
  }
  return normalized;
}

function messageOf(type: DescMessage, input: Fields): Message {
  const message = create(type) as Message & Fields;
  for (const [name, raw] of Object.entries(input)) {
    const field = type.field[name];
    const nested = field.message;
    let value = raw;
    if (nested) {
      const convert = (v: Fields) => messageOf(nested, v);
      if (field.fieldKind === 'list') value = (raw as Fields[]).map(convert);
      else if (field.fieldKind === 'map') value = Object.fromEntries(
        Object.entries(raw as Record<string, Fields>).map(([k, v]) => [k, convert(v)]));
      else value = convert(raw as Fields);
    }
    if (field.oneof) {
      const group = field.oneof.localName;
      if ((message[group] as { case?: string }).case) throw new TypeError(field.oneof.name + ': multiple values');
      message[group] = { case: name, value };
    } else message[name] = value;
  }
  return message;
}

export function encodeNormalized(type: DescMessage, input: Fields) {
  return toBinary(type, messageOf(type, input));
}
export function encodeNative(type: DescMessage, input: unknown) {
  return encodeNormalized(type, normalizeProtobufInput(input, type));
}

// These public encoders returned Buffer in Node before the codec migration.
// Keep their byte views compatible without copying the underlying allocation.
export function asNodeBuffer(bytes: Uint8Array): Uint8Array {
  return typeof Buffer === 'undefined' ? bytes : Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}

export function decodeNative<T>(type: DescMessage, bytes: Uint8Array, enums: StringConstructor | NumberConstructor = String, defaults = true): T {
  return nativeObject(type, fromBinary(type, bytes), enums, defaults);
}

export function fieldValue(message: Message, field: DescField): unknown {
  const data = message as Message & Fields;
  if (!field.oneof) return data[field.localName];
  const selected = data[field.oneof.localName] as { case?: string; value?: unknown };
  return selected.case === field.localName ? selected.value : undefined;
}

export function nativeObject<T>(type: DescMessage, message: Message, enums: StringConstructor | NumberConstructor = String, defaults = true): T {
  const output: Fields = {};
  const data = message as Message & Fields;
  for (const field of type.fields) {
    const name = publicName(field);
    const convert = (v: unknown): unknown => {
      if (field.message) return nativeObject(field.message, v as Message, enums, defaults);
      if (field.enum && enums === String) return field.enum.value[v as number]?.name ?? v;
      return v;
    };
    const value = data[field.localName];
    if (field.fieldKind === 'list') output[name] = (value as unknown[]).map(convert);
    else if (field.fieldKind === 'map') output[name] = Object.fromEntries(
      Object.entries(value as Fields).map(([k, v]) => [k, convert(v)]));
    else if (isFieldSet(message, field)) {
      output[name] = convert(fieldValue(message, field));
    } else if (defaults && !field.oneof && !field.proto.proto3Optional) {
      output[name] = field.message ? null : convert(field.getDefaultValue() ??
        (field.enum ? field.enum.values[0].number : scalarZeroValue(field.scalar, false)));
    }
  }
  return output as T;
}

/** Remove absent message defaults while retaining scalar defaults and bytes. */
export function omitAbsentProtobufMessages<T>(value: T): T {
  if (value instanceof Uint8Array) return value;
  if (Array.isArray(value)) return value.map(omitAbsentProtobufMessages) as T;
  if (value && typeof value === 'object') return Object.fromEntries(
    Object.entries(value).filter(([, entry]) => entry !== null)
      .map(([key, entry]) => [key, omitAbsentProtobufMessages(entry)])) as T;
  return value;
}
