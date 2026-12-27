"""AI provider abstractions and implementations for Toodle."""

from abc import ABC, abstractmethod
import json
import logging
import socket
import time
from typing import Any, Optional
import urllib.error
import urllib.request

from pydantic import ValidationError

from ai_engine.prompt_builder import build_analysis_prompt
from analysis_schema import CodeAnalysisResponse
from config import settings


logger = logging.getLogger("toodle.provider")


class ProviderError(Exception):
    """Base exception for AI provider failures."""


class ProviderConnectionError(ProviderError, ConnectionError):
    """Raised when the backend cannot connect to the configured AI provider."""


class ProviderTimeoutError(ProviderError, TimeoutError):
    """Raised when a request to the configured AI provider times out."""


class ProviderResponseError(ProviderError):
    """Raised when the AI provider returns an invalid or unusable response."""


class AnalysisProvider(ABC):
    """Common interface for Toodle code-analysis providers."""

    provider_name: str

    @abstractmethod
    def generate_analysis(
        self,
        code: str,
        language: str,
        problem_title: str,
        problem_description: Optional[str] = None,
        examples: Optional[Any] = None,
        constraints: Optional[Any] = None,
        problem_url: Optional[str] = None,
    ) -> dict[str, Any]:
        """Generate a dictionary matching CodeAnalysisResponse."""


class MockAIProvider(AnalysisProvider):
    """Deterministic mock provider for testing and offline development."""

    provider_name = "mock"

    def __init__(self) -> None:
        self.last_prompt: Optional[str] = None

    def generate_analysis(
        self,
        code: str,
        language: str,
        problem_title: str,
        problem_description: Optional[str] = None,
        examples: Optional[Any] = None,
        constraints: Optional[Any] = None,
        problem_url: Optional[str] = None,
    ) -> dict[str, Any]:
        # Build the complete prompt for inspection and future AI integration
        self.last_prompt = build_analysis_prompt(
            code=code,
            language=language,
            problem_title=problem_title,
            problem_description=problem_description,
            examples=examples,
            constraints=constraints,
            problem_url=problem_url,
        )

        # Mock response: no real code analysis is performed
        return {
            "success": True,
            "problem": problem_title,
            "language": language,
            "assessment": "unknown",
            "summary": (
                "Toodle successfully received your code and "
                "problem context. This is mock feedback; "
                "actual code analysis is not enabled yet."
            ),
            "issues": [],
            "hints": [
                {
                    "level": "gentle",
                    "content": "Start by understanding what the problem expects.",
                },
                {
                    "level": "guided",
                    "content": "Trace your code using one of the provided examples.",
                },
                {
                    "level": "specific",
                    "content": (
                        "Check how your implementation handles "
                        "boundary cases and the given constraints."
                    ),
                },
            ],
            "better_approach": None,
            "complexity": {
                "time_complexity": "Not evaluated",
                "space_complexity": "Not evaluated",
                "explanation": (
                    "Complexity analysis will be available "
                    "when the actual AI analysis engine is integrated."
                ),
            },
            "recommendations": [
                {
                    "topic": "Problem-solving and DSA fundamentals",
                    "reason": "Build confidence in analysing problem requirements.",
                    "suggested_focus": "Practise dry runs and edge-case analysis.",
                }
            ],
            "limitations": [
                "Mock provider is currently active.",
                "The submitted code has not been genuinely analysed.",
                "The code has not been executed against test cases.",
            ],
        }


