# Toodle Testing & Manual QA Guide

## 1. Automated Checks

**Backend unit tests (81 tests, stdlib `unittest`):**
```powershell
Push-Location backend
.\venv\Scripts\python.exe -m unittest discover -s tests -v
.\venv\Scripts\python.exe -m compileall -q ai_engine tests
Pop-Location
```

**Frontend lint & production build:**
```powershell
Push-Location extension
npm run lint
npm run build
Pop-Location
```

**Git whitespace check:**
```powershell
git diff --check
```

## 2. Manual Chrome QA Checklist

### Chrome Extension Loading
- [ ] Load `extension/dist/` via `chrome://extensions` → **Developer mode** → **Load unpacked**. Expected: loads cleanly with zero manifest errors.
- [ ] Open a LeetCode problem page (`https://leetcode.com/problems/...`). Expected: single `TOODLE // ANALYSE` button appears in bottom-right corner.
- [ ] Refresh/navigate between problems. Expected: no duplicate buttons or panels are injected.

### Backend Connectivity
- [ ] Start FastAPI (`.\venv\Scripts\uvicorn.exe main:app --host 127.0.0.1 --port 8000` in `backend/`). Expected: `GET /health` responds `200 OK` with `status: "healthy"`.
- [ ] Click **CHECK BACKEND** in the popup. Expected: **Backend: Online** and accurate **AI Provider** (`Ollama`, `Mock`, or `Offline`).
- [ ] Stop FastAPI and click **TOODLE // ANALYSE**. Expected: `BACKEND_OFFLINE` panel displayed safely; no attempt logged.

### Analysis Modes & Languages
- [ ] Test **Python**, **C++**, **Java**, and **JavaScript** snippets. Expected: correct language and problem title shown.
- [ ] Test a deliberately buggy snippet (e.g. off-by-one loop `<= size()`). Expected: static finding with code evidence and `STATIC ONLY` or `AI + STATIC` label.
- [ ] Test with Ollama stopped. Expected: `STATIC ONLY` badge, contextual hints, and transparent AI-unavailable notice.
- [ ] Test with Ollama running and `OLLAMA_MODEL` set. Expected: `AI + STATIC` badge and model-generated hints filtered by the guardrail.
- [ ] Test empty editor / non-problem page. Expected: `ERR_NO_CODE` or `ERR_BRIDGE_TIMEOUT` without stuck loading spinner.

### Dashboard
- [ ] Confirm logged attempts appear in **Overview** and **Inspector**.
- [ ] Confirm **XP** and **Milestones** update without duplicate XP awards.
- [ ] Confirm **Learning Insights** shows empty state with `< 2` attempts and populates with `≥ 2` attempts.
- [ ] Confirm topic filtering jumps from **Learning Insights** / **Analytics** to **Sheets**.
