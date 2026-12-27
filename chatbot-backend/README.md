# FastAPI portfolio assistant

Install the declared dependencies, set `GEMINI_API_KEY` in the environment, and
run `uvicorn main:app --host 0.0.0.0 --port 8000`. The service uses
`GEMINI_MODEL` when set and otherwise explicitly selects `gemini-2.5-flash`; it
does not discover model names during startup. Set `CORS_ORIGINS` to a
comma-separated list of allowed frontend origins when deploying.

Send chat requests to `POST /chat` as JSON:

```json
{
  "message": "What projects has Kefyalew built?",
  "history": [
    { "role": "user", "content": "Tell me about his work." },
    { "role": "assistant", "content": "He has built full-stack and AI projects." }
  ]
}
```

The request is limited to 16 KiB, messages and history entries are bounded, and
each client IP is limited to 20 requests per minute per running worker. The
service returns `429` for rate limits, `502` for Gemini failures, `503` when
`GEMINI_API_KEY` is missing, and `504` when generation times out. `/health` is a
lightweight liveness endpoint. A host that scales instances to zero can still
have platform cold-start latency; model discovery and synchronous generation
have been removed, but a deployed service must be measured to quantify its
cold-start behavior.