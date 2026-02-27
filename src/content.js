let panel;

chrome.runtime.onMessage.addListener((message) => {
  if (message?.type !== 'XWORDS_EXPLAIN_REQUEST') {
    return;
  }

  const selectedText = (message.text || window.getSelection()?.toString() || '').trim();
  if (!selectedText) {
    showPanel('请先选中一个英文单词或短语。', true);
    return;
  }

  showPanel('AI 正在解释中，请稍候...');

  chrome.runtime.sendMessage({ type: 'XWORDS_FETCH_EXPLANATION', text: selectedText }, (response) => {
    if (chrome.runtime.lastError) {
      showPanel(`请求失败：${chrome.runtime.lastError.message}`, true);
      return;
    }

    if (!response?.ok) {
      showPanel(response?.error || '解释失败，请检查设置。', true);
      return;
    }

    const { explanation, speakResult } = response.result;
    showPanel(explanation);
    if (speakResult) {
      speak(explanation);
    }
  });
});

function showPanel(content, isError = false) {
  if (!panel) {
    panel = document.createElement('div');
    panel.id = 'xwords-explain-panel';

    const closeButton = document.createElement('button');
    closeButton.className = 'xwords-close';
    closeButton.textContent = '×';
    closeButton.type = 'button';
    closeButton.addEventListener('click', () => panel.remove());

    const body = document.createElement('pre');
    body.className = 'xwords-content';

    panel.appendChild(closeButton);
    panel.appendChild(body);
    document.documentElement.appendChild(panel);
  }

  panel.classList.toggle('xwords-error', isError);
  const body = panel.querySelector('.xwords-content');
  body.textContent = content;
}

function speak(text) {
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'zh-CN';
  utterance.rate = 1;
  utterance.pitch = 1;
  window.speechSynthesis.speak(utterance);
}
