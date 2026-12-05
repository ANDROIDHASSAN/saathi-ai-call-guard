from screening import (
    INSTRUCTIONS,
    CallState,
    build_report,
    guess_identity,
    is_family,
    parse_dial_target,
    parse_family_numbers,
    parse_verdict,
    to_e164,
)


def test_to_e164_handles_indian_formats() -> None:
    assert to_e164("+91 98765 43210") == "+919876543210"
    assert to_e164("919876543210") == "+919876543210"
    assert to_e164("09876543210") == "+919876543210"
    assert to_e164("9876543210") == "+919876543210"
    assert to_e164("12345") == ""
    assert to_e164(None) == ""


def test_foreign_number_keeps_its_country_code() -> None:
    assert to_e164("+1 98765 43210") == "+19876543210"
    assert to_e164("+855 12 345 6789") == "+855123456789"


def test_family_is_matched_by_number_only() -> None:
    family = parse_family_numbers("+919876543210, 9123456789, junk")
    assert family == frozenset({"+919876543210", "+919123456789"})
    assert is_family("+91-98765-43210", family)
    assert not is_family("+919999999999", family)
    assert not is_family(None, family)


def test_foreign_number_never_matches_an_indian_family_number() -> None:
    family = parse_family_numbers("9876543210")
    assert not is_family("+1 9876543210", family)
    assert not is_family("+449876543210", family)


def test_verdict_escalates_once_and_never_downgrades() -> None:
    state = CallState(caller_number="9812345678", from_family=False)
    assert state.apply_verdict("suspicious") is False
    assert state.verdict == "suspicious"
    assert state.apply_verdict("scam") is True
    assert state.apply_verdict("scam") is False
    state.apply_verdict("genuine")
    assert str(state.verdict) == "scam"


def test_untranslated_backup_stt_never_clears_a_call() -> None:
    state = CallState(caller_number="9812345678", from_family=False)
    state.mark_untranslated()
    assert state.verdict == "suspicious"  # raised at once, even if no turn follows
    state.apply_verdict("genuine")
    assert state.verdict == "suspicious"
    assert state.apply_verdict("scam") is True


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
    state = CallState(caller_number="+919812345678", from_family=False)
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


def test_dial_target_is_validated() -> None:
    assert parse_dial_target('{"phone_number": "9876543210"}') == "+919876543210"
    assert parse_dial_target('{"phone_number": "+447700900123"}') == "+447700900123"
    assert parse_dial_target('{"phone_number": "call me"}') == ""
    assert parse_dial_target("not json") == ""
    assert parse_dial_target('["+919876543210"]') == ""
    assert parse_dial_target(None) == ""


def test_logs_never_contain_digit_sequences() -> None:
    from telemetry import redact

    assert redact("my OTP is 482913 and account 1234567890") == "my OTP is [redacted] and account [redacted]"
    assert redact("I am 25") == "I am 25"
