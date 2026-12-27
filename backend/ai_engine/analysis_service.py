"""Coordinates static analysis and the configured AI provider."""

import logging
import re
from typing import Any, Optional

from ai_engine.ast_analyzer import analyze_python_ast
from ai_engine.multilang_analyzer import analyze_multilang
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


def _extract_code_signals(code: str, language: str = "") -> dict[str, bool]:
    """Detect reusable structural code signals using AST (Python) + regex heuristics."""
    text = code or ""
    signals = {
        "has_neg_guard": bool(re.search(r"<\s*0\b|<=\s*-1\b", text)),
        "has_digit_mod": bool(re.search(r"%\s*10\b", text)),
        "has_digit_div": bool(re.search(r"(?:/|//)\s*10\b|(?:/|//)=\s*10\b", text)),
        "has_wide_int": bool(re.search(r"\b(?:long\s+long|long)\b", text)),
        "has_equality_cmp": bool(re.search(r"==\s*\w+|\w+\s*==", text)),
        "has_nested_loop": bool(
            re.search(r"\b(?:for|while)\b[\s\S]{0,200}\b(?:for|while)\b", text)
        ),
        "has_hash_map": bool(
            re.search(
                r"\b(?:unordered_map|HashMap|dict|Map|set|unordered_set|HashSet)\b|\{\s*\}",
                text,
            )
        ),
        "has_stack": bool(
            re.search(r"\b(?:Stack<|deque\s*\()", text)
            or (
                re.search(r"\bstack\b", text, re.IGNORECASE)
                and re.search(r"\.(?:push|pop|append)\s*\(", text)
            )
        ),
        "has_binary_search": bool(
            re.search(r"\bmid\b", text)
            and re.search(r"\b(?:left|lo|low|l)\b", text, re.IGNORECASE)
            and re.search(r"\b(?:right|hi|high|r)\b", text, re.IGNORECASE)
            and re.search(r"(?:/|//)\s*2\b|>>\s*1\b", text)
        ),
        "has_two_pointers": bool(
            re.search(r"\b(?:left|l)\b", text)
            and re.search(r"\b(?:right|r)\b", text)
            and re.search(r"\b(?:while|for)\b", text)
        ),
        "has_sliding_window": bool(
            re.search(r"\b(?:window|left|start)\b", text, re.IGNORECASE)
            and re.search(r"\b(?:right|end)\b", text, re.IGNORECASE)
            and re.search(r"\b(?:while|for)\b", text)
            and re.search(r"\b(?:max|min)\s*\(", text)
        ),
        "has_greedy": bool(
            re.search(
                r"\b(?:min_?price|minPrice|max_?profit|maxProfit|best|cur_?min|cur_?max)\b",
                text,
            )
            or (
                re.search(r"\b(?:min|max)\s*\(", text)
                and re.search(r"\b(?:for|while)\b", text)
            )
        ),
        "has_sorting": bool(
            re.search(r"\b(?:sort|sorted|Arrays\.sort)\s*\(", text)
        ),
        "has_recursion": bool(
            re.search(r"\bdef\s+(\w+)\s*\([^)]*\):[\s\S]{0,400}\b\1\s*\(", text)
            or re.search(r"\b(\w+)\s*\([^)]*\)\s*\{[\s\S]{0,400}\b\1\s*\(", text)
        ),
    }

    lang = language.lower().strip()
    if lang in ("python", "py", "python3"):
        ast_res = analyze_python_ast(text)
        if ast_res.parsed:
            for key, val in ast_res.signals.items():
                signals[key] = bool(val)
    else:
        ml_res = analyze_multilang(text, lang)
        if ml_res is not None:
            for key, val in ml_res.signals.items():
                signals[key] = bool(val)

    return signals


