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

const feedStatus = document.querySelector('#last-sync');
const refreshButton = document.querySelector('#refresh');
const refreshEvery = 180000;
let nextCheck = 0, checkTimer, lastSuccess;

function syncTime() {
  return lastSuccess.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});
}

function scheduleRefresh() {
  clearTimeout(checkTimer);
  if (!document.hidden && navigator.onLine) {
    checkTimer = setTimeout(refreshRepositories, Math.max(0,nextCheck-Date.now()));
  }
}

// Keep the last good list on screen across network failures and API limits.
async function refreshRepositories() {
  const list = document.getElementById('repo-list');
  if (refreshButton.disabled || document.hidden) return;
  clearTimeout(checkTimer);
  nextCheck = Date.now()+refreshEvery;
  refreshButton.disabled = true;
  feedStatus.textContent = 'Checking…';
  try {
    const response = await fetch('https://api.github.com/users/acarva203/repos?type=owner&sort=pushed&direction=desc&per_page=20',
      {credentials:'omit',cache:'no-cache',signal:AbortSignal.timeout(8000)});
    if (!response.ok) {
      if (response.headers.get('X-RateLimit-Remaining') === '0') {
        const reset = Number(response.headers.get('X-RateLimit-Reset'))*1000;
        if (reset > Date.now()) nextCheck = reset + 2000;
      }
      throw new Error('GitHub unavailable');
    }
    const repositories = await response.json();
    const recent = repositories.filter(repo =>
      repo.private === false && !repo.fork && !repo.archived && repo.owner?.login === 'acarva203' &&
      /^[a-zA-Z0-9_.-]+$/.test(repo.name) && !['acarva203','.github'].includes(repo.name)
    ).slice(0,3);
    const links = recent.map(repo => {
      const row = document.createElement('li');
      const link = document.createElement('a');
      const name = document.createElement('span');
      const language = document.createElement('span');
      name.textContent = repo.name;
      language.textContent = repo.language || '';
      link.href = 'https://github.com/acarva203/' + encodeURIComponent(repo.name);
      link.append(name,language);
      row.append(link);
      return row;
    });
    if (links.length === 0) {
      const empty = document.createElement('li');
      empty.textContent = 'No public repositories to show.';
      links.push(empty);
    }
    if (!list.contains(document.activeElement)) list.replaceChildren(...links);
    lastSuccess = new Date();
    feedStatus.textContent = 'Checked ' + syncTime();
  } catch {
    feedStatus.textContent = lastSuccess ? 'Last synced ' + syncTime() : 'Showing saved links';
  } finally {
    refreshButton.disabled = false;
    scheduleRefresh();
  }
}

refreshButton.addEventListener('click',refreshRepositories);
document.addEventListener('visibilitychange',scheduleRefresh);
window.addEventListener('online',refreshRepositories);
window.addEventListener('offline',() => {
  clearTimeout(checkTimer);
  feedStatus.textContent = 'Offline';
});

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
refreshRepositories();
