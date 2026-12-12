"""Tool (function calling) mà LLM được phép gọi.

Logic tool viết thuần Python (``search_knowledge``) để test offline; phần adapter
cho Pipecat (``knowledge_tool_schema`` + ``make_knowledge_handler``) chỉ là lớp mỏng.
"""

from __future__ import annotations

from datetime import UTC, datetime, timedelta, timezone
from typing import Any

from loguru import logger

from .config import AgentConfig
from .knowledge import KnowledgeBase

SEARCH_KNOWLEDGE = "search_knowledge"
CURRENT_TIME = "get_current_time"
VIETNAM_TIMEZONE = timezone(timedelta(hours=7), "Asia/Ho_Chi_Minh")


def get_current_time(now: datetime | None = None) -> dict[str, str]:
    """Read the server clock; injected aware instants make conversion testable offline."""
    instant = datetime.now(UTC) if now is None else now
    if instant.tzinfo is None or instant.utcoffset() is None:
        raise ValueError("An aware datetime is required")
    local = instant.astimezone(VIETNAM_TIMEZONE)
    return {
        "timezone": "Asia/Ho_Chi_Minh",
        "utc_offset": "+07:00",
        "datetime": local.isoformat(timespec="seconds"),
        "date": local.date().isoformat(),
        "time": local.strftime("%H:%M:%S"),
        "spoken": (
            f"Tại Việt Nam, hiện là {local.hour} giờ {local.minute} phút {local.second} giây, "
            f"ngày {local.day} tháng {local.month} năm {local.year}."
        ),
        "source": "server_clock",
    }


def current_time_tool_schema():
    from pipecat.adapters.llm.schemas.function_schema import FunctionSchema

    return FunctionSchema(
        name=CURRENT_TIME,
        description=(
            "Lấy ngày và giờ hiện tại tại Việt Nam, múi giờ UTC cộng 7, từ đồng hồ máy chủ. "
            "Gọi lại mỗi khi người dùng hỏi ngày hoặc giờ hiện tại; không hỗ trợ nơi khác."
        ),
        properties={},
        required=[],
    )


def make_current_time_handler(transcript=None):
    async def handler(params) -> None:
        result = get_current_time()
        if transcript is not None:
            transcript.write("tool", CURRENT_TIME, kind="tool_result", result=result)
        await params.result_callback(result)

    return handler


def search_knowledge(kb: KnowledgeBase, cfg: AgentConfig, query: str) -> dict[str, Any]:
    """Kết quả trả cho LLM. Luôn có ``found``; khi found=false không có dữ liệu để bịa."""
    query = (query or "").strip()
    if not query:
        return {"found": False, "reason": "empty_query", "results": []}
    hits = kb.search(query, top_k=cfg.kb_top_k, min_score=cfg.kb_min_score)
    return {
        "found": bool(hits),
        "query": query,
        "results": [h.as_dict() for h in hits],
    }


def knowledge_tool_schema():
    from pipecat.adapters.llm.schemas.function_schema import FunctionSchema

    return FunctionSchema(
        name=SEARCH_KNOWLEDGE,
        description=(
            "Tìm câu trả lời trong tài liệu nội bộ. Gọi tool này cho mọi câu hỏi kiến thức "
            "trước khi trả lời."
        ),
        properties={
            "query": {
                "type": "string",
                "description": "Câu hỏi của người dùng, viết lại ngắn gọn, đủ từ khoá.",
            }
        },
        required=["query"],
    )


def make_knowledge_handler(kb: KnowledgeBase, cfg: AgentConfig):
    async def handler(params) -> None:
        query = str(params.arguments.get("query", ""))
        result = search_knowledge(kb, cfg, query)
        logger.info(
            "tool={} query={!r} found={} top_score={}",
            SEARCH_KNOWLEDGE,
            query,
            result["found"],
            result["results"][0]["score"] if result["results"] else None,
        )
        await params.result_callback(result)

    return handler
