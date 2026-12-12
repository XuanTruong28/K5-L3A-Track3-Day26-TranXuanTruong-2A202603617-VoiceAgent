"""Persist real Pipecat timing events and summarize them without API calls."""

from __future__ import annotations

import math
from collections.abc import Iterable
from statistics import mean

from .transcript import TranscriptLogger


def build_latency_observer(transcript: TranscriptLogger):
    from pipecat.observers.user_bot_latency_observer import UserBotLatencyObserver

    observer = UserBotLatencyObserver()

    @observer.event_handler("on_latency_measured")
    async def on_latency_measured(observer, latency_seconds):
        transcript.write(
            "metric",
            "User-to-bot response latency",
            kind="latency",
            latency_seconds=round(latency_seconds, 6),
            measurement="pipecat_vad_stop_to_bot_start",
        )

    return observer


def summarize_latency(records: Iterable[dict]) -> dict[str, int | float]:
    samples = []
    for row in records:
        if row.get("kind") != "latency":
            continue
        value = row.get("latency_seconds")
        if isinstance(value, bool) or not isinstance(value, (int, float)):
            raise ValueError("Latency phải là số hữu hạn không âm")
        if not math.isfinite(value) or value < 0:
            raise ValueError("Latency phải là số hữu hạn không âm")
        samples.append(float(value))
    if not samples:
        raise ValueError("Chưa có số đo latency trong transcript đã chọn")
    samples.sort()
    return {
        "count": len(samples),
        "mean_seconds": mean(samples),
        "p90_seconds": samples[math.ceil(0.9 * len(samples)) - 1],
    }
