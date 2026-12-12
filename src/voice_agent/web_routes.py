"""Serve the Vietnamese UI and a deliberately small public configuration."""

from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import JSONResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles

from .config import load_config
from .knowledge import KnowledgeBase

WEB_ROOT = Path(__file__).parent / "web"


def register_web_routes(app: FastAPI, web_root: Path = WEB_ROOT) -> None:
    has_ui = (web_root / "index.html").is_file()

    @app.get("/app-config", include_in_schema=False)
    async def public_config():
        try:
            cfg = load_config()
            kb = KnowledgeBase.from_file(cfg.knowledge_path)
        except (OSError, ValueError):
            return JSONResponse(
                {"error": "Chưa tải được bộ hỏi đáp. Hãy kiểm tra cấu hình máy chủ."},
                status_code=503,
            )
        return {
            "name": cfg.agent_name,
            "language": cfg.language,
            "knowledge_count": len(kb),
            "suggestions": [entry.question for entry in kb.entries[:6]],
            "allow_interruptions": cfg.allow_interruptions,
        }

    if has_ui:
        app.mount("/app", StaticFiles(directory=web_root, html=True), name="voice-ui")

    @app.get("/", include_in_schema=False)
    async def home():
        return RedirectResponse("/app/" if has_ui else "/client/")
