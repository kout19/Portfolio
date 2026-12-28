import asyncio
import json
import logging
import os
import time
import uuid
from collections import deque
from contextlib import asynccontextmanager
from typing import Literal

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.exception_handlers import http_exception_handler
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from google import genai
from google.genai import types
from pydantic import BaseModel, Field
from starlette.exceptions import HTTPException as StarletteHTTPException

load_dotenv()
logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO"))
logger = logging.getLogger(__name__)

MODEL_NAME = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
GENERATION_TIMEOUT_SECONDS = 30
MAX_REQUEST_BYTES = 16_384
RATE_LIMIT_REQUESTS = 20
RATE_LIMIT_WINDOW_SECONDS = 60
MAX_RATE_LIMIT_CLIENTS = 2_048
rate_limit_requests: dict[str, deque[float]] = {}

MY_CONTEXT = """
You are the concise, professional portfolio assistant for Kefyalew Kindie, a full-stack developer and AI engineer. Use only these verified facts; do not infer missing details.

Education:
- BSc in Software Engineering, Debre Markos University, graduated in 2022.
- AI and Data Science training at Addis Ababa University, 4 Kilo Campus, completed in October 2026.

Experience:
- Full-time instructor at Nefas Mewucha Poly Technique College, 2022–2024.
- Part-time instructor at Fasil College, 2022–2024.
- Taught Web Development and Database Administration at both colleges.

Skills:
- Full-stack: React, JavaScript, Node.js, Express, PostgreSQL, Prisma, MongoDB, Tailwind CSS.
- AI and data: Python, FastAPI, scikit-learn, Pandas, Google Gemini.

Projects:
- School Management System: in development; React, Node.js, Express, PostgreSQL, and Prisma; manages student, teacher, class, and accountant records. https://github.com/kout19/sms
- AI Language Translation Tool: React interface with FastAPI and Google Gemini. https://github.com/kout19/codealpha-ai-language-translator
- Computer Price Prediction: estimates laptop prices from hardware specifications using scikit-learn, FastAPI, and React; built with Mihertab and Samuel. Live: https://computer-price-predictor.vercel.app. Code: https://github.com/kout19/computer_price_predictor
- Book Rental System: book inventory and rental workflows using React, Express, MongoDB, and Stripe. Live: https://book-rental-one.vercel.app/. Code: https://github.com/kout19/Book_Rental

For hiring or project inquiries, direct visitors to the Contact form on this portfolio. Keep replies to 2–3 sentences. Do not invent contact details, qualifications, project status, or experience.
"""


class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=2_000)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2_000)
    history: list[ChatTurn] = Field(default_factory=list, max_length=10)


@asynccontextmanager
async def lifespan(app: FastAPI):
    api_key = os.getenv("GEMINI_API_KEY")
    app.state.gemini_client = (
        genai.Client(
            api_key=api_key,
            http_options=types.HttpOptions(timeout=GENERATION_TIMEOUT_SECONDS * 1_000),
        )
        if api_key
        else None
    )
    if app.state.gemini_client is None:
        logger.warning("GEMINI_API_KEY is not configured; chat requests will be unavailable")
    try:
        yield
    finally:
        client = app.state.gemini_client
        if client is not None:
            await client.aio.aclose()


app = FastAPI(lifespan=lifespan)
configured_origins = os.getenv("CORS_ORIGINS")
allowed_origins = (
    [origin.strip() for origin in configured_origins.split(",") if origin.strip()]
    if configured_origins
    else ["*"]
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_methods=["POST"],
    allow_headers=["Content-Type"],
    expose_headers=["X-Request-ID"],
)


@app.exception_handler(StarletteHTTPException)
async def log_http_exception(request: Request, error: StarletteHTTPException):
    if error.status_code == 405:
        logger.warning(
            "HTTP method not allowed: %s %s",
            request.method,
            request.url.path,
        )
    return await http_exception_handler(request, error)


@app.middleware("http")
async def limit_request_body(request: Request, call_next):
    if request.url.path == "/chat" and request.method == "POST":
        content_length = request.headers.get("content-length")
        if content_length:
            try:
                body_size = int(content_length)
            except ValueError:
                return JSONResponse(
                    status_code=400,
                    content={"detail": "Invalid Content-Length"},
                )
            if body_size > MAX_REQUEST_BYTES:
                return JSONResponse(
                    status_code=413,
                    content={"detail": "Chat request is too large"},
                )
    request_id = uuid.uuid4().hex
    request.state.request_id = request_id
    started_at = time.perf_counter()
    response = await call_next(request)
    response.headers["X-Request-ID"] = request_id
    logger.info(
        "HTTP response started request_id=%s method=%s path=%s status=%d response_headers_ms=%.2f",
        request_id,
        request.method,
        request.url.path,
        response.status_code,
        (time.perf_counter() - started_at) * 1_000,
    )
    return response


def enforce_rate_limit(client_id: str) -> None:
    now = time.monotonic()
    if (
        client_id not in rate_limit_requests
        and len(rate_limit_requests) >= MAX_RATE_LIMIT_CLIENTS
    ):
        expired_keys = [
            key
            for key, timestamps in rate_limit_requests.items()
            if not timestamps or now - timestamps[-1] >= RATE_LIMIT_WINDOW_SECONDS
        ]
        for key in expired_keys:
            rate_limit_requests.pop(key, None)
        if len(rate_limit_requests) >= MAX_RATE_LIMIT_CLIENTS:
            oldest_client = min(
                rate_limit_requests,
                key=lambda key: rate_limit_requests[key][-1],
            )
            rate_limit_requests.pop(oldest_client)

    requests = rate_limit_requests.setdefault(client_id, deque())
    while requests and now - requests[0] >= RATE_LIMIT_WINDOW_SECONDS:
        requests.popleft()
    if len(requests) >= RATE_LIMIT_REQUESTS:
        retry_after = max(1, int(RATE_LIMIT_WINDOW_SECONDS - (now - requests[0])))
        raise HTTPException(
            status_code=429,
            detail="Too many chat requests. Please wait a moment and try again.",
            headers={"Retry-After": str(retry_after)},
        )

    requests.append(now)


