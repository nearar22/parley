import { createClient } from 'genlayer-js';
import { studionet } from 'genlayer-js/chains';

export const CONTRACT_ADDRESS = '0xf336e96aaE96305Ff77B9649bF37dE847De19A5f';
export const DEPLOY_TX = '0xd8b6e16dc879dd647cbc41b1bc87b5fab2181043150f5b192a8dc89839c28312';
export const EXPLORER = 'https://explorer-studio.genlayer.com';
export const FAUCET = 'https://studio.genlayer.com/';
export const RPC_URL = 'https://studio.genlayer.com/api';
export const NETWORK_NAME = 'Studionet';
export const CHAIN_ID = 61999;
export const CHAIN_ID_HEX = '0xF22F';

export const TURN_BUDGET = 6;
export const MAX_SCENARIO = 360;
export const MAX_DEMAND = 200;
export const MAX_MESSAGE = 400;
export const MAX_TITLE = 80;

export const addressUrl = (addr) => `${EXPLORER}/address/${addr}`;
export const txUrl = (hash) => `${EXPLORER}/tx/${hash}`;

// While a standoff is live the contract only exposes a COARSE pressure label,
// never the numeric tension. The bloom intensity is derived from that label,
// not from any invented number. Each band carries the single crisis accent at
// a different luminance, so the screen reads hotter as pressure rises.
export const PRESSURE = {
  calm: { key: 'calm', label: 'Calm', intensity: 0.18, order: 0, note: 'tension settled near the calm bound' },
  easing: { key: 'easing', label: 'Easing', intensity: 0.42, order: 1, note: 'the counterpart is giving ground' },
  elevated: { key: 'elevated', label: 'Elevated', intensity: 0.7, order: 2, note: 'the standoff holds under strain' },
  critical: { key: 'critical', label: 'Critical', intensity: 1, order: 3, note: 'one wrong move from breakdown' },
};

export const pressureOf = (p) => PRESSURE[String(p)] || PRESSURE.elevated;

// The categorical de-escalation read each turn carries.
export const READS = {
  deescalates: { key: 'deescalates', label: 'De-escalates', note: 'the message lowered tension' },
  holds: { key: 'holds', label: 'Holds', note: 'little changed' },
  escalates: { key: 'escalates', label: 'Escalates', note: 'tension rose' },
};

export const readOf = (r) => READS[String(r)] || READS.holds;

export const OUTCOME = {
  resolved: { key: 'resolved', label: 'Resolved', note: 'tension cooled to the calm bound' },
  breakdown: { key: 'breakdown', label: 'Breakdown', note: 'tension broke past the line or the budget ran out' },
};

export const outcomeOf = (o) => OUTCOME[String(o)] || null;

export const readClient = createClient({ chain: studionet });
export const makeWalletClient = (account) => createClient({
  chain: studionet,
  account,
  provider: typeof window !== 'undefined' ? window.ethereum : undefined,
});

// Reads can hit transient RPC errors; retry with exponential backoff.
export async function withRpcRetry(fn, tries = 5) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      return await fn();
    } catch (e) {
      last = e;
      if (/requests per day|daily.*limit/i.test(String(e))) throw e;
      if (!/rate limit|429|timeout|network|fetch|ECONN|503|502|gateway|backpressure|not currently accepting|execution slots/i.test(String(e))) throw e;
      await new Promise((r) => setTimeout(r, 2000 * 2 ** i));
    }
  }
  throw last;
}

// ----- value coercion (the SDK can return Map / bigint shapes) -------------

function asNumber(v) {
  if (typeof v === 'bigint') return Number(v);
  if (typeof v === 'number') return v;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}
function asString(v) {
  return v === undefined || v === null ? '' : String(v);
}
function pick(obj, key) {
  if (obj instanceof Map) return obj.get(key);
  if (obj && typeof obj === 'object') return obj[key];
  return undefined;
}
function asArray(v) {
  if (Array.isArray(v)) return v;
  if (v instanceof Map) return Array.from(v.values());
  return [];
}

// ----- normalizers ---------------------------------------------------------

export function normTurn(raw) {
  return {
    turn: asNumber(pick(raw, 'turn')),
    message: asString(pick(raw, 'message')),
    reply: asString(pick(raw, 'reply')),
    read: asString(pick(raw, 'read')) || 'holds',
    stance: asString(pick(raw, 'stance')) || 'refusal',
    magnitude: asNumber(pick(raw, 'magnitude')),
    delta: asNumber(pick(raw, 'delta')),
  };
}

export function normStandoff(raw) {
  const finalTension = asNumber(pick(raw, 'finalTension'));
  return {
    id: asString(pick(raw, 'id')),
    title: asString(pick(raw, 'title')),
    scenario: asString(pick(raw, 'scenario')),
    demand: asString(pick(raw, 'demand')),
    status: asString(pick(raw, 'status')) || 'active',
    turnsUsed: asNumber(pick(raw, 'turnsUsed')),
    turnBudget: asNumber(pick(raw, 'turnBudget')) || TURN_BUDGET,
    pressure: asString(pick(raw, 'pressure')) || 'elevated',
    outcome: asString(pick(raw, 'outcome')),
    finalTension,
    opener: asString(pick(raw, 'opener')),
    seq: asNumber(pick(raw, 'seq')),
    turns: asArray(pick(raw, 'turns')).map(normTurn),
  };
}

// ----- view reads -----------------------------------------------------------

async function readView(functionName, args = []) {
  return withRpcRetry(() => readClient.readContract({ address: CONTRACT_ADDRESS, functionName, args }));
}

export async function fetchStats() {
  const raw = await readView('get_stats');
  return {
    standoffs: asNumber(pick(raw, 'standoffs')),
    messages: asNumber(pick(raw, 'messages')),
    resolved: asNumber(pick(raw, 'resolved')),
    breakdowns: asNumber(pick(raw, 'breakdowns')),
  };
}

// Walk the paged view (PAGE = 20, newest first) until a short page returns.
export async function fetchAllStandoffs() {
  const out = [];
  let start = 0;
  for (let guard = 0; guard < 200; guard++) {
    const page = asArray(await readView('get_standoffs', [start])).map(normStandoff);
    out.push(...page);
    if (page.length < 20) break;
    start += page.length;
  }
  return out;
}

export async function fetchStandoff(id) {
  return normStandoff(await readView('get_standoff', [id]));
}
