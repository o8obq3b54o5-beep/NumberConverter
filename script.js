const fields = {
  binary: document.getElementById('binary'),
  decimal: document.getElementById('decimal'),
  hexadecimal: document.getElementById('hexadecimal')
};
const binaryDisplay = document.getElementById('binary-display');

const bases = { binary: 2, decimal: 10, hexadecimal: 16 };
let activeField = null;
const keypadKeys = document.querySelectorAll('[data-key]');

function setError(name, message) {
  fields[name].classList.toggle('has-error', Boolean(message));
  document.getElementById(`${name}-error`).textContent = message;
}

function formatBinary(value) {
  const digits = value.replace(/\s/g, '');
  return digits.match(/.{1,4}/g)?.join(' ') || '';
}

function updateBinaryDisplay() {
  const rawValue = fields.binary.value.replace(/\s/g, '');
  binaryDisplay.textContent = formatBinary(rawValue);
  binaryDisplay.classList.toggle('has-value', Boolean(rawValue));
  fields.binary.classList.toggle('has-display', Boolean(rawValue));
}

function setBinaryValue(value, digitsBeforeCursor) {
  const formattedValue = formatBinary(value);
  fields.binary.value = formattedValue;

  if (digitsBeforeCursor !== null) {
    let newCursorPosition = 0;
    let digitCount = 0;

    while (newCursorPosition < formattedValue.length && digitCount < digitsBeforeCursor) {
      if (formattedValue[newCursorPosition] !== ' ') digitCount++;
      newCursorPosition++;
    }

    fields.binary.setSelectionRange(newCursorPosition, newCursorPosition);
  }
}

function updateFields(sourceName) {
  const source = fields[sourceName];
  const originalValue = source.value;
  const cursorPosition = source.selectionStart;
  const digitsBeforeCursor = cursorPosition === null
    ? null
    : originalValue.slice(0, cursorPosition).replace(/\s/g, '').length;
  const value = originalValue.trim().toUpperCase().replace(/\s/g, '');
  Object.keys(fields).forEach(name => setError(name, ''));
  if (!value) {
    Object.keys(fields).forEach(name => { if (name !== sourceName) fields[name].value = ''; });
    updateBinaryDisplay();
    return;
  }

  const validPatterns = { binary: /^[01]+$/, decimal: /^\d+$/, hexadecimal: /^[0-9A-F]+$/ };
  if (!validPatterns[sourceName].test(value)) {
    setError(sourceName, `Enter a valid ${sourceName} value.`);
    Object.keys(fields).forEach(name => { if (name !== sourceName) fields[name].value = ''; });
    updateBinaryDisplay();
    return;
  }

  const decimalValue = parseInt(value, bases[sourceName]);
  // Keep any leading zeros the user entered in the binary field.
  if (sourceName === 'binary') {
    setBinaryValue(value, digitsBeforeCursor);
  } else {
    setBinaryValue(decimalValue.toString(2), null);
  }
  fields.decimal.value = decimalValue.toString(10);
  fields.hexadecimal.value = decimalValue.toString(16).toUpperCase();
  updateBinaryDisplay();
}

Object.keys(fields).forEach(name => {
  fields[name].addEventListener('input', () => {
    if (activeField && activeField !== name) return;
    activeField = name;
    updateFields(name);
  });
  fields[name].addEventListener('focus', () => { activeField = name; updateKeypad(); });
});

fields.binary.addEventListener('blur', updateBinaryDisplay);

function updateKeypad() {
  const allowed = activeField === 'binary' ? '01' : activeField === 'decimal' ? '0123456789' : '0123456789ABCDEF';
  keypadKeys.forEach(button => {
    button.disabled = !allowed.includes(button.dataset.key);
  });
}

function insertKey(value) {
  if (!activeField) activeField = 'binary';
  const input = fields[activeField];
  const start = input.selectionStart ?? input.value.length;
  const end = input.selectionEnd ?? input.value.length;
  input.value = input.value.slice(0, start) + value + input.value.slice(end);
  input.setSelectionRange(start + 1, start + 1);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

keypadKeys.forEach(button => {
  button.addEventListener('mousedown', event => event.preventDefault());
  button.addEventListener('click', () => insertKey(button.dataset.key));
});

const backspaceKey = document.getElementById('backspace-key');
backspaceKey.addEventListener('mousedown', event => event.preventDefault());
backspaceKey.addEventListener('click', () => {
  if (!activeField) activeField = 'binary';
  const input = fields[activeField];
  const start = input.selectionStart ?? input.value.length;
  const end = input.selectionEnd ?? input.value.length;
  if (start === 0 && end === 0) return;
  const deleteStart = start === end ? start - 1 : start;
  input.value = input.value.slice(0, deleteStart) + input.value.slice(end);
  input.setSelectionRange(deleteStart, deleteStart);
  input.dispatchEvent(new Event('input', { bubbles: true }));
});

const clearKey = document.getElementById('clear-key');
clearKey.addEventListener('mousedown', event => event.preventDefault());
clearKey.addEventListener('click', () => {
  if (!activeField) activeField = 'binary';
  fields[activeField].value = '';
  fields[activeField].dispatchEvent(new Event('input', { bubbles: true }));
});

activeField = 'binary';
updateKeypad();

document.querySelectorAll('[data-copy]').forEach(button => {
  button.addEventListener('click', async () => {
    const value = fields[button.dataset.copy].value.replace(/\s/g, '');
    if (!value) return;
    await navigator.clipboard.writeText(value);
    const originalText = button.textContent;
    button.textContent = 'Copied!';
    setTimeout(() => { button.textContent = originalText; }, 1200);
  });
});

document.getElementById('clear-all').addEventListener('click', () => {
  Object.keys(fields).forEach(name => { fields[name].value = ''; setError(name, ''); });
  updateBinaryDisplay();
  document.getElementById('status-message').textContent = 'All fields cleared.';
  setTimeout(() => { document.getElementById('status-message').textContent = ''; }, 1500);
});
