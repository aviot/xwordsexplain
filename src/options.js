const apiKeyInput = document.getElementById('apiKey');
const apiBaseInput = document.getElementById('apiBase');
const modelInput = document.getElementById('model');
const targetLanguageInput = document.getElementById('targetLanguage');
const speakResultInput = document.getElementById('speakResult');
const statusNode = document.getElementById('status');

document.getElementById('save').addEventListener('click', async () => {
  await chrome.storage.sync.set({
    apiKey: apiKeyInput.value.trim(),
    apiBase: apiBaseInput.value.trim(),
    model: modelInput.value.trim(),
    targetLanguage: targetLanguageInput.value,
    speakResult: speakResultInput.checked
  });

  statusNode.textContent = '已保存';
  setTimeout(() => {
    statusNode.textContent = '';
  }, 1500);
});

load();

async function load() {
  const {
    apiKey = '',
    apiBase = 'https://api.openai.com/v1',
    model = 'gpt-4o-mini',
    targetLanguage = '简体中文',
    speakResult = true
  } = await chrome.storage.sync.get(['apiKey', 'apiBase', 'model', 'targetLanguage', 'speakResult']);

  apiKeyInput.value = apiKey;
  apiBaseInput.value = apiBase;
  modelInput.value = model;
  targetLanguageInput.value = targetLanguage;
  speakResultInput.checked = speakResult;
}
