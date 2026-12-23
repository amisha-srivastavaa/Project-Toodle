
from ai_engine.prompt_builder import build_analysis_prompt


class MockAIProvider:

    def generate_analysis(
        self,
        code,
        language,
        problem_title,
        problem_description=None,
        examples=None,
        constraints=None,
        problem_url=None
    ):

        # Build the complete prompt for future AI integration
        self.last_prompt = build_analysis_prompt(
            code=code,
            language=language,
            problem_title=problem_title,
            problem_description=problem_description,
            examples=examples,
            constraints=constraints,
            problem_url=problem_url
        )

        # Mock response: no real code analysis is performed
        return {
            "success": True,
            "problem": problem_title,
            "language": language,

            "assessment": "unknown",

            "summary": (
                "Toodle successfully received your code and "
                "problem context. This is mock feedback; "
                "actual code analysis is not enabled yet."
            ),

            "issues": [],

            "hints": [
                {
                    "level": "gentle",
                    "content": "Start by understanding what the problem expects."
                },
                {
                    "level": "guided",
                    "content": "Trace your code using one of the provided examples."
                },
                {
                    "level": "specific",
                    "content": (
                        "Check how your implementation handles "
                        "boundary cases and the given constraints."
                    )
                }
            ],

            "better_approach": None,

            "complexity": {
                "time_complexity": "Not evaluated",
                "space_complexity": "Not evaluated",
                "explanation": (
                    "Complexity analysis will be available "
                    "when the actual AI analysis engine is integrated."
                )
            },

            "recommendations": [
                {
                    "topic": "Problem-solving and DSA fundamentals",
                    "reason": "Build confidence in analysing problem requirements.",
                    "suggested_focus": "Practise dry runs and edge-case analysis."
                }
            ],

            "limitations": [
                "Mock provider is currently active.",
                "The submitted code has not been genuinely analysed.",
                "The code has not been executed against test cases."
            ]
        }