class OllamaProvider(AnalysisProvider):
    """Local AI provider backed by an Ollama /api/chat HTTP endpoint."""

    provider_name = "ollama"

    def __init__(
        self,
        base_url: Optional[str] = None,
        model: Optional[str] = None,
        timeout_seconds: Optional[float] = None,
    ) -> None:
        raw_base = base_url if base_url is not None else settings.ollama_base_url
        self.base_url = raw_base.strip().rstrip("/") or "http://127.0.0.1:11434"
        self.model = (model if model is not None else settings.ollama_model).strip()
        self.timeout_seconds = (
            timeout_seconds
            if timeout_seconds is not None
            else settings.ollama_timeout_seconds
        )
        self.endpoint = f"{self.base_url}/api/chat"

    def _build_request(self, prompt: str) -> urllib.request.Request:
        payload = {
            "model": self.model,
            "messages": [{"role": "user", "content": prompt}],
            "format": "json",
            "stream": False,
        }
        data = json.dumps(payload).encode("utf-8")
        return urllib.request.Request(
            self.endpoint,
            data=data,
            headers={"Content-Type": "application/json"},
            method="POST",
        )

    def generate_analysis(
        self,
        code: str,
        language: str,
        problem_title: str,
        problem_description: Optional[str] = None,
        examples: Optional[Any] = None,
        constraints: Optional[Any] = None,
        problem_url: Optional[str] = None,
    ) -> dict[str, Any]:
        if not self.model:
            raise ProviderError(
                "OLLAMA_MODEL is not configured. Set OLLAMA_MODEL to an installed local model."
            )

        prompt = build_analysis_prompt(
            code=code,
            language=language,
            problem_title=problem_title,
            problem_description=problem_description,
            examples=examples,
            constraints=constraints,
            problem_url=problem_url,
        )
        request = self._build_request(prompt)
        start_time = time.perf_counter()

        try:
            with urllib.request.urlopen(request, timeout=self.timeout_seconds) as response:
                raw_body = response.read().decode("utf-8")
        except (TimeoutError, socket.timeout) as exc:
            logger.warning(
                "Ollama request timed out | model=%s | timeout_s=%s",
                self.model,
                self.timeout_seconds,
            )
            raise ProviderTimeoutError(
                f"Ollama request timed out after {self.timeout_seconds}s."
            ) from exc
        except urllib.error.HTTPError as exc:
            logger.warning(
                "Ollama HTTP error | model=%s | status=%s",
                self.model,
                exc.code,
            )
            raise ProviderResponseError(
                f"Ollama returned HTTP {exc.code}."
            ) from exc
        except urllib.error.URLError as exc:
            if isinstance(exc.reason, (TimeoutError, socket.timeout)):
                logger.warning(
                    "Ollama request timed out | model=%s | timeout_s=%s",
                    self.model,
                    self.timeout_seconds,
                )
                raise ProviderTimeoutError(
                    f"Ollama request timed out after {self.timeout_seconds}s."
                ) from exc
            logger.warning(
                "Ollama connection failed | base_url=%s | model=%s",
                self.base_url,
                self.model,
            )
            raise ProviderConnectionError(
                f"Could not connect to Ollama at {self.base_url}."
            ) from exc
        except UnicodeDecodeError as exc:
            raise ProviderResponseError("Ollama response was not valid UTF-8.") from exc

        elapsed_ms = (time.perf_counter() - start_time) * 1000
        logger.info(
            "Ollama response received | model=%s | elapsed_ms=%.1f",
            self.model,
            elapsed_ms,
        )

        try:
            envelope = json.loads(raw_body)
        except json.JSONDecodeError as exc:
            raise ProviderResponseError("Ollama HTTP response was not valid JSON.") from exc

        if not isinstance(envelope, dict):
            raise ProviderResponseError("Ollama HTTP response must be a JSON object.")

        message = envelope.get("message")
        content = message.get("content") if isinstance(message, dict) else None
        if not isinstance(content, str) or not content.strip():
            raise ProviderResponseError("Ollama response did not contain message content.")

        try:
            parsed = json.loads(content)
        except json.JSONDecodeError as exc:
            raise ProviderResponseError("Ollama model content was not valid JSON.") from exc

        if not isinstance(parsed, dict):
            raise ProviderResponseError("Ollama model content must be a JSON object.")

        try:
            validated = CodeAnalysisResponse(**parsed)
        except ValidationError as exc:
            raise ProviderResponseError(
                f"Ollama response failed schema validation ({exc.error_count()} error(s))."
            ) from exc

        return validated.model_dump()
