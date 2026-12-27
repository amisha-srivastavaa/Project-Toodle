# Toodle — Your AI-Powered DSA Learning Companion

TOODLE is a local-first Chrome Extension (Manifest V3) and FastAPI backend for LeetCode that helps learners build independent problem-solving skills through progressive hints, heuristic static analysis, solution-leak guardrails, spaced-repetition flashcards, and a local analytics dashboard.

> The goal is not to solve today's problem for you, but to help you solve the next one independently.

---

## Project Overview

Toodle integrates directly into LeetCode problem pages, extracts your code from the Monaco editor along with problem context, sends it to a local FastAPI backend, and renders a 4-level progressive hint panel alongside detected issues and review cards. All attempt history and spaced-repetition state are stored locally in `chrome.storage.local` (with a `localStorage` fallback).

## Problem Statement

Competitive programming learners often get stuck, jump straight to an editorial or chatbot for the full solution, understand the explanation passively, and struggle again on the next similar problem. Toodle turns failed or in-progress attempts into structured learning opportunities without handing out copy-pasteable implementations.

## Toodle's Solution

1. **Capture** — Extracts code from LeetCode's Monaco editor plus problem title, description, examples, constraints, and language.
2. **Analyze** — Runs deterministic static analysis (C++, Python, Java), Python stdlib AST analysis, comment-stripped structural/lexical analysis (C++, Java, JavaScript), and queries the configured AI provider (`ollama` or `mock`).
3. **Protect** — Validates AI output through a deterministic solution-leak guardrail before displaying hints.
4. **Guide** — Presents a 4-level progressive hint stepper (`01 CLARIFY`, `02 CONCEPT`, `03 FAULTY_REGION`, `04 APPROACH`).
5. **Retain** — Logs attempts locally, creates flashcards when issues are found, and tracks topic mastery and DSA sheet progress in the Dashboard.

## Key Features

- **Chrome Extension (MV3)** with LeetCode floating mentor panel (`TOODLE // ANALYSE`).
- **Local FastAPI Backend** with Pydantic v2 request/response validation and structured logging.
- **Zero-Budget AI Architecture**: Local **Ollama** provider (`/api/chat`) via Python stdlib `urllib`—no paid API keys required.
- **Transparent Static-Only Fallback**: If Ollama is unavailable or times out, static-analysis findings are still returned with clear limitations.
- **Solution-Leak Guardrail**: Deterministic detector and surgical field replacement for complete implementations, large executable code blocks, and cross-hint fragments.
- **Mock Testing Mode**: Explicit `mock` provider tagged as testing output (never presented as genuine AI).
- **Popup Status Monitor**: Separates **Backend** status (`Online` / `Offline`) from **AI Provider** status (`Ollama` / `Mock` / `Offline` / `Unknown`).
- **Learning Dashboard**: 26-week contribution heatmap, verdict distribution, independence trend, topic mastery (Bar/Radar), keyboard-navigable Mistake Inspector, spaced-repetition Flashcard Deck, curated DSA Sheets (Blind 75, NeetCode 150, Striver SDE), and `ToodleBot` pixel-cat companion.

## Technology Stack

| Layer | Technology |
|---|---|
| Extension | Chrome Extension Manifest V3, React 19, TypeScript, Vite 8 |
| Charts & Icons | Recharts, Lucide React |
| Storage | `chrome.storage.local` (with `localStorage` fallback) |
| Backend | Python 3.13, FastAPI, Uvicorn, Pydantic v2 |
| Static & Structural Analysis | Python stdlib `ast` (Python), comment-stripped structural/lexical analyzer (C++, Java, JavaScript), regex heuristics |
| Local AI | Ollama HTTP API (`/api/chat`) via stdlib `urllib.request` |
| Guardrail | Deterministic regex/density validator (`solution_guardrail.py`) |
| Tests | Python stdlib `unittest` (81 backend tests) |

## Screenshots

### LeetCode Analysis Panel
![Toodle analysis panel on a LeetCode problem page](docs/screenshots/leetcode-panel.png)
*Floating mentor panel on LeetCode displaying the verdict strip, source badge, progressive 4-level hints, and detected issues.*

