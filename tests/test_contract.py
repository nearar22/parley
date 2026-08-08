import json


CONTRACT = "contracts/contract.py"
SCENARIO = "A research station is locked down while both teams dispute control of the evacuation route."
DEMAND = "Release the route and allow a supervised evacuation."


def response(read, stance, magnitude, reply="I will consider that proposal under strict conditions."):
    return json.dumps({
        "reply": reply,
        "read": read,
        "stance": stance,
        "magnitude": magnitude,
    })


def open_one(contract):
    return contract.open_standoff("Station lockdown", SCENARIO, DEMAND)


def test_open_validates_inputs_and_sets_consistent_pressure(direct_vm, direct_deploy, direct_alice):
    contract = direct_deploy(CONTRACT)
    direct_vm.sender = direct_alice
    opened = open_one(contract)
    assert opened["id"] == "so-1"
    assert opened["pressure"] in ("elevated", "critical")
    assert opened["finalTension"] == -1
    assert contract.get_stats() == {"standoffs": 1, "messages": 0, "resolved": 0, "breakdowns": 0}
    with direct_vm.expect_revert("Scenario must be at least 20"):
        contract.open_standoff("Too short", "brief", "tiny")


def test_only_opener_can_negotiate(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = direct_deploy(CONTRACT)
    direct_vm.sender = direct_alice
    opened = open_one(contract)
    direct_vm.sender = direct_bob
    with direct_vm.expect_revert("Only the standoff opener"):
        contract.send_message(opened["id"], "I propose an immediate supervised evacuation.")


def test_read_deterministically_controls_delta_sign(direct_vm, direct_deploy, direct_alice):
    contract = direct_deploy(CONTRACT)
    direct_vm.sender = direct_alice
    opened = open_one(contract)

    direct_vm.mock_llm(r".*COUNTERPART in a tense crisis negotiation game.*", response(
        "deescalates", "counteroffer", 30
    ))
    result = contract.send_message(
        opened["id"],
        "We will withdraw security teams if you open a monitored evacuation corridor.",
    )
    direct_vm.clear_mocks()
    assert result["turn"]["delta"] == -30
    assert result["turn"]["magnitude"] == 30
    assert result["turn"]["read"] == "deescalates"


def test_holds_can_never_move_tension(direct_vm, direct_deploy, direct_alice):
    contract = direct_deploy(CONTRACT)
    direct_vm.sender = direct_alice
    opened = open_one(contract)
    direct_vm.mock_llm(r".*COUNTERPART in a tense crisis negotiation game.*", response(
        "holds", "refusal", 40, "That changes nothing."
    ))
    result = contract.send_message(opened["id"], "We repeat our position and offer no new guarantees.")
    direct_vm.clear_mocks()
    assert result["turn"]["delta"] == 0


def test_resolution_and_breakdown_counters_settle_once(direct_vm, direct_deploy, direct_alice):
    contract = direct_deploy(CONTRACT)
    direct_vm.sender = direct_alice
    first = open_one(contract)
    direct_vm.mock_llm(r".*COUNTERPART in a tense crisis negotiation game.*", response(
        "deescalates", "concession", 40, "That guarantee is enough. We can stand down."
    ))
    contract.send_message(first["id"], "We accept independent monitoring and withdraw from the disputed checkpoint.")
    resolved = contract.send_message(first["id"], "We also guarantee safe passage and a neutral review after evacuation.")
    direct_vm.clear_mocks()
    assert resolved["standoff"]["status"] == "settled"
    assert resolved["standoff"]["outcome"] == "resolved"

    second = open_one(contract)
    direct_vm.mock_llm(r".*COUNTERPART in a tense crisis negotiation game.*", response(
        "holds", "refusal", 20, "No meaningful change."
    ))
    final = None
    for turn in range(6):
        final = contract.send_message(second["id"], "This is a sufficiently long but unchanged position number " + str(turn))
    direct_vm.clear_mocks()
    assert final["standoff"]["outcome"] == "breakdown"
    assert contract.get_stats() == {"standoffs": 2, "messages": 8, "resolved": 1, "breakdowns": 1}

