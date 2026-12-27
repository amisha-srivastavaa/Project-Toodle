(() => {
  "use strict";

  // Prevent duplicate UI injection
  const BUTTON_ID = "toodle-analyse-button";
  const PANEL_ID = "toodle-analysis-panel";
  const STYLE_ID = "toodle-injected-styles";
  const BACKEND_URL = "http://127.0.0.1:8000/analyze";
  const ANALYZE_TIMEOUT_MS = 35000;
  const ATTEMPTS_STORAGE_KEY = "toodle_attempts";

  if (document.getElementById(BUTTON_ID)) return;

  let currentRequestId = null;
  let bridgeTimeoutId = null;

  // Inject minimal keyframes for loading spinner
  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      @keyframes toodle-spin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }
      #${BUTTON_ID}:active {
        transform: translateY(1px);
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  // Crisp monochrome 1px-stroke SVG icons (zero emojis)
  const SVG_NS = "http://www.w3.org/2000/svg";

  function makeSvg(paths, size = 14, color = "currentColor", extraClass = "") {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", color);
    svg.setAttribute("stroke-width", "1.75");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.style.flexShrink = "0";
    svg.style.display = "block";
    if (extraClass) svg.setAttribute("class", extraClass);
    svg.innerHTML = paths;
    return svg;
  }

  const ICONS = {
    logo: '<path d="M5 7h14"/><path d="M12 7v11"/><circle cx="12" cy="18" r="1.5" fill="currentColor" stroke="none"/><path d="M7.5 11.5 5 14l2.5 2.5"/><path d="M16.5 11.5 19 14l-2.5 2.5"/>',
    close: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
    external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    chevronRight: '<path d="m9 18 6-6-6-6"/>',
    spinner: '<path d="M21 12a9 9 0 1 1-6.219-8.56"/>',
  };

  // Unified Academy Spellbook Design Tokens (midnight ink, parchment, antique gold + sky-blue arcane)
  const TOKENS = {
    bg: "#F6EFE2",
    surface: "#FDFAF4",
    surfaceSubtle: "#EFE6D5",
    border: "#D9CCA9",
    borderStrong: "#B59C68",
    primary: "#0EA5E9",
    primaryHover: "#0284C7",
    primaryTint: "#F0F9FF",
    primarySoft: "#E0F2FE",
    primaryBorder: "#BAE6FD",
    text: "#0F172A",
    textSecondary: "#334155",
    textMuted: "#64748B",
    errBg: "#FFF1F2",
    errText: "#BE123C",
    errBorder: "#FECDD3",
    errDot: "#E11D48",
    fontSans: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontMono: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  };

  const VERDICT_STYLE = {
    AC: { bg: "#ECFDF5", text: "#047857", border: "#A7F3D0", label: "AC // LIKELY_CORRECT" },
    WA: { bg: "#FFF1F2", text: "#BE123C", border: "#FECDD3", label: "WA // LOGIC_ISSUE" },
    TLE: { bg: "#FFFBEB", text: "#B45309", border: "#FDE68A", label: "TLE // COMPLEXITY_RISK" },
    RE: { bg: "#F5F3FF", text: "#6D28D9", border: "#DDD6FE", label: "RE // RUNTIME_RISK" },
    UNKNOWN: { bg: "#F1F5F9", text: "#475569", border: "#CBD5E1", label: "NOT VERIFIED" },
  };

  // ==========================================
  // 1. INJECT PAGE BRIDGE
  // ==========================================

  try {
    const script = document.createElement("script");
    script.src = chrome.runtime.getURL("page-bridge.js");
    script.onload = () => script.remove();
    script.onerror = () => {
      console.error("Toodle: Could not load page-bridge.js");
      script.remove();
    };
    (document.head || document.documentElement).appendChild(script);
  } catch (error) {
    console.error("Toodle bridge injection failed:", error);
  }

  // ==========================================
  // 2. CREATE IDE-STYLE ANALYSE BUTTON
  // ==========================================

  const button = document.createElement("button");
  button.id = BUTTON_ID;
  button.type = "button";

  function setButtonLoading(loading) {
    button.replaceChildren();
    button.disabled = loading;
    if (loading) {
      const spinSvg = makeSvg(ICONS.spinner, 14, TOKENS.primary);
      spinSvg.style.animation = "toodle-spin 0.8s linear infinite";
      const label = document.createElement("span");
      label.textContent = "ANALYSING...";
      label.style.color = TOKENS.primaryHover;
      button.append(spinSvg, label);
      button.style.background = TOKENS.primaryTint;
      button.style.cursor = "wait";
    } else {
      const logoSvg = makeSvg(ICONS.logo, 14, TOKENS.primary);
      const label = document.createElement("span");
      label.textContent = "TOODLE // ANALYSE";
      label.style.color = TOKENS.text;
      button.append(logoSvg, label);
      button.style.background = TOKENS.surface;
      button.style.cursor = "pointer";
    }
  }

  Object.assign(button.style, {
    position: "fixed",
    bottom: "22px",
    right: "22px",
    zIndex: "999999",
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    padding: "9px 14px",
    background: TOKENS.surface,
    color: TOKENS.text,
    border: "1px solid #D4A94D",
    borderRadius: "5px",
    fontFamily: TOKENS.fontMono,
    fontSize: "12px",
    fontWeight: "600",
    letterSpacing: "0.04em",
    boxShadow: "0 4px 14px rgba(15, 23, 42, 0.16), 0 0 0 1px rgba(14, 165, 233, 0.18)",
    transition: "background 0.14s ease, border-color 0.14s ease, transform 0.12s ease",
  });

  setButtonLoading(false);

  button.addEventListener("mouseenter", () => {
    if (!button.disabled) {
      button.style.background = TOKENS.primaryTint;
      button.style.borderColor = TOKENS.primaryHover;
    }
  });
  button.addEventListener("mouseleave", () => {
    if (!button.disabled) {
      button.style.background = TOKENS.surface;
      button.style.borderColor = TOKENS.primary;
    }
  });

  // ==========================================
  // 3. CREATE FLUSH HAIRLINE MENTOR PANEL
  // ==========================================

  const panel = document.createElement("section");
  panel.id = PANEL_ID;
  panel.setAttribute("aria-live", "polite");

  Object.assign(panel.style, {
    display: "none",
    position: "fixed",
    bottom: "68px",
    right: "22px",
    width: "432px",
    maxWidth: "calc(100vw - 32px)",
    maxHeight: "76vh",
    overflowY: "auto",
    boxSizing: "border-box",
    background: TOKENS.surface,
    color: TOKENS.text,
    border: `1px solid ${TOKENS.border}`,
    borderRadius: "6px",
    boxShadow: "0 4px 16px rgba(15, 23, 42, 0.08)",
    zIndex: "999999",
    fontFamily: TOKENS.fontSans,
    lineHeight: "1.45",
  });

  document.body.append(panel, button);

  // ==========================================
  // 4. UI HELPER FUNCTIONS
  // ==========================================

  function createText(tag, content, size = "12.5px", color = TOKENS.text) {
    const element = document.createElement(tag);
    element.textContent = content == null ? "" : String(content);
    element.style.fontSize = size;
    element.style.color = color;
    element.style.margin = "0";
    element.style.padding = "0";
    return element;
  }

  function createBand(title, eyebrow = "") {
    const band = document.createElement("div");
    Object.assign(band.style, {
      background: TOKENS.surface,
      borderBottom: `1px solid ${TOKENS.border}`,
      padding: "11px 14px",
    });

    if (eyebrow) {
      const ey = createText("div", eyebrow, "9.5px", TOKENS.primaryHover);
      ey.style.fontFamily = TOKENS.fontMono;
      ey.style.fontWeight = "700";
      ey.style.letterSpacing = "0.08em";
      ey.style.textTransform = "uppercase";
      ey.style.marginBottom = "3px";
      band.appendChild(ey);
    }

    if (title) {
      const heading = createText("h3", title, "12.5px", TOKENS.text);
      heading.style.fontWeight = "650";
      heading.style.marginBottom = "6px";
      band.appendChild(heading);
    }

    return band;
  }

  function createActionBtn(label, onClick, variant = "default", iconPath = "") {
    const btn = document.createElement("button");
    btn.type = "button";
    if (iconPath) {
      btn.appendChild(makeSvg(iconPath, 12, "currentColor"));
    }
    if (label) {
      btn.appendChild(document.createTextNode(label));
    }

    const isPrimary = variant === "primary";
    Object.assign(btn.style, {
      display: "inline-flex",
      alignItems: "center",
      gap: "5px",
      padding: label ? "4px 9px" : "4px 6px",
      background: isPrimary ? TOKENS.primary : TOKENS.surface,
      color: isPrimary ? "#FFFFFF" : TOKENS.text,
      border: `1px solid ${isPrimary ? TOKENS.primary : TOKENS.borderStrong}`,
      borderRadius: "4px",
      fontFamily: TOKENS.fontMono,
      fontSize: "10.5px",
      fontWeight: "600",
      cursor: "pointer",
      transition: "background 0.12s ease, border-color 0.12s ease",
    });

    btn.addEventListener("mouseenter", () => {
      if (isPrimary) {
        btn.style.background = TOKENS.primaryHover;
      } else {
        btn.style.background = TOKENS.primaryTint;
        btn.style.borderColor = TOKENS.primary;
      }
    });
    btn.addEventListener("mouseleave", () => {
      if (isPrimary) {
        btn.style.background = TOKENS.primary;
      } else {
        btn.style.background = TOKENS.surface;
        btn.style.borderColor = TOKENS.borderStrong;
      }
    });
    btn.addEventListener("click", onClick);
    return btn;
  }

  function createPanelHeader(subtitle = "mentor", statusState = "online") {
    const header = document.createElement("div");
    Object.assign(header.style, {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: "10px",
      padding: "9px 14px",
      background: TOKENS.bg,
      borderBottom: `1px solid ${TOKENS.border}`,
    });

    const left = document.createElement("div");
    Object.assign(left.style, {
      display: "flex",
      alignItems: "center",
      gap: "8px",
    });

    const logoBox = document.createElement("div");
    Object.assign(logoBox.style, {
      width: "22px",
      height: "22px",
      borderRadius: "4px",
      background: TOKENS.primaryTint,
      border: `1px solid ${TOKENS.primaryBorder}`,
      display: "grid",
      placeItems: "center",
    });
    logoBox.appendChild(makeSvg(ICONS.logo, 13, TOKENS.primary));

    const wordmark = createText("span", "TOODLE", "11.5px", TOKENS.text);
    wordmark.style.fontFamily = TOKENS.fontMono;
    wordmark.style.fontWeight = "700";
    wordmark.style.letterSpacing = "0.08em";

    const slash = createText("span", "/", "11.5px", TOKENS.borderStrong);
    slash.style.fontFamily = TOKENS.fontMono;

    const sub = createText("span", subtitle, "11px", TOKENS.textMuted);
    sub.style.fontFamily = TOKENS.fontMono;

    const dot = document.createElement("span");
    Object.assign(dot.style, {
      width: "6px",
      height: "6px",
      borderRadius: "50%",
      background: statusState === "offline" ? TOKENS.errDot : TOKENS.primary,
      display: "inline-block",
    });
    dot.title = statusState === "offline" ? "Backend offline" : "Online";

    left.append(logoBox, wordmark, slash, sub, dot);

    const actions = document.createElement("div");
    Object.assign(actions.style, {
      display: "flex",
      gap: "6px",
      alignItems: "center",
    });

    const closeBtn = createActionBtn(
      "",
      () => {
        panel.style.display = "none";
      },
      "default",
      ICONS.close
    );
    closeBtn.setAttribute("aria-label", "Close TOODLE panel");

    actions.append(closeBtn);
    header.append(left, actions);
    return header;
  }

  function openDashboardTab() {
    if (typeof chrome === "undefined" || !chrome?.runtime?.sendMessage) {
      showDiagnosticError(
        "ERR_DASHBOARD",
        "Could not open the Toodle Dashboard.",
        "Open the Toodle extension popup and click OPEN DASHBOARD."
      );
      return;
    }

    chrome.runtime.sendMessage({ type: "OPEN_DASHBOARD" }, (response) => {
      if (chrome.runtime.lastError || !response?.ok) {
        showDiagnosticError(
          "ERR_DASHBOARD",
          "Could not open the Toodle Dashboard.",
          chrome.runtime.lastError?.message ||
            response?.error ||
            "Open the Toodle extension popup and click OPEN DASHBOARD."
        );
      }
    });
  }

  function triggerAnalyse() {
    setButtonLoading(true);
    panel.replaceChildren();
    panel.appendChild(createPanelHeader("connecting", "online"));

    const band = createBand("Reading LeetCode editor", "BRIDGE");
    band.appendChild(
      createText("p", "Extracting current buffer from editor...", "12px", TOKENS.textSecondary)
    );
    panel.appendChild(band);
    panel.style.display = "block";

    currentRequestId = String(Date.now());
    if (bridgeTimeoutId) {
      window.clearTimeout(bridgeTimeoutId);
    }
    const pendingId = currentRequestId;
    bridgeTimeoutId = window.setTimeout(() => {
      if (currentRequestId !== pendingId) return;
      bridgeTimeoutId = null;
      showDiagnosticError(
        "ERR_BRIDGE_TIMEOUT",
        "Could not read the LeetCode editor.",
        "Open a LeetCode problem page with an active code editor and retry."
      );
    }, 4000);

    window.postMessage(
      {
        source: "TOODLE_EXTENSION",
        type: "GET_CODE",
        requestId: currentRequestId,
      },
      window.location.origin
    );
  }

  function showDiagnosticError(codeLabel, headline, detail = "") {
    setButtonLoading(false);
    panel.replaceChildren();
    panel.appendChild(createPanelHeader("mentor", "offline"));

    const band = createBand("", "");

    const badge = createText("span", codeLabel, "10.5px", TOKENS.errText);
    Object.assign(badge.style, {
      display: "inline-block",
      fontFamily: TOKENS.fontMono,
      fontWeight: "700",
      padding: "2px 7px",
      borderRadius: "4px",
      background: TOKENS.errBg,
      border: `1px solid ${TOKENS.errBorder}`,
      marginBottom: "8px",
    });

    const msg = createText("p", headline, "12.5px", TOKENS.text);
    msg.style.fontWeight = "600";
    msg.style.marginBottom = "4px";

    const sub = createText(
      "p",
      "Check that your FastAPI server is running on http://127.0.0.1:8000.",
      "11.5px",
      TOKENS.textSecondary
    );
    sub.style.marginBottom = detail ? "8px" : "12px";

    band.append(badge, msg, sub);

    if (detail) {
      const detailBox = createText("div", detail, "10.5px", TOKENS.errText);
      Object.assign(detailBox.style, {
        fontFamily: TOKENS.fontMono,
        background: TOKENS.errBg,
        border: `1px solid ${TOKENS.errBorder}`,
        borderRadius: "4px",
        padding: "7px 9px",
        marginBottom: "12px",
        wordBreak: "break-word",
      });
      band.appendChild(detailBox);
    }

    const actionRow = document.createElement("div");
    Object.assign(actionRow.style, {
      display: "flex",
      flexWrap: "wrap",
      gap: "6px",
    });

    actionRow.append(
      createActionBtn("[RETRY]", triggerAnalyse, "primary"),
      createActionBtn("[OPEN DASHBOARD]", openDashboardTab, "default"),
      createActionBtn("[CLOSE]", () => {
        panel.style.display = "none";
      }, "default")
    );

    band.appendChild(actionRow);
    panel.appendChild(band);
    panel.style.display = "block";
  }

  // ==========================================
  // 5. LEETCODE PROBLEM EXTRACTION
  // ==========================================

  function getProblemTitle() {
    const selectors = [
      '[data-cy="question-title"]',
      '[data-testid="question-title"]',
      "div.text-title-large",
    ];
    for (const selector of selectors) {
      const element = document.querySelector(selector);
      const title = element?.textContent?.trim();
      if (title) return title;
    }
    return document.title.replace(/\s*[-|]\s*LeetCode.*$/i, "").trim();
  }

  function getProblemDescription() {
    const selectors = [
      '[data-track-load="description_content"]',
      '[data-cy="question-content"]',
      ".question-content",
      '[class*="question-content"]',
    ];
    for (const selector of selectors) {
      const element = document.querySelector(selector);
      const description = element?.innerText?.trim();
      if (description && description.length > 40) return description;
    }
    return "";
  }

  // ==========================================
  // 6. EXTRACT PROBLEM EXAMPLES & CONSTRAINTS
  // ==========================================

  function extractExamples(description) {
    if (!description) return [];
    const lines = description.split(/\r?\n/);
    const examples = [];
    let currentExample = [];
    let collecting = false;

    for (const line of lines) {
      const startsExample = /^\s*Example\s+\d+\s*:/i.test(line);
      const startsNewSection =
        /^\s*(Constraints|Follow-up|Related Topics|Hints?)\s*:?\s*$/i.test(line);

      if (startsExample) {
        if (currentExample.length) examples.push(currentExample.join("\n").trim());
        currentExample = [line.trim()];
        collecting = true;
        continue;
      }
      if (collecting && startsNewSection) {
        if (currentExample.length) examples.push(currentExample.join("\n").trim());
        currentExample = [];
        collecting = false;
        continue;
      }
      if (collecting) currentExample.push(line);
    }
    if (currentExample.length) examples.push(currentExample.join("\n").trim());
    return examples.filter(Boolean);
  }

  function extractConstraints(description) {
    if (!description) return [];
    const lines = description.split(/\r?\n/);
    const constraints = [];
    let collecting = false;

    for (const line of lines) {
      if (/^\s*Constraints\s*:?\s*$/i.test(line)) {
        collecting = true;
        continue;
      }
      if (
        collecting &&
        /^\s*(Follow-up|Related Topics|Hints?|Similar Questions)\s*:?\s*$/i.test(line)
      ) {
        break;
      }
      if (collecting && line.trim()) constraints.push(line.trim());
    }
    return constraints;
  }

  // ==========================================
  // 7. PROGRAMMING LANGUAGE DETECTION
  // ==========================================

  function normalizeLanguage(rawLanguage) {
    const label = String(rawLanguage || "")
      .trim()
      .toLowerCase()
      .replace(/[▼▾⌄]/g, "")
      .replace(/\s+/g, " ")
      .trim();

    if (!label) return "unknown";
    if (label.includes("c++") || label === "cpp") return "cpp";
    if (/^python(?:\s*3)?$/.test(label)) return "python";
    if (label === "javascript" || label === "js") return "javascript";
    if (label === "typescript" || label === "ts") return "typescript";
    if (label === "java") return "java";
    if (label === "c#" || label === "csharp") return "csharp";
    if (label === "c") return "c";
    if (label === "go" || label === "golang") return "golang";
    if (label === "rust") return "rust";
    if (label === "kotlin") return "kotlin";
    if (label === "swift") return "swift";
    return "unknown";
  }

  function getLanguage(bridgeLanguage) {
    const fromBridge = normalizeLanguage(bridgeLanguage);
    if (fromBridge !== "unknown") return fromBridge;

    const selectors = [
      '[data-cy="lang-select"]',
      'button[aria-label*="language" i]',
    ];
    for (const selector of selectors) {
      const element = document.querySelector(selector);
      if (!element) continue;
      const fromText = normalizeLanguage(element.textContent);
      if (fromText !== "unknown") return fromText;
      const fromLabel = normalizeLanguage(element.getAttribute("aria-label"));
      if (fromLabel !== "unknown") return fromLabel;
    }
    return "unknown";
  }

  // ==========================================
  // 8. ATTEMPT LOGGING TO CHROME STORAGE
  // ==========================================

  function mapAssessmentToVerdict(data) {
    const assessment = String(data?.assessment || "").toLowerCase();
    const combinedText = [
      data?.summary || "",
      ...(Array.isArray(data?.issues)
        ? data.issues.map((i) => `${i?.category || ""} ${i?.title || ""} ${i?.explanation || ""}`)
        : []),
    ]
      .join(" ")
      .toLowerCase();

    if (assessment === "likely_correct") return "AC";
    if (/time limit|tle|exponential|o\(n\^2\)|nested loop|infinite loop/.test(combinedText)) {
      return "TLE";
    }
    if (/runtime error|out of bounds|null pointer|index error|empty stack|recursion depth|overflow/.test(combinedText)) {
      return "RE";
    }
    return "WA";
  }

  function extractApproachSlug(data) {
    const raw =
      typeof data?.better_approach === "string"
        ? data.better_approach
        : data?.better_approach?.approach || "";
    const text = raw.toLowerCase();

    if (text.includes("two pointer")) return "two_pointers";
    if (text.includes("sliding window")) return "sliding_window";
    if (text.includes("binary search")) return "binary_search";
    if (text.includes("dynamic programming") || /\bdp\b/.test(text)) return "dp";
    if (text.includes("hash") || text.includes("dictionary") || text.includes("map")) return "hash_map";
    if (text.includes("topological")) return "topological_sort";
    if (text.includes("stack")) return "stack";
    if (text.includes("greedy")) return "greedy";
    if (text.includes("bfs")) return "bfs";
    if (text.includes("dfs")) return "dfs";
    if (text.includes("brute")) return "brute_force";

    return raw
      ? raw.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 28) || "general"
      : "general";
  }

  function extractTopics(data) {
    const recs = Array.isArray(data?.recommendations) ? data.recommendations : [];
    const topics = recs.map((r) => String(r?.topic || "").trim()).filter(Boolean);
    return topics.length ? Array.from(new Set(topics)).slice(0, 3) : ["Problem Solving"];
  }

  function classifyAnalysisSource(data) {
    const limitations = Array.isArray(data?.limitations)
      ? data.limitations.map((item) => String(item || "").toLowerCase())
      : [];
    if (limitations.some((l) => l.includes("mock provider"))) {
      return "mock";
    }
    if (
      limitations.some(
        (l) =>
          l.includes("static-only fallback") ||
          (l.includes("ai provider") && l.includes("unavailable"))
      )
    ) {
      return "static_only";
    }
    return "ai";
  }

  function isGuardrailTriggered(data) {
    const limitations = Array.isArray(data?.limitations)
      ? data.limitations.map((item) => String(item || "").toLowerCase())
      : [];
    return limitations.some((l) => l.includes("solution-leak guardrail"));
  }

  function buildAttemptEntry(data, problemTitle, problemUrl) {
    const verdict = mapAssessmentToVerdict(data);
    const analysisSource = classifyAnalysisSource(data);
    const topics = extractTopics(data);
    const firstIssue =
      Array.isArray(data?.issues) && data.issues.length > 0 ? data.issues[0] : null;
    const mistakeSummary = firstIssue?.title
      ? `${firstIssue.title}: ${firstIssue.explanation || data?.summary || ""}`.trim()
      : data?.summary || "Captured from TOODLE analysis.";

    const entry = {
      id: `attempt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      problem: {
        title: problemTitle || data?.problem || "Untitled Problem",
        url: problemUrl || window.location.href,
        platform: "LeetCode",
        topics,
        difficulty: "Medium",
      },
      verdict,
      approachClassified: extractApproachSlug(data),
      hintLevelReached: 1,
      mistakeSummary,
      ...(analysisSource === "mock" ? { isMock: true } : {}),
    };

    if (firstIssue) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(9, 0, 0, 0);
      entry.flashcard = {
        id: `fc-${Date.now()}`,
        front: `In "${entry.problem.title}", how do you avoid: ${firstIssue.title}?`,
        back: `${firstIssue.explanation || ""} ${firstIssue.suggestion || ""}`.trim(),
        topic: topics[0],
        intervalDays: 1,
        nextReview: tomorrow.toISOString(),
      };
    }

    return entry;
  }

  function logAttemptToStorage(entry) {
    if (typeof chrome === "undefined" || !chrome?.storage?.local) return;
    try {
      chrome.storage.local.get([ATTEMPTS_STORAGE_KEY], (result) => {
        const existing = Array.isArray(result?.[ATTEMPTS_STORAGE_KEY])
          ? result[ATTEMPTS_STORAGE_KEY]
          : [];
        chrome.storage.local.set({ [ATTEMPTS_STORAGE_KEY]: [entry, ...existing] });
      });
    } catch (storageError) {
      console.warn("Toodle: Could not log attempt to storage:", storageError);
    }
  }

  function updateAttemptHintLevel(attemptId, level) {
    if (typeof chrome === "undefined" || !chrome?.storage?.local) return;
    try {
      chrome.storage.local.get([ATTEMPTS_STORAGE_KEY], (result) => {
        const existing = Array.isArray(result?.[ATTEMPTS_STORAGE_KEY])
          ? result[ATTEMPTS_STORAGE_KEY]
          : [];
        const updated = existing.map((item) =>
          item.id === attemptId
            ? { ...item, hintLevelReached: Math.max(item.hintLevelReached || 1, level) }
            : item
        );
        chrome.storage.local.set({ [ATTEMPTS_STORAGE_KEY]: updated });
      });
    } catch {
      // ignore storage update errors
    }
  }

  // ==========================================
  // 9. RENDER ANALYSIS RESULTS (4-LEVEL STEPPER)
  // ==========================================

  function buildProgressiveSteps(data) {
    const rawHints = Array.isArray(data.hints) ? data.hints : [];
    const hintText = (idx) => {
      const h = rawHints[idx];
      if (!h) return null;
      return typeof h === "string" ? h : h.content || null;
    };

    const firstIssue =
      Array.isArray(data.issues) && data.issues.length > 0 ? data.issues[0] : null;
    const approachObj =
      typeof data.better_approach === "object" && data.better_approach !== null
        ? data.better_approach
        : null;
    const approachStr =
      typeof data.better_approach === "string"
        ? data.better_approach
        : approachObj
          ? `${approachObj.approach || "Optimal Approach"}: ${approachObj.explanation || ""} ${approachObj.why_better || ""}`.trim()
          : null;

    const problemName = data.problem || "this problem";
    const summaryIsUnavailable =
      typeof data.summary === "string" &&
      data.summary.toLowerCase().includes("ai analysis is currently unavailable");

    return [
      {
        level: 1,
        code: "01",
        title: "CLARIFY",
        body:
          hintText(0) ||
          (!summaryIsUnavailable && data.summary) ||
          `For "${problemName}", trace your code step by step on a normal input and boundary cases (such as 0, negative, or minimal input).`,
      },
      {
        level: 2,
        code: "02",
        title: "CONCEPT",
        body:
          hintText(1) ||
          (data.recommendations?.[0]?.topic
            ? `Review pattern: ${data.recommendations[0].topic}. ${data.recommendations[0].suggested_focus || ""}`
            : `Check whether your state updates and loop conditions preserve the core invariant for "${problemName}".`),
      },
      {
        level: 3,
        code: "03",
        title: "FAULTY_REGION",
        body:
          hintText(2) ||
          (firstIssue
            ? `${firstIssue.title}: ${firstIssue.explanation || ""} ${firstIssue.evidence ? `[${firstIssue.evidence}]` : ""}`
            : `Static analysis did not flag a specific faulty line in "${problemName}". Double-check return values, overflow limits, and edge-case guards.`),
      },
      {
        level: 4,
        code: "04",
        title: "APPROACH",
        body:
          approachStr ||
          hintText(3) ||
          `Verify whether your time and space complexity for "${problemName}" fit the given constraints without extra passes or unnecessary memory.`,
      },
    ];
  }

  function renderAnalysis(data, attemptEntry) {
    setButtonLoading(false);
    panel.replaceChildren();
    const analysisSource = classifyAnalysisSource(data);
    const guardrailTriggered = isGuardrailTriggered(data);
    const sourceLabel =
      analysisSource === "mock"
        ? "MOCK"
        : analysisSource === "static_only"
          ? "STATIC ONLY"
          : "AI + STATIC";
    panel.appendChild(
      createPanelHeader(
        `${data.language || "code"} · ${sourceLabel}`,
        analysisSource === "static_only" ? "offline" : "online"
      )
    );

    // Problem Title Band
    const problemBand = createBand(
      attemptEntry.problem.title || data.problem || "LeetCode Problem",
      `${(data.language || "code").toUpperCase()} · ${sourceLabel}`
    );
    panel.appendChild(problemBand);

    // Monospace Verdict Strip
    const verdictKey =
      String(data?.assessment || "").toLowerCase() === "unknown"
        ? "UNKNOWN"
        : attemptEntry.verdict;
    const vStyle = VERDICT_STYLE[verdictKey] || VERDICT_STYLE.UNKNOWN;
    const verdictBand = document.createElement("div");
    Object.assign(verdictBand.style, {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "10px",
      padding: "8px 14px",
      background: vStyle.bg,
      borderBottom: `1px solid ${vStyle.border}`,
      color: vStyle.text,
      fontFamily: TOKENS.fontMono,
      fontSize: "10.5px",
      fontWeight: "700",
    });

    const badgeText = createText("span", vStyle.label, "10.5px", vStyle.text);
    const complexityBadge = createText(
      "span",
      data.complexity?.time_complexity ? `Time: ${data.complexity.time_complexity}` : sourceLabel,
      "10px",
      vStyle.text
    );
    verdictBand.append(badgeText, complexityBadge);
    panel.appendChild(verdictBand);

    // Summary Band
    const summaryBand = createBand("Assessment Summary", sourceLabel);
    summaryBand.appendChild(
      createText("p", data.summary || "No summary available.", "12px", TOKENS.textSecondary)
    );
    if (analysisSource === "static_only") {
      const notice = createText(
        "p",
        "Static analysis only: AI analysis is unavailable (ensure Ollama is running). Findings below are heuristic only.",
        "11px",
        TOKENS.errText
      );
      notice.style.marginTop = "6px";
      summaryBand.appendChild(notice);
    } else if (analysisSource === "mock") {
      const notice = createText(
        "p",
        "Testing mode: mock provider output is shown, not genuine AI analysis.",
        "11px",
        TOKENS.textMuted
      );
      notice.style.marginTop = "6px";
      summaryBand.appendChild(notice);
    }
    if (guardrailTriggered) {
      const grNotice = createText(
        "p",
        "Some generated feedback was withheld by Toodle's solution-leak guardrail.",
        "11px",
        TOKENS.textMuted
      );
      grNotice.style.marginTop = "6px";
      summaryBand.appendChild(grNotice);
    }
    panel.appendChild(summaryBand);

    // 4-Level Progressive Hint Stepper
    const stepperBand = createBand("Progressive Hint Stepper", "LEVELS 01-04");
    const steps = buildProgressiveSteps(data);
    let maxUnlocked = 1;

    steps.forEach((step) => {
      const item = document.createElement("div");
      Object.assign(item.style, {
        border: `1px solid ${step.level === 1 ? TOKENS.primaryBorder : TOKENS.border}`,
        borderRadius: "4px",
        marginTop: "6px",
        overflow: "hidden",
        background: step.level === 1 ? TOKENS.primaryTint : TOKENS.bg,
      });

      const trigger = document.createElement("button");
      trigger.type = "button";
      Object.assign(trigger.style, {
        width: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "7px 9px",
        background: "transparent",
        border: "none",
        cursor: "pointer",
        color: TOKENS.text,
        fontFamily: TOKENS.fontMono,
        fontSize: "11px",
        fontWeight: "600",
        textAlign: "left",
      });

      const left = document.createElement("span");
      Object.assign(left.style, {
        display: "inline-flex",
        alignItems: "center",
        gap: "7px",
        color: TOKENS.text,
      });

      const num = createText(
        "span",
        step.code,
        "10px",
        step.level === 1 ? "#FFFFFF" : TOKENS.primaryHover
      );
      Object.assign(num.style, {
        fontFamily: TOKENS.fontMono,
        fontWeight: "700",
        padding: "1px 5px",
        borderRadius: "3px",
        background: step.level === 1 ? TOKENS.primary : TOKENS.surface,
        border: `1px solid ${step.level === 1 ? TOKENS.primary : TOKENS.primaryBorder}`,
      });

      const titleSpan = createText("span", step.title, "11px", TOKENS.text);
      left.append(num, titleSpan);

      const chevron = makeSvg(
        step.level === 1 ? ICONS.chevronDown : ICONS.chevronRight,
        13,
        TOKENS.textMuted
      );
      trigger.append(left, chevron);

      const content = document.createElement("div");
      content.textContent = step.body;
      Object.assign(content.style, {
        maxHeight: step.level === 1 ? "260px" : "0px",
        opacity: step.level === 1 ? "1" : "0",
        padding: step.level === 1 ? "0 9px 9px" : "0 9px 0",
        fontSize: "12px",
        color: TOKENS.textSecondary,
        transition: "max-height 0.2s ease, opacity 0.18s ease, padding 0.18s ease",
        overflow: "hidden",
      });

      let expanded = step.level === 1;
      trigger.addEventListener("click", () => {
        expanded = !expanded;
        if (expanded) {
          item.style.borderColor = TOKENS.primaryBorder;
          item.style.background = TOKENS.primaryTint;
          num.style.background = TOKENS.primary;
          num.style.color = "#FFFFFF";
          num.style.borderColor = TOKENS.primary;
          content.style.maxHeight = "260px";
          content.style.opacity = "1";
          content.style.padding = "0 9px 9px";
          chevron.innerHTML = ICONS.chevronDown;
          if (step.level > maxUnlocked) {
            maxUnlocked = step.level;
            updateAttemptHintLevel(attemptEntry.id, maxUnlocked);
          }
        } else {
          item.style.borderColor = TOKENS.border;
          item.style.background = TOKENS.bg;
          num.style.background = TOKENS.surface;
          num.style.color = TOKENS.primaryHover;
          num.style.borderColor = TOKENS.primaryBorder;
          content.style.maxHeight = "0px";
          content.style.opacity = "0";
          content.style.padding = "0 9px 0";
          chevron.innerHTML = ICONS.chevronRight;
        }
      });

      item.append(trigger, content);
      stepperBand.appendChild(item);
    });
    panel.appendChild(stepperBand);

    // Inline Issues List
    const issues = Array.isArray(data.issues) ? data.issues : [];
    if (issues.length > 0) {
      const issuesBand = createBand(`Detected Issues (${issues.length})`, "STATIC + AI");
      issues.slice(0, 3).forEach((issue) => {
        const row = document.createElement("div");
        Object.assign(row.style, {
          padding: "7px 9px",
          borderRadius: "4px",
          background: TOKENS.bg,
          border: `1px solid ${TOKENS.border}`,
          marginTop: "6px",
        });
        const t = createText("div", issue?.title || "Issue", "11.5px", TOKENS.text);
        t.style.fontWeight = "600";
        t.style.marginBottom = "2px";
        const meta = createText(
          "div",
          `${issue?.category || "general"} · ${issue?.severity || "medium"}`,
          "10px",
          TOKENS.textMuted
        );
        meta.style.fontFamily = TOKENS.fontMono;
        meta.style.marginBottom = "3px";
        const desc = createText("p", issue?.explanation || "", "11.5px", TOKENS.textSecondary);
        row.append(t, meta, desc);
        issuesBand.appendChild(row);
      });
      panel.appendChild(issuesBand);
    }

    // Inline Flashcard Trigger
    if (attemptEntry.flashcard) {
      const fcBand = createBand("Review Card Ready", "SPACED REPETITION");
      const fcPreview = createText("p", attemptEntry.flashcard.front, "12px", TOKENS.text);
      fcPreview.style.fontWeight = "500";
      fcPreview.style.marginBottom = "8px";

      const answerBox = createText("p", attemptEntry.flashcard.back, "11.5px", TOKENS.textSecondary);
      Object.assign(answerBox.style, {
        display: "none",
        padding: "8px",
        background: TOKENS.primaryTint,
        border: `1px solid ${TOKENS.primaryBorder}`,
        borderRadius: "4px",
        marginBottom: "8px",
      });

      const toggleBtn = createActionBtn(
        "Reveal Answer",
        () => {
          const showing = answerBox.style.display === "block";
          answerBox.style.display = showing ? "none" : "block";
          toggleBtn.lastChild.textContent = showing ? "Reveal Answer" : "Hide Answer";
        },
        "primary",
        ICONS.layers
      );

      fcBand.append(fcPreview, answerBox, toggleBtn);
      panel.appendChild(fcBand);
    }

    // Footer Strip: Complexity + View in Dashboard
    const footer = document.createElement("div");
    Object.assign(footer.style, {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "8px",
      padding: "9px 14px",
      background: TOKENS.bg,
    });

    const cText = createText(
      "span",
      data.complexity
        ? `T:${data.complexity.time_complexity || "N/A"} | S:${data.complexity.space_complexity || "N/A"}`
        : "logged locally",
      "10px",
      TOKENS.textMuted
    );
    cText.style.fontFamily = TOKENS.fontMono;

    const dashBtn = createActionBtn(
      "View in Dashboard",
      openDashboardTab,
      "default",
      ICONS.external
    );

    footer.append(cText, dashBtn);
    panel.appendChild(footer);

    panel.scrollTop = 0;
    panel.style.display = "block";
  }

  // ==========================================
  // 10. RECEIVE CODE FROM PAGE BRIDGE
  // ==========================================

  window.addEventListener("message", async (event) => {
    if (event.source !== window) return;
    const message = event.data;
    if (
      !message ||
      message.source !== "TOODLE_PAGE" ||
      message.type !== "CODE_RESULT"
    ) {
      return;
    }
    if (message.requestId !== currentRequestId) return;
    if (bridgeTimeoutId) {
      window.clearTimeout(bridgeTimeoutId);
      bridgeTimeoutId = null;
    }

    if (typeof message.code !== "string" || !message.code.trim()) {
      showDiagnosticError(
        "ERR_NO_CODE",
        "Could not retrieve code from the editor.",
        "Ensure your solution is visible in the LeetCode editor and retry."
      );
      return;
    }

    const problemTitle = getProblemTitle();
    const problemDescription = getProblemDescription();
    const examples = extractExamples(problemDescription);
    const constraints = extractConstraints(problemDescription);
    const language = getLanguage(message.language);

    panel.replaceChildren();
    panel.appendChild(createPanelHeader("analysing", "online"));
    const loadingBand = createBand("Running static + AI diagnosis", "PIPELINE");
    loadingBand.appendChild(
      createText(
        "p",
        `Captured ${language} buffer for "${problemTitle}". Querying local backend...`,
        "12px",
        TOKENS.textSecondary
      )
    );
    panel.appendChild(loadingBand);
    panel.style.display = "block";

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), ANALYZE_TIMEOUT_MS);

    try {
      const response = await fetch(BACKEND_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          code: message.code,
          language,
          problem_title: problemTitle,
          problem_description: problemDescription,
          examples,
          constraints,
          problem_url: window.location.href,
        }),
      });

      if (!response.ok) {
        const err = new Error(
          response.status >= 500
            ? `Backend returned a server error (${response.status}).`
            : `Backend returned HTTP ${response.status}.`
        );
        err.statusCode = response.status;
        throw err;
      }

      let data;
      try {
        data = await response.json();
      } catch {
        const parseErr = new Error("Backend returned invalid JSON.");
        parseErr.errorCode = "ERR_INVALID_JSON";
        throw parseErr;
      }

      if (!data || typeof data !== "object" || data.success !== true) {
        const schemaErr = new Error(
          "The backend returned an incomplete or unsuccessful analysis response."
        );
        schemaErr.errorCode = "ERR_INVALID_RESPONSE";
        throw schemaErr;
      }

      if (message.requestId !== currentRequestId) return;
    if (bridgeTimeoutId) {
      window.clearTimeout(bridgeTimeoutId);
      bridgeTimeoutId = null;
    }

      const attemptEntry = buildAttemptEntry(data, problemTitle, window.location.href);
      logAttemptToStorage(attemptEntry);
      renderAnalysis(data, attemptEntry);
    } catch (error) {
      console.error("Toodle backend error:", error);
      if (message.requestId !== currentRequestId) return;
    if (bridgeTimeoutId) {
      window.clearTimeout(bridgeTimeoutId);
      bridgeTimeoutId = null;
    }
      if (error?.name === "AbortError") {
        showDiagnosticError(
          "TIMEOUT",
          "Analysis request timed out.",
          `No response received within ${ANALYZE_TIMEOUT_MS / 1000}s. Retry when the backend/Ollama is ready.`
        );
        return;
      }
      const codeLabel =
        error?.errorCode ||
        (error?.statusCode ? `ERR_${error.statusCode}` : "BACKEND_OFFLINE");
      showDiagnosticError(
        codeLabel,
        codeLabel === "BACKEND_OFFLINE"
          ? "FastAPI server unreachable. Check local server status."
          : "Could not complete analysis.",
        error?.message || "Connection refused"
      );
    } finally {
      window.clearTimeout(timeoutId);
    }
  });

  // ==========================================
  // 11. ANALYSE BUTTON CLICK
  // ==========================================

  button.addEventListener("click", triggerAnalyse);
})();
