import unittest

from pydantic import ValidationError

from analysis_schema import (
    BetterApproach,
    CodeAnalysisResponse,
    CodeIssue,
    CodeRequest,
    ComplexityAnalysis,
    Hint,
    PracticeRecommendation,
)


class TestSchemas(unittest.TestCase):
    def test_valid_code_request(self):
        req = CodeRequest(
            code="print('hello')",
            language="python",
            problem_title="Hello World",
            problem_description="Print hello.",
            examples=["Output: hello"],
            constraints=["None"],
            problem_url="https://leetcode.com/problems/hello/",
        )
        self.assertEqual(req.language, "python")
        self.assertEqual(req.problem_title, "Hello World")

    def test_code_request_optional_fields_default_none(self):
        req = CodeRequest(code="x = 1", language="python", problem_title="Minimal")
        self.assertIsNone(req.problem_description)
        self.assertIsNone(req.examples)
        self.assertIsNone(req.constraints)
        self.assertIsNone(req.problem_url)

    def test_code_request_missing_required_fields_rejected(self):
        with self.assertRaises(ValidationError):
            CodeRequest(code="x = 1", language="python")  # type: ignore[call-arg]

    def test_valid_code_analysis_response_with_nested_models(self):
        resp = CodeAnalysisResponse(
            success=True,
            problem="Two Sum",
            language="python",
            assessment="has_issues",
            summary="Potential off-by-one.",
            issues=[
                CodeIssue(
                    title="Potential off-by-one error",
                    category="boundary_condition",
                    severity="medium",
                    explanation="Loop exceeds valid indices.",
                    evidence="range(len(nums) + 1)",
                    suggestion="Use range(len(nums)).",
                )
            ],
            hints=[Hint(level="gentle", content="Check your loop bound.")],
            better_approach=BetterApproach(
                approach="Hash Map",
                explanation="Store seen values.",
                why_better="O(n) instead of O(n^2).",
            ),
            complexity=ComplexityAnalysis(
                time_complexity="O(n)",
                space_complexity="O(n)",
                explanation="Single pass with map.",
            ),
            recommendations=[
                PracticeRecommendation(
                    topic="Hash Map",
                    reason="Fast lookups.",
                    suggested_focus="Complement search.",
                )
            ],
            limitations=["Not executed."],
        )
        self.assertTrue(resp.success)
        self.assertEqual(resp.issues[0].severity, "medium")

    def test_invalid_assessment_rejected(self):
        with self.assertRaises(ValidationError):
            CodeAnalysisResponse(
                success=True,
                problem="Two Sum",
                language="python",
                assessment="definitely_perfect",  # type: ignore[arg-type]
                summary="Invalid.",
            )

    def test_invalid_hint_level_rejected(self):
        with self.assertRaises(ValidationError):
            Hint(level="spoiler", content="Here is the full code.")  # type: ignore[arg-type]

    def test_invalid_issue_severity_rejected(self):
        with self.assertRaises(ValidationError):
            CodeIssue(
                title="Bad",
                category="test",
                severity="critical",  # type: ignore[arg-type]
                explanation="Invalid severity.",
                suggestion="Use low/medium/high.",
            )

    def test_code_request_max_length_boundary_and_oversized(self):
        ok = CodeRequest(code="a" * 50000, language="python", problem_title="Boundary")
        self.assertEqual(len(ok.code), 50000)
        with self.assertRaises(ValidationError):
            CodeRequest(code="a" * 50001, language="python", problem_title="Too Big")


if __name__ == "__main__":
    unittest.main()
