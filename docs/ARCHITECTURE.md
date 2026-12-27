# Toodle Architecture

This document describes the actual implemented architecture of Toodle.

## System Diagram

```mermaid
flowchart TD
    LC["LeetCode Problem Page"] --> PB["page-bridge.js (page world)"]
    LC --> CS["content.js (extension world)"]
    PB -->|"CODE_RESULT (Monaco value)"| CS
    CS -->|"POST /analyze"| API["FastAPI Backend (main.py)"]
    Popup["Extension Popup (App.tsx)"] -->|"GET /health"| API

    API --> SVC["ToodleAnalysisService"]
    SVC --> SA["static_analyzer.py (regex: C++, Python, Java)"]
    SVC --> PR{"AnalysisProvider"}
    PR -->|"TOODLE_AI_PROVIDER=ollama"| OL["OllamaProvider (/api/chat)"]
    PR -->|"TOODLE_AI_PROVIDER=mock"| MK["MockAIProvider"]
    OL -->|"on ProviderError"| FB["Static-Only Fallback"]
    OL --> GR["solution_guardrail.py"]
    MK --> GR
    SA --> GR
    FB --> RESP["CodeAnalysisResponse"]
    GR --> RESP

    RESP --> CS
    CS -->|"toodle_attempts"| ST["chrome.storage.local"]
    ST --> Popup
    ST --> DASH["DashboardApp.tsx (Heatmap, Analytics, Inspector, Flashcards, Sheets, ToodleBot)"]
```

## Components

### Chrome Extension (`extension/`)
- **Manifest V3 (`public/manifest.json`)**: Grants `storage` permission and `http://127.0.0.1:8000/*` host permission.
- **Page Bridge (`public/page-bridge.js`)**: Runs in LeetCode's main world and reads `window.monaco.editor.getModels()[0].getValue()` in response to `window.postMessage` requests from `content.js`.
- **Content Script (`public/content.js`)**: Injects `page-bridge.js` and the floating `TOODLE // ANALYSE` button; scrapes title, description, examples, constraints, and language; calls `POST /analyze` with a 35s `AbortController` timeout; logs attempts to `chrome.storage.local`; and renders the 4-level progressive hint stepper with `AI + STATIC`, `STATIC ONLY`, or `MOCK` source labeling.
- **Popup (`src/App.tsx`)**: Calls `GET /health` (2.5s timeout), validates `status === 'healthy'` and `application === 'Toodle'`, and displays **Backend** and **AI Provider** status separately.
- **Dashboard (`src/dashboard/`)**: Subscribes to `chrome.storage.local` updates (with `localStorage` fallback) to render:
  - `Heatmap.tsx`: 26-week contribution matrix.
  - `AnalyticsSection.tsx`: Recharts verdict bar, independence trend, and topic mastery (Bar/Radar).
  - `MistakeLog.tsx`: Split-pane inspector with search, filters, and keyboard navigation (`/` / `J` / `K`).
  - `FlashcardDeck.tsx`: Spaced-repetition deck (`Space` to flip, `1`/`2`/`3` to rate).
  - `SheetsView.tsx`: Blind 75, NeetCode 150, and Striver SDE progress tracker.
  - `ToodleBot.tsx`: Roaming pixel-art companion with contextual reminders.

### FastAPI Backend (`backend/`)
- **`main.py`**: Configures standard Python `logging` (never logging submitted source code or secrets), initializes the shared `ToodleAnalysisService`, and serves `GET /`, `GET /health`, and `POST /analyze`.
- **`config.py`**: Loads `TOODLE_AI_PROVIDER`, `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, `OLLAMA_TIMEOUT_SECONDS`, and `TOODLE_LOG_LEVEL` from environment variables.
- **`analysis_schema.py`**: Defines Pydantic v2 request/response contracts (`CodeRequest`, `CodeAnalysisResponse`, and nested models).
- **`ai_engine/static_analyzer.py`**: Regex-based heuristic checks for empty code, placeholders, and common C++/Python/Java boundary and loop issues.
- **`ai_engine/prompt_builder.py`**: Defines `SYSTEM_PROMPT` mentoring rules and the explicit `CodeAnalysisResponse` JSON output contract.
- **`ai_engine/provider.py`**: Defines `AnalysisProvider(ABC)`, `MockAIProvider`, `OllamaProvider`, and typed exceptions (`ProviderError`, `ProviderConnectionError`, `ProviderTimeoutError`, `ProviderResponseError`).
- **`ai_engine/solution_guardrail.py`**: Deterministic heuristic validator checking `summary`, `hints[*]`, `better_approach`, `complexity.explanation`, `issues[*]`, and `recommendations[*]` for complete implementations, large executable fenced blocks, multi-block code dumps, direct solution framing, and cross-hint fragments. Replaces only offending fields and appends a transparent limitation.
- **`ai_engine/analysis_service.py`**: Coordinates static analysis, provider invocation (or static-only fallback on `ProviderError`), guardrail validation, and safe hint-list updating.

### Storage & Analytics Pipeline
- Attempts are persisted under `toodle_attempts` in `chrome.storage.local`.
- Manual DSA sheet completions are persisted under `toodle_sheet_completed`.
- Unsuccessful analyses (`BACKEND_OFFLINE`, `TIMEOUT`, invalid JSON, HTTP errors) are never logged as attempts.
- Mock responses are tagged with `isMock: true`.
- Spaced-repetition intervals scale on rating: `Again` → `1d`, `Good` → `max(2, round(interval * 2))`, `Easy` → `max(4, round(interval * 3))`.
