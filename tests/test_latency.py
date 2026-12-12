from __future__ import annotations

import asyncio

import pytest

from voice_agent.cli import main
from voice_agent.latency import build_latency_observer, summarize_latency
from voice_agent.transcript import TranscriptLogger, read_transcript


def test_summary_ignores_dialogue_and_uses_nearest_rank():
    records = [{"role": "user", "text": "latency là gì?"}]
    records += [{"kind": "latency", "latency_seconds": n} for n in range(1, 11)]
    assert summarize_latency(records) == {
        "count": 10,
        "mean_seconds": 5.5,
        "p90_seconds": 9.0,
    }


@pytest.mark.parametrize("value", [-1, float("nan"), float("inf"), "1.2", True, None])
def test_invalid_timing_is_not_silently_counted(value):
    with pytest.raises(ValueError):
        summarize_latency([{"kind": "latency", "latency_seconds": value}])


def test_missing_measurements_are_not_reported_as_zero():
    with pytest.raises(ValueError, match="Chưa có"):
        summarize_latency([{"role": "assistant", "text": "xin chào"}])


async def test_real_observer_events_persist_and_cli_reads_globs(tmp_path, capsys):
    transcript = TranscriptLogger("timing-test", tmp_path)
    observer = build_latency_observer(transcript)
    await observer._call_event_handler("on_latency_measured", 1.25)
    await observer._call_event_handler("on_latency_measured", 2.75)
    await asyncio.sleep(0)  # Pipecat dispatches observer handlers as background tasks.
    rows = read_transcript(transcript.path)
    assert [row["latency_seconds"] for row in rows] == [1.25, 2.75]
    assert rows[0]["measurement"] == "pipecat_vad_stop_to_bot_start"
    assert main(["latency", str(tmp_path / "*.jsonl")]) == 0
    assert "2.000 s" in capsys.readouterr().out


def test_latency_cli_reports_missing_files(tmp_path, capsys):
    assert main(["latency", str(tmp_path / "missing*.jsonl")]) == 1
    assert "Không tìm thấy" in capsys.readouterr().out
