import os
import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient
import hosted


class HostedTests(unittest.TestCase):
    def setUp(self):
        hosted.attempts.clear()
        self.client = TestClient(hosted.app)
        self.problem = {"title": "HTTP 429", "body": "Too many requests during sync"}
        self.headers = {"X-UI": "supportiq"}

    def submit(self, **overrides):
        return self.client.post(
            "/analyze", json={**self.problem, **overrides}, headers=self.headers
        )

    def test_input(self):
        self.assertEqual(
            self.client.post("/analyze", json=self.problem).status_code, 403
        )
        self.assertEqual(self.submit(name="Requester").status_code, 422)
        self.assertEqual(self.submit(body=" ").status_code, 422)
        self.assertEqual(self.submit(title="x" * 151).status_code, 422)

    @patch.dict(os.environ, GEMINI_API_KEY="")
    def test_no_key(self):
        self.assertFalse(self.client.get("/healthz").json()["gemini_configured"])
        result = self.submit().json()
        self.assertEqual(result["mode"], "Local fallback")
        self.assertEqual(result["source"], "KB-101")

    @patch.dict(os.environ, GEMINI_API_KEY="mock")
    @patch("engine.choose")
    def test_budget(self, choose):
        choose.return_value = {
            "id": "KB-101",
            "steps": ["Check limits", "Wait for reset", "Test a request"],
        }
        self.assertEqual(
            self.submit(title="Production down").json()["route"], "Escalated"
        )
        for _ in range(5):
            self.assertEqual(self.submit().json()["mode"], "Gemini + retrieval")
        self.assertEqual(self.submit().json()["mode"], "Local fallback")
        self.assertEqual(choose.call_count, 5)
