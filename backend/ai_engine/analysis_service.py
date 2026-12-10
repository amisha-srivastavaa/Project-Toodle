
from ai_engine.provider import MockAIProvider
from ai_engine.static_analyzer import analyze_code


class ToodleAnalysisService:

    def __init__(self):
        self.provider = MockAIProvider()

    def analyze(self, request):

        # Step 1: Get the mock AI response
        result = self.provider.generate_analysis(
            code=request.code,
            language=request.language,
            problem_title=request.problem_title,
            problem_description=request.problem_description,
            examples=request.examples,
            constraints=request.constraints,
            problem_url=request.problem_url
        )

        # Step 2: Run actual static code checks
        issues = analyze_code(
            code=request.code,
            language=request.language
        )

        # Step 3: Add detected issues to the response
        result["issues"] = issues

        # Step 4: Update assessment based on findings
        if issues:
            result["assessment"] = "has_issues"
            result["summary"] = (
                f"Toodle detected {len(issues)} "
                "potential issue(s) in your code. "
                "Review the warnings carefully."
            )
        else:
            result["assessment"] = "unknown"
            result["summary"] = (
                "No suspicious patterns were detected by "
                "Toodle's current static checks. "
                "This does not guarantee that your code is correct."
            )

        # Step 5: Explain current limitations
        result["limitations"].append(
            "Static analysis checks only a limited set of code patterns."
        )

        result["limitations"].append(
            "Detected warnings may not represent actual bugs."
        )

        return result
