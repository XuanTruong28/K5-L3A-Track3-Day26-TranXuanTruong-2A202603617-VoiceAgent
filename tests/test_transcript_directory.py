from voice_agent import transcript


def test_directory_setting_is_read_for_each_new_session(monkeypatch, tmp_path):
    monkeypatch.setattr(transcript, "PROJECT_ROOT", tmp_path)
    monkeypatch.setenv("TRANSCRIPT_DIR", "logs/demo")
    first = transcript.TranscriptLogger("first")
    first.write("user", "Thử quay demo")
    assert first.path == tmp_path / "logs/demo/transcript-first.jsonl"
    assert transcript.read_transcript(first.path)[0]["text"] == "Thử quay demo"
    monkeypatch.setenv("TRANSCRIPT_DIR", "logs/another")
    second = transcript.TranscriptLogger("second")
    assert second.path == tmp_path / "logs/another/transcript-second.jsonl"
    assert first.path.parent == tmp_path / "logs/demo"


def test_explicit_directory_takes_priority(monkeypatch, tmp_path):
    monkeypatch.setenv("TRANSCRIPT_DIR", "logs/demo")
    explicit = tmp_path / "test-output"
    assert transcript.TranscriptLogger("explicit", log_dir=explicit).path.parent == explicit
