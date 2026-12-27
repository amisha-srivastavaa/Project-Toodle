# Toodle Development Guide (Windows PowerShell)

## 1. Repository Setup

```powershell
git clone <repository-url>
cd Toodle-Extension
```

## 2. Backend Virtual Environment & Startup

```powershell
cd backend
.\venv\Scripts\Activate.ps1

# Start with default provider (ollama)
.\venv\Scripts\uvicorn.exe main:app --host 127.0.0.1 --port 8000 --reload
```

To run in **mock mode** (no Ollama required):
```powershell
$env:TOODLE_AI_PROVIDER = "mock"
.\venv\Scripts\uvicorn.exe main:app --host 127.0.0.1 --port 8000 --reload
```

To probe endpoints locally:
```powershell
Invoke-RestMethod http://127.0.0.1:8000/
Invoke-RestMethod http://127.0.0.1:8000/health | ConvertTo-Json -Depth 4
```

## 3. Frontend / Extension Development & Build

```powershell
cd extension
npm install
npm run dev      # Vite dev server for UI iteration
npm run lint     # ESLint check
npm run build    # TypeScript check + production build to extension/dist/
```

## 4. Running Automated Tests

**Backend (52 stdlib `unittest` tests):**
```powershell
cd backend
.\venv\Scripts\python.exe -m unittest discover -s tests -v
```

**Frontend lint & build:**
```powershell
cd extension
npm run lint
npm run build
```

## 5. Debugging Instructions

- **Popup / Dashboard**: Right-click inside the popup or dashboard tab → **Inspect** to view DevTools console and network requests to `http://127.0.0.1:8000`.
- **Content script (`content.js`)**: Open DevTools on the LeetCode problem page and check the **Console** for `Toodle` logs.
- **Storage**: In DevTools → **Application** → **Extension storage** (or run `chrome.storage.local.get(null, console.log)` in the popup/dashboard console).
- **Backend logs**: Watch the terminal running `uvicorn`. Set `$env:TOODLE_LOG_LEVEL = "DEBUG"` for more verbose logs. Submitted source code is never logged.

## 6. Common Errors and Fixes

| Symptom | Cause | Fix |
|---|---|---|
| Popup shows **Backend: Offline** | FastAPI server is not running | Start `uvicorn main:app --host 127.0.0.1 --port 8000` in `backend/` |
| Popup shows **Backend: Online**, **AI Provider: Offline** | Ollama is stopped or `OLLAMA_MODEL` is unset | Start Ollama and set `$env:OLLAMA_MODEL`, or use `$env:TOODLE_AI_PROVIDER = "mock"` |
| `TOODLE // ANALYSE` shows `ERR_NO_CODE` | Monaco editor model not ready yet | Wait for the LeetCode editor to load and click Retry |
| Extension changes not appearing in Chrome | Chrome still running old bundle | Run `npm run build` in `extension/` and click Reload on `chrome://extensions` |
