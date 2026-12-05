
(() => {
  // Prevent duplicate installation
  if (window.__toodleBridgeInstalled) return;

  window.__toodleBridgeInstalled = true;

  console.log('Toodle page bridge installed!');

  window.addEventListener('message', (event) => {
    // Accept messages only from this webpage
    if (event.source !== window) return;

    const message = event.data;

    if (
      message?.source !== 'TOODLE_EXTENSION' ||
      message?.type !== 'GET_CODE'
    ) {
      return;
    }

    // Try accessing Monaco's editor models
    const models = window.monaco?.editor?.getModels?.() || [];

    const code = models.length > 0
      ? models[0].getValue()
      : null;

    // Send the result back to the extension
    window.postMessage({
      source: 'TOODLE_PAGE',
      type: 'CODE_RESULT',
      requestId: message.requestId,
      code: code
    }, '*');
  });
})();