### Chrome Extension Popup
![Toodle Chrome extension popup](docs/screenshots/extension-popup.png)
*Extension popup separating Backend connectivity from AI Provider status (`Ollama`, `Mock`, `Offline`, or `Unknown`).*

### Learning Dashboard
![Toodle Learning Dashboard](docs/screenshots/dashboard.png)
*Local analytics dashboard with the 26-week contribution heatmap, verdict distribution, independence trend, topic mastery, Mistake Inspector, flashcards, and DSA sheets.*

## System Architecture

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full architecture breakdown and Mermaid diagram.

## Project Folder Structure

```text
Toodle-Extension/
├── README.md
├── docs/
│   ├── ARCHITECTURE.md
│   ├── API.md
│   ├── DEVELOPMENT.md
│   ├── SECURITY.md
│   ├── TESTING.md
│   ├── RELEASE_CHECKLIST.md
│   └── screenshots/
├── backend/
│   ├── main.py                      # FastAPI app, logging, CORS, /health, /analyze
│   ├── config.py                    # Environment-based Settings
│   ├── analysis_schema.py           # Pydantic request/response contracts
│   ├── requirements.txt             # fastapi, uvicorn, pydantic
│   ├── ai_engine/
│   │   ├── analysis_service.py      # Orchestrates static + AST/multilang + provider + guardrail
│   │   ├── ast_analyzer.py          # Python stdlib AST structural analyzer
│   │   ├── multilang_analyzer.py    # C++/Java/JS lexical/structural analyzer
│   │   ├── provider.py              # AnalysisProvider, MockAIProvider, OllamaProvider
│   │   ├── prompt_builder.py        # SYSTEM_PROMPT + JSON output contract
│   │   ├── static_analyzer.py       # Regex checks for C++, Python, Java
│   │   └── solution_guardrail.py    # Deterministic solution-leak detector
│   └── tests/                       # 81 stdlib unittest tests
└── extension/
    ├── package.json
    ├── vite.config.ts               # Multi-page build: popup + dashboard
    ├── index.html                   # Popup entry
    ├── dashboard.html               # Dashboard entry
    ├── public/
    │   ├── manifest.json            # Chrome MV3 manifest
    │   ├── content.js               # LeetCode scraper, API client, mentor panel
    │   └── page-bridge.js           # Reads Monaco editor model
    └── src/
        ├── App.tsx                  # Extension popup + /health + provider status
        ├── dashboard/               # DashboardApp, Heatmap, Analytics, MistakeLog, FlashcardDeck, SheetsView, ToodleBot
        ├── data/dsaSheets.ts        # Blind 75, NeetCode 150, Striver SDE catalog
        ├── storage/                 # attemptsStorage, sheetsStorage, mockData
        ├── styles/tokens.css        # Shared design tokens
        └── types/attempt.ts         # Attempt & analytics TypeScript types
```

## Prerequisites

- **Windows PowerShell** (commands below use PowerShell syntax)
- **Node.js** (tested with `v24.14.0`) and **npm**
- **Python 3.13** (existing virtual environment at `backend/venv`)
- **Google Chrome** (for loading the unpacked MV3 extension)
- **Ollama** *(optional)* — required only for live local AI analysis

## Installation Instructions

1. Clone the repository:
   ```powershell
   git clone <repository-url>
   cd Toodle-Extension
   ```
2. Install extension dependencies:
   ```powershell
   Push-Location extension
   npm install
   Pop-Location
   ```
3. Backend dependencies are listed in `backend/requirements.txt` (`fastapi`, `uvicorn`, `pydantic`). If creating a fresh virtual environment:
   ```powershell
   Push-Location backend
   python -m venv venv
   .\venv\Scripts\pip.exe install -r requirements.txt
   Pop-Location
   ```

## Backend Setup and Startup

Run from `backend/`:

```powershell
# Optional: use mock mode for testing without Ollama
$env:TOODLE_AI_PROVIDER = "mock"

# Start FastAPI server
.\venv\Scripts\uvicorn.exe main:app --host 127.0.0.1 --port 8000
```

To use local Ollama instead:
```powershell
$env:TOODLE_AI_PROVIDER = "ollama"
$env:OLLAMA_BASE_URL = "http://127.0.0.1:11434"
$env:OLLAMA_MODEL = "<your-installed-model>"
$env:OLLAMA_TIMEOUT_SECONDS = "30"
.\venv\Scripts\uvicorn.exe main:app --host 127.0.0.1 --port 8000
```

