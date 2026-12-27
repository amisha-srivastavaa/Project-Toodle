(() => {
  // Prevent duplicate installation
  if (window.__toodleBridgeInstalled) return;

  window.__toodleBridgeInstalled = true;

  console.log('Toodle page bridge installed!');

  window.addEventListener('message', (event) => {
    // Accept messages only from this webpage and same origin
    if (event.source !== window || event.origin !== window.location.origin) return;

    const message = event.data;
    if (!message || typeof message !== 'object') return;

    if (
      message.source !== 'TOODLE_EXTENSION' ||
      message.type !== 'GET_CODE' ||
      typeof message.requestId !== 'string' ||
      !message.requestId
    ) {
      return;
    }

    // Try accessing Monaco's editor models
    const models = window.monaco?.editor?.getModels?.() || [];

    const code = models.length > 0
      ? models[0].getValue()
      : null;

    // Send the result back to the extension scoped to the page origin
    window.postMessage({
      source: 'TOODLE_PAGE',
      type: 'CODE_RESULT',
      requestId: message.requestId,
      code: code
    }, window.location.origin);
  });
})();
