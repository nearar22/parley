# Parley

Parley is a stateful crisis-negotiation game built as a GenLayer Intelligent Contract. A player opens a standoff, negotiates across a six-turn transcript, and tries to lower the pressure before the situation breaks down.

**Live on GenLayer Studionet**

- Contract: [`0xf336...9A5f`](https://explorer-studio.genlayer.com/address/0xf336e96aaE96305Ff77B9649bF37dE847De19A5f)
- Deployment: [`0xd8b6...8312`](https://explorer-studio.genlayer.com/tx/0xd8b6e16dc879dd647cbc41b1bc87b5fab2181043150f5b192a8dc89839c28312)
- Verified live flow: [`open_standoff`](https://explorer-studio.genlayer.com/tx/0x4968a6a7e600892b106266bb52fa11142ea1f7a04d80faf6e530748b0b8148e3) and [`send_message`](https://explorer-studio.genlayer.com/tx/0x44c4290c742a9b272070e27a5550ba1e654fcb36aef6e3543453ca27e1a6affa)

## Why GenLayer

This is not a one-shot AI judge. Each standoff keeps an on-chain transcript, a turn budget, a current status, and a tension state across multiple writes. The AI evaluates every new message in the context of the full negotiation.

The contract uses GenLayer consensus for two separate checks:

1. Validators independently classify the message as `deescalates`, `holds`, or `escalates`, agree on its stance, and compare the bounded magnitude.
2. Validators independently check that the leader's stored reply is safe, in character, and consistent with the agreed ruling.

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

The live verification created one standoff and completed one AI consensus turn. The stored result was `deescalates`, the message counter increased, and the generated counterpart reply was persisted on-chain.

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
