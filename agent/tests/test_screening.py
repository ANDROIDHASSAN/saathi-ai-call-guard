from screening import (
    INSTRUCTIONS,
    CallState,
    build_report,
    guess_identity,
    is_family,
    normalise_number,
    parse_family_numbers,
    parse_verdict,
)


def test_normalise_number_handles_indian_formats() -> None:
    assert normalise_number("+91 98765 43210") == "9876543210"
    assert normalise_number("09876543210") == "9876543210"
    assert normalise_number("12345") == ""
    assert normalise_number(None) == ""


def test_family_is_matched_by_number_only() -> None:
    family = parse_family_numbers("+919876543210, 9123456789, junk")
    assert family == frozenset({"9876543210", "9123456789"})
    assert is_family("+91-98765-43210", family)
    assert not is_family("+919999999999", family)
    assert not is_family(None, family)


def test_verdict_escalates_once_and_never_downgrades() -> None:
    state = CallState(caller_number="9812345678", from_family=False)
    assert state.apply_verdict("suspicious") is False
    assert state.verdict == "suspicious"
    assert state.apply_verdict("scam") is True
    assert state.apply_verdict("scam") is False
    state.apply_verdict("genuine")
    assert str(state.verdict) == "scam"


def test_unexpected_api_verdict_fails_safe() -> None:
    assert parse_verdict("scam") == "scam"
    assert parse_verdict("genuine") == "genuine"
    assert parse_verdict(None) == "suspicious"
    assert parse_verdict("<script>") == "suspicious"


def test_transcript_ignores_blank_turns() -> None:
    state = CallState(caller_number="", from_family=False)
    state.add_turn("  This is CBI  ")
    state.add_turn("   ")
    state.add_turn("pay now")
    assert state.transcript == "This is CBI pay now"


def test_report_matches_the_api_schema() -> None:
    state = CallState(caller_number="9812345678", from_family=False)
    state.add_turn("This is customs, pay the fine")
    body = build_report(state, guess_identity(state.transcript))
    assert body["callerNumber"] == "+919812345678"
    assert body["claimedIdentity"] == "Customs"
    assert body["source"] == "phone"
    assert body["fromFamilyNumber"] is False


def test_report_never_sends_an_empty_transcript() -> None:
    body = build_report(CallState(caller_number="", from_family=False), "x")
    assert body["transcript"] == "(caller said nothing)"


def test_identity_guess_uses_whole_words() -> None:
    assert guess_identity("I am calling from SBI bank") == "Bank"
    assert guess_identity("This is the CBI") == "CBI"
    assert guess_identity("personal matter") == "Unknown caller"


def test_instructions_forbid_sharing_and_payment() -> None:
    lowered = INSTRUCTIONS.lower()
    for rule in ("never share", "never agree to pay", "do not comply", "never pretend to be human"):
        assert rule in lowered
