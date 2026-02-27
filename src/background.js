const MENU_ID = 'xwords-explain-selection';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: MENU_ID,
    title: 'AI解释并朗读所选文本',
    contexts: ['selection']
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== MENU_ID || !tab?.id) {
    return;
  }

  chrome.tabs.sendMessage(tab.id, {
    type: 'XWORDS_EXPLAIN_REQUEST',
    text: info.selectionText || ''
  });
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== 'explain-selection') {
    return;
  }

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) {
    return;
  }

  chrome.tabs.sendMessage(tab.id, {
    type: 'XWORDS_EXPLAIN_REQUEST',
    text: ''
  });
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== 'XWORDS_FETCH_EXPLANATION') {
    return false;
  }

  fetchExplanation(message.text)
    .then((result) => sendResponse({ ok: true, result }))
    .catch((error) => sendResponse({ ok: false, error: error.message }));

  return true;
});

async function fetchExplanation(inputText) {
  const text = (inputText || '').trim();
  if (!text) {
    throw new Error('未获取到选中文本');
  }

  const {
    apiKey = '',
    apiBase = 'https://api.openai.com/v1',
    model = 'gpt-4o-mini',
    targetLanguage = '简体中文',
    speakResult = true
  } = await chrome.storage.sync.get(['apiKey', 'apiBase', 'model', 'targetLanguage', 'speakResult']);

  if (!apiKey) {
    throw new Error('请先在设置页填写 API Key');
  }

  const endpoint = `${apiBase.replace(/\/$/, '')}/chat/completions`;
  const prompt = [
    '你是一个擅长解释网络新词、俚语和流行文化梗的双语助手。',
    '请按以下结构输出：',
    '1) 原词：',
    `2) ${targetLanguage}简明释义（不超过80字）：`,
    '3) 语境说明（该词常见使用场景）：',
    `4) ${targetLanguage}翻译建议：`,
    '5) 一个简短例句（英文 + 中文）：',
    '如果该词有争议或多义，请优先给出社媒上最常见含义。'
  ].join('\n');

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      temperature: 0.3,
      messages: [
        { role: 'system', content: prompt },
        { role: 'user', content: text }
      ]
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`AI 请求失败: ${response.status} ${errText}`);
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content?.trim();

  if (!content) {
    throw new Error('AI 未返回解释内容');
  }

  return {
    text,
    explanation: content,
    speakResult
  };
}
