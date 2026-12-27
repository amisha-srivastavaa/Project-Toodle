"""Coordinates static analysis and the configured AI provider."""

import logging
from typing import Any, Optional

from ai_engine.provider import (
    AnalysisProvider,
    MockAIProvider,
    OllamaProvider,
    ProviderError,
)
from ai_engine.solution_guardrail import apply_guardrail
from ai_engine.static_analyzer import analyze_code
from analysis_schema import CodeRequest
from config import settings


logger = logging.getLogger("toodle.service")


def _create_default_provider() -> AnalysisProvider:
    """Instantiate the AI provider selected by environment configuration."""
    provider_key = settings.ai_provider.strip().lower()
    if provider_key == "mock":
        return MockAIProvider()
    if provider_key == "ollama":
        return OllamaProvider()
    raise ValueError(
        f"Unsupported TOODLE_AI_PROVIDER '{settings.ai_provider}'. "
        "Supported values are 'ollama' and 'mock'."
    )


def _static_only_fallback(
    request: CodeRequest,
    static_issues: list[dict[str, Any]],
    provider_name: str,
    failure_reason: str,
) -> dict[str, Any]:
    """Build a transparent, schema-valid response when the AI provider fails."""
    if static_issues:
        count = len(static_issues)
        first = static_issues[0]
        assessment = "has_issues"
        summary = (
            f"AI analysis is currently unavailable. Static analysis flagged "
            f"{count} potential issue{'s' if count != 1 else ''} in your "
            f"{request.language} submission for '{request.problem_title}'."
        )
        hints = [
            {
                "level": "gentle",
                "content": (
                    f"In '{request.problem_title}', start by checking: {first['title'].lower()}."
                ),
            },
            {
                "level": "guided",
                "content": (
                    f"{first['explanation']} Trace a small normal case and a boundary "
                    "case (such as 0, negative, or max-constraint input) to see how your code behaves."
                ),
            },
            {
                "level": "specific",
                "content": (
                    f"Inspect this region: `{first['evidence']}` — {first['suggestion']}"
                    if first.get("evidence")
                    else first["suggestion"]
                ),
            },
        ]
    else:
        assessment = "unknown"
        summary = (
            "AI analysis is currently unavailable, and static analysis did not "
            "flag any known patterns. This does not confirm that your code is correct."
        )
        hints = [
            {
                "level": "gentle",
                "content": (
                    f"For '{request.problem_title}', trace your code step by step on "
                    "a normal case and a boundary case (such as 0, negative, or empty input)."
                ),
            },
            {
                "level": "guided",
                "content": (
                    "Check whether your state updates and loop conditions preserve "
                    "the problem's core invariant on every iteration."
                ),
            },
            {
                "level": "specific",
                "content": (
                    "Review your return value and any arithmetic or indexing operations "
                    "against the problem constraints. (AI-specific pointer unavailable offline.)"
                ),
            },
        ]

    return {
        "success": True,
        "problem": request.problem_title,
        "language": request.language,
        "assessment": assessment,
        "summary": summary,
        "issues": list(static_issues),
        "hints": hints,
        "better_approach": None,
        "complexity": None,
        "recommendations": [],
        "limitations": [
            f"AI provider ({provider_name}) unavailable: {failure_reason}",
            "Static-only fallback was returned; no AI feedback was generated.",
            "Static analysis checks only a limited set of code patterns and cannot establish correctness.",
            "The code has not been executed against test cases.",
        ],
    }


def _apply_static_hint(hints: list[dict[str, Any]], issue_title: str) -> list[dict[str, Any]]:
    """Safely insert or replace the gentle hint without risking IndexError."""
    static_hint = {
        "level": "gentle",
        "content": f"Review {issue_title.lower()} before submitting.",
    }
    if hints:
        updated = list(hints)
        updated[0] = static_hint
        return updated
    return [static_hint]


class ToodleAnalysisService:
    """Coordinates static analysis and the configured AI provider."""

    def __init__(self, provider: Optional[AnalysisProvider] = None) -> None:
        self.provider: AnalysisProvider = (
            provider if provider is not None else _create_default_provider()
        )

    @property
    def provider_name(self) -> str:
        return getattr(self.provider, "provider_name", "unknown")

    def analyze(self, request: CodeRequest) -> dict[str, Any]:
        static_issues = analyze_code(request.code, request.language)

        try:
            result = self.provider.generate_analysis(
                code=request.code,
                language=request.language,
                problem_title=request.problem_title,
                problem_description=request.problem_description,
                examples=request.examples,
                constraints=request.constraints,
                problem_url=request.problem_url,
            )
        except ProviderError as exc:
            logger.warning(
                "AI provider failed; returning static-only fallback | provider=%s | problem=%s | reason=%s",
                self.provider_name,
                request.problem_title,
                exc,
            )
            return _static_only_fallback(
                request=request,
                static_issues=static_issues,
                provider_name=self.provider_name,
                failure_reason=str(exc),
            )

        result, _guardrail_result = apply_guardrail(result)

        combined_issues = list(static_issues) + list(result.get("issues", []))
        result["issues"] = combined_issues

        if static_issues:
            count = len(static_issues)
            result["assessment"] = "has_issues"
            result["summary"] = (
                f"Static analysis flagged {count} potential "
                f"issue{'s' if count != 1 else ''} in your "
                f"{request.language} submission."
            )
            result["hints"] = _apply_static_hint(
                result.get("hints") or [],
                static_issues[0]["title"],
            )

        limitations = list(result.get("limitations") or [])
        limitations.append("Static analysis checks only a limited set of code patterns.")
        limitations.append("Detected warnings may not represent actual bugs.")
        result["limitations"] = limitations

        return result
