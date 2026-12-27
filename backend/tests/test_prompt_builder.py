import unittest

from ai_engine.prompt_builder import build_analysis_prompt, format_context


class TestPromptBuilder(unittest.TestCase):
    def test_format_context_handles_none_list_and_string(self):
        self.assertEqual(format_context(None), "Not provided")
        self.assertEqual(format_context([]), "Not provided")
        self.assertEqual(format_context(["a", "b"]), "a\nb")
        self.assertEqual(format_context("hello"), "hello")

    def test_build_analysis_prompt_preserves_all_context(self):
        prompt = build_analysis_prompt(
            code="for i in range(len(nums) + 1): pass",
            language="python",
            problem_title="1. Two Sum",
            problem_description="Find two indices that sum to target.",
            examples=["Input: nums=[2,7,11,15], target=9"],
            constraints=["2 <= nums.length <= 10^4"],
            problem_url="https://leetcode.com/problems/two-sum/",
        )
        expected_tokens = [
            "1. Two Sum",
            "Find two indices that sum to target.",
            "Input: nums=[2,7,11,15], target=9",
            "2 <= nums.length <= 10^4",
            "python",
            "https://leetcode.com/problems/two-sum/",
            "for i in range(len(nums) + 1): pass",
            "CodeAnalysisResponse",
            "likely_correct",
            "needs_review",
            "has_issues",
            "unknown",
            "gentle",
            "guided",
            "specific",
            "Do NOT wrap the JSON in Markdown code fences",
        ]
        for token in expected_tokens:
            self.assertIn(token, prompt)

    def test_build_analysis_prompt_includes_detected_signals(self):
        prompt = build_analysis_prompt(
            code="seen = {}",
            language="python",
            problem_title="1. Two Sum",
            detected_signals=["has_hash_map"],
        )
        self.assertIn("DETECTED STRUCTURAL SIGNALS", prompt)
        self.assertIn("has_hash_map", prompt)


if __name__ == "__main__":
    unittest.main()
