"""Deploy the Parley contract to Studionet. Polls manually via the patched
SDK decode so status code 14 does not crash."""
import json
import os
import sys
import time

sys.path.insert(0, os.path.dirname(__file__))
import patch_status  # noqa: E402
patch_status.apply()
from gl import make_client  # noqa: E402

TERMINAL = {"ACCEPTED", "FINALIZED", "UNDETERMINED", "CANCELED"}


def main():
    client, account = make_client()
    print("Deployer:", account.address)
    root = os.path.dirname(os.path.dirname(__file__))
    code = open(os.path.join(root, "contracts", "contract.py"), "r", encoding="utf-8").read()
    print("Deploying contract.py (", len(code), "bytes )...")
    tx_hash = None
    for attempt in range(10):
        try:
            tx_hash = client.deploy_contract(code=code, args=[])
            break
        except Exception as exc:
            message = str(exc).lower()
            transient = any(token in message for token in (
                "backpressure", "not currently accepting", "rate limit", "429", "timeout", "503", "502"
            ))
            if not transient or attempt == 9:
                raise
            delay = min(60, 10 + attempt * 5)
            print(f"Submit busy ({attempt + 1}/10), retrying in {delay}s: {exc}", flush=True)
            time.sleep(delay)
    print("deploy tx:", tx_hash)

    addr = None
    exec_name = None
    for i in range(180):
        try:
            t = client.get_transaction(transaction_hash=tx_hash)
        except Exception as e:
            print(f"[{i}] decode err: {e}", flush=True)
            time.sleep(8)
            continue
        name = t.get("status_name") or t.get("status") if isinstance(t, dict) else None
        addr = t.get("recipient") if isinstance(t, dict) else None
        exec_name = t.get("tx_execution_result_name") if isinstance(t, dict) else None
        print(f"[{i}] status={name} recipient={addr} exec={exec_name}", flush=True)
        if str(name) in TERMINAL:
            break
        time.sleep(8)

    if str(name) not in {"ACCEPTED", "FINALIZED"}:
        raise RuntimeError("Deployment did not reach a successful consensus status: " + str(name))
    print("execution:", exec_name)
    print("contract address:", addr)
    out = {
        "network": "studionet",
        "chainId": 61999,
        "tx": str(tx_hash),
        "address": str(addr),
        "explorer": "https://explorer-studio.genlayer.com",
    }
    with open(os.path.join(root, "deployment.json"), "w", encoding="utf-8") as f:
        json.dump(out, f, indent=2)
    print("wrote deployment.json")


if __name__ == "__main__":
    main()
