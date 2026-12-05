
(() => {
  if (document.getElementById('toodle-analyse-button')) return;

  let currentRequestId = null;

  // Inject the page bridge
  const script = document.createElement('script');
  script.src = chrome.runtime.getURL('page-bridge.js');
  script.onload = () => script.remove();

  (document.head || document.documentElement).appendChild(script);

  // Create Analyse button
  const button = document.createElement('button');
  button.id = 'toodle-analyse-button';
  button.textContent = '✨ Analyse with Toodle';

  Object.assign(button.style, {
    position: 'fixed',
    bottom: '25px',
    right: '25px',
    zIndex: '999999',
    padding: '14px 20px',
    background: '#8059c7',
    color: 'white',
    border: 'none',
    borderRadius: '14px',
    fontSize: '14px',
    fontWeight: 'bold',
    cursor: 'pointer'
  });

  // Create preview panel
  const panel = document.createElement('div');

  Object.assign(panel.style, {
    display: 'none',
    position: 'fixed',
    bottom: '85px',
    right: '25px',
    width: '420px',
    maxWidth: 'calc(100vw - 40px)',
    maxHeight: '70vh',
    overflowY: 'auto',
    padding: '18px',
    background: '#ffffff',
    color: '#252033',
    border: '1px solid #ddd3f2',
    borderRadius: '16px',
    boxShadow: '0 8px 30px rgba(0,0,0,0.2)',
    zIndex: '999999',
    fontFamily: 'Arial, sans-serif'
  });

  const heading = document.createElement('h2');
  heading.textContent = '💜 Toodle Code Preview';

  const problem = document.createElement('p');

  const status = document.createElement('p');
  status.textContent = 'Ready to analyse your code.';

  const codeArea = document.createElement('textarea');
  codeArea.readOnly = true;
  codeArea.placeholder = 'Your code will appear here...';

  Object.assign(codeArea.style, {
    width: '100%',
    height: '220px',
    padding: '12px',
    boxSizing: 'border-box',
    background: '#f7f4fc',
    border: '1px solid #ddd3f2',
    borderRadius: '10px',
    fontFamily: 'monospace',
    fontSize: '12px',
    resize: 'vertical'
  });

  const closeButton = document.createElement('button');
  closeButton.textContent = 'Close';

  Object.assign(closeButton.style, {
    marginTop: '10px',
    padding: '9px 16px',
    background: '#8059c7',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer'
  });

  closeButton.addEventListener('click', () => {
    panel.style.display = 'none';
  });

  panel.append(heading, problem, status, codeArea, closeButton);

  document.body.append(panel, button);

  // Receive code from the page bridge
  window.addEventListener('message', async (event) => {
    if (event.source !== window) return;

    const message = event.data;

    if (
      message?.source !== 'TOODLE_PAGE' ||
      message?.type !== 'CODE_RESULT'
    ) {
      return;
    }

    if (message.requestId !== currentRequestId) return;

    if (
      typeof message.code !== 'string' ||
      !message.code.trim()
    ) {
      status.textContent =
        'Could not retrieve code from the editor.';

      return;
    }

    // Display extracted code
    codeArea.value = message.code;

    status.textContent =
      'Code extracted! Sending it to Toodle backend...';

    // Get problem title
    const problemTitle = problem.textContent.replace(
      /^Problem:\s*/,
      ''
    );

    // Send code to FastAPI
    try {
      const response = await fetch(
        'http://127.0.0.1:8000/analyze',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            code: message.code,
            language: 'cpp',
            problem_title: problemTitle
          })
        }
      );

      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }

      const data = await response.json();

      status.textContent =
        `💜 Backend received your code! ${data.message}`;

      console.log('Toodle backend response:', data);

    } catch (error) {
      console.error('Toodle backend error:', error);

      status.textContent =
        'Could not connect to Toodle backend. Check whether FastAPI is running.';
    }
  });

  // Extract code only after an explicit click
  button.addEventListener('click', () => {
    panel.style.display = 'block';

    const problemTitle =
      document.querySelector('[data-cy="question-title"]')
        ?.textContent?.trim() || document.title;

    problem.textContent = `Problem: ${problemTitle}`;

    status.textContent = 'Requesting code from the editor...';

    codeArea.value = '';

    currentRequestId = String(Date.now());

    window.postMessage({
      source: 'TOODLE_EXTENSION',
      type: 'GET_CODE',
      requestId: currentRequestId
    }, '*');
  });

})();
