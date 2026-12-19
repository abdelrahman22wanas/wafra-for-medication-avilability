import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Paymob signs 20 values, concatenated in this exact order, with HMAC-SHA512.
 * Source: https://developers.paymob.com/paymob-docs/developers/webhook-callbacks-and-hmac/hmac/hmac-transaction-callback
 *
 * Paymob sends the same transaction two ways and names two of the fields differently:
 *  - "processed" callback: POST with a JSON body { obj: { ... } }  -> the fields are inside `obj`; order.id
 *  - "response" callback:  GET with query parameters               -> flat fields; order_id
 */
const HMAC_FIELDS = [
  'amount_cents',
  'created_at',
  'currency',
  'error_occured',
  'has_parent_transaction',
  'id',
  'integration_id',
  'is_3d_secure',
  'is_auth',
  'is_capture',
  'is_refunded',
  'is_standalone_payment',
  'is_voided',
  { post: 'order.id', get: 'order_id' },
  'owner',
  'pending',
  'source_data.pan',
  'source_data.sub_type',
  'source_data.type',
  'success',
] as const;

/** `post` = the JSON body of the processed callback. `get` = the query parameters of the response callback. */
export type CallbackKind = 'post' | 'get';

export type CallbackData = Record<string, unknown>;

/** Verifies the `hmac` that Paymob sends with a transaction callback. */
export class CallbackVerifier {
  verify(data: CallbackData, receivedHmac: string, secret: string, kind: CallbackKind = 'post'): boolean {
    if (!secret || !/^[a-f\d]{128}$/i.test(receivedHmac)) return false;
    const expected = createHmac('sha512', secret).update(this.concatenate(data, kind), 'utf8').digest();
    const received = Buffer.from(receivedHmac, 'hex');
    return received.length === expected.length && timingSafeEqual(received, expected);
  }

  /** The string Paymob signs. Public so tests can compare it with Paymob's documented example. */
  concatenate(data: CallbackData, kind: CallbackKind = 'post'): string {
    const root = kind === 'post' ? data.obj : data;
    if (typeof root !== 'object' || root === null) return '';
    return HMAC_FIELDS.map((field) => {
      const path = typeof field === 'string' ? field : field[kind];
      return normalize(read(root as CallbackData, path));
    }).join('');
  }
}

/** Reads `a.b.c`: a literal key first (query strings are flat, e.g. "source_data.pan"), then nested objects. */
function read(data: CallbackData, path: string): unknown {
  if (path in data) return data[path];
  let current: unknown = data;
  for (const part of path.split('.')) {
    if (typeof current !== 'object' || current === null) return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

function normalize(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'bigint') return String(value);
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  return ''; // null, undefined, or an unexpected object: Paymob signs missing values as empty
}
