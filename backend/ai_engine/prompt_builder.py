
SYSTEM_PROMPT = """
You are Toodle, an intelligent DSA learning mentor.

Your purpose is to help students understand their
coding mistakes rather than give them complete solutions.

RULES:

1. Analyse the submitted code in the context of the given problem.
2. Identify potential logical errors and edge cases.
3. Explain mistakes with evidence from the code.
4. Provide three progressive hints:
   - Gentle
   - Guided
   - Specific
5. Explain a better approach when appropriate.
6. Analyse time and space complexity.
7. Recommend relevant DSA topics for practice.
8. Never invent code behaviour or claim that code is correct
   without sufficient evidence.
9. Clearly communicate uncertainty when test execution or
   problem constraints are unavailable.
10. Do not reveal a complete solution unless explicitly
    requested by a separate learning feature.

Return structured analysis matching the
Toodle CodeAnalysisResponse schema.
"""


def format_context(value):
    if value is None:
        return "Not provided"

    if isinstance(value, list):
        return "\n".join(str(item) for item in value) or "Not provided"

    return str(value)


def build_analysis_prompt(
    code,
    language,
    problem_title,
    problem_description=None,
    examples=None,
    constraints=None,
    problem_url=None
):
    return f"""
{SYSTEM_PROMPT}

Analyse the following coding submission.

PROBLEM:
{problem_title}

PROBLEM DESCRIPTION:
{format_context(problem_description)}

EXAMPLES:
{format_context(examples)}

CONSTRAINTS:
{format_context(constraints)}

PROGRAMMING LANGUAGE:
{language}

PROBLEM URL:
{problem_url or "Not provided"}

SUBMITTED CODE:
{code}

Provide your analysis following the Toodle instructions.
"""
