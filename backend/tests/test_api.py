import unittest
from unittest.mock import patch

import main
from ai_engine.provider import MockAIProvider
from analysis_schema import CodeRequest


class TestAPI(unittest.TestCase):
    def test_home_endpoint(self):
        res = main.home()
        self.assertEqual(res, {"message": "Welcome to Toodle Backend"})

    @patch("main._check_ollama_reachable", return_value=True)
    @patch.object(main, "analysis_service")
    def test_health_ollama_available(self, mock_service, _mock_reach):
        mock_service.provider_name = "ollama"
        res = main.health_check()
        self.assertEqual(res["status"], "healthy")
        self.assertEqual(res["ai"]["active_provider"], "ollama")
        self.assertTrue(res["ai"]["available"])
        self.assertTrue(res["ai"]["ollama_reachable"])

    @patch("main._check_ollama_reachable", return_value=False)
    @patch.object(main, "analysis_service")
    def test_health_ollama_offline(self, mock_service, _mock_reach):
        mock_service.provider_name = "ollama"
        res = main.health_check()
        self.assertEqual(res["status"], "healthy")
        self.assertEqual(res["ai"]["active_provider"], "offline")
        self.assertFalse(res["ai"]["available"])
        self.assertFalse(res["ai"]["ollama_reachable"])

    @patch.object(main, "analysis_service")
    def test_health_mock_provider(self, mock_service):
        mock_service.provider_name = "mock"
        res = main.health_check()
        self.assertEqual(res["ai"]["active_provider"], "mock")
        self.assertIn("mock", res["ai"]["message"].lower())

    @patch.object(main, "analysis_service")
    def test_analyze_endpoint_with_mock_service(self, mock_service):
        mock_provider = MockAIProvider()
        mock_service.analyze.return_value = mock_provider.generate_analysis(
            code="x = 1",
            language="python",
            problem_title="Two Sum",
        )
        req = CodeRequest(
            code="x = 1",
            language="python",
            problem_title="Two Sum",
        )
        resp = main.analyze_code(req)
        self.assertTrue(resp.success)
        self.assertEqual(resp.problem, "Two Sum")


if __name__ == "__main__":
    unittest.main()
