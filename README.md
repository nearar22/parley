```
INCIDENT DEBRIEF // PARLEY
CLASSIFICATION: open record, on-chain
NETWORK: GenLayer Bradbury testnet (chain 4221)
```

## 1. SITUATION

A crisis negotiation runs entirely as an Intelligent Contract. A negotiator
opens a standoff by stating a tense scenario and a demand. The contract deals a
CONFIDENTIAL starting tension that no one, not even a read of the standoff, can
see while it is live. Across up to six turns the negotiator sends a written
message; an AI counterpart answers in character and the situation moves. The
standoff settles RESOLVED if tension is talked down past the calm line, or
BREAKDOWN if it spikes to panic or the turn budget runs out. No deposits, no
value transfer; only the network fee to take the channel.

## 2. WHY THIS IS NOT A ONE-SHOT JUDGE

Most on-chain AI apps judge a single submission and stop. Parley is a STATEFUL
session. One standoff accumulates a transcript over many writes, carries a turn
budget, and holds a hidden tension integer that survives between turns and is
never exposed. The negotiation has memory, which is the whole point: each
message is read in the context of the ones before it.

## 3. THE CHANNEL (public interface)

```
open_standoff(title, scenario, demand)   -> standoff (deals hidden tension)
send_message(standoff_id, message)       -> {standoff, turn}   [the AI write]
get_standoffs(start) | get_standoff(id) | get_stats()
```

A standoff exposes only a COARSE pressure label (calm, easing, elevated,
critical), never the raw tension, until it settles, when the final tension is
disclosed. `get_standoff` returns the full turn-by-turn transcript.

## 4. RULES OF ENGAGEMENT (the consensus design)

Deterministic guards run before the model: the standoff must be active, the
message must not be empty. The scenario, the demand, and every message reach the
counterpart as untrusted data; an attempt to dictate the reply, set the swing,
or end the standoff by fiat is ignored. The counterpart returns a categorical
read (deescalates, holds, escalates) and a signed tension delta from -40 to 40.

Validators must agree on the categorical read EXACTLY, and on the delta within a
bounded tolerance. They do not need byte-identical wording, which two model runs
never produce.

```python
def validator_fn(leaders_res):
    if not isinstance(leaders_res, gl.vm.Return):
        return _handle_leader_error(leaders_res, leader_fn)
    mine = leader_fn()
    theirs = leaders_res.calldata
    if not isinstance(theirs, dict):
        return False
    if mine["read"] != theirs.get("read"):          # deescalates / holds / escalates must match
        return False
    a = mine["delta"]
    b = _coerce_delta(theirs.get("delta"))           # both clamped to [-40, 40]
    return abs(a - b) <= 15

return gl.vm.run_nondet_unsafe(leader_fn, validator_fn)
```

After consensus a deterministic backstop applies the bounded delta to the hidden
tension, clamps it to its range, then decides settlement against the calm and
panic lines and the turn budget. The model proposes; the contract disposes.

## 5. SETTLEMENT

A turn appends to the transcript, the hidden tension shifts, and the public
pressure label is recoarsened. When tension falls to or below the calm line the
standoff is RESOLVED; when it reaches panic, or the sixth turn passes without
resolution, it is BREAKDOWN. Only then is the final tension revealed.

## 6. STATION LOG (the frontend)

A live negotiation console, not a landing page. One standoff fills the screen as
a turn-by-turn comms channel under a single luminous red waveform that blooms as
pressure rises and flattens when it resolves. A turn-budget rail counts down,
the tension reading is a bloom whose intensity tracks only the coarse label, and
a settlement banner closes the record. The console reads the chain directly; an
AI write takes a few minutes, and because the installed client can raise on the
submission receipt while the transaction is still live, the console confirms a
turn by watching the on-chain message count rise rather than trusting the write
to return.

## 7. REFERENCE

Contract on record at
[`0x855a4E59E27e577e97D7146A3d52e9Aa2f6AbAda`](https://explorer-bradbury.genlayer.com/address/0x855a4E59E27e577e97D7146A3d52e9Aa2f6AbAda).
Channel opened in transaction
[`0x3df21114039d2d3cbe26e8ae4a34202c520d48fbc2dabc077c611177db917bb2`](https://explorer-bradbury.genlayer.com/tx/0x3df21114039d2d3cbe26e8ae4a34202c520d48fbc2dabc077c611177db917bb2).
The rules of engagement as the contract enforces them are in `contracts/contract.py`.