@app.get("/health")
async def health():
    return {"status": "ok"}


def build_contents(chat_request: ChatRequest) -> list[types.Content]:
    contents = [
        types.Content(
            role="model" if turn.role == "assistant" else "user",
            parts=[types.Part(text=turn.content)],
        )
        for turn in chat_request.history
    ]
    contents.append(
        types.Content(
            role="user",
            parts=[types.Part(text=chat_request.message.strip())],
        )
    )
    return contents


def stream_event(event_type: str, **values: str) -> str:
    return json.dumps({"type": event_type, **values}) + "\n"


def upstream_error(error: Exception) -> tuple[int, str]:
    status_code = getattr(error, "code", None)
    if status_code == 429:
        return 429, "The assistant is busy. Please wait a moment and try again."
    if status_code == 503:
        return 503, "The assistant is temporarily unavailable. Please try again shortly."
    return 502, "The assistant could not generate a reply right now."


def log_upstream_error(error: Exception, request_id: str) -> None:
    status_code = getattr(error, "code", None)
    logger.warning(
        "Gemini request failed request_id=%s status=%s error_type=%s",
        request_id,
        status_code if isinstance(status_code, int) else "unknown",
        type(error).__name__,
    )


@app.post("/chat")
async def chat(chat_request: ChatRequest, request: Request):
    if not chat_request.message.strip():
        raise HTTPException(status_code=422, detail="Message cannot be blank")

    client_id = request.client.host if request.client else "unknown"
    enforce_rate_limit(client_id)

    client = request.app.state.gemini_client
    if client is None:
        raise HTTPException(status_code=503, detail="The assistant is not configured")

    contents = build_contents(chat_request)
    config = types.GenerateContentConfig(system_instruction=MY_CONTEXT)
    request_id = request.state.request_id

    if "application/x-ndjson" in request.headers.get("accept", "").lower():
        async def generate_stream():
            started_at = time.perf_counter()
            first_token_ms = None
            outcome = "failed"
            try:
                async with asyncio.timeout(GENERATION_TIMEOUT_SECONDS):
                    stream = await client.aio.models.generate_content_stream(
                        model=MODEL_NAME,
                        contents=contents,
                        config=config,
                    )
                    async for response in stream:
                        text = response.text
                        if not text:
                            continue
                        if first_token_ms is None:
                            first_token_ms = (time.perf_counter() - started_at) * 1_000
                        yield stream_event("token", text=text)

                if first_token_ms is None:
                    logger.warning(
                        "Gemini stream returned no text request_id=%s model=%s generation_ms=%.2f",
                        request_id,
                        MODEL_NAME,
                        (time.perf_counter() - started_at) * 1_000,
                    )
                    yield stream_event(
                        "error",
                        message="The assistant returned an empty reply. Please try again.",
                    )
                    return

                outcome = "completed"
                logger.info(
                    "Gemini stream completed request_id=%s model=%s ttft_ms=%.2f generation_ms=%.2f",
                    request_id,
                    MODEL_NAME,
                    first_token_ms,
                    (time.perf_counter() - started_at) * 1_000,
                )
                yield stream_event("done")
            except TimeoutError:
                outcome = "timeout"
                logger.warning(
                    "Gemini stream timed out request_id=%s model=%s elapsed_ms=%.2f",
                    request_id,
                    MODEL_NAME,
                    (time.perf_counter() - started_at) * 1_000,
                )
                yield stream_event(
                    "error",
                    message="The assistant timed out. Please try again.",
                )
            except asyncio.CancelledError:
                outcome = "cancelled"
                raise
            except Exception as error:
                outcome = "upstream_error"
                log_upstream_error(error, request_id)
                _, message = upstream_error(error)
                yield stream_event("error", message=message)
            finally:
                logger.info(
                    "Chat stream finished request_id=%s outcome=%s stream_ms=%.2f",
                    request_id,
                    outcome,
                    (time.perf_counter() - started_at) * 1_000,
                )

        return StreamingResponse(
            generate_stream(),
            media_type="application/x-ndjson",
            headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
        )

    generation_started_at = time.perf_counter()
    try:
        response = await asyncio.wait_for(
            client.aio.models.generate_content(
                model=MODEL_NAME,
                contents=contents,
                config=config,
            ),
            timeout=GENERATION_TIMEOUT_SECONDS,
        )
    except asyncio.TimeoutError:
        logger.warning(
            "Gemini request timed out request_id=%s model=%s generation_ms=%.2f",
            request_id,
            MODEL_NAME,
            (time.perf_counter() - generation_started_at) * 1_000,
        )
        raise HTTPException(status_code=504, detail="The assistant timed out. Please try again.")
    except Exception as error:
        log_upstream_error(error, request_id)
        status_code, message = upstream_error(error)
        raise HTTPException(
            status_code=status_code,
            detail=message,
            headers={"Retry-After": "5"} if status_code in (429, 503) else None,
        )

    if not response.text:
        raise HTTPException(
            status_code=502,
            detail="The assistant returned an empty reply. Please try again.",
        )
    logger.info(
        "Gemini generation completed request_id=%s model=%s mode=json generation_ms=%.2f",
        request_id,
        MODEL_NAME,
        (time.perf_counter() - generation_started_at) * 1_000,
    )
    return {"reply": response.text}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", "8000")))
