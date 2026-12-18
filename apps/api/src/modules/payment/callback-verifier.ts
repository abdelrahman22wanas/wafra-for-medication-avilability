import { createHmac, timingSafeEqual } from 'node:crypto';

export interface PaymobTransaction {
  amount_cents?: number | string;
  created_at?: string;
  currency?: string;
  error_occured?: boolean | string;
  has_parent_transaction?: boolean | string;
  id?: number | string;
  integration_id?: number | string;
  is_3d_secure?: boolean | string;
  is_auth?: boolean | string;
  is_capture?: boolean | string;
  is_refunded?: boolean | string;
  is_standalone_payment?: boolean | string;
  is_voided?: boolean | string;
  order?: { id?: number | string } | number | string;
  owner?: number | string;
  parent_transaction?: number | string | null;
  success?: boolean | string;
  [key: string]: unknown;
}

/** Verifies Paymob's transaction callback HMAC using its documented field order. */
export class CallbackVerifier {
  verify(transaction: PaymobTransaction, receivedHmac: string, secret: string): boolean {
    if (!secret || !receivedHmac || !/^[a-f\d]{128}$/i.test(receivedHmac)) return false;
    const canonical = PAYMOB_HMAC_FIELDS.map((field) => {
      const value = field === 'order.id' ? orderId(transaction.order) : transaction[field];
      return normalize(value);
    }).join('');
    const expected = createHmac('sha512', secret).update(canonical, 'utf8').digest();
    const received = Buffer.from(receivedHmac, 'hex');
    return received.length === expected.length && timingSafeEqual(received, expected);
  }
}

const PAYMOB_HMAC_FIELDS = [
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
  'order.id',
  'owner',
  'parent_transaction',
] as const;

function orderId(order: PaymobTransaction['order']): unknown {
  if (typeof order === 'object' && order !== null) return order.id;
  return order;
}

function normalize(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  return String(value);
}
