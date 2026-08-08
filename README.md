# Parley

Parley is a stateful crisis-negotiation game built as a GenLayer Intelligent Contract. A player opens a standoff, negotiates across a six-turn transcript, and tries to lower the pressure before the situation breaks down.

**Live on GenLayer Studionet**

- Contract: [`0xc012...1B15`](https://explorer-studio.genlayer.com/address/0xc0121944867618d01de666Bf5311786ce7881B15)
- Deployment: [`0xf028...0ec5`](https://explorer-studio.genlayer.com/tx/0xf028b1c2c678b488baeabf498e9b45543d3277a5ff04371edc21e63a93540ec5)
- Regression flow: [`open_standoff`](https://explorer-studio.genlayer.com/tx/0x6d6818925dce7b30227b1216071f2caf1d91e688b2168c78d31e4532079b9d47), [`turn 1`](https://explorer-studio.genlayer.com/tx/0xc934616106573e2d297e02ae94658e3bec02087b146504c4e2cb4223e39d7b7b), [`turn 2`](https://explorer-studio.genlayer.com/tx/0x58bfdcbaa83fbb97317359b89b0898c50735030fa1f107e4020f46ec1b4476ef), and the formerly failing [`turn 3`](https://explorer-studio.genlayer.com/tx/0xa48df6e97920f5bfbbb6f3bda2c0fb18082cdaebe728944988e4e9a32eaa96d3)

## Why GenLayer

This is not a one-shot AI judge. Each standoff keeps an on-chain transcript, a turn budget, a current status, and a tension state across multiple writes. The AI evaluates every new message in the context of the full negotiation.

The contract uses GenLayer consensus for two separate checks:

Validators independently judge the same turn and compare its bounded state effect. Adjacent interpretations, such as a small de-escalation versus a hold, are accepted within a conservative tolerance; opposite directions are always rejected. This avoids fragile consensus on subjective labels or generated wording while preserving agreement on the state transition that matters.

The direction of the tension change is derived deterministically from the agreed category. A `deescalates` result can never increase tension, `holds` can never move it, and `escalates` can never decrease it.

## Contract guarantees

- Only the wallet that opened a standoff can continue it.
- Scenario, demand, and messages are length-bounded and treated as untrusted input.
- Prompt instructions cannot directly set the result, tension, or outcome.
- A standoff settles as `resolved` or `breakdown` exactly once.
- Aggregate resolved and breakdown counters are updated on-chain.
- Live views expose a coarse pressure band, not the exact tension. This is interface-level withholding, not cryptographic privacy; chain storage should always be treated as public.
- Validator wording never has to match byte-for-byte. Consensus is applied to the substantive ruling and bounded score.

## Public interface

```text
open_standoff(title, scenario, demand)
send_message(standoff_id, message)
get_standoffs(start)
get_standoff(standoff_id)
get_stats()
```

## Run locally

Requirements: Python 3.12+, Node.js 20+, and a browser wallet that can connect to GenLayer Studionet.

```bash
python -m pytest -q
cd frontend
npm install
npm test
npm run dev
```

The frontend reads from Studionet without a wallet. Opening a standoff or sending a message requires a connected wallet on chain `61999`.

## Deploy

Copy `.env.example` to `.env`, add a funded `GENLAYER_PRIVATE_KEY`, then run:

```bash
python scripts/deploy.py
python scripts/verify_write.py
```

`deploy.py` writes the accepted address and transaction to `deployment.json`. Update the frontend constants after deploying a new contract, build with `npm run build`, and publish the generated `frontend/out` directory.

## Verification

- Contract tests: 5 passing
- Frontend transaction and normalization tests: 5 passing
- Production build: passing
- Studionet deployment: accepted
- Live open-and-negotiate flow: accepted and state-verified

The live regression recreated the reported museum scenario and submitted the same three messages. All three AI consensus writes were accepted, the transcript persisted three turns, and pressure moved from elevated to easing.

## Repository map

```text
contracts/contract.py       Intelligent Contract
frontend/src/               React interface
tests/                      Contract invariants
frontend/tests/             Client and transaction guards
scripts/deploy.py           Studionet deployment
scripts/verify_write.py     Live end-to-end verification
deployment.json             Current deployment record
```

## Security model

Parley does not custody funds. Wallets only pay network fees. The main trust boundary is semantic consensus: model output is normalized and bounded before it can affect deterministic contract state, while authorization and settlement rules remain ordinary contract checks.

## License

MIT
