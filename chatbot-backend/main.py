import asyncio
import logging
import os
import time
from collections import deque
from contextlib import asynccontextmanager
from typing import Literal

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.exception_handlers import http_exception_handler
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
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
    return await call_next(request)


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


@app.post("/chat")
async def chat(chat_request: ChatRequest, request: Request):
    if not chat_request.message.strip():
        raise HTTPException(status_code=422, detail="Message cannot be blank")

    client_id = request.client.host if request.client else "unknown"
    enforce_rate_limit(client_id)

    client = request.app.state.gemini_client
    if client is None:
        raise HTTPException(status_code=503, detail="The assistant is not configured")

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

    try:
        response = await asyncio.wait_for(
            client.aio.models.generate_content(
                model=MODEL_NAME,
                contents=contents,
                config=types.GenerateContentConfig(system_instruction=MY_CONTEXT),
            ),
            timeout=GENERATION_TIMEOUT_SECONDS,
        )
    except asyncio.TimeoutError:
        raise HTTPException(status_code=504, detail="The assistant timed out. Please try again.")
    except Exception as error:
        logger.warning("Gemini request failed (%s)", type(error).__name__)
        raise HTTPException(
            status_code=502,
            detail="The assistant could not generate a reply right now.",
        )

    if not response.text:
        raise HTTPException(
            status_code=502,
            detail="The assistant returned an empty reply. Please try again.",
        )
    return {"reply": response.text}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", "8000")))
