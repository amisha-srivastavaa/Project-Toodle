(() => {
  "use strict";

  const PET_ROOT_ID = "toodle-pet-overlay";
  const PET_PREFS_KEY = "toodle_pet_prefs";
  if (document.getElementById(PET_ROOT_ID)) return;

  const DEFAULT_PREFS = { animal: "cat", enabled: true, movementMode: "roaming" };
  const MESSAGES = [
    "Trace a small edge case first.",
    "Check your loop bounds before submitting.",
    "Dry-run with empty or zero input.",
    "Can you reduce extra passes?",
    "One step at a time—you got this!",
  ];

  function normalizePrefs(raw) {
    if (!raw || typeof raw !== "object") return { ...DEFAULT_PREFS };
    const animal =
      raw.animal === "bunny" || raw.animal === "fox" || raw.animal === "cat"
        ? raw.animal
        : "cat";
    const enabled = typeof raw.enabled === "boolean" ? raw.enabled : true;
    const movementMode =
      raw.movementMode === "stationary" ? "stationary" : "roaming";
    return { animal, enabled, movementMode };
  }

  function makeSvg(animal) {
    if (animal === "bunny") {
      return '<svg width="38" height="36" viewBox="0 0 26 24" fill="none" shape-rendering="crispEdges" aria-hidden="true">' +
        '<rect x="8" y="1" width="2.5" height="6" fill="#e2e8f0"/><rect x="8.8" y="2" width="1" height="4" fill="#38bdf8"/>' +
        '<rect x="13.5" y="1" width="2.5" height="6" fill="#e2e8f0"/><rect x="14.2" y="2" width="1" height="4" fill="#38bdf8"/>' +
        '<rect x="8" y="7" width="8" height="5.5" fill="#e2e8f0"/><rect x="7" y="8" width="1" height="4" fill="#334155"/><rect x="16" y="8" width="1" height="4" fill="#334155"/>' +
        '<rect x="9" y="9" width="2" height="2" fill="#334155"/><rect x="13" y="9" width="2" height="2" fill="#334155"/>' +
        '<rect x="11.5" y="10.8" width="1.2" height="1" fill="#fb7185"/>' +
        '<rect x="6" y="12.6" width="12" height="7" fill="#047857"/><rect x="6" y="18.6" width="12" height="1" fill="#d4a94d"/><rect x="8" y="12.5" width="8" height="1.5" fill="#d4a94d"/>' +
        '<rect x="9" y="14.5" width="6" height="4" fill="#e2e8f0"/>' +
        '<rect x="18.5" y="11" width="1.4" height="5.5" fill="#78350f"/><rect x="19" y="10" width="1.8" height="1.8" fill="#10b981"/>' +
        '<rect x="7" y="19.5" width="3" height="2.5" fill="#94a3b8"/><rect x="14" y="19.5" width="3" height="2.5" fill="#94a3b8"/></svg>';
    }
    if (animal === "fox") {
      return '<svg width="38" height="36" viewBox="0 0 26 24" fill="none" shape-rendering="crispEdges" aria-hidden="true">' +
        '<rect x="3" y="13" width="4" height="4" fill="#ea580c"/><rect x="2" y="11" width="3" height="3" fill="#f97316"/><rect x="1" y="10" width="2" height="2" fill="#ffedd5"/>' +
        '<rect x="7" y="3" width="3" height="4" fill="#ea580c"/><rect x="7" y="3" width="2" height="1.5" fill="#1e293b"/>' +
        '<rect x="14" y="3" width="3" height="4" fill="#ea580c"/><rect x="15" y="3" width="2" height="1.5" fill="#1e293b"/>' +
        '<rect x="8" y="6" width="8" height="6" fill="#ea580c"/><rect x="7" y="8" width="2" height="4" fill="#ffedd5"/><rect x="15" y="8" width="2" height="4" fill="#ffedd5"/>' +
        '<rect x="9" y="8" width="2" height="2" fill="#1e293b"/><rect x="13" y="8" width="2" height="2" fill="#1e293b"/>' +
        '<rect x="6" y="12.2" width="12" height="7.3" fill="#7f1d1d"/><rect x="6" y="18.5" width="12" height="1" fill="#d4a94d"/><rect x="8" y="12" width="8" height="1.5" fill="#d4a94d"/>' +
        '<rect x="9" y="14" width="6" height="4.5" fill="#ea580c"/><rect x="10.5" y="14.8" width="3" height="3.7" fill="#ffedd5"/>' +
        '<rect x="18.5" y="11" width="1.4" height="5.5" fill="#78350f"/><rect x="19" y="10" width="1.8" height="1.8" fill="#f2cf7e"/>' +
        '<rect x="7" y="19.5" width="2.5" height="2.5" fill="#1e293b"/><rect x="14.5" y="19.5" width="2.5" height="2.5" fill="#1e293b"/></svg>';
    }
    return '<svg width="38" height="36" viewBox="0 0 26 24" fill="none" shape-rendering="crispEdges" aria-hidden="true">' +
      '<rect x="4" y="13" width="2" height="5" fill="#0f172a"/><rect x="3" y="11" width="2" height="3" fill="#0f172a"/>' +
      '<rect x="8" y="4" width="2" height="3" fill="#0f172a"/><rect x="9" y="5" width="1" height="2" fill="#38bdf8"/>' +
      '<rect x="14" y="4" width="2" height="3" fill="#0f172a"/><rect x="14" y="5" width="1" height="2" fill="#38bdf8"/>' +
      '<rect x="8" y="6" width="8" height="6" fill="#0f172a"/>' +
      '<rect x="9" y="8" width="2" height="2" fill="#38bdf8"/><rect x="13" y="8" width="2" height="2" fill="#38bdf8"/>' +
      '<rect x="6" y="12.2" width="12" height="7.3" fill="#1e3a8a"/><rect x="6" y="18.5" width="12" height="1" fill="#d4a94d"/><rect x="8" y="12" width="8" height="1.5" fill="#d4a94d"/>' +
      '<rect x="9" y="14" width="6" height="4.5" fill="#0f172a"/>' +
      '<rect x="18.5" y="11" width="1.4" height="5.5" fill="#78350f"/><rect x="19" y="10" width="1.8" height="1.8" fill="#38bdf8"/>' +
      '<rect x="7" y="19.5" width="2.5" height="2.5" fill="#0f172a"/><rect x="14.5" y="19.5" width="2.5" height="2.5" fill="#0f172a"/></svg>';
  }

  const root = document.createElement("div");
  root.id = PET_ROOT_ID;
  Object.assign(root.style, {
    position: "fixed",
    inset: "0",
    pointerEvents: "none",
    zIndex: "999990",
    overflow: "hidden",
  });

  const anchor = document.createElement("div");
  Object.assign(anchor.style, {
    position: "fixed",
    left: "24px",
    top: "120px",
    pointerEvents: "none",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "4px",
  });

  const bubble = document.createElement("div");
  bubble.setAttribute("role", "status");
  Object.assign(bubble.style, {
    display: "none",
    background: "#ffffff",
    color: "#0f172a",
    border: "1px solid #cbd5e1",
    borderRadius: "4px",
    padding: "4px 8px",
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
    fontSize: "10.5px",
    whiteSpace: "nowrap",
    boxShadow: "0 2px 8px rgba(15, 23, 42, 0.08)",
  });

  const petBtn = document.createElement("button");
  petBtn.type = "button";
  petBtn.setAttribute("aria-label", "Interact with Toodle companion pet");
  Object.assign(petBtn.style, {
    pointerEvents: "auto",
    background: "transparent",
    border: "none",
    padding: "2px",
    cursor: "pointer",
    transition: "transform 0.18s ease",
  });

  anchor.append(bubble, petBtn);
  root.appendChild(anchor);
  document.body.appendChild(root);

  let prefs = { ...DEFAULT_PREFS };
  let x = Math.max(20, window.innerWidth - 96);
  let y = Math.max(80, window.innerHeight - 130);
  let targetX = null;
  let targetY = null;
  let waitUntil = performance.now() + 2500;
  let hovered = false;
  let msgIdx = 0;
  let bubbleTimer = null;
  let rafId = 0;
  let lastTs = performance.now();

  function clampX(val) {
    return Math.min(Math.max(16, window.innerWidth - 56), Math.max(16, val));
  }
  function clampY(val) {
    return Math.min(Math.max(64, window.innerHeight - 72), Math.max(64, val));
  }
  function applyPosition() {
    anchor.style.left = `${Math.round(x)}px`;
    anchor.style.top = `${Math.round(y)}px`;
  }

  function pickSafePerimeterTarget() {
    const edge = Math.floor(Math.random() * 4);
    const maxX = Math.max(16, window.innerWidth - 56);
    const maxY = Math.max(64, window.innerHeight - 72);
    if (edge === 0) return { tx: clampX(16 + Math.random() * (maxX - 16)), ty: 68 };
    if (edge === 1) return { tx: maxX, ty: clampY(68 + Math.random() * (maxY - 68)) };
    if (edge === 2) return { tx: clampX(16 + Math.random() * (maxX - 16)), ty: maxY - 12 };
    return { tx: 18, ty: clampY(68 + Math.random() * (maxY - 68)) };
  }

  function reducedMotion() {
    return Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  }

  function renderPrefs() {
    root.style.display = prefs.enabled ? "block" : "none";
    petBtn.innerHTML = makeSvg(prefs.animal);
    petBtn.setAttribute("aria-label", `Interact with Toodle ${prefs.animal}`);
    x = clampX(x);
    y = clampY(y);
    applyPosition();
    if (!prefs.enabled || prefs.movementMode !== "roaming" || reducedMotion()) {
      stopLoop();
    } else {
      startLoop();
    }
  }

  function step(now) {
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    if (!document.hidden && !hovered && prefs.enabled && prefs.movementMode === "roaming") {
      if (targetX !== null && targetY !== null) {
        const dx = targetX - x;
        const dy = targetY - y;
        const dist = Math.hypot(dx, dy);
        if (dist <= 3) {
          targetX = null;
          targetY = null;
          waitUntil = now + 2600 + Math.random() * 4000;
        } else {
          const move = Math.min(dist, 38 * dt);
          x = clampX(x + (dx / dist) * move);
          y = clampY(y + (dy / dist) * move);
          petBtn.style.transform = dx >= 0 ? "scaleX(-1)" : "scaleX(1)";
          applyPosition();
        }
      } else if (now >= waitUntil) {
        const next = pickSafePerimeterTarget();
        targetX = next.tx;
        targetY = next.ty;
      }
    }
    rafId = requestAnimationFrame(step);
  }

  function startLoop() {
    if (rafId) return;
    lastTs = performance.now();
    rafId = requestAnimationFrame(step);
  }

  function stopLoop() {
    if (!rafId) return;
    cancelAnimationFrame(rafId);
    rafId = 0;
  }

  petBtn.addEventListener("mouseenter", () => { hovered = true; });
  petBtn.addEventListener("mouseleave", () => { hovered = false; });
  petBtn.addEventListener("click", () => {
    bubble.textContent = MESSAGES[msgIdx % MESSAGES.length];
    msgIdx += 1;
    bubble.style.display = "block";
    if (bubbleTimer) window.clearTimeout(bubbleTimer);
    bubbleTimer = window.setTimeout(() => { bubble.style.display = "none"; }, 3200);
  });

  window.addEventListener("resize", () => {
    x = clampX(x);
    y = clampY(y);
    applyPosition();
  });

  if (typeof chrome !== "undefined" && chrome?.storage?.local) {
    chrome.storage.local.get([PET_PREFS_KEY], (result) => {
      prefs = normalizePrefs(result?.[PET_PREFS_KEY]);
      renderPrefs();
    });
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local" || !(PET_PREFS_KEY in changes)) return;
      prefs = normalizePrefs(changes[PET_PREFS_KEY].newValue);
      renderPrefs();
    });
  } else {
    renderPrefs();
  }
})();
