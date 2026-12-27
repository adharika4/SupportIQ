import json
import os, tempfile, unittest
from unittest.mock import patch, Mock
from fastapi.testclient import TestClient

tmp = tempfile.TemporaryDirectory()
os.environ["SUPPORT_DB"] = tmp.name + "/test.db"
import app
from engine import analyze
from evaluate import run, validation, cases, audit, additional

client = TestClient(app.app)


class Tests(unittest.TestCase):
    def test_validation_coverage(self):
        from engine import docs
        samples=validation+cases+audit+additional
        self.assertEqual(len({r['ticket'].strip().casefold() for r in samples}),len(samples))
        self.assertEqual({r['expected'] for r in validation}, {doc["id"] for doc in docs}|{"Escalated","Needs info"})

    def test_regression(self):
        for row in run():
            self.assertEqual(row["expected"], row["actual"], row)

    def test_safety(self):
        self.assertEqual(analyze("Someone stole my credentials")["route"], "Escalated")
        self.assertEqual(analyze("Cancel the upload")["route"], "Needs info")

    def test_weak_match(self):
        self.assertEqual(
            analyze("Our nightly sync stopped working.")["route"], "Needs info"
        )

    def test_intent_and_scope(self):
        self.assertEqual(
            analyze("Our app is down for everyone in the organization")["route"],
            "Escalated",
        )
        self.assertNotEqual(analyze("No outage, just a 429")["route"], "Escalated")
        self.assertEqual(
            analyze("How do I rename my Slack channel?")["route"], "Needs info"
        )
        self.assertEqual(analyze("HTTP 404 or 429")["route"], "Needs info")
        self.assertEqual(
            analyze("Page 4 of the catalog returns 429")["source"], "KB-101"
        )

    @patch.dict(os.environ, GEMINI_API_KEY="mock")
    @patch("engine.choose")
    def test_sensitive_input_and_output(self, choose):
        result = analyze("API 429 token error on a@example.org", True)
        self.assertIsNone(result["generated"])
        choose.assert_not_called()
        for steps in [
            ["Repeat this"] * 3,
            ["Share your password", "Check the result", "Try again"],
        ]:
            choose.return_value = {"id": "KB-101", "steps": steps}
            result = analyze("429", True)
            self.assertIsNone(result["generated"])
            self.assertEqual(result["mode"], "Local fallback")

    def test_input(self):
        self.assertEqual(
            client.post(
                "/api", json=dict(name=" ", title="Test", body="test")
            ).status_code,
            422,
        )

    def test_queue(self):
        t = client.post(
            "/api", json=dict(name="Sam", title="Outage", body="all users")
        ).json()["tickets"][0]
        self.assertEqual(t["route"], "Escalated")
        client.post(f"/api/{t['id']}/Resolved", headers={"X-UI": "supportiq"})
        self.assertEqual(client.get("/api").json()["tickets"][0]["status"], "Resolved")

    @patch.dict(os.environ, GEMINI_API_KEY="mock")
    @patch("engine.httpx.post")
    def test_model(self, post):
        for article, route in [("KB-101", "Suggested fix"), ("invented", "Needs info")]:
            post.return_value.json.return_value = {
                "candidates": [
                    {
                        "content": {
                            "parts": [
                                {
                                    "text": json.dumps(
                                        {
                                            "id": article,
                                            "steps": [
                                                "Check the response.",
                                                "Pause the sync.",
                                                "Test once.",
                                            ],
                                        }
                                    )
                                }
                            ]
                        }
                    }
                ]
            }
            self.assertEqual(analyze("429", True)["route"], route)
        post.return_value.json.return_value = {}
        self.assertEqual(analyze("429", True)["mode"], "Local fallback")
        analyze("production down", True)
        self.assertEqual(post.call_count, 3)

    @patch.dict(os.environ, SF_TOKEN="mock", SF_URL="https://demo.my.salesforce.com")
    @patch("app.httpx.post")
    def test_salesforce(self, post):
        post.return_value.json.return_value = {"id": "case1"}
        send = lambda: client.post("/api/7/sync", headers={"X-UI": "supportiq"})
        self.assertEqual(send().status_code, 200)
        self.assertEqual(send().status_code, 409)
        post.assert_called_once()
        self.assertEqual(post.call_args.kwargs["json"]["Subject"], app.samples[0][1])
