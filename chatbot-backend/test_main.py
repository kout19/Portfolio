import asyncio
import logging
import os
import unittest
from types import SimpleNamespace
from unittest.mock import patch

from fastapi.testclient import TestClient

import main


class FakeModels:
    def __init__(self):
        self.calls = []
        self.failure = None

    async def generate_content(self, **kwargs):
        self.calls.append(kwargs)
        if self.failure:
            raise self.failure
        return SimpleNamespace(text="Kefyalew builds full-stack and AI projects.")


class FakeClient:
    def __init__(self, **kwargs):
        self.config = kwargs
        self.models = FakeModels()
        self.aio = SimpleNamespace(models=self.models, aclose=self.aclose)

    async def aclose(self):
        return None


class ChatEndpointTests(unittest.TestCase):
    def setUp(self):
        main.rate_limit_requests.clear()
        self.fake_client = FakeClient()
        self.client_factory = patch("main.genai.Client", return_value=self.fake_client)
        self.model_name = patch("main.MODEL_NAME", "test-model")
        self.env = patch.dict(
            os.environ,
            {"GEMINI_API_KEY": "test-key", "GEMINI_MODEL": "test-model"},
        )
        self.client_factory.start()
        self.model_name.start()
        self.env.start()
        self.client = TestClient(main.app)
        self.client.__enter__()

    def tearDown(self):
        self.client.__exit__(None, None, None)
        self.env.stop()
        self.model_name.stop()
        self.client_factory.stop()

    def test_post_uses_configured_model_and_conversation_history(self):
        response = self.client.post(
            "/chat",
            json={
                "message": "What did I ask about?",
                "history": [
                    {"role": "user", "content": "Tell me about the projects."},
                    {"role": "assistant", "content": "There are four featured projects."},
                ],
            },
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json(),
            {"reply": "Kefyalew builds full-stack and AI projects."},
        )
        call = self.fake_client.models.calls[0]
        self.assertEqual(call["model"], "test-model")
        self.assertEqual([turn.role for turn in call["contents"]], ["user", "model", "user"])

    def test_model_failure_returns_a_sanitized_gateway_error(self):
        self.fake_client.models.failure = RuntimeError("private upstream details")

        response = self.client.post("/chat", json={"message": "Hello"})

        self.assertEqual(response.status_code, 502)
        self.assertNotIn("private upstream details", response.text)

    def test_generation_timeout_returns_gateway_timeout(self):
        self.fake_client.models.failure = asyncio.TimeoutError()

        response = self.client.post("/chat", json={"message": "Hello"})

        self.assertEqual(response.status_code, 504)

    def test_rate_limit_rejects_excess_requests(self):
        with patch("main.RATE_LIMIT_REQUESTS", 1):
            first = self.client.post("/chat", json={"message": "Hello"})
            second = self.client.post("/chat", json={"message": "Hello again"})

        self.assertEqual(first.status_code, 200)
        self.assertEqual(second.status_code, 429)
        self.assertIn("Retry-After", second.headers)

    def test_get_is_not_an_allowed_chat_method(self):
        with self.assertLogs("main", level=logging.WARNING) as captured:
            response = self.client.get("/chat", params={"user_message": "Hello"})

        self.assertEqual(response.status_code, 405)
        self.assertIn("HTTP method not allowed: GET /chat", captured.output[0])

    def test_request_body_size_is_limited(self):
        response = self.client.post(
            "/chat",
            content=" " * (main.MAX_REQUEST_BYTES + 1),
            headers={"Content-Type": "application/json"},
        )
        self.assertEqual(response.status_code, 413)


if __name__ == "__main__":
    unittest.main()
