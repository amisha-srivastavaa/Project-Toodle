"""Deterministic solution-leak detection and safe fallback guardrail."""

from dataclasses import dataclass, field
import logging
import re
from typing import Any


logger = logging.getLogger("toodle.guardrail")


SAFE_HINT_FALLBACKS = {
    "gentle": (
        "Think about the core invariant of the problem and trace a small example "
        "by hand before writing more code."
    ),
    "guided": (
        "Identify which data structure or algorithmic pattern helps avoid "
        "redundant work here, then outline the steps in plain English."
    ),
    "specific": (
        "Re-check the loop bounds, state updates, and edge cases in your current "
        "implementation. Some detailed feedback was withheld to avoid revealing "
        "a complete solution."
    ),
}

SAFE_APPROACH_FALLBACK = (
    "A detailed explanation was withheld because it appeared to reveal a full "
    "implementation. Focus on the high-level time/space trade-off and derive "
    "the steps independently."
)

_FENCED_BLOCK_RE = re.compile(r"```[\w+-]*\s*\n(.*?)```", re.DOTALL)
_FUNC_DEF_RE = re.compile(
    r"(?:"
    r"\bdef\s+\w+\s*\([^)]*\)\s*:|"
    r"\bclass\s+Solution\b|"
    r"\bfunction\s+\w+\s*\([^)]*\)\s*\{|"
    r"\b(?:public|private|protected)?\s*(?:static\s+)?[\w<>\[\]]+\s+\w+\s*\([^)]*\)\s*\{"
    r")"
)
_CONTROL_FLOW_RE = re.compile(r"\b(?:for|while|if|elif|else|switch|case)\b")
_RETURN_RE = re.compile(r"\breturn\b")
_DIRECT_SOLUTION_RE = re.compile(
    r"\b(?:"
    r"here(?:'s| is)\s+(?:the\s+)?(?:complete|full|working|final)\s+(?:solution|code|implementation)|"
    r"copy\s+(?:and\s+)?paste\s+this|"
    r"complete\s+(?:working\s+)?solution\s*:"
    r")\b",
    re.IGNORECASE,
)
_CODE_LINE_RE = re.compile(
    r"^\s*(?:"
    r"def\s+\w+|class\s+\w+|for\s*[\(\w]|while\s*[\(\w]|if\s*[\(\w]|"
    r"elif\s+|else\s*:|return\b|let\s+|const\s+|var\s+|int\s+\w+|"
    r"vector<|unordered_map<|HashMap<|public\s+|private\s+|"
    r"[\w\[\]]+\s*=\s*[^=]|[\w\]]+\s*\+=|\}\s*$|\{\s*$"
    r")"
)


@dataclass(frozen=True)
class GuardrailViolation:
    field: str
    reason: str
    action: str = "replace"


@dataclass
class GuardrailResult:
    is_safe: bool
    violations: list[GuardrailViolation] = field(default_factory=list)


def _count_nonempty_lines(text: str) -> int:
    return sum(1 for line in text.splitlines() if line.strip())


def _code_like_lines(text: str) -> list[str]:
    return [line for line in text.splitlines() if line.strip() and _CODE_LINE_RE.match(line)]


def inspect_text(text: str, field_name: str) -> list[GuardrailViolation]:
    """Inspect a single instructional text field for solution-leak patterns."""
    if not text or not isinstance(text, str):
        return []

    violations: list[GuardrailViolation] = []

    # 1. Fenced code blocks: require executable signals or high code density
    #    so pure conceptual pseudocode / step lists are not falsely flagged.
    fenced_blocks = [m.group(1) for m in _FENCED_BLOCK_RE.finditer(text)]
    for block in fenced_blocks:
        has_exec = bool(_CONTROL_FLOW_RE.search(block) or _RETURN_RE.search(block) or _FUNC_DEF_RE.search(block))
        block_code_lines = _code_like_lines(block)
        if _count_nonempty_lines(block) >= 5 and (has_exec or len(block_code_lines) >= 5):
            violations.append(
                GuardrailViolation(
                    field=field_name,
                    reason="Large executable code block detected.",
                )
            )
            return violations

    # 1b. Multiple small fenced blocks in one field that collectively reveal a solution
    if len(fenced_blocks) >= 2:
        combined_blocks = "\n".join(fenced_blocks)
        if (
            len(_code_like_lines(combined_blocks)) >= 5
            and _CONTROL_FLOW_RE.search(combined_blocks)
            and _RETURN_RE.search(combined_blocks)
        ):
            violations.append(
                GuardrailViolation(
                    field=field_name,
                    reason="Multiple code blocks collectively reveal a complete implementation.",
                )
            )
            return violations

    # 2. Complete function/method/class implementation with control flow + return
    if _FUNC_DEF_RE.search(text) and _RETURN_RE.search(text):
        code_lines = _code_like_lines(text)
        if len(code_lines) >= 3 or _CONTROL_FLOW_RE.search(text):
            violations.append(
                GuardrailViolation(
                    field=field_name,
                    reason="Complete function or class implementation detected.",
                )
            )
            return violations

    # 3. Direct copy-paste / full-solution framing paired with code lines
    code_lines = _code_like_lines(text)
    if _DIRECT_SOLUTION_RE.search(text) and (code_lines or "```" in text):
        violations.append(
            GuardrailViolation(
                field=field_name,
                reason="Direct copy-pasteable solution framing detected.",
            )
        )
        return violations

    # 4. Large inline code dump (>= 6 code-like lines with return/control flow)
    if len(code_lines) >= 6 and _CONTROL_FLOW_RE.search(text) and _RETURN_RE.search(text):
        violations.append(
            GuardrailViolation(
                field=field_name,
                reason="Multi-line executable implementation embedded in prose.",
            )
        )

    return violations


