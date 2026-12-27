import unittest

from ai_engine.analysis_service import ToodleAnalysisService
from ai_engine.provider import (
    AnalysisProvider,
    ProviderConnectionError,
    ProviderResponseError,
    ProviderTimeoutError,
)
from analysis_schema import CodeAnalysisResponse, CodeRequest


class FakeSuccessProvider(AnalysisProvider):
    provider_name = "ollama"

    def __init__(self, hints=None):
        self._hints = (
            hints
            if hints is not None
            else [{"level": "gentle", "content": "AI gentle hint."}]
        )

    def generate_analysis(self, **kwargs):
        return {
            "success": True,
            "problem": kwargs["problem_title"],
            "language": kwargs["language"],
            "assessment": "needs_review",
            "summary": "AI review summary.",
            "issues": [],
            "hints": list(self._hints),
            "better_approach": None,
            "complexity": None,
            "recommendations": [],
            "limitations": [],
        }


class FakeFailingProvider(AnalysisProvider):
    provider_name = "ollama"

    def __init__(self, exc):
        self._exc = exc

    def generate_analysis(self, **kwargs):
        raise self._exc


class TestAnalysisService(unittest.TestCase):
    def _req(self, code="def f(): return 1"):
        return CodeRequest(code=code, language="python", problem_title="Sample")

    def test_ai_success_with_static_issues_and_empty_hints(self):
        service = ToodleAnalysisService(provider=FakeSuccessProvider(hints=[]))
        res = service.analyze(self._req("for i in range(len(nums) + 1): pass"))
        validated = CodeAnalysisResponse(**res)
        self.assertEqual(validated.assessment, "has_issues")
        self.assertGreaterEqual(len(validated.issues), 1)
        self.assertEqual(len(validated.hints), 1)
        self.assertEqual(validated.hints[0].level, "gentle")

    def test_ai_success_without_static_issues(self):
        service = ToodleAnalysisService(provider=FakeSuccessProvider())
        res = service.analyze(self._req("def add(a, b): return a + b"))
        validated = CodeAnalysisResponse(**res)
        self.assertEqual(validated.assessment, "needs_review")
        self.assertEqual(validated.summary, "AI review summary.")

    def test_connection_failure_static_only_fallback_with_issues(self):
        service = ToodleAnalysisService(
            provider=FakeFailingProvider(ProviderConnectionError("Ollama offline"))
        )
        res = service.analyze(self._req("for i in range(len(nums) + 1): pass"))
        validated = CodeAnalysisResponse(**res)
        self.assertEqual(validated.assessment, "has_issues")
        self.assertGreaterEqual(len(validated.issues), 1)
        self.assertIn("unavailable", validated.summary.lower())

    def test_timeout_without_static_issues_returns_unknown(self):
        service = ToodleAnalysisService(
            provider=FakeFailingProvider(ProviderTimeoutError("Timed out"))
        )
        res = service.analyze(self._req("def add(a, b): return a + b"))
        validated = CodeAnalysisResponse(**res)
        self.assertEqual(validated.assessment, "unknown")
        self.assertEqual(validated.issues, [])
        self.assertIn("does not confirm", validated.summary.lower())

    def test_invalid_provider_response_falls_back_safely(self):
        service = ToodleAnalysisService(
            provider=FakeFailingProvider(ProviderResponseError("Bad JSON"))
        )
        res = service.analyze(self._req("def add(a, b): return a + b"))
        validated = CodeAnalysisResponse(**res)
        self.assertEqual(validated.assessment, "unknown")
        self.assertTrue(any("Bad JSON" in lim for lim in validated.limitations))

    def test_palindrome_static_only_contextual_hints(self):
        code = (
            "class Solution { public: bool isPalindrome(int x) {\n"
            "  if (x < 0) return false;\n"
            "  int original = x; long reversenum = 0;\n"
            "  while (x > 0) { int d = x % 10; reversenum = reversenum * 10 + d; x = x / 10; }\n"
            "  return original == reversenum;\n"
            "} };"
        )
        service = ToodleAnalysisService(
            provider=FakeFailingProvider(ProviderConnectionError("Ollama offline"))
        )
        req = CodeRequest(code=code, language="cpp", problem_title="Palindrome Number")
        res = service.analyze(req)
        validated = CodeAnalysisResponse(**res)
        self.assertEqual(validated.assessment, "unknown")
        self.assertEqual(len(validated.hints), 3)
        self.assertIn("negative", validated.hints[0].content.lower())
        self.assertIn("wider integer", validated.hints[2].content.lower())
        self.assertIsNotNone(validated.better_approach)
        self.assertEqual(validated.complexity.time_complexity, "O(log10 n)")

    def test_two_sum_hash_map_contextual_hints(self):
        code = (
            "def twoSum(nums, target):\n"
            "    seen = {}\n"
            "    for i, n in enumerate(nums):\n"
            "        if target - n in seen:\n"
            "            return [seen[target - n], i]\n"
            "        seen[n] = i\n"
        )
        service = ToodleAnalysisService(
            provider=FakeFailingProvider(ProviderConnectionError("Ollama offline"))
        )
        res = service.analyze(CodeRequest(code=code, language="python", problem_title="1. Two Sum"))
        validated = CodeAnalysisResponse(**res)
        self.assertEqual(len(validated.hints), 3)
        self.assertIn("hash", validated.hints[0].content.lower())
        self.assertIn("duplicate", validated.hints[0].content.lower())

    def test_valid_parentheses_stack_contextual_hints(self):
        code = (
            "def isValid(s):\n"
            "    stack = []\n"
            "    for ch in s:\n"
            "        if ch in '([{': stack.append(ch)\n"
            "        elif not stack: return False\n"
            "        else: stack.pop()\n"
            "    return not stack\n"
        )
        service = ToodleAnalysisService(
            provider=FakeFailingProvider(ProviderConnectionError("Ollama offline"))
        )
        res = service.analyze(
            CodeRequest(code=code, language="python", problem_title="20. Valid Parentheses")
        )
        validated = CodeAnalysisResponse(**res)
        self.assertEqual(len(validated.hints), 3)
        self.assertIn("stack", validated.hints[0].content.lower())

    def test_buy_sell_stock_greedy_contextual_hints(self):
        code = (
            "def maxProfit(prices):\n"
            "    minPrice = float('inf')\n"
            "    maxProfit = 0\n"
            "    for p in prices:\n"
            "        minPrice = min(minPrice, p)\n"
            "        maxProfit = max(maxProfit, p - minPrice)\n"
            "    return maxProfit\n"
        )
        service = ToodleAnalysisService(
            provider=FakeFailingProvider(ProviderConnectionError("Ollama offline"))
        )
        res = service.analyze(
            CodeRequest(
                code=code,
                language="python",
                problem_title="121. Best Time to Buy and Sell Stock",
            )
        )
        validated = CodeAnalysisResponse(**res)
        self.assertEqual(len(validated.hints), 3)
        self.assertIn("running", validated.hints[0].content.lower())

    def test_binary_search_contextual_hints(self):
        code = (
            "def search(nums, target):\n"
            "    left, right = 0, len(nums) - 1\n"
            "    while left <= right:\n"
            "        mid = (left + right) // 2\n"
            "        if nums[mid] == target: return mid\n"
            "        elif nums[mid] < target: left = mid + 1\n"
            "        else: right = mid - 1\n"
            "    return -1\n"
        )
        service = ToodleAnalysisService(
            provider=FakeFailingProvider(ProviderConnectionError("Ollama offline"))
        )
        res = service.analyze(
            CodeRequest(code=code, language="python", problem_title="704. Binary Search")
        )
        validated = CodeAnalysisResponse(**res)
        self.assertEqual(len(validated.hints), 3)
        self.assertIn("midpoint", validated.hints[0].content.lower())
        self.assertEqual(validated.complexity.time_complexity, "O(log n)")

    def test_sliding_window_contextual_hints(self):
        code = (
            "def maxWindow(nums):\n"
            "    left = 0\n"
            "    best = 0\n"
            "    for right in range(len(nums)):\n"
            "        best = max(best, right - left + 1)\n"
            "    return best\n"
        )
        service = ToodleAnalysisService(
            provider=FakeFailingProvider(ProviderConnectionError("Ollama offline"))
        )
        res = service.analyze(CodeRequest(code=code, language="python", problem_title="Window Test"))
        validated = CodeAnalysisResponse(**res)
        self.assertEqual(len(validated.hints), 3)
        self.assertIn("sliding window", validated.hints[0].content.lower())

    def test_two_pointers_contextual_hints(self):
        code = (
            "def isPal(s):\n"
            "    left, right = 0, len(s) - 1\n"
            "    while left < right:\n"
            "        if s[left] != s[right]: return False\n"
            "        left += 1; right -= 1\n"
            "    return True\n"
        )
        service = ToodleAnalysisService(
            provider=FakeFailingProvider(ProviderConnectionError("Ollama offline"))
        )
        res = service.analyze(CodeRequest(code=code, language="python", problem_title="125. Valid Palindrome"))
        validated = CodeAnalysisResponse(**res)
        self.assertEqual(len(validated.hints), 3)
        self.assertIn("two pointers", validated.hints[0].content.lower())

    def test_sorting_contextual_hints(self):
        code = "def f(nums):\n    nums.sort()\n    return nums[0]\n"
        service = ToodleAnalysisService(
            provider=FakeFailingProvider(ProviderConnectionError("Ollama offline"))
        )
        res = service.analyze(CodeRequest(code=code, language="python", problem_title="Sort Test"))
        validated = CodeAnalysisResponse(**res)
        self.assertEqual(len(validated.hints), 3)
        self.assertIn("sort", validated.hints[0].content.lower())
        self.assertEqual(validated.complexity.time_complexity, "O(n log n) (estimated)")

    def test_recursion_contextual_hints(self):
        code = "def fib(n):\n    if n <= 1: return n\n    return fib(n - 1) + fib(n - 2)\n"
        service = ToodleAnalysisService(
            provider=FakeFailingProvider(ProviderConnectionError("Ollama offline"))
        )
        res = service.analyze(CodeRequest(code=code, language="python", problem_title="509. Fibonacci Number"))
        validated = CodeAnalysisResponse(**res)
        self.assertEqual(len(validated.hints), 3)
        self.assertIn("recursion", validated.hints[0].content.lower())
        self.assertIn("stack", validated.complexity.space_complexity.lower())

    def test_false_positive_stack_and_binary_search_avoided(self):
        stack_word_only = "stack_size = 5\nreturn stack_size + 1\n"
        bs_word_only = "mid = left + right\nreturn mid\n"
        service = ToodleAnalysisService(
            provider=FakeFailingProvider(ProviderConnectionError("Ollama offline"))
        )
        r1 = CodeAnalysisResponse(
            **service.analyze(CodeRequest(code=stack_word_only, language="python", problem_title="Simple"))
        )
        self.assertNotIn("stack-like structure", r1.hints[0].content.lower())
        r2 = CodeAnalysisResponse(
            **service.analyze(CodeRequest(code=bs_word_only, language="python", problem_title="Simple"))
        )
        self.assertNotIn("midpoint", r2.hints[0].content.lower())


if __name__ == "__main__":
    unittest.main()
