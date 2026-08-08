const STATUS_NAME = {
  '0': 'UNINITIALIZED', '1': 'PENDING', '2': 'PROPOSING', '3': 'COMMITTING',
  '4': 'REVEALING', '5': 'ACCEPTED', '6': 'UNDETERMINED', '7': 'FINALIZED',
  '8': 'CANCELED', '12': 'VALIDATORS_TIMEOUT', '13': 'LEADER_TIMEOUT', '14': 'ACTIVATED',
};

export const statusName = (s) => {
  if (s === undefined || s === null) return 'PENDING';
  return STATUS_NAME[String(s)] || String(s).toUpperCase();
};

const TERMINAL = new Set(['ACCEPTED', 'FINALIZED', 'UNDETERMINED', 'CANCELED']);
const EXEC_NUM_TO_NAME = { '0': 'NOT_VOTED', '1': 'FINISHED_WITH_RETURN', '2': 'FINISHED_WITH_ERROR' };
const FAILED_EXECUTION = new Set(['FINISHED_WITH_ERROR', 'FAILURE']);

function execName(v) {
  if (v === undefined || v === null || v === '') return '';
  return EXEC_NUM_TO_NAME[String(v)] || String(v).toUpperCase();
}

function collectExecResults(tx) {
  const out = [];
  if (!tx) return out;
  out.push(execName(tx.txExecutionResultName));
  out.push(execName(tx.tx_execution_result_name));
  out.push(execName(tx.txExecutionResult));
  const cd = tx.consensus_data || tx.consensusData;
  const receipts = cd && (cd.leader_receipt || cd.leaderReceipt);
  const list = Array.isArray(receipts) ? receipts : receipts ? [receipts] : [];
  for (const receipt of list) {
    if (receipt && typeof receipt === 'object') {
      out.push(execName(receipt.execution_result ?? receipt.executionResult));
    }
  }
  return out.filter(Boolean);
}

export function assertNoTransactionFailure(decision) {
  const status = statusName(decision?.status);
  if (status === 'TIMEOUT') throw new Error('Transaction confirmation timed out.');
  if (status === 'CANCELED') throw new Error('Transaction was canceled.');
  if (status === 'UNDETERMINED') throw new Error('Validator consensus was undetermined.');
  if (status !== 'ACCEPTED' && status !== 'FINALIZED') {
    throw new Error(`Transaction stopped in unexpected status ${status}.`);
  }
  const failed = collectExecResults(decision?.tx).find((name) => FAILED_EXECUTION.has(name));
  if (failed) throw new Error(`Contract execution failed with ${failed}.`);
  // Some RPC responses omit the leader execution result. The caller must still
  // prove success by reading the expected state change from the contract.
  return decision?.tx ?? null;
}

export async function pollUntilDecided(client, hash, onUpdate, opts = {}) {
  const { tries = 200, intervalMs = 8000, execTries = 5, execIntervalMs = 3000 } = opts;
  for (let i = 0; i < tries; i += 1) {
    const tx = await client.getTransaction({ hash }).catch(() => null);
    const status = statusName(tx ? (tx.statusName ?? tx.status) : 'PENDING');
    onUpdate?.(status);
    if (TERMINAL.has(status)) {
      let latest = tx;
      for (let j = 0; j < execTries && collectExecResults(latest).length === 0; j += 1) {
        await new Promise((resolve) => setTimeout(resolve, execIntervalMs));
        const next = await client.getTransaction({ hash }).catch(() => null);
        if (next) latest = next;
      }
      return { status, tx: latest };
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
  return { status: 'TIMEOUT', tx: null };
}
