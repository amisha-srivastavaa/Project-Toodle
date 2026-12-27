"""Zero-dependency structural/lexical analyzer for C++, Java, and JavaScript.

NOTE: This module uses comment/string stripping and multi-signal lexical checks.
It is NOT a full AST parser and never executes submitted code.
"""

from dataclasses import dataclass, field
import re


@dataclass
class MultiLangResult:
    """Structural signals extracted from non-Python source code."""

    language: str
    method: str = "structural_lexical"
    signals: dict[str, bool] = field(default_factory=dict)
    confidence: dict[str, float] = field(default_factory=dict)


_BLOCK_COMMENT_RE = re.compile(r"/\*.*?\*/", re.DOTALL)
_LINE_COMMENT_RE = re.compile(r"//[^\n]*")
_STRING_RE = re.compile(r'"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\'|`(?:\\.|[^`\\])*`')


def strip_comments_and_strings(code: str) -> str:
    """Remove comments and string literals to avoid keyword false positives."""
    cleaned = _BLOCK_COMMENT_RE.sub(" ", code or "")
    cleaned = _LINE_COMMENT_RE.sub(" ", cleaned)
    cleaned = _STRING_RE.sub('""', cleaned)
    return cleaned


def normalize_language(language: str) -> str:
    lang = (language or "").strip().lower()
    if lang in ("cpp", "c++", "cc", "cxx"):
        return "cpp"
    if lang == "java":
        return "java"
    if lang in ("javascript", "js", "node"):
        return "javascript"
    if lang in ("python", "py", "python3"):
        return "python"
    return lang or "unknown"


def _has_binary_search(text: str) -> bool:
    return bool(
        re.search(r"\b(?:while|for)\b", text)
        and re.search(r"\bmid\b", text)
        and re.search(r"\b(?:left|lo|low|l)\b", text, re.IGNORECASE)
        and re.search(r"\b(?:right|hi|high|r)\b", text, re.IGNORECASE)
        and re.search(r"(?:/|//)\s*2\b|>>\s*1\b", text)
    )


def _has_sliding_window(text: str) -> bool:
    return bool(
        re.search(r"\b(?:while|for)\b", text)
        and re.search(r"\b(?:window|left|start)\b", text, re.IGNORECASE)
        and re.search(r"\b(?:right|end)\b", text, re.IGNORECASE)
        and re.search(r"\b(?:Math\.max|Math\.min|max|min)\s*\(", text)
    )


def _has_two_pointers(text: str) -> bool:
    return bool(
        re.search(r"\b(?:while|for)\b", text)
        and re.search(r"\b(?:left|l)\b", text)
        and re.search(r"\b(?:right|r)\b", text)
        and re.search(r"\+\+|--|\+=\s*1|-=\s*1", text)
    )


def _has_recursion_c_like(text: str) -> bool:
    for match in re.finditer(r"\b(\w+)\s*\([^;{]*\)\s*\{", text):
        fn_name = match.group(1)
        if fn_name in {"if", "for", "while", "switch", "catch", "function"}:
            continue
        body_slice = text[match.end() : match.end() + 450]
        if re.search(rf"\b{re.escape(fn_name)}\s*\(", body_slice):
            return True
    for match in re.finditer(r"\bfunction\s+(\w+)\s*\([^;{]*\)\s*\{", text):
        fn_name = match.group(1)
        body_slice = text[match.end() : match.end() + 450]
        if re.search(rf"\b{re.escape(fn_name)}\s*\(", body_slice):
            return True
    return False


def analyze_multilang(code: str, language: str) -> MultiLangResult | None:
    """Analyze C++, Java, or JavaScript code using comment-stripped lexical checks."""
    norm = normalize_language(language)
    if norm not in {"cpp", "java", "javascript"}:
        return None

    if not code or not code.strip():
        return MultiLangResult(language=norm, signals={}, confidence={})

    text = strip_comments_and_strings(code)
    signals: dict[str, bool] = {}

    if norm == "cpp":
        signals["has_hash_map"] = bool(
            re.search(r"\b(?:unordered_map|unordered_set|map|set)\s*<", text)
        )
        signals["has_stack"] = bool(
            re.search(r"\bstack\s*<", text)
            and re.search(r"\.(?:push|pop)\s*\(", text)
        )
        signals["has_queue"] = bool(
            re.search(r"\bqueue\s*<", text)
            and re.search(r"\.(?:push|pop|front)\s*\(", text)
        )
        signals["has_sorting"] = bool(re.search(r"\b(?:std::)?sort\s*\(", text))
    elif norm == "java":
        signals["has_hash_map"] = bool(
            re.search(r"\b(?:HashMap|HashSet|Map|Set)\s*<", text)
        )
        signals["has_stack"] = bool(
            re.search(r"\b(?:Stack|ArrayDeque|Deque)\s*<", text)
            and re.search(r"\.(?:push|pop)\s*\(", text)
        )
        signals["has_queue"] = bool(
            re.search(r"\b(?:Queue|LinkedList|ArrayDeque)\s*<", text)
            and re.search(r"\.(?:offer|poll)\s*\(", text)
        )
        signals["has_sorting"] = bool(
            re.search(r"\b(?:Arrays|Collections)\.sort\s*\(", text)
        )
    else:  # javascript
        signals["has_hash_map"] = bool(
            re.search(r"\bnew\s+(?:Map|Set)\s*\(", text)
        )
        signals["has_stack"] = bool(
            re.search(r"\.push\s*\(", text) and re.search(r"\.pop\s*\(", text)
        )
        signals["has_queue"] = bool(
            re.search(r"\.push\s*\(", text) and re.search(r"\.shift\s*\(", text)
        )
        signals["has_sorting"] = bool(re.search(r"\.sort\s*\(", text))

    signals["has_binary_search"] = _has_binary_search(text)
    signals["has_sliding_window"] = _has_sliding_window(text)
    signals["has_two_pointers"] = (
        _has_two_pointers(text) and not signals["has_binary_search"]
    )
    signals["has_recursion"] = _has_recursion_c_like(text)
    signals["has_nested_loop"] = bool(
        re.search(r"\b(?:for|while)\b[\s\S]{0,200}\b(?:for|while)\b", text)
    )

    confidence = {k: (0.65 if v else 0.0) for k, v in signals.items()}
    return MultiLangResult(
        language=norm,
        method="structural_lexical",
        signals=signals,
        confidence=confidence,
    )
