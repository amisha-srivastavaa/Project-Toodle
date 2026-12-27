# Toodle API Reference

Base URL: `http://127.0.0.1:8000`

---

## `GET /`

**Purpose**: Basic welcome endpoint confirming the FastAPI app is responding.

**Response (`200 OK`)**:
```json
{
  "message": "Welcome to Toodle Backend"
}
```

---

## `GET /health`

**Purpose**: Returns backend health status and live AI provider status. Uses a short timeout (capped at `2.0s`) when probing Ollama's `/api/tags`.

**Response (`200 OK` — Ollama reachable)**:
```json
{
  "status": "healthy",
  "application": "Toodle",
  "ai": {
    "configured_provider": "ollama",
    "active_provider": "ollama",
    "available": true,
    "ollama_reachable": true,
    "message": "Ollama is reachable. AI analysis is available."
  }
}
```

**Response (`200 OK` — Ollama unavailable)**:
```json
{
  "status": "healthy",
  "application": "Toodle",
  "ai": {
    "configured_provider": "ollama",
    "active_provider": "offline",
    "available": false,
    "ollama_reachable": false,
    "message": "Ollama is unavailable. Static analysis is still available."
  }
}
```

**Response (`200 OK` — Mock provider configured)**:
```json
{
  "status": "healthy",
  "application": "Toodle",
  "ai": {
    "configured_provider": "mock",
    "active_provider": "mock",
    "available": true,
    "ollama_reachable": false,
    "message": "Mock provider is active. Output is mock feedback, not genuine AI analysis."
  }
}
```

---

## `POST /analyze`

**Purpose**: Runs static analysis, queries the configured AI provider (falling back to static-only if the provider fails), applies the solution-leak guardrail, and returns a validated `CodeAnalysisResponse`.

**Request Body (`CodeRequest`)**:
| Field | Type | Required | Description |
|---|---|---|---|
| `code` | `string` | Yes | Submitted source code |
| `language` | `string` | Yes | Programming language (e.g. `python`, `cpp`, `java`) |
| `problem_title` | `string` | Yes | Problem title |
| `problem_description` | `string \| null` | No | Problem statement text |
| `examples` | `any \| null` | No | Example inputs/outputs |
| `constraints` | `any \| null` | No | Problem constraints |
| `problem_url` | `string \| null` | No | LeetCode problem URL |

**Request Example**:
```json
{
  "code": "for i in range(len(nums) + 1):\n    print(nums[i])",
  "language": "python",
  "problem_title": "1. Two Sum",
  "problem_description": "Find two indices that sum to target.",
  "examples": ["Input: nums=[2,7,11,15], target=9"],
  "constraints": ["2 <= nums.length <= 10^4"],
  "problem_url": "https://leetcode.com/problems/two-sum/"
}
```

**Response (`200 OK` — `CodeAnalysisResponse`)**:
```json
{
  "success": true,
  "problem": "1. Two Sum",
  "language": "python",
  "assessment": "has_issues",
  "summary": "Static analysis flagged 1 potential issue in your python submission.",
  "issues": [
    {
      "title": "Potential off-by-one error",
      "category": "boundary_condition",
      "severity": "medium",
      "explanation": "The range extends one position beyond the list length.",
      "evidence": "range(len(nums) + 1)",
      "suggestion": "Check whether range(len(list_name)) is sufficient."
    }
  ],
  "hints": [
    {
      "level": "gentle",
      "content": "Review potential off-by-one error before submitting."
    }
  ],
  "better_approach": null,
  "complexity": null,
  "recommendations": [],
  "limitations": [
    "Static analysis checks only a limited set of code patterns.",
    "Detected warnings may not represent actual bugs."
  ]
}
```

**Allowed Literal Values**:
- `assessment`: `"likely_correct" | "needs_review" | "has_issues" | "unknown"`
- `issues[].severity`: `"low" | "medium" | "high"`
- `hints[].level`: `"gentle" | "guided" | "specific"`

**Possible Errors**:
- `422 Unprocessable Entity` — Invalid or missing required fields in `CodeRequest`.
- `503 Service Unavailable` — Provider connection error escaping service layer.
- `504 Gateway Timeout` — Provider timeout escaping service layer.
- `500 Internal Server Error` — Unexpected internal error (no stack trace returned).
