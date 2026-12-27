# Toodle Pre-Release Checklist

- [x] Backend unit tests pass (`81/81`, `0` failures, `0` errors)
- [x] Python bytecode compilation passes (`compileall -q ai_engine tests`)
- [x] Frontend ESLint passes (`npm run lint`, exit code `0`)
- [x] Frontend TypeScript + Vite build passes (`npm run build`, exit code `0`)
- [x] Git whitespace check passes (`git diff --check`)
- [x] `extension/dist/` contains all files required by `manifest.json` (`manifest.json`, `index.html`, `dashboard.html`, `content.js`, `page-bridge.js`, `assets/*`)
- [x] CORS restricted via `TOODLE_ALLOWED_ORIGINS` + Chrome extension origin regex
- [x] `CodeRequest` enforces `max_length` limits (`code` ≤ 50,000)
- [x] No submitted source code is executed or logged
- [x] Documentation updated (`README.md`, `docs/ARCHITECTURE.md`, `docs/API.md`, `docs/DEVELOPMENT.md`, `docs/SECURITY.md`, `docs/TESTING.md`)
- [x] Screenshots present in `docs/screenshots/` (`leetcode-panel.png`, `extension-popup.png`, `dashboard.png`)
- [ ] Replace `<Author Name>` placeholder in `LICENSE`
- [ ] Complete manual Chrome QA checklist in `docs/TESTING.md` (including live Ollama inference if used)
- [ ] Run `pip-audit` locally (not installed in this environment)
- [ ] Commit, push, and tag `v1.0.0` when approved
