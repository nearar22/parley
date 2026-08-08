import test from 'node:test';
import assert from 'node:assert/strict';
import { normStandoff, normTurn } from '../src/lib/contract.js';

test('normalizes SDK Map and bigint standoff values', () => {
  const turn = new Map([
    ['turn', 1n], ['message', 'We can withdraw.'], ['reply', 'Then I will open the corridor.'],
    ['read', 'deescalates'], ['stance', 'concession'], ['magnitude', 30n], ['delta', -30n],
  ]);
  const raw = new Map([
    ['id', 'so-1'], ['title', 'Test'], ['status', 'active'], ['turnsUsed', 1n],
    ['turnBudget', 6n], ['pressure', 'easing'], ['opener', '0xabc'], ['turns', [turn]],
  ]);
  const value = normStandoff(raw);
  assert.equal(value.turnsUsed, 1);
  assert.equal(value.turns[0].delta, -30);
  assert.equal(value.turns[0].stance, 'concession');
});

test('normalizes a partial legacy turn safely', () => {
  assert.deepEqual(normTurn({ turn: 2, message: 'hello' }), {
    turn: 2,
    message: 'hello',
    reply: '',
    read: 'holds',
    stance: 'refusal',
    magnitude: 0,
    delta: 0,
  });
});
