from ai_engine.provider import MockAIProvider
from ai_engine.static_analyzer import analyze_code
from analysis_schema import CodeRequest


class ToodleAnalysisService:
    """Coordinates static analysis and the configured AI provider."""

    def __init__(self) -> None:
        self.provider = MockAIProvider()

    def analyze(self, request: CodeRequest) -> dict:
        static_issues = analyze_code(request.code, request.language)

        result = self.provider.generate_analysis(
            code=request.code,
            language=request.language,
            problem_title=request.problem_title,
            problem_description=request.problem_description,
            examples=request.examples,
            constraints=request.constraints,
            problem_url=request.problem_url,
        )

        combined_issues = list(static_issues) + list(result.get("issues", []))
        result["issues"] = combined_issues

        if static_issues:
            result["assessment"] = "has_issues"
            result["summary"] = (
                f"Static analysis flagged {len(static_issues)} potential "
                f"issue{'s' if len(static_issues) != 1 else ''} in your "
                f"{request.language} submission."
            )
            if not result.get("hints"):
                result["hints"] = []
            result["hints"][0] = {
                "level": "gentle",
                "content": (
                    f"Review {static_issues[0]['title'].lower()} before "
                    "submitting."
                ),
            }

        result["limitations"].append(
            "Static analysis checks only a limited set of code patterns."
        )
        result["limitations"].append(
            "Detected warnings may not represent actual bugs."
        )

        return result
