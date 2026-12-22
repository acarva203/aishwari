'use strict';

const themeButton = document.querySelector('#theme');
function applyTheme() {
  const mode = chosenTheme || (systemTheme.matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = mode;
  const label = mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
  themeButton.setAttribute('aria-label',label);
  themeButton.title = label;
  if (layout) draw(time);
}
themeButton.addEventListener('click',() => {
  chosenTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('aishwari-theme',chosenTheme); } catch {}
  applyTheme();
});
systemTheme.addEventListener('change',() => { if (!chosenTheme) applyTheme(); });
applyTheme();

const form = document.querySelector('#message-form');
const send = form.querySelector('button');
const statusLine = form.querySelector('[role="status"]');
const message = form.elements.namedItem('message');
message.addEventListener('input',() => message.setCustomValidity(''));
form.addEventListener('submit',async event => {
  event.preventDefault();
  if (send.disabled || form.elements.namedItem('botcheck').checked) return;
  if (!message.value.trim()) {
    message.setCustomValidity('Please write a message.');
    message.reportValidity();
    return;
  }
  const fields = new FormData(form);
  const inputs = form.querySelectorAll('label input, textarea');
  send.disabled = true;
  for (const input of inputs) input.readOnly = true;
  send.textContent = 'Sending…';
  statusLine.textContent = '';
  statusLine.classList.remove('failure');
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(),16000);
    let result;
    try {
      const response = await fetch(form.action, {
        method: 'POST', headers: {Accept:'application/json'}, body:fields, signal:controller.signal
      });
      result = response.ok && await response.json();
    } finally {
      clearTimeout(timer);
    }
    if (!result.success) throw new Error('Delivery was not confirmed.');
    form.reset();
    statusLine.textContent = 'Thanks for getting in touch! Your message was sent.';
  } catch {
    statusLine.classList.add('failure');
    statusLine.textContent = 'Couldn’t confirm delivery. Your message is still here. Try again or reach me on LinkedIn.';
  } finally {
    for (const input of inputs) input.readOnly = false;
    send.textContent = 'Send message';
    send.disabled = false;
  }
});
