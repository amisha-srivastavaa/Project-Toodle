import json
import unittest
from unittest.mock import MagicMock, patch
import urllib.error

from ai_engine.provider import (
    MockAIProvider,
    OllamaProvider,
    ProviderConnectionError,
    ProviderError,
    ProviderResponseError,
    ProviderTimeoutError,
)
from analysis_schema import CodeAnalysisResponse


def _valid_model_payload():
    return {
        "success": True,
        "problem": "Two Sum",
        "language": "python",
        "assessment": "needs_review",
        "summary": "Check loop bounds.",
        "issues": [],
        "hints": [{"level": "gentle", "content": "Review indices."}],
        "better_approach": None,
        "complexity": None,
        "recommendations": [],
        "limitations": ["Not executed against test cases."],
    }


def _mock_urlopen_response(body_dict):
    resp = MagicMock()
    resp.read.return_value = json.dumps(body_dict).encode("utf-8")
    resp.__enter__.return_value = resp
    resp.__exit__.return_value = False
    return resp


class TestProviders(unittest.TestCase):
    def test_mock_provider_returns_valid_schema(self):
        provider = MockAIProvider()
        result = provider.generate_analysis(
            code="x = 1",
            language="python",
            problem_title="Test",
        )
        validated = CodeAnalysisResponse(**result)
        self.assertEqual(provider.provider_name, "mock")
        self.assertTrue(validated.success)
        self.assertIsNotNone(provider.last_prompt)

    def test_ollama_provider_requires_model(self):
        provider = OllamaProvider(model="")
        with self.assertRaises(ProviderError):
            provider.generate_analysis(
                code="secret_user_code_123",
                language="python",
                problem_title="Two Sum",
            )

    @patch("ai_engine.provider.urllib.request.urlopen")
    def test_ollama_provider_valid_response_and_request_shape(self, mock_urlopen):
        mock_urlopen.return_value = _mock_urlopen_response(
            {"message": {"content": json.dumps(_valid_model_payload())}}
        )
        provider = OllamaProvider(
            base_url="http://127.0.0.1:11434",
            model="test-model",
            timeout_seconds=10.0,
        )
        result = provider.generate_analysis(
            code="def solve(): pass",
            language="python",
            problem_title="Two Sum",
        )
        validated = CodeAnalysisResponse(**result)
        self.assertEqual(validated.assessment, "needs_review")

        req_arg = mock_urlopen.call_args.args[0]
        self.assertEqual(req_arg.full_url, "http://127.0.0.1:11434/api/chat")
        sent_body = json.loads(req_arg.data.decode("utf-8"))
        self.assertEqual(sent_body["model"], "test-model")
        self.assertEqual(sent_body["format"], "json")
        self.assertFalse(sent_body["stream"])

    @patch("ai_engine.provider.urllib.request.urlopen")
    def test_ollama_invalid_model_json_raises_response_error(self, mock_urlopen):
        mock_urlopen.return_value = _mock_urlopen_response(
            {"message": {"content": "not valid json"}}
        )
        provider = OllamaProvider(model="test-model")
        with self.assertRaises(ProviderResponseError) as ctx:
            provider.generate_analysis(
                code="SENSITIVE_TOKEN_XYZ",
                language="python",
                problem_title="Two Sum",
            )
        self.assertNotIn("SENSITIVE_TOKEN_XYZ", str(ctx.exception))

    @patch("ai_engine.provider.urllib.request.urlopen")
    def test_ollama_missing_message_content_raises(self, mock_urlopen):
        mock_urlopen.return_value = _mock_urlopen_response({"message": {}})
        provider = OllamaProvider(model="test-model")
        with self.assertRaises(ProviderResponseError):
            provider.generate_analysis(code="x = 1", language="python", problem_title="T")

    @patch("ai_engine.provider.urllib.request.urlopen")
    def test_ollama_http_error_raises_response_error(self, mock_urlopen):
        mock_urlopen.side_effect = urllib.error.HTTPError(
            url="http://127.0.0.1:11434/api/chat",
            code=500,
            msg="Internal Server Error",
            hdrs=None,  # type: ignore[arg-type]
            fp=None,
        )
        provider = OllamaProvider(model="test-model")
        with self.assertRaises(ProviderResponseError):
            provider.generate_analysis(code="x = 1", language="python", problem_title="T")

    @patch("ai_engine.provider.urllib.request.urlopen")
    def test_ollama_connection_error_raises(self, mock_urlopen):
        mock_urlopen.side_effect = urllib.error.URLError("Connection refused")
        provider = OllamaProvider(model="test-model")
        with self.assertRaises(ProviderConnectionError):
            provider.generate_analysis(code="x = 1", language="python", problem_title="T")

    @patch("ai_engine.provider.urllib.request.urlopen")
    def test_ollama_timeout_raises(self, mock_urlopen):
        mock_urlopen.side_effect = TimeoutError("timed out")
        provider = OllamaProvider(model="test-model")
        with self.assertRaises(ProviderTimeoutError):
            provider.generate_analysis(code="x = 1", language="python", problem_title="T")

    @patch("ai_engine.provider.urllib.request.urlopen")
    def test_ollama_invalid_schema_raises_response_error(self, mock_urlopen):
        bad_payload = _valid_model_payload()
        bad_payload["assessment"] = "not_a_valid_literal"
        mock_urlopen.return_value = _mock_urlopen_response(
            {"message": {"content": json.dumps(bad_payload)}}
        )
        provider = OllamaProvider(model="test-model")
        with self.assertRaises(ProviderResponseError):
            provider.generate_analysis(code="x = 1", language="python", problem_title="T")


if __name__ == "__main__":
    unittest.main()
