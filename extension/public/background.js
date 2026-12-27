// Toodle MV3 Service Worker
// Opens extension-internal pages (dashboard.html) safely from the extension origin
// so content scripts never trigger Chrome's ERR_BLOCKED_BY_CLIENT restriction.

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id) {
    return;
  }

  if (message?.type !== "OPEN_DASHBOARD") {
    return;
  }

  try {
    const dashboardUrl = chrome.runtime.getURL("dashboard.html");
    chrome.tabs.create({ url: dashboardUrl }, () => {
      if (chrome.runtime.lastError) {
        sendResponse({
          ok: false,
          error: chrome.runtime.lastError.message || "Failed to open dashboard tab.",
        });
        return;
      }
      sendResponse({ ok: true });
    });
  } catch (error) {
    sendResponse({
      ok: false,
      error: error instanceof Error ? error.message : "Failed to open dashboard tab.",
    });
  }

  // Keep the message channel open for the asynchronous sendResponse callback
  return true;
});
