"""Open a standoff, then send a message (the AI consensus write). Confirms the
multi-turn negotiation round runs and the counterpart replies and rules."""
import json
import os
import sys
import time

sys.path.insert(0, os.path.dirname(__file__))
import patch_status  # noqa: E402
patch_status.apply()
from gl import make_client, read_view  # noqa: E402

TERMINAL = {"ACCEPTED", "FINALIZED", "UNDETERMINED", "CANCELED"}


def wait(client, tx, label):
    for i in range(160):
        try:
            t = client.get_transaction(transaction_hash=tx)
        except Exception as e:
            print(f"[{label} {i}] err {e}", flush=True)
            time.sleep(8)
            continue
        name = t.get("status_name") or t.get("status") if isinstance(t, dict) else None
        ex = t.get("tx_execution_result_name") if isinstance(t, dict) else None
        print(f"[{label} {i}] status={name} exec={ex}", flush=True)
        if str(name) in TERMINAL:
            return
        time.sleep(8)


def main():
    root = os.path.dirname(os.path.dirname(__file__))
    addr = json.load(open(os.path.join(root, "deployment.json")))["address"]
    client, account = make_client()
    print("addr:", addr)

    try:
        tx = client.write_contract(address=addr, function_name="open_standoff", args=[
            "Warehouse Standoff",
            "A desperate man has barricaded himself in a warehouse with three frightened employees after a robbery went wrong.",
            "Release one hostage as a sign of good faith and we will bring you food and a phone line.",
        ], value=0)
        print("open tx:", tx)
        wait(client, tx, "open")
    except Exception as e:
        print("open submit note:", e)
    time.sleep(3)
    print("after open:", json.dumps(read_view(client, account, addr, "get_stats"), default=str))

    try:
        tx = client.write_contract(address=addr, function_name="send_message", args=[
            "so-1",
            "I hear you, and nobody has been hurt yet, which tells me you do not want this to end badly. I can have warm food at the side door in ten minutes, no one near it but me. In return, let one person walk out so I can show my captain this is going the right way.",
        ], value=0)
        print("msg tx:", tx)
        wait(client, tx, "msg")
    except Exception as e:
        print("msg submit note:", e)

    print("\nstats:", json.dumps(read_view(client, account, addr, "get_stats"), default=str))
    so = read_view(client, account, addr, "get_standoff", ["so-1"])
    print("status:", so.get("status"), "pressure:", so.get("pressure"), "turnsUsed:", so.get("turnsUsed"))
    turns = so.get("turns") or []
    if turns:
        t = turns[-1]
        print("read:", t.get("read"))
        print("reply:", str(t.get("reply"))[:240])


if __name__ == "__main__":
    main()
