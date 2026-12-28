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

For progressive output, send `Accept: application/x-ndjson` with the same
request body. Each newline-delimited event is a JSON object: `token` events
contain text fragments, followed by `done`; an `error` event contains a
sanitized user-facing message. Clients that omit this header continue to
receive the existing `{"reply":"..."}` JSON response.

The request is limited to 16 KiB, messages and history entries are bounded, and
each client IP is limited to 20 requests per minute per running worker. The
service returns `429` for client or Gemini rate limits, `502` for other Gemini
failures, `503` when the service is unavailable or `GEMINI_API_KEY` is missing,
and `504` when generation times out. Performance logs record response-header
latency, Gemini generation duration, first-token latency for streams, and stream
completion/cancellation without recording prompts, replies, or client IPs.
`/health` is a lightweight liveness endpoint. A host that scales instances to
zero can still have platform cold-start latency; compare measurements after
deployment to account for hosting and network conditions.