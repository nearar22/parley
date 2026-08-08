import test from 'node:test';
import assert from 'node:assert/strict';
import { assertNoTransactionFailure, statusName } from '../src/lib/tx.js';

test('maps GenLayer status codes', () => {
  assert.equal(statusName(5), 'ACCEPTED');
  assert.equal(statusName(6), 'UNDETERMINED');
  assert.equal(statusName('FINALIZED'), 'FINALIZED');
});

test('rejects failed or undetermined transactions', () => {
  assert.throws(() => assertNoTransactionFailure({ status: 'UNDETERMINED' }), /undetermined/i);
  assert.throws(() => assertNoTransactionFailure({
    status: 'FINALIZED',
    tx: { consensus_data: { leader_receipt: [{ execution_result: 'FAILURE' }] } },
  }), /execution failed/i);
});

test('allows accepted state verification when RPC omits execution result', () => {
  assert.doesNotThrow(() => assertNoTransactionFailure({ status: 'ACCEPTED', tx: {} }));
});
