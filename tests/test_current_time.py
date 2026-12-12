from datetime import UTC, datetime, timedelta, timezone

import pytest

from voice_agent.tools import (
    CURRENT_TIME,
    current_time_tool_schema,
    get_current_time,
    make_current_time_handler,
)
from voice_agent.transcript import TranscriptLogger, read_transcript


@pytest.mark.parametrize(
    ("instant", "expected"),
    [
        (datetime(2026, 12, 12, 2, 5, 9, tzinfo=UTC), "2026-12-12T09:05:09+07:00"),
        (datetime(2026, 12, 31, 18, 0, tzinfo=UTC), "2027-01-01T01:00:00+07:00"),
        (datetime(2024, 2, 28, 18, 0, tzinfo=UTC), "2024-02-29T01:00:00+07:00"),
        (
            datetime(2026, 1, 1, 0, 0, tzinfo=timezone(timedelta(hours=9))),
            "2025-12-31T22:00:00+07:00",
        ),
    ],
)
def test_vietnam_clock_conversion(instant, expected):
    result = get_current_time(instant)
    assert result["datetime"] == expected
    assert result["date"] == expected[:10]
    assert result["time"] == expected[11:19]
    assert result["utc_offset"] == "+07:00"
    assert result["timezone"] == "Asia/Ho_Chi_Minh"
    assert result["source"] == "server_clock"


def test_naive_datetime_is_rejected():
    with pytest.raises(ValueError, match="aware"):
        get_current_time(datetime(2026, 1, 1))


def test_current_clock_is_read_at_call_time():
    start = datetime.now(UTC).replace(microsecond=0)
    result = get_current_time()
    end = datetime.now(UTC)
    assert start <= datetime.fromisoformat(result["datetime"]) <= end


async def test_handler_refreshes_clock_and_records_tool_result(monkeypatch, tmp_path):
    from voice_agent import tools

    instants = iter([
        datetime(2026, 1, 1, 1, 0, tzinfo=UTC),
        datetime(2026, 1, 1, 1, 1, tzinfo=UTC),
    ])
    monkeypatch.setattr(tools, "get_current_time", lambda: get_current_time(next(instants)))
    transcript = TranscriptLogger("time-test", log_dir=tmp_path)
    captured = []

    class Params:
        @staticmethod
        async def result_callback(result):
            captured.append(result)

    handler = make_current_time_handler(transcript)
    await handler(Params())
    await handler(Params())
    records = read_transcript(transcript.path)
    assert [record["result"] for record in records] == captured
    assert captured[0]["time"] == "08:00:00"
    assert captured[1]["time"] == "08:01:00"
    assert all(record["role"] == "tool" and record["text"] == CURRENT_TIME for record in records)


def test_schema_accepts_no_arguments():
    schema = current_time_tool_schema().to_default_dict()
    assert schema["name"] == CURRENT_TIME
    assert schema["parameters"]["properties"] == {}
    assert schema["parameters"]["required"] == []
