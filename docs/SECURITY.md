# Toodle Security & Reliability Overview

This document summarizes the security, privacy, and reliability controls implemented in Toodle. It does **not** claim that the application is completely free of vulnerabilities.

## 1. Local Architecture & Data Flow
- Submitted code moves strictly between the LeetCode tab (`page-bridge.js` → `content.js`), the local FastAPI backend (`http://127.0.0.1:8000`), and the configured local AI provider (`ollama` at `http://127.0.0.1:11434` or `mock`).
- **No submitted source code is executed, compiled, or evaluated** anywhere in the backend.
- **No submitted source code is logged** in backend logs or stored in `chrome.storage.local` (only derived metadata such as problem title, verdict, approach, hint level, and mistake summary is persisted).

## 2. Backend Security Controls
- **Input validation**: `CodeRequest` enforces Pydantic `max_length` limits (`code`: 50,000; `language`: 50; `problem_title`: 300; `problem_description`: 20,000; `problem_url`: 500). Oversized payloads return HTTP `422`.
- **CORS restriction**: Replaced wildcard `*` with `TOODLE_ALLOWED_ORIGINS` (default: `https://leetcode.com`, `http://127.0.0.1:5173`, `http://localhost:5173`) plus `allow_origin_regex="^chrome-extension://[a-p]{32}$"`. Methods are restricted to `GET`, `POST`, `OPTIONS` and headers to `Content-Type`.
- **Error handling**: Internal tracebacks, environment variables, and secrets are never returned in HTTP error responses.

## 3. AI Provider Reliability
- Bounded timeouts: `OLLAMA_TIMEOUT_SECONDS` (default `30.0s`) for `/api/chat`; health check capped at `2.0s`.
- No infinite retries or retry storms.
- On `ProviderError`, `ToodleAnalysisService` returns a transparent **static-only fallback** preserving regex/AST/structural findings and explicitly stating AI was unavailable.
- All AI responses pass through `solution_guardrail.py` before reaching the extension.

## 4. Chrome Extension Security
- **Minimal MV3 permissions**: `storage` only, plus `host_permissions` scoped to `http://127.0.0.1:8000/*`.
- **Message passing**: `page-bridge.js` validates `event.source === window`, `event.origin === window.location.origin`, object type, and non-empty string `requestId`, and replies using `window.location.origin` instead of `*`.
- **DOM safety**: `content.js` renders backend text via `textContent` and `createElement`, avoiding raw `innerHTML` injection.
- **Timeout cleanup**: `content.js` enforces a `4s` page-bridge timeout (`ERR_BRIDGE_TIMEOUT`) and a `35s` `/analyze` timeout (`TIMEOUT`).

## 5. Known Limitations & Manual Checks
- Deterministic regex/lexical heuristics and the solution-leak guardrail cannot guarantee zero false positives or zero prose-based leaks.
- Network-based dependency audits (`npm audit`, `pip-audit`) are not automated in this repo.
- Live Chrome + LeetCode + Ollama testing requires manual verification in your local environment.
