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


def submit(client, address, function_name, args):
    for attempt in range(10):
        try:
            return client.write_contract(
                address=address,
                function_name=function_name,
                args=args,
                value=0,
            )
        except Exception as exc:
            message = str(exc).lower()
            transient = any(word in message for word in (
                "rate limit", "backpressure", "not currently accepting", "429", "timeout"
            ))
            if not transient or attempt == 9:
                raise
            delay = min(75, 35 + attempt * 5)
            print(f"submit busy, retrying in {delay}s: {exc}", flush=True)
            time.sleep(delay)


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
            if str(name) not in {"ACCEPTED", "FINALIZED"}:
                raise RuntimeError(f"{label} reached {name}")
            return str(name)
        time.sleep(8)
    raise TimeoutError(label + " did not settle")


def main():
    root = os.path.dirname(os.path.dirname(__file__))
    addr = json.load(open(os.path.join(root, "deployment.json")))["address"]
    client, account = make_client()
    print("addr:", addr)
    before = read_view(client, account, addr, "get_stats")
    standoff_id = "so-" + str(int(before.get("standoffs", 0)) + 1)

    try:
        tx = submit(client, addr, "open_standoff", [
            "Museum Hostage Crisis",
            "An armed thief is trapped inside a museum with two security guards after an attempted robbery. Police have surrounded the building and the situation is becoming increasingly tense.",
            "Provide a safe vehicle and clear passage out of the city in exchange for releasing both guards unharmed.",
        ])
        print("open tx:", tx)
        wait(client, tx, "open")
    except Exception as e:
        print("open submit note:", e)
    time.sleep(3)
    print("after open:", json.dumps(read_view(client, account, addr, "get_stats"), default=str))

    messages = [
        "I understand that you want a safe way out. Release one guard now as a sign of good faith, and I will arrange food, water, and a direct phone line so we can discuss a peaceful solution without anyone getting hurt.",
        "That is a reasonable step. I am placing the food, water, and phone at the front entrance exactly as agreed, with no officers approaching. Release the first guard once you verify them, and then we can arrange a safe surrender where nobody is harmed.",
        "The first guard can walk out safely now while we remain at a distance. Once that happens, I will personally stay on the phone with you and guarantee that nobody enters the museum. Release the second guard, put down the weapon, and we will arrange a peaceful exit without sudden movements.",
    ]
    for turn, message in enumerate(messages, start=1):
        tx = submit(client, addr, "send_message", [standoff_id, message])
        print(f"message {turn} tx:", tx)
        wait(client, tx, f"message-{turn}")

    print("\nstats:", json.dumps(read_view(client, account, addr, "get_stats"), default=str))
    so = read_view(client, account, addr, "get_standoff", [standoff_id])
    print("status:", so.get("status"), "pressure:", so.get("pressure"), "turnsUsed:", so.get("turnsUsed"))
    turns = so.get("turns") or []
    if len(turns) != 3:
        raise RuntimeError("Expected three persisted turns, got " + str(len(turns)))
    for t in turns:
        print("turn:", t.get("turn"), "read:", t.get("read"), "stance:", t.get("stance"))
        print("reply:", str(t.get("reply"))[:240])


if __name__ == "__main__":
    main()
