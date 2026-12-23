
import re


def make_issue(title, category, severity, explanation, evidence, suggestion):
    return {
        "title": title,
        "category": category,
        "severity": severity,
        "explanation": explanation,
        "evidence": evidence,
        "suggestion": suggestion
    }


def analyze_code(code, language):
    """
    Lightweight heuristic static analyzer for C++, Python and Java.

    This analyzer does not execute code or prove correctness.
    It identifies suspicious patterns that deserve review.
    """

    issues = []

    if not code or not code.strip():
        return [
            make_issue(
                "Empty code submission",
                "submission",
                "high",
                "No code was received for analysis.",
                None,
                "Submit your solution before requesting analysis."
            )
        ]

    language = language.lower().strip()

    # Common checks across supported languages
    placeholders = ["TODO", "YOUR CODE HERE", "IMPLEMENT HERE"]

    for placeholder in placeholders:
        if placeholder.lower() in code.lower():
            issues.append(
                make_issue(
                    "Unfinished code detected",
                    "code_quality",
                    "medium",
                    "A placeholder may indicate incomplete implementation.",
                    placeholder,
                    "Replace the placeholder with your implementation."
                )
            )

    # -------------------------
    # C++ ANALYSIS
    # -------------------------
    if language in ["cpp", "c++"]:

        patterns = [
            (
                r"for\s*\([^;]*;\s*\w+\s*<=\s*\w+\.(?:size|length)\s*\(\s*\)",
                "Potential off-by-one error",
                "boundary_condition",
                "The loop may access an index equal to the container size.",
                "Check whether < should replace <=."
            ),
            (
                r"\w+\s*\[\s*\w+\.size\s*\(\s*\)\s*\]",
                "Potential out-of-bounds vector access",
                "array_boundary",
                "The index appears equal to the vector size.",
                "Check that the index is smaller than size()."
            ),
            (
                r"if\s*\(\s*\w+\s*=(?!=)\s*[^=]",
                "Possible assignment in condition",
                "logical_error",
                "An assignment operator appears inside an if condition.",
                "Check whether you intended to use ==."
            ),
            (
                r"while\s*\(\s*(?:true|1)\s*\)",
                "Potentially non-terminating while loop",
                "loop",
                "The while condition is always true.",
                "Check for a reachable termination condition."
            ),
            (
                r"for\s*\(\s*;\s*;\s*\)",
                "Potentially non-terminating for loop",
                "loop",
                "The for loop has no condition or update.",
                "Check whether the loop needs a termination condition."
            )
        ]

        for pattern, title, category, explanation, suggestion in patterns:
            match = re.search(pattern, code)

            if match:
                severity = (
                    "high"
                    if category == "array_boundary"
                    else "medium"
                )

                issues.append(
                    make_issue(
                        title,
                        category,
                        severity,
                        explanation,
                        match.group(0),
                        suggestion
                    )
                )

    # -------------------------
    # PYTHON ANALYSIS
    # -------------------------
    elif language in ["python", "py"]:

        # range(len(arr) + 1) may exceed valid indices
        pattern = r"range\s*\(\s*len\s*\(\s*\w+\s*\)\s*\+\s*1\s*\)"

        match = re.search(pattern, code)

        if match:
            issues.append(
                make_issue(
                    "Potential off-by-one error",
                    "boundary_condition",
                    "medium",
                    "The range extends one position beyond the list length.",
                    match.group(0),
                    "Check whether range(len(list_name)) is sufficient."
                )
            )

        # Direct indexing at len(list)
        pattern = r"\w+\s*\[\s*len\s*\(\s*\w+\s*\)\s*\]"

        match = re.search(pattern, code)

        if match:
            issues.append(
                make_issue(
                    "Potential out-of-bounds list access",
                    "array_boundary",
                    "high",
                    "A list is accessed using an index equal to its length.",
                    match.group(0),
                    "Valid positive list indices normally end at len(list) - 1."
                )
            )

        # Infinite while loop
        match = re.search(r"while\s+True\s*:", code)

        if match:
            issues.append(
                make_issue(
                    "Potentially non-terminating while loop",
                    "loop",
                    "medium",
                    "The loop condition is always True.",
                    match.group(0),
                    "Check that a reachable break condition exists."
                )
            )

    # -------------------------
    # JAVA ANALYSIS
    # -------------------------
    elif language in ["java"]:

        # Array access using arr[arr.length]
        pattern = r"\w+\s*\[\s*\w+\.length\s*\]"

        match = re.search(pattern, code)

        if match:
            issues.append(
                make_issue(
                    "Potential out-of-bounds array access",
                    "array_boundary",
                    "high",
                    "The array index appears equal to the array length.",
                    match.group(0),
                    "Check that the index is smaller than array.length."
                )
            )

        # Loop condition <= array.length
        pattern = r"for\s*\([^;]*;\s*\w+\s*<=\s*\w+\.length\s*;"

        match = re.search(pattern, code)

        if match:
            issues.append(
                make_issue(
                    "Potential off-by-one loop error",
                    "boundary_condition",
                    "medium",
                    "The loop may reach an index equal to array.length.",
                    match.group(0),
                    "Check whether < should replace <=."
                )
            )

        # Infinite while loop
        match = re.search(r"while\s*\(\s*true\s*\)", code)

        if match:
            issues.append(
                make_issue(
                    "Potentially non-terminating while loop",
                    "loop",
                    "medium",
                    "The while condition is always true.",
                    match.group(0),
                    "Check for a reachable break or termination condition."
                )
            )

        # Infinite for loop
        match = re.search(r"for\s*\(\s*;\s*;\s*\)", code)

        if match:
            issues.append(
                make_issue(
                    "Potentially non-terminating for loop",
                    "loop",
                    "medium",
                    "The for loop has no termination condition.",
                    match.group(0),
                    "Check whether a termination condition is needed."
                )
            )

    return issues