## Frontend / Extension Build Instructions

```powershell
Push-Location extension
npm run lint
npm run build
Pop-Location
```

The production build is written to `extension/dist/`.

## Chrome Extension Installation

1. Open `chrome://extensions` in Chrome.
2. Enable **Developer mode** (top right).
3. Click **Load unpacked**.
4. Select `extension/dist/`.

## How to Use Toodle on LeetCode

1. Start the FastAPI backend on `http://127.0.0.1:8000`.
2. Open the TOODLE popup and click **CHECK BACKEND** to confirm **Backend: Online** and check **AI Provider** status.
3. Open a problem on `https://leetcode.com/problems/...`.
4. Click **TOODLE // ANALYSE** in the bottom-right corner.
5. Expand hints progressively (`01 CLARIFY` → `04 APPROACH`), review detected issues and flashcards, and click **View in Dashboard** to track progress.

## API Endpoints

- `GET /` — Basic backend welcome message.
- `GET /health` — Backend health and live AI provider status (`ollama`, `mock`, or `offline`).
- `POST /analyze` — Accepts `CodeRequest`, returns `CodeAnalysisResponse`.

See [docs/API.md](docs/API.md) for full schemas, examples, and error responses.

## Configuration and Environment Variables

| Variable | Default | Purpose |
|---|---|---|
| `TOODLE_AI_PROVIDER` | `ollama` | Selects AI provider (`ollama` or `mock`). |
| `OLLAMA_BASE_URL` | `http://127.0.0.1:11434` | Local Ollama server base URL. |
| `OLLAMA_MODEL` | `""` (empty) | Installed Ollama model name (no model is assumed). |
| `OLLAMA_TIMEOUT_SECONDS` | `30.0` | Timeout in seconds for Ollama chat requests. |
| `TOODLE_LOG_LEVEL` | `INFO` | Standard Python logging level. |
| `TOODLE_ALLOWED_ORIGINS` | `https://leetcode.com,http://127.0.0.1:5173,http://localhost:5173` | Allowed CORS origins (`chrome-extension://*` is also allowed by regex). |

## Testing Instructions

- **Backend unit tests** (81 tests, stdlib `unittest`):
  ```powershell
  Push-Location backend
  .\venv\Scripts\python.exe -m unittest discover -s tests -v
  Pop-Location
  ```
- **Frontend lint & build**:
  ```powershell
  Push-Location extension
  npm run lint
  npm run build
  Pop-Location
  ```

See [docs/TESTING.md](docs/TESTING.md) for the complete manual Chrome QA checklist, [docs/SECURITY.md](docs/SECURITY.md) for security and privacy details, and [docs/RELEASE_CHECKLIST.md](docs/RELEASE_CHECKLIST.md) for pre-release status.

## Current Limitations

- **Local Ollama**: Not assumed to be installed; when Ollama is unreachable or `OLLAMA_MODEL` is unset, `/analyze` returns a transparent **static-only fallback** instead of AI feedback.
- **Mock Mode**: `TOODLE_AI_PROVIDER=mock` returns deterministic placeholder output tagged with `isMock: true`; it does not perform real code analysis.
- **Static Analysis Scope**: Regex-based checks currently cover C++, Python, and Java only. Static analysis **does not execute code** and **cannot prove correctness**.
- **Solution-Leak Guardrail**: Deterministic heuristics reduce leaks but cannot semantically guarantee that zero prose-based leaks occur.
- **Platform Support**: Currently supports LeetCode only.
- **Manual Verification**: Live browser testing on LeetCode and live Ollama inference require manual verification in your local environment.

## Future Enhancements

- Codeforces platform adapter.
- Tree-sitter structural feature extraction for richer approach classification.
- Automated evaluation harness for stuck-user scenarios and solution-leak rate.
- Live end-to-end integration tests with a running local Ollama instance.

## Contributing

See [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) for local setup, testing, and debugging instructions. Keep changes minimal, preserve existing API contracts, never log submitted source code or secrets, and run backend tests plus `npm run lint` and `npm run build` before submitting changes.

## License

License has not yet been selected.
