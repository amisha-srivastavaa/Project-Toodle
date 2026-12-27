import unittest

from ai_engine.analysis_service import ToodleAnalysisService
from ai_engine.provider import AnalysisProvider
from ai_engine.solution_guardrail import apply_guardrail, inspect_text
from analysis_schema import CodeAnalysisResponse, CodeRequest


class _FakeProvider(AnalysisProvider):
    provider_name = "ollama"

    def __init__(self, response):
        self._response = response

    def generate_analysis(self, **kwargs):
        return self._response


def _base_response(**overrides):
    data = {
        "success": True,
        "problem": "1. Two Sum",
        "language": "python",
        "assessment": "needs_review",
        "summary": "Check how you look up complements.",
        "issues": [],
        "hints": [
            {"level": "gentle", "content": "What value do you need for each element?"},
            {"level": "guided", "content": "Consider a hash map for O(1) lookups."},
            {"level": "specific", "content": "Avoid scanning the rest of the list inside the loop."},
        ],
        "better_approach": {
            "approach": "Hash Map",
            "explanation": "Store each seen number and its index as you iterate once.",
            "why_better": "Reduces time complexity from O(n^2) to O(n).",
        },
        "complexity": None,
        "recommendations": [],
        "limitations": ["Code was not executed."],
    }
    data.update(overrides)
    return data


