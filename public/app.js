const form = document.getElementById('debateForm');
const output = document.getElementById('output');
const notice = document.getElementById('notice');
const generateButton = document.getElementById('generateButton');
const promptButton = document.getElementById('promptButton');
const copyButton = document.getElementById('copyButton');
const downloadButton = document.getElementById('downloadButton');
const serverStatus = document.getElementById('serverStatus');
const accessCodeBox = document.getElementById('accessCodeBox');
const accessCodeInput = document.getElementById('accessCode');

let currentOutput = '';
let requiresAccessCode = false;

function showNotice(message, isError = false) {
  notice.textContent = message;
  notice.classList.remove('hidden');
  notice.style.background = isError ? '#fef2f2' : '#fffbeb';
  notice.style.borderColor = isError ? '#fecaca' : '#fde68a';
  notice.style.color = isError ? '#991b1b' : '#92400e';
}

function hideNotice() {
  notice.classList.add('hidden');
  notice.textContent = '';
}

function getAccessCode() {
  return accessCodeInput.value.trim() || sessionStorage.getItem('mprs_access_code') || '';
}

function getPayload() {
  const data = new FormData(form);
  const accessCode = String(data.get('accessCode') || '').trim();
  if (accessCode) sessionStorage.setItem('mprs_access_code', accessCode);

  return {
    topic: String(data.get('topic') || '').trim(),
    background: String(data.get('background') || '').trim(),
    issues: String(data.get('issues') || '').trim(),
    goal: String(data.get('goal') || '').trim(),
    depth: String(data.get('depth') || 'standard')
  };
}

async function apiPost(path, payload) {
  const headers = { 'Content-Type': 'application/json' };
  if (requiresAccessCode) headers['X-App-Token'] = getAccessCode();

  const response = await fetch(path, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload)
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || '요청 처리 중 오류가 발생했습니다.');
  }
  return data;
}

async function loadConfig() {
  try {
    const res = await fetch('/api/config');
    const config = await res.json();
    requiresAccessCode = Boolean(config.requiresAccessCode);
    if (requiresAccessCode) {
      accessCodeBox.classList.remove('hidden');
      accessCodeInput.value = sessionStorage.getItem('mprs_access_code') || '';
    }
    serverStatus.textContent = config.hasOpenAIKey
      ? `AI 생성 가능 · 모델: ${config.model}`
      : 'OPENAI_API_KEY 미설정 · 프롬프트 생성만 가능';
  } catch (error) {
    serverStatus.textContent = '서버 상태 확인 실패';
  }
}

function setLoading(isLoading, label = '처리 중...') {
  generateButton.disabled = isLoading;
  promptButton.disabled = isLoading;
  generateButton.textContent = isLoading ? label : '토론 생성';
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  hideNotice();
  const payload = getPayload();
  if (!payload.topic) {
    showNotice('토론 주제를 입력하세요.', true);
    return;
  }

  currentOutput = '';
  output.textContent = '26개 페르소나 토론을 생성하는 중입니다...';
  setLoading(true, '생성 중...');

  try {
    const data = await apiPost('/api/debate', payload);
    currentOutput = data.result;
    output.textContent = currentOutput;
    showNotice(`생성 완료 · 모델: ${data.model || 'unknown'}`);
  } catch (error) {
    currentOutput = '';
    output.textContent = '생성 실패';
    showNotice(error.message, true);
  } finally {
    setLoading(false);
  }
});

promptButton.addEventListener('click', async () => {
  hideNotice();
  const payload = getPayload();
  if (!payload.topic) {
    showNotice('토론 주제를 입력하세요.', true);
    return;
  }

  output.textContent = '프롬프트를 생성하는 중입니다...';
  setLoading(true, '처리 중...');

  try {
    const data = await apiPost('/api/prompt', payload);
    currentOutput = data.prompt;
    output.textContent = currentOutput;
    showNotice('프롬프트 생성 완료. 이 내용을 ChatGPT 또는 다른 LLM에 붙여넣어 사용할 수 있습니다.');
  } catch (error) {
    currentOutput = '';
    output.textContent = '프롬프트 생성 실패';
    showNotice(error.message, true);
  } finally {
    setLoading(false);
  }
});

copyButton.addEventListener('click', async () => {
  const text = currentOutput || output.textContent;
  await navigator.clipboard.writeText(text);
  showNotice('결과를 클립보드에 복사했습니다.');
});

downloadButton.addEventListener('click', () => {
  const text = currentOutput || output.textContent;
  const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `mprs-debate-${new Date().toISOString().slice(0, 10)}.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
});

loadConfig();
