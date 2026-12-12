from __future__ import annotations

import re

from fastapi import FastAPI
from fastapi.testclient import TestClient

from voice_agent.web_routes import register_web_routes


def test_public_config_does_not_expose_credentials_or_internal_paths(monkeypatch):
    monkeypatch.setenv("OPENAI_API_KEY", "private-value-must-stay-on-server")
    app = FastAPI()
    register_web_routes(app)
    with TestClient(app) as client:
        response = client.get("/app-config")
    assert response.status_code == 200
    assert set(response.json()) == {
        "name", "language", "knowledge_count", "suggestions", "allow_interruptions",
    }
    assert response.json()["knowledge_count"] >= 15
    assert "private-value" not in response.text
    assert "OPENAI_API_KEY" not in response.text
    assert "knowledge_path" not in response.text


def test_ui_and_static_directory_cannot_serve_env():
    app = FastAPI()
    register_web_routes(app)
    with TestClient(app) as client:
        assert client.get("/", follow_redirects=False).headers["location"] == "/app/"
        page = client.get("/app/")
        assert page.status_code == 200
        assert 'lang="vi"' in page.text
        assets = re.findall(r'(?:src|href)="(/app/assets/[^\"]+)"', page.text)
        assert len(assets) >= 2
        for asset in assets:
            assert client.get(asset).status_code == 200, asset
        for path in ["/app/.env", "/app/%2e%2e/%2e%2e/.env", "/app/..%2f.env"]:
            response = client.get(path)
            assert response.status_code == 404
            assert "OPENAI_API_KEY" not in response.text


def test_missing_frontend_falls_back_to_original_client(tmp_path):
    app = FastAPI()
    register_web_routes(app, tmp_path)
    with TestClient(app) as client:
        assert client.get("/", follow_redirects=False).headers["location"] == "/client/"


def test_invalid_knowledge_config_returns_actionable_safe_error(monkeypatch, tmp_path):
    monkeypatch.setenv("KNOWLEDGE_PATH", str(tmp_path / "private-path" / "missing.md"))
    app = FastAPI()
    register_web_routes(app)
    with TestClient(app) as client:
        response = client.get("/app-config")
    assert response.status_code == 503
    assert "private-path" not in response.text
