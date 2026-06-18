"""Send one message to so-1 and poll state until the turn lands."""
import json
import os
import sys
import time

sys.path.insert(0, os.path.dirname(__file__))
import patch_status  # noqa: E402
patch_status.apply()
from gl import make_client, read_view  # noqa: E402

TERMINAL = {"ACCEPTED", "FINALIZED", "UNDETERMINED", "CANCELED"}


def main():
    root = os.path.dirname(os.path.dirname(__file__))
    addr = json.load(open(os.path.join(root, "deployment.json")))["address"]
    client, account = make_client()
    before = read_view(client, account, addr, "get_stats")["messages"]
    print("messages before:", before)
    try:
        tx = client.write_contract(address=addr, function_name="send_message", args=[
            "so-1",
            "I hear you, and nobody has been hurt yet, which tells me you do not want this to end badly. I can have warm food at the side door in ten minutes, no one near it but me. In return, let one person walk out so I can show my captain this is going the right way.",
        ], value=0)
        print("msg tx:", tx)
    except Exception as e:
        print("msg submit note:", e)
    # Confirm by polling state, not by the SDK return.
    for i in range(160):
        try:
            now = read_view(client, account, addr, "get_stats")["messages"]
        except Exception as e:
            print(f"[{i}] read err {e}")
            time.sleep(8)
            continue
        print(f"[{i}] messages={now}")
        if now > before:
            break
        time.sleep(8)

    so = read_view(client, account, addr, "get_standoff", ["so-1"])
    print("status:", so.get("status"), "pressure:", so.get("pressure"), "turns:", so.get("turnsUsed"))
    turns = so.get("turns") or []
    if turns:
        t = turns[-1]
        print("read:", t.get("read"))
        print("reply:", str(t.get("reply"))[:240])


if __name__ == "__main__":
    main()