def _build_contextual_static_hints(
    request: CodeRequest,
    static_issues: list[dict[str, Any]],
) -> tuple[list[dict[str, str]], Optional[dict[str, str]], Optional[dict[str, str]]]:
    """Generate deterministic, evidence-backed hints, approach notes, and complexity estimates."""
    title = (request.problem_title or "this problem").strip()
    signals = _extract_code_signals(request.code, request.language)

    if static_issues:
        first = static_issues[0]
        hints = [
            {
                "level": "gentle",
                "content": (
                    f"In '{title}', start by checking: {first['title'].lower()}."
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
        return hints, None, None

    # No static issues detected: build contextual observations from actual code signals
    observations: list[str] = []
    if signals["has_neg_guard"]:
        observations.append("rejects/handles negative inputs")
    if signals["has_digit_mod"] and signals["has_digit_div"]:
        observations.append("extracts digits using modulo/division by 10")
    if signals["has_equality_cmp"]:
        observations.append("compares values for equality")
    if signals["has_wide_int"]:
        observations.append("uses a wider integer type (long/long long) to mitigate 32-bit overflow")
    if signals["has_hash_map"]:
        observations.append("uses a hash-based structure for lookups")

    if signals["has_digit_mod"] and signals["has_digit_div"]:
        hints = [
            {
                "level": "gentle",
                "content": (
                    f"For '{title}', your code {', '.join(observations)}. "
                    "Verify how it handles 0, negative values, and numbers ending in 0 (e.g. 10)."
                ),
            },
            {
                "level": "guided",
                "content": (
                    "When reversing digits, trace whether the loop leaves the original input "
                    "preserved for comparison and whether trailing zeros behave as expected."
                ),
            },
            {
                "level": "specific",
                "content": (
                    "No suspicious faulty region was flagged by static analysis. "
                    + (
                        "Your use of a wider integer type helps reduce 32-bit overflow risk."
                        if signals["has_wide_int"]
                        else "Double-check for 32-bit integer overflow if the language uses fixed-width ints."
                    )
                ),
            },
        ]
        better_approach = {
            "approach": "Half-digit reversal (O(log10 n) time, O(1) space)",
            "explanation": (
                "Reversing only half the digits avoids constructing the full reversed number "
                "and works in 32-bit integers without needing a wider integer type."
            ),
            "why_better": (
                "Reduces overflow risk even on strict 32-bit constraints while keeping O(1) extra space."
            ),
        }
        complexity = {
            "time_complexity": "O(log10 n)",
            "space_complexity": "O(1)",
            "explanation": (
                "Estimated from the digit-division loop pattern (dividing by 10 each iteration). "
                "Not verified by execution."
            ),
        }
        return hints, better_approach, complexity

    if signals["has_binary_search"]:
        hints = [
            {
                "level": "gentle",
                "content": (
                    f"For '{title}', your code tracks search bounds and a midpoint. "
                    "Verify whether the loop condition should be `<` or `<=`."
                ),
            },
            {
                "level": "guided",
                "content": (
                    "Check how `left`/`right` update around `mid` so the search interval "
                    "strictly shrinks on every iteration and always terminates."
                ),
            },
            {
                "level": "specific",
                "content": (
                    "No suspicious faulty region was flagged by static analysis. "
                    "Confirm midpoint calculation avoids overflow in fixed-width int languages "
                    "and test single-element and target-not-found cases."
                ),
            },
        ]
        complexity = {
            "time_complexity": "O(log n)",
            "space_complexity": "O(1)",
            "explanation": "Estimated from binary-search midpoint halving pattern; not executed.",
        }
        return hints, None, complexity

    if signals["has_stack"]:
        hints = [
            {
                "level": "gentle",
                "content": (
                    f"For '{title}', your code uses a stack-like structure. "
                    "Verify both empty-stack pops and leftover items after traversal."
                ),
            },
            {
                "level": "guided",
                "content": (
                    "When matching opening and closing tokens, check that the popped item "
                    "matches the exact expected pair and that the stack is empty at the end."
                ),
            },
            {
                "level": "specific",
                "content": (
                    "No suspicious faulty region was flagged by static analysis. "
                    "Trace inputs that start with a closing symbol or contain unclosed openers."
                ),
            },
        ]
        complexity = {
            "time_complexity": "O(n)",
            "space_complexity": "O(n)",
            "explanation": "Estimated from single-pass stack usage; not executed.",
        }
        return hints, None, complexity

    if signals["has_hash_map"] and not signals["has_nested_loop"]:
        hints = [
            {
                "level": "gentle",
                "content": (
                    f"For '{title}', your code uses a hash-based lookup structure. "
                    "Check whether duplicate values or self-pairing can affect lookup order."
                ),
            },
            {
                "level": "guided",
                "content": (
                    "Verify whether you check for the needed complement/key before inserting "
                    "the current element, so indices are not accidentally reused."
                ),
            },
            {
                "level": "specific",
                "content": (
                    "No suspicious faulty region was flagged by static analysis. "
                    "Trace a case with duplicate values and a case with no matching pair."
                ),
            },
        ]
        complexity = {
            "time_complexity": "O(n) (average)",
            "space_complexity": "O(n)",
            "explanation": "Estimated from hash map/set lookup usage; not executed.",
        }
        return hints, None, complexity

    if signals["has_sliding_window"]:
        hints = [
            {
                "level": "gentle",
                "content": (
                    f"For '{title}', your code appears to use a sliding window. "
                    "Verify the exact window boundaries and what makes a window valid or invalid."
                ),
            },
            {
                "level": "guided",
                "content": (
                    "Check both the expand step (right pointer) and shrink step (left pointer) "
                    "to ensure window state stays accurate before updating the best answer."
                ),
            },
            {
                "level": "specific",
                "content": (
                    "No suspicious faulty region was flagged by static analysis. "
                    "Test empty, single-element, and all-equal inputs to confirm window termination."
                ),
            },
        ]
        complexity = {
            "time_complexity": "O(n) (estimated)",
            "space_complexity": "Unknown",
            "explanation": "Estimated from single-pass sliding-window traversal; not executed.",
        }
        return hints, None, complexity

    if signals["has_greedy"]:
        hints = [
            {
                "level": "gentle",
                "content": (
                    f"For '{title}', your code tracks a running best/extremum in a loop. "
                    "Verify the order of updating the running minimum/maximum vs. the answer."
                ),
            },
            {
                "level": "guided",
                "content": (
                    "Confirm that the greedy invariant holds for strictly decreasing or "
                    "flat inputs where no valid improvement exists."
                ),
            },
            {
                "level": "specific",
                "content": (
                    "No suspicious faulty region was flagged by static analysis. "
                    "Trace a single-element input and a strictly decreasing sequence."
                ),
            },
        ]
        complexity = {
            "time_complexity": "O(n)",
            "space_complexity": "O(1)",
            "explanation": "Estimated from single-pass greedy tracking; not executed.",
        }
        return hints, None, complexity

    if signals["has_two_pointers"]:
        hints = [
            {
                "level": "gentle",
                "content": (
                    f"For '{title}', your code uses two pointers (`left` / `right`). "
                    "Confirm pointer initialization and whether `<` or `<=` is the right termination condition."
                ),
            },
            {
                "level": "guided",
                "content": (
                    "Check which condition moves `left` forward vs. `right` backward so "
                    "every iteration strictly reduces the remaining search space."
                ),
            },
            {
                "level": "specific",
                "content": (
                    "No suspicious faulty region was flagged by static analysis. "
                    "Verify duplicate-skipping logic (if applicable) and minimum-size inputs."
                ),
            },
        ]
        complexity = {
            "time_complexity": "O(n) (estimated)",
            "space_complexity": "O(1)",
            "explanation": "Estimated from two-pointer traversal without extra containers; not executed.",
        }
        return hints, None, complexity

    if signals["has_sorting"]:
        hints = [
            {
                "level": "gentle",
                "content": (
                    f"For '{title}', your code sorts the input. "
                    "Check whether sorting is helpful and whether original indices still matter."
                ),
            },
            {
                "level": "guided",
                "content": (
                    "Confirm the ordering assumption your algorithm relies on after sorting, "
                    "and verify duplicate elements behave as expected."
                ),
            },
            {
                "level": "specific",
                "content": (
                    "No suspicious faulty region was flagged by static analysis. "
                    "Remember that sorting typically costs O(n log n) time and may mutate the input."
                ),
            },
        ]
        complexity = {
            "time_complexity": "O(n log n) (estimated)",
            "space_complexity": "Unknown",
            "explanation": "Estimated from sorting call; actual space depends on language sort implementation.",
        }
        return hints, None, complexity

    if signals["has_recursion"]:
        hints = [
            {
                "level": "gentle",
                "content": (
                    f"For '{title}', your code uses recursion. "
                    "Verify that every base case is reachable and returns the correct value."
                ),
            },
            {
                "level": "guided",
                "content": (
                    "Check that each recursive call strictly reduces the problem size "
                    "so the recursion always terminates without infinite calls."
                ),
            },
            {
                "level": "specific",
                "content": (
                    "No suspicious faulty region was flagged by static analysis. "
                    "Consider call-stack depth on worst-case constraints and whether memoization is needed."
                ),
            },
        ]
        complexity = {
            "time_complexity": "Unknown",
            "space_complexity": "O(h) stack (estimated)",
            "explanation": "Recursive call-stack usage scales with recursion depth h; not executed.",
        }
        return hints, None, complexity

    if signals["has_nested_loop"] and not signals["has_hash_map"]:
        hints = [
            {
                "level": "gentle",
                "content": (
                    f"For '{title}', your code appears to use nested loops. "
                    "Check the input constraints to see if quadratic time could hit TLE."
                ),
            },
            {
                "level": "guided",
                "content": (
                    "Ask whether the inner loop is repeatedly searching for a value that "
                    "could be remembered or narrowed down in a single pass."
                ),
            },
            {
                "level": "specific",
                "content": (
                    "No specific bug was flagged by static analysis, but review the nested "
                    "loop boundaries and redundant work."
                ),
            },
        ]
        complexity = {
            "time_complexity": "O(n^2) (estimated)",
            "space_complexity": "Unknown",
            "explanation": "Estimated from nested loop detection; not verified by execution.",
        }
        return hints, None, complexity

    hints = [
        {
            "level": "gentle",
            "content": (
                f"For '{title}', trace your code step by step on a normal case "
                "and a boundary case (such as 0, negative, or empty input)."
            ),
        },
        {
            "level": "guided",
            "content": (
                (
                    f"Observed code signals: {', '.join(observations)}. "
                    if observations
                    else ""
                )
                + "Check whether your state updates and loop conditions preserve the core invariant."
            ),
        },
        {
            "level": "specific",
            "content": (
                "Static analysis did not flag a specific faulty region. "
                "Review your return value and edge-case guards against the problem constraints."
            ),
        },
    ]
    return hints, None, None


def _static_only_fallback(
    request: CodeRequest,
    static_issues: list[dict[str, Any]],
    provider_name: str,
    failure_reason: str,
) -> dict[str, Any]:
    """Build a transparent, schema-valid response when the AI provider fails."""
    hints, better_approach, complexity = _build_contextual_static_hints(
        request, static_issues
    )
    if static_issues:
        count = len(static_issues)
        assessment = "has_issues"
        summary = (
            f"AI analysis is currently unavailable. Static analysis flagged "
            f"{count} potential issue{'s' if count != 1 else ''} in your "
            f"{request.language} submission for '{request.problem_title}'."
        )
    else:
        assessment = "unknown"
        summary = (
            "AI analysis is currently unavailable, and static analysis did not "
            "flag any known patterns. This does not confirm that your code is correct."
        )

    return {
        "success": True,
        "problem": request.problem_title,
        "language": request.language,
        "assessment": assessment,
        "summary": summary,
        "issues": list(static_issues),
        "hints": hints,
        "better_approach": better_approach,
        "complexity": complexity,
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
