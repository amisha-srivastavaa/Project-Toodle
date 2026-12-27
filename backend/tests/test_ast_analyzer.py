import unittest

from ai_engine.ast_analyzer import analyze_python_ast


class TestASTAnalyzer(unittest.TestCase):
    def test_nested_loops_detected(self):
        code = "for i in range(n):\n    for j in range(n):\n        pass\n"
        res = analyze_python_ast(code)
        self.assertTrue(res.parsed)
        self.assertEqual(res.loop_count, 2)
        self.assertTrue(res.signals["has_nested_loop"])

    def test_recursive_function_detected(self):
        code = "def fib(n):\n    if n <= 1: return n\n    return fib(n - 1) + fib(n - 2)\n"
        res = analyze_python_ast(code)
        self.assertTrue(res.parsed)
        self.assertTrue(res.signals["has_recursion"])
        self.assertGreater(res.confidence["has_recursion"], 0.5)

    def test_non_recursive_function_not_flagged(self):
        code = "def add(a, b):\n    return a + b\n"
        res = analyze_python_ast(code)
        self.assertTrue(res.parsed)
        self.assertFalse(res.signals["has_recursion"])

    def test_binary_search_detected(self):
        code = (
            "def search(nums, t):\n"
            "    l, r = 0, len(nums) - 1\n"
            "    while l <= r:\n"
            "        m = (l + r) // 2\n"
            "        if nums[m] == t: return m\n"
            "        elif nums[m] < t: l = m + 1\n"
            "        else: r = m - 1\n"
        )
        res = analyze_python_ast(code)
        self.assertTrue(res.parsed)
        self.assertTrue(res.signals["has_binary_search"])

    def test_two_pointers_detected(self):
        code = "while left < right:\n    left += 1\n    right -= 1\n"
        res = analyze_python_ast(code)
        self.assertTrue(res.parsed)
        self.assertTrue(res.signals["has_two_pointers"])

    def test_sliding_window_detected(self):
        code = "for right in range(len(s)):\n    best = max(best, right - left + 1)\n"
        res = analyze_python_ast(code)
        self.assertTrue(res.parsed)
        self.assertTrue(res.signals["has_sliding_window"])

    def test_stack_push_pop_detected_and_keyword_only_ignored(self):
        real_stack = "st = []\nst.append(1)\nst.pop()\n"
        self.assertTrue(analyze_python_ast(real_stack).signals["has_stack"])
        fake_stack = "stack_count = 10\nreturn stack_count\n"
        self.assertFalse(analyze_python_ast(fake_stack).signals["has_stack"])

    def test_hash_map_detected(self):
        code = "seen = {}\nseen[1] = 0\n"
        res = analyze_python_ast(code)
        self.assertTrue(res.parsed)
        self.assertTrue(res.signals["has_hash_map"])

    def test_syntax_error_falls_back_gracefully(self):
        res = analyze_python_ast("def broken(:\n    pass")
        self.assertFalse(res.parsed)
        self.assertIsNotNone(res.error)


if __name__ == "__main__":
    unittest.main()
