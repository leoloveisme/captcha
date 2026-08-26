const API_BASE = '/api/v1/captcha';
const KEY_STORAGE_NAME = 'captcha-demo-api-key';

const apiKeyInput = document.getElementById('api-key');
const typeSelect = document.getElementById('captcha-type');
const sizeSelect = document.getElementById('captcha-size');
const generateBtn = document.getElementById('generate-btn');
const captchaHolder = document.getElementById('captcha-holder');
const answerInput = document.getElementById('answer-input');
const verifyBtn = document.getElementById('verify-btn');
const resultEl = document.getElementById('result');

let currentCaptchaId = null;

apiKeyInput.value = localStorage.getItem(KEY_STORAGE_NAME) ?? '';
apiKeyInput.addEventListener('input', () => {
  localStorage.setItem(KEY_STORAGE_NAME, apiKeyInput.value.trim());
});

function setResult(message, kind) {
  resultEl.textContent = message;
  resultEl.className = `result${kind ? ` result--${kind}` : ''}`;
}

function resetChallengeUI() {
  currentCaptchaId = null;
  answerInput.value = '';
  answerInput.disabled = true;
  verifyBtn.disabled = true;
}

async function apiRequest(path, body) {
  const apiKey = apiKeyInput.value.trim();
  if (!apiKey) {
    throw new Error('Enter an API key first.');
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-API-Key': apiKey },
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data?.error?.message || `Request failed (${res.status})`);
  }
  return data;
}

async function generateCaptcha() {
  setResult('', null);
  resetChallengeUI();
  generateBtn.disabled = true;
  captchaHolder.innerHTML = '<p class="placeholder">Loading…</p>';

  try {
    const data = await apiRequest('', {
      type: typeSelect.value,
      size: Number(sizeSelect.value),
    });

    currentCaptchaId = data.id;
    captchaHolder.innerHTML = data.svg;
    answerInput.disabled = false;
    verifyBtn.disabled = false;
    answerInput.focus();
  } catch (err) {
    captchaHolder.innerHTML = '<p class="placeholder">Failed to load challenge.</p>';
    setResult(err.message, 'error');
  } finally {
    generateBtn.disabled = false;
  }
}

async function verifyCaptcha() {
  if (!currentCaptchaId) return;

  verifyBtn.disabled = true;
  try {
    const data = await apiRequest(`/${currentCaptchaId}/verify`, {
      answer: answerInput.value,
    });

    if (data.valid) {
      setResult('Correct — challenge verified.', 'success');
    } else {
      setResult('Incorrect (or already used/expired). Generate a new one.', 'error');
    }
  } catch (err) {
    setResult(err.message, 'error');
  } finally {
    // Single-use: this challenge is consumed either way.
    resetChallengeUI();
  }
}

generateBtn.addEventListener('click', generateCaptcha);
verifyBtn.addEventListener('click', verifyCaptcha);
answerInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !verifyBtn.disabled) verifyCaptcha();
});
