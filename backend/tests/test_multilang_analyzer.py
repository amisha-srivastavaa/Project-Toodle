import unittest

from ai_engine.multilang_analyzer import (
    analyze_multilang,
    normalize_language,
    strip_comments_and_strings,
)


class TestMultiLangAnalyzer(unittest.TestCase):
    def test_strip_comments_and_strings(self):
        code = '// stack queue binary search\nint x = 1; /* unordered_map */ const char* s = "HashMap";'
        cleaned = strip_comments_and_strings(code)
        self.assertNotIn("stack", cleaned)
        self.assertNotIn("unordered_map", cleaned)
        self.assertNotIn("HashMap", cleaned)

    def test_cpp_patterns(self):
        bs = "while (left <= right) { int mid = left + (right - left) / 2; if (a[mid] < t) left = mid + 1; else right = mid - 1; }"
        self.assertTrue(analyze_multilang(bs, "cpp").signals["has_binary_search"])

        hm = "unordered_map<int, int> mp; mp[1] = 2;"
        self.assertTrue(analyze_multilang(hm, "c++").signals["has_hash_map"])

        st = "stack<int> st; st.push(1); st.pop();"
        self.assertTrue(analyze_multilang(st, "cpp").signals["has_stack"])

        q = "queue<int> q; q.push(1); q.front(); q.pop();"
        self.assertTrue(analyze_multilang(q, "cpp").signals["has_queue"])

    def test_java_patterns(self):
        hm = "HashMap<Integer, Integer> map = new HashMap<>();"
        self.assertTrue(analyze_multilang(hm, "java").signals["has_hash_map"])

        st = "Stack<Character> st = new Stack<>(); st.push('a'); st.pop();"
        self.assertTrue(analyze_multilang(st, "java").signals["has_stack"])

        q = "Queue<Integer> q = new LinkedList<>(); q.offer(1); q.poll();"
        self.assertTrue(analyze_multilang(q, "java").signals["has_queue"])

        rec = "int fib(int n) { if (n <= 1) return n; return fib(n-1) + fib(n-2); }"
        self.assertTrue(analyze_multilang(rec, "java").signals["has_recursion"])

    def test_javascript_patterns(self):
        hm = "const seen = new Map(); seen.set(1, 0);"
        self.assertTrue(analyze_multilang(hm, "javascript").signals["has_hash_map"])

        st = "const st = []; st.push(1); st.pop();"
        self.assertTrue(analyze_multilang(st, "js").signals["has_stack"])

        q = "const q = []; q.push(1); q.shift();"
        self.assertTrue(analyze_multilang(q, "js").signals["has_queue"])

        rec = "function fib(n) { if (n <= 1) return n; return fib(n-1) + fib(n-2); }"
        self.assertTrue(analyze_multilang(rec, "javascript").signals["has_recursion"])

    def test_comments_do_not_trigger_false_positives(self):
        code = "// unordered_map<int, int> stack<int> queue<int>\nint answer = 42;\n"
        res = analyze_multilang(code, "cpp")
        self.assertFalse(res.signals["has_hash_map"])
        self.assertFalse(res.signals["has_stack"])
        self.assertFalse(res.signals["has_queue"])

    def test_unsupported_language_and_normalization(self):
        self.assertIsNone(analyze_multilang("fn main() {}", "rust"))
        self.assertEqual(normalize_language("C++"), "cpp")
        self.assertEqual(normalize_language("js"), "javascript")


if __name__ == "__main__":
    unittest.main()