class TestSolutionGuardrail(unittest.TestCase):
    def test_safe_short_hint(self):
        self.assertEqual(
            inspect_text("Check whether your loop uses < or <=.", "hints[0]"),
            [],
        )

    def test_safe_pseudocode_explanation(self):
        text = "1. Track seen values.\n2. Compute complement.\n3. Check if seen."
        self.assertEqual(inspect_text(text, "hints[1]"), [])

    def test_safe_isolated_code_snippet(self):
        text = "You can compute `complement = target - num` on each iteration."
        self.assertEqual(inspect_text(text, "hints[2]"), [])

    def test_complete_implementation_detected(self):
        code = (
            "def twoSum(nums, target):\n"
            "    seen = {}\n"
            "    for i, n in enumerate(nums):\n"
            "        if target - n in seen:\n"
            "            return [seen[target - n], i]\n"
            "        seen[n] = i\n"
            "    return []"
        )
        violations = inspect_text(code, "hints[2]")
        self.assertTrue(len(violations) >= 1)

    def test_large_fenced_code_block_detected(self):
        text = (
            "Try this:\n"
            "```python\n"
            "seen = {}\n"
            "for i, n in enumerate(nums):\n"
            "    diff = target - n\n"
            "    if diff in seen:\n"
            "        return [seen[diff], i]\n"
            "    seen[n] = i\n"
            "```"
        )
        violations = inspect_text(text, "hints[2]")
        self.assertTrue(len(violations) >= 1)

    def test_direct_solution_framing_detected(self):
        text = "Here is the complete solution:\nseen = {}\nreturn [0, 1]"
        violations = inspect_text(text, "hints[2]")
        self.assertTrue(len(violations) >= 1)

    def test_unsafe_specific_hint_replaced(self):
        leak = (
            "def solve(nums):\n"
            "    for x in nums:\n"
            "        if x > 0:\n"
            "            return x\n"
            "    return -1"
        )
        resp = _base_response(
            hints=[
                {"level": "gentle", "content": "Think about invariants."},
                {"level": "guided", "content": "Consider sorting."},
                {"level": "specific", "content": leak},
            ]
        )
        sanitized, gr = apply_guardrail(resp)
        self.assertFalse(gr.is_safe)
        self.assertNotIn("def solve", sanitized["hints"][2]["content"])
        self.assertTrue(any("withheld" in lim.lower() for lim in sanitized["limitations"]))

    def test_unsafe_better_approach_replaced(self):
        leak = (
            "class Solution:\n"
            "    def twoSum(self, nums, target):\n"
            "        for i in range(len(nums)):\n"
            "            return [i, i]"
        )
        resp = _base_response(
            better_approach={
                "approach": "Hash Map",
                "explanation": leak,
                "why_better": "Faster lookup.",
            }
        )
        sanitized, gr = apply_guardrail(resp)
        self.assertFalse(gr.is_safe)
        self.assertNotIn("class Solution", sanitized["better_approach"]["explanation"])

    def test_multiple_fragments_revealing_solution(self):
        resp = _base_response(
            hints=[
                {"level": "gentle", "content": "seen = {}\nres = []\nleft = 0"},
                {"level": "guided", "content": "for i, n in enumerate(nums):\n    diff = target - n\n    seen[n] = i"},
                {"level": "specific", "content": "if diff in seen:\n    return [seen[diff], i]"},
            ]
        )
        sanitized, gr = apply_guardrail(resp)
        self.assertFalse(gr.is_safe)
        self.assertTrue(any(v.field == "hints" for v in gr.violations))
        self.assertNotIn("return [seen[diff], i]", sanitized["hints"][2]["content"])

    def test_safe_fallback_preserves_static_findings(self):
        leak = (
            "def twoSum(nums, target):\n"
            "    for i in range(len(nums)):\n"
            "        return i\n"
        )
        service = ToodleAnalysisService(
            provider=_FakeProvider(
                _base_response(hints=[{"level": "specific", "content": leak}])
            )
        )
        req = CodeRequest(
            code="for i in range(len(nums) + 1): pass",
            language="python",
            problem_title="1. Two Sum",
        )
        res = service.analyze(req)
        validated = CodeAnalysisResponse(**res)
        self.assertEqual(validated.assessment, "has_issues")
        self.assertGreaterEqual(len(validated.issues), 1)
        self.assertNotIn("def twoSum", validated.hints[0].content)
        self.assertTrue(any("withheld" in lim.lower() for lim in validated.limitations))

    def test_empty_hints_list_safe(self):
        resp = _base_response(hints=[])
        sanitized, gr = apply_guardrail(resp)
        self.assertTrue(gr.is_safe)
        self.assertEqual(sanitized["hints"], [])

    def test_normal_safe_ai_response_unchanged(self):
        resp = _base_response()
        sanitized, gr = apply_guardrail(resp)
        self.assertTrue(gr.is_safe)
        self.assertEqual(sanitized["hints"], resp["hints"])
        self.assertEqual(sanitized["summary"], resp["summary"])

    def test_complexity_explanation_allowed(self):
        text = "Time complexity is O(n) because each element is visited at most twice; space is O(n)."
        self.assertEqual(inspect_text(text, "complexity.explanation"), [])

    def test_multiple_fenced_blocks_in_one_field_detected(self):
        text = (
            "First initialize:\n```python\nseen = {}\nres = []\n```\n"
            "Then loop:\n```python\nfor i, n in enumerate(nums):\n    if target - n in seen:\n        return [seen[target - n], i]\n```"
        )
        violations = inspect_text(text, "hints[2]")
        self.assertTrue(len(violations) >= 1)

    def test_safe_fields_preserved_when_one_field_rejected(self):
        leak = (
            "def twoSum(nums, target):\n"
            "    for i in range(len(nums)):\n"
            "        return [i, i]\n"
        )
        resp = _base_response(
            summary="Good start, check your lookup strategy.",
            complexity={
                "time_complexity": "O(n)",
                "space_complexity": "O(n)",
                "explanation": leak,
            },
        )
        sanitized, gr = apply_guardrail(resp)
        self.assertFalse(gr.is_safe)
        self.assertEqual(sanitized["summary"], "Good start, check your lookup strategy.")
        self.assertNotIn("def twoSum", sanitized["complexity"]["explanation"])

    def test_repeated_validation_is_consistent(self):
        resp = _base_response()
        first, gr1 = apply_guardrail(resp)
        second, gr2 = apply_guardrail(first)
        self.assertEqual(gr1.is_safe, gr2.is_safe)
        self.assertEqual(first, second)

    def test_missing_optional_fields_and_malformed_dict_safe(self):
        minimal = {"success": True, "problem": "T", "language": "python", "assessment": "unknown", "summary": "Ok."}
        sanitized, gr = apply_guardrail(minimal)
        self.assertTrue(gr.is_safe)
        self.assertEqual(sanitized["summary"], "Ok.")
        non_dict, gr_non = apply_guardrail("not-a-dict")  # type: ignore[arg-type]
        self.assertTrue(gr_non.is_safe)
        self.assertEqual(non_dict, "not-a-dict")


if __name__ == "__main__":
    unittest.main()
