import unittest

from ai_engine.static_analyzer import analyze_code


class TestStaticAnalyzer(unittest.TestCase):
    def test_empty_code_flagged_high(self):
        issues = analyze_code("   ", "python")
        self.assertEqual(len(issues), 1)
        self.assertEqual(issues[0]["title"], "Empty code submission")
        self.assertEqual(issues[0]["severity"], "high")

    def test_placeholder_code_detected(self):
        issues = analyze_code("# TODO: implement solution\nreturn 0", "python")
        titles = [i["title"] for i in issues]
        self.assertIn("Unfinished code detected", titles)

    def test_cpp_boundary_condition(self):
        code = "for (int i = 0; i <= nums.size(); i++) { x = nums[nums.size()]; }"
        issues = analyze_code(code, "cpp")
        titles = [i["title"] for i in issues]
        self.assertIn("Potential off-by-one error", titles)
        self.assertIn("Potential out-of-bounds vector access", titles)

    def test_python_boundary_condition(self):
        code = "for i in range(len(nums) + 1):\n    print(nums[len(nums)])"
        issues = analyze_code(code, "python")
        titles = [i["title"] for i in issues]
        self.assertIn("Potential off-by-one error", titles)
        self.assertIn("Potential out-of-bounds list access", titles)

    def test_java_boundary_condition(self):
        code = "for (int i = 0; i <= arr.length; i++) { int x = arr[arr.length]; }"
        issues = analyze_code(code, "java")
        titles = [i["title"] for i in issues]
        self.assertIn("Potential off-by-one loop error", titles)
        self.assertIn("Potential out-of-bounds array access", titles)

    def test_unknown_language_does_not_crash(self):
        issues = analyze_code("fn main() { println!(\"hi\"); }", "rust")
        self.assertEqual(issues, [])

    def test_clean_python_code_no_false_positive(self):
        code = "def add(a, b):\n    return a + b\n"
        issues = analyze_code(code, "python")
        self.assertEqual(issues, [])

    def test_palindrome_negative_input_check(self):
        code = "rev = 0\nwhile x > 0:\n    rev = rev * 10 + x % 10\n    x //= 10\n"
        issues = analyze_code(code, "python")
        titles = [i["title"] for i in issues]
        self.assertIn("Potential unhandled negative input", titles)

    def test_cpp_integer_overflow_check(self):
        code = "int rev = 0; while (x > 0) { rev = rev * 10 + x % 10; x /= 10; }"
        issues = analyze_code(code, "cpp")
        titles = [i["title"] for i in issues]
        self.assertIn("Potential integer overflow risk", titles)


if __name__ == "__main__":
    unittest.main()
