const WON_MULTIPLIER = 1000;
const EXCHANGE_RATE = 19.5;
const FIXED_FEE = 120000;
const MAX_HISTORY = 30;
const STORAGE_KEY = 'krw_vnd_history';

const productNameInput = document.getElementById('productName');
const wonPriceInput = document.getElementById('wonPrice');
const inputError = document.getElementById('inputError');
const totalVndEl = document.getElementById('totalVnd');
const historyListEl = document.getElementById('historyList');
const clearFormBtn = document.getElementById('clearFormBtn');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');

const numberFormatter = new Intl.NumberFormat('vi-VN');

let lastSavedSignature = null;

function formatNumber(value) {
  return numberFormatter.format(value);
}

function calculatePrices(rawValue) {
  const trimmed = rawValue.trim();
  if (trimmed === '') {
    return { status: 'empty' };
  }

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return { status: 'invalid' };
  }

  const actualWon = parsed * WON_MULTIPLIER;
  const totalVnd = actualWon * EXCHANGE_RATE + FIXED_FEE;

  return {
    status: 'valid',
    inputWon: parsed,
    actualWon,
    totalVnd
  };
}

function resetResultDisplay() {
  totalVndEl.textContent = '—';
}

function updateCalculation() {
  const result = calculatePrices(wonPriceInput.value);

  if (result.status === 'empty') {
    inputError.textContent = '';
    resetResultDisplay();
    return null;
  }

  if (result.status === 'invalid') {
    inputError.textContent = 'Vui lòng nhập số không âm hợp lệ.';
    resetResultDisplay();
    return null;
  }

  inputError.textContent = '';
  totalVndEl.textContent = `${formatNumber(result.totalVnd)} VND`;
  return result;
}

function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_HISTORY) : [];
  } catch {
    return [];
  }
}

function saveHistory(items) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota or private mode errors
  }
}

function renderHistory() {
  const history = loadHistory();
  historyListEl.innerHTML = '';
  clearHistoryBtn.hidden = history.length === 0;

  if (history.length === 0) {
    const emptyItem = document.createElement('li');
    emptyItem.className = 'history-empty';
    emptyItem.textContent = 'Chưa có sản phẩm nào được lưu.';
    historyListEl.appendChild(emptyItem);
    return;
  }

  history.forEach((item, index) => {
    const li = document.createElement('li');
    li.className = 'history-item';
    li.title = 'Bấm để nạp lại sản phẩm này';
    li.addEventListener('click', () => {
      productNameInput.value = item.name === 'Sản phẩm chưa đặt tên' ? '' : item.name;
      wonPriceInput.value = item.inputWon;
      lastSavedSignature = `${item.name}|${item.inputWon}`;
      updateCalculation();
      wonPriceInput.focus();
    });

    const top = document.createElement('div');
    top.className = 'history-top';

    const name = document.createElement('span');
    name.className = 'history-name';
    name.textContent = item.name;

    const right = document.createElement('div');
    right.className = 'history-right';

    const vnd = document.createElement('span');
    vnd.className = 'history-vnd';
    vnd.textContent = `${formatNumber(item.totalVnd)} VND`;

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'history-delete-btn';
    deleteBtn.setAttribute('aria-label', `Xóa ${item.name}`);
    deleteBtn.textContent = '×';
    deleteBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      const updated = loadHistory().filter((_, i) => i !== index);
      saveHistory(updated);
      renderHistory();
    });

    right.append(vnd, deleteBtn);
    top.append(name, right);

    const meta = document.createElement('div');
    meta.className = 'history-meta';

    const inputSpan = document.createElement('span');
    inputSpan.textContent = `Giá nhập: ${formatNumber(item.inputWon)}`;

    meta.append(inputSpan);
    li.append(top, meta);
    historyListEl.appendChild(li);
  });
}

function saveCurrentProduct() {
  const result = updateCalculation();
  if (!result) return;

  const productName = productNameInput.value.trim() || 'Sản phẩm chưa đặt tên';
  const signature = `${productName}|${result.inputWon}`;
  if (signature === lastSavedSignature) return;

  const history = loadHistory();
  const newEntry = {
    name: productName,
    inputWon: result.inputWon,
    actualWon: result.actualWon,
    totalVnd: result.totalVnd
  };

  const updatedHistory = [newEntry, ...history].slice(0, MAX_HISTORY);
  saveHistory(updatedHistory);
  lastSavedSignature = signature;
  renderHistory();
}

wonPriceInput.addEventListener('keydown', (event) => {
  if (['-', '+', 'e', 'E'].includes(event.key)) {
    event.preventDefault();
    return;
  }

  if (event.key === 'Enter') {
    event.preventDefault();
    saveCurrentProduct();
  }
});

wonPriceInput.addEventListener('input', () => {
  lastSavedSignature = null;
  updateCalculation();
});

wonPriceInput.addEventListener('blur', () => {
  saveCurrentProduct();
});

productNameInput.addEventListener('input', () => {
  lastSavedSignature = null;
});

clearFormBtn.addEventListener('click', () => {
  productNameInput.value = '';
  wonPriceInput.value = '';
  lastSavedSignature = null;
  inputError.textContent = '';
  resetResultDisplay();
  productNameInput.focus();
});

clearHistoryBtn.addEventListener('click', () => {
  saveHistory([]);
  renderHistory();
});

renderHistory();