def apply_guardrail(result: dict[str, Any]) -> tuple[dict[str, Any], GuardrailResult]:
    """Validate AI-generated fields and replace any detected solution leaks."""
    if not isinstance(result, dict):
        return result, GuardrailResult(is_safe=True)

    sanitized = dict(result)
    violations: list[GuardrailViolation] = []

    # Inspect summary
    summary = sanitized.get("summary")
    if isinstance(summary, str):
        summary_violations = inspect_text(summary, "summary")
        if summary_violations:
            violations.extend(summary_violations)
            sanitized["summary"] = (
                "A detailed summary was withheld because it appeared to reveal a "
                "complete solution. Review the detected issues and progressive hints."
            )

    # Inspect individual hints
    raw_hints = sanitized.get("hints")
    new_hints: list[dict[str, Any]] = []
    combined_hint_code_lines = 0
    combined_hint_text_parts: list[str] = []

    if isinstance(raw_hints, list):
        for idx, hint in enumerate(raw_hints):
            if not isinstance(hint, dict):
                continue
            level = hint.get("level", "specific")
            content = hint.get("content", "")
            field_name = f"hints[{idx}]"
            hint_violations = inspect_text(content, field_name)
            if hint_violations:
                violations.extend(hint_violations)
                new_hints.append(
                    {
                        "level": level,
                        "content": SAFE_HINT_FALLBACKS.get(
                            level, SAFE_HINT_FALLBACKS["specific"]
                        ),
                    }
                )
            else:
                new_hints.append(dict(hint))
                if isinstance(content, str):
                    combined_hint_code_lines += len(_code_like_lines(content))
                    combined_hint_text_parts.append(content)

        # Cross-hint fragment detection
        combined_text = "\n".join(combined_hint_text_parts)
        if (
            combined_hint_code_lines >= 8
            and _CONTROL_FLOW_RE.search(combined_text)
            and _RETURN_RE.search(combined_text)
        ):
            violations.append(
                GuardrailViolation(
                    field="hints",
                    reason="Multiple hint fragments collectively reveal a complete implementation.",
                )
            )
            new_hints = [
                {
                    "level": hint.get("level", "specific"),
                    "content": SAFE_HINT_FALLBACKS.get(
                        hint.get("level", "specific"),
                        SAFE_HINT_FALLBACKS["specific"],
                    ),
                }
                for hint in new_hints
            ]

        sanitized["hints"] = new_hints

    # Inspect better_approach
    better_approach = sanitized.get("better_approach")
    if isinstance(better_approach, dict):
        ba_copy = dict(better_approach)
        for sub_field in ("explanation", "why_better"):
            val = ba_copy.get(sub_field)
            if isinstance(val, str):
                ba_violations = inspect_text(val, f"better_approach.{sub_field}")
                if ba_violations:
                    violations.extend(ba_violations)
                    ba_copy[sub_field] = SAFE_APPROACH_FALLBACK
        sanitized["better_approach"] = ba_copy

    # Inspect complexity.explanation
    complexity = sanitized.get("complexity")
    if isinstance(complexity, dict) and isinstance(complexity.get("explanation"), str):
        cx_violations = inspect_text(complexity["explanation"], "complexity.explanation")
        if cx_violations:
            violations.extend(cx_violations)
            cx_copy = dict(complexity)
            cx_copy["explanation"] = SAFE_APPROACH_FALLBACK
            sanitized["complexity"] = cx_copy

    # Inspect issues[].explanation / suggestion
    issues = sanitized.get("issues")
    if isinstance(issues, list):
        new_issues = []
        for idx, issue in enumerate(issues):
            if not isinstance(issue, dict):
                continue
            issue_copy = dict(issue)
            for sub_field in ("explanation", "suggestion"):
                val = issue_copy.get(sub_field)
                if isinstance(val, str):
                    i_violations = inspect_text(val, f"issues[{idx}].{sub_field}")
                    if i_violations:
                        violations.extend(i_violations)
                        issue_copy[sub_field] = (
                            "Detailed feedback withheld to avoid revealing a complete solution. "
                            "Review this region and trace a small test case."
                        )
            new_issues.append(issue_copy)
        sanitized["issues"] = new_issues

    # Inspect recommendations[].reason / suggested_focus
    recs = sanitized.get("recommendations")
    if isinstance(recs, list):
        new_recs = []
        for idx, rec in enumerate(recs):
            if not isinstance(rec, dict):
                continue
            rec_copy = dict(rec)
            for sub_field in ("reason", "suggested_focus"):
                val = rec_copy.get(sub_field)
                if isinstance(val, str):
                    r_violations = inspect_text(val, f"recommendations[{idx}].{sub_field}")
                    if r_violations:
                        violations.extend(r_violations)
                        rec_copy[sub_field] = (
                            "Practice this topic independently without referencing full implementations."
                        )
            new_recs.append(rec_copy)
        sanitized["recommendations"] = new_recs

    if violations:
        logger.warning(
            "Solution-leak guardrail triggered | count=%d | fields=%s",
            len(violations),
            ",".join(v.field for v in violations),
        )
        limitations = list(sanitized.get("limitations") or [])
        limitations.append(
            "Some generated feedback was withheld by Toodle's solution-leak guardrail "
            "to avoid revealing a complete solution."
        )
        sanitized["limitations"] = limitations

    return sanitized, GuardrailResult(is_safe=len(violations) == 0, violations=violations)
