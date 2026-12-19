import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { CallbackVerifier } from './callback-verifier.js';

/**
 * The example from Paymob's documentation (HMAC Transaction Callback, last updated June 2026):
 * the concatenated string below is copied from that page. The page's HMAC secret is not
 * published as text, so we sign with our own test secret and check the string and the algorithm.
 */
const DOCUMENTED_STRING =
  '1000002024-06-13T11:33:44.592345EGPfalsefalse1920364654097558truefalsefalsefalsetruefalse217503754302852false2346MasterCardcardtrue';

const transaction = {
  amount_cents: 100000,
  created_at: '2024-06-13T11:33:44.592345',
  currency: 'EGP',
  error_occured: false,
  has_parent_transaction: false,
  id: 192036465,
  integration_id: 4097558,
  is_3d_secure: true,
  is_auth: false,
  is_capture: false,
  is_refunded: false,
  is_standalone_payment: true,
  is_voided: false,
  order: { id: 217503754 },
  owner: 302852,
  pending: false,
  source_data: { pan: '2346', sub_type: 'MasterCard', type: 'card' },
  success: true,
};

const SECRET = 'test-hmac-secret';
const sign = (text: string) => createHmac('sha512', SECRET).update(text, 'utf8').digest('hex');

describe('CallbackVerifier (Paymob transaction callback)', () => {
  const verifier = new CallbackVerifier();

  it('builds the exact string from Paymob\'s documented example (processed callback, POST)', () => {
    expect(verifier.concatenate({ obj: transaction }, 'post')).toBe(DOCUMENTED_STRING);
  });

  it('builds the same string from the response callback (GET query parameters)', () => {
    const query = {
      amount_cents: '100000',
      created_at: '2024-06-13T11:33:44.592345',
      currency: 'EGP',
      error_occured: 'false',
      has_parent_transaction: 'false',
      id: '192036465',
      integration_id: '4097558',
      is_3d_secure: 'true',
      is_auth: 'false',
      is_capture: 'false',
      is_refunded: 'false',
      is_standalone_payment: 'true',
      is_voided: 'false',
      order_id: '217503754',
      owner: '302852',
      pending: 'false',
      'source_data.pan': '2346',
      'source_data.sub_type': 'MasterCard',
      'source_data.type': 'card',
      success: 'true',
    };
    expect(verifier.concatenate(query, 'get')).toBe(DOCUMENTED_STRING);
  });

  it('accepts the correct signature, for both callback kinds', () => {
    const hmac = sign(DOCUMENTED_STRING);
    expect(verifier.verify({ obj: transaction }, hmac, SECRET, 'post')).toBe(true);
    expect(verifier.verify({ ...transaction, order_id: 217503754, source_data: undefined, 'source_data.pan': '2346', 'source_data.sub_type': 'MasterCard', 'source_data.type': 'card' }, hmac, SECRET, 'get')).toBe(true);
  });

  it('accepts an upper-case hex signature', () => {
    expect(verifier.verify({ obj: transaction }, sign(DOCUMENTED_STRING).toUpperCase(), SECRET)).toBe(true);
  });

  it('rejects a changed amount, a changed success flag, a wrong secret and a malformed hmac', () => {
    const hmac = sign(DOCUMENTED_STRING);
    expect(verifier.verify({ obj: { ...transaction, amount_cents: 1 } }, hmac, SECRET)).toBe(false);
    expect(verifier.verify({ obj: { ...transaction, success: false } }, hmac, SECRET)).toBe(false);
    expect(verifier.verify({ obj: transaction }, hmac, 'another-secret')).toBe(false);
    expect(verifier.verify({ obj: transaction }, 'abc', SECRET)).toBe(false);
    expect(verifier.verify({ obj: transaction }, hmac, '')).toBe(false);
  });

  it('signs a missing value as an empty string, as Paymob does', () => {
    const { pending: _pending, ...withoutPending } = transaction;
    expect(verifier.concatenate({ obj: withoutPending })).toBe(DOCUMENTED_STRING.replace('302852false2346', '3028522346'));
  });
});
