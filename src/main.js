import './style.css';
import { Capacitor } from '@capacitor/core';

const API_ENDPOINT = Capacitor.isNativePlatform() ? 'https://crove-ai.cresantolasam13.workers.dev/api/chat' : '/api/chat';

const form = document.getElementById('form');
const input = document.getElementById('input');
const send = document.getElementById('send');
const messages = document.getElementById('messages');
const welcome = document.getElementById('welcome');
let history = [];
let busy = false;

function addMessage(role, text) {
  const element = document.createElement('div');
  element.className = 'msg ' + role;
  const label = document.createElement('div');
  label.className = 'label';
  label.textContent = role === 'user' ? 'YOU' : 'CEMEL AI';
  const body = document.createElement('div');
  body.className = role === 'assistant' ? 'assistant-body' : '';
  body.textContent = text;
  element.append(label, body);
  messages.append(element);
  element.scrollIntoView({ behavior: 'smooth', block: 'end' });
  return body;
}

async function copyCode(code, button) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(code);
    } else {
      const temporary = document.createElement('textarea');
      temporary.value = code;
      temporary.setAttribute('readonly', '');
      temporary.style.position = 'fixed';
      temporary.style.opacity = '0';
      document.body.append(temporary);
      temporary.select();
      const copied = document.execCommand('copy');
      temporary.remove();
      if (!copied) throw new Error('Clipboard unavailable');
    }
    button.textContent = 'Copied!';
    button.classList.add('copied');
  } catch {
    button.textContent = 'Copy failed';
  }
  window.setTimeout(() => {
    button.textContent = 'Copy';
    button.classList.remove('copied');
  }, 1600);
}

function renderAssistantReply(container, content) {
  const codePattern = /```([^\r\n`]*)\r?\n([\s\S]*?)```/g;
  container.replaceChildren();
  let cursor = 0;
  let match;

  function addText(text) {
    if (!text) return;
    const paragraph = document.createElement('div');
    paragraph.className = 'reply-text';
    paragraph.textContent = text;
    container.append(paragraph);
  }

  while ((match = codePattern.exec(content)) !== null) {
    addText(content.slice(cursor, match.index));
    const language = match[1].trim() || 'CODE';
    const code = match[2].replace(/\r?\n$/, '');
    const block = document.createElement('div');
    block.className = 'code-block';
    const toolbar = document.createElement('div');
    toolbar.className = 'code-toolbar';
    const languageLabel = document.createElement('span');
    languageLabel.className = 'code-language';
    languageLabel.textContent = language.toUpperCase();
    const copyButton = document.createElement('button');
    copyButton.className = 'code-copy';
    copyButton.type = 'button';
    copyButton.textContent = 'Copy';
    copyButton.setAttribute('aria-label', 'Copy code');
    copyButton.addEventListener('click', () => copyCode(code, copyButton));
    toolbar.append(languageLabel, copyButton);
    const pre = document.createElement('pre');
    const codeElement = document.createElement('code');
    codeElement.textContent = code;
    pre.append(codeElement);
    block.append(toolbar, pre);
    container.append(block);
    cursor = codePattern.lastIndex;
  }

  addText(content.slice(cursor));
  if (!container.childNodes.length) addText(content);
}

async function ask(value) {
  const prompt = (value || '').trim();
  if (!prompt || busy) return;
  welcome.classList.add('hidden');
  history.push({ role: 'user', content: prompt });
  addMessage('user', prompt);
  input.value = '';
  input.style.height = 'auto';
  busy = true;
  send.disabled = true;
  const reply = addMessage('assistant', 'Thinking...');
  try {
    const response = await fetch(API_ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ messages: history })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Request failed');
    renderAssistantReply(reply, data.reply);
    history.push({ role: 'assistant', content: data.reply });
  } catch (error) {
    reply.className = 'error';
    reply.textContent = (error.message || 'Something went wrong.') + ' Please try again.';
    history.pop();
  } finally {
    busy = false;
    send.disabled = false;
    input.focus();
  }
}

form.addEventListener('submit', event => { event.preventDefault(); ask(input.value); });
input.addEventListener('input', () => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 140) + 'px'; });
input.addEventListener('keydown', event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); form.requestSubmit(); } });
document.querySelectorAll('[data-p]').forEach(button => button.addEventListener('click', () => ask(button.dataset.p)));

if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
