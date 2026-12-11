const IS_NATIVE_APP = Boolean(window.Capacitor?.isNativePlatform?.());
const WEBSITE_FALLBACK = 'IM DISTOYD TRY MY APP VERSION';
const API_ENDPOINT = IS_NATIVE_APP
  ? 'https://cemel-ai.cresantolasam13.workers.dev/api/chat'
  : '/api/chat';

const form = document.getElementById('form');
const input = document.getElementById('input');
const send = document.getElementById('send');
const messages = document.getElementById('messages');
const welcome = document.getElementById('welcome');
const attachButton = document.getElementById('attach');
const attachMenu = document.getElementById('attach-menu');
const galleryInput = document.getElementById('gallery-input');
const cameraInput = document.getElementById('camera-input');
const imagePreview = document.getElementById('image-preview');
const previewImage = document.getElementById('preview-image');
const removeImage = document.getElementById('remove-image');
let history = [];
let busy = false;
let selectedImage = null;

function addMessage(role, text, imageUrl = null) {
  const element = document.createElement('div');
  element.className = 'msg ' + role;
  const label = document.createElement('div');
  label.className = 'label';
  label.textContent = role === 'user' ? 'YOU' : 'CEMEL AI';
  const body = document.createElement('div');
  body.className = role === 'assistant' ? 'assistant-body' : '';
  if (imageUrl) {
    const image = document.createElement('img');
    image.className = 'message-image';
    image.src = imageUrl;
    image.alt = 'Uploaded image';
    body.append(image);
  }
  if (text) {
    const textNode = document.createElement('div');
    textNode.textContent = text;
    body.append(textNode);
  }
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

function updateSendState() {
  send.disabled = busy || (!input.value.trim() && !selectedImage);
}

function closeAttachMenu() {
  attachMenu.classList.add('hidden');
  attachButton.setAttribute('aria-expanded', 'false');
}

function openImagePicker(which) {
  closeAttachMenu();
  (which === 'camera' ? cameraInput : galleryInput).click();
}

function compressImage(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error('Please choose an image file.'));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read that image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not open that image.'));
      img.onload = () => {
        const maxSide = 1280;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function chooseImage(file) {
  if (!file) return;
  try {
    const dataUrl = await compressImage(file);
    selectedImage = { dataUrl, name: file.name || 'Camera photo' };
    previewImage.src = dataUrl;
    imagePreview.classList.remove('hidden');
    updateSendState();
  } catch (error) {
    alert(error.message || 'Unable to use that image.');
  }
}

function clearImage() {
  selectedImage = null;
  galleryInput.value = '';
  cameraInput.value = '';
  previewImage.removeAttribute('src');
  imagePreview.classList.add('hidden');
  updateSendState();
}

async function ask(value) {
  const prompt = (value || '').trim();
  if ((!prompt && !selectedImage) || busy) return;

  // The browser website is temporarily a simple app-promotion fallback.
  // Keep the full AI experience available in the native Android app.
  if (!IS_NATIVE_APP) {
    welcome.classList.add('hidden');
    addMessage('user', prompt, selectedImage?.dataUrl || null);
    input.value = '';
    input.style.height = 'auto';
    clearImage();
    addMessage('assistant', WEBSITE_FALLBACK);
    updateSendState();
    return;
  }
  const image = selectedImage;
  const messageText = prompt || 'Please analyze this image and tell me what you can see.';
  if (window.CEMEL?.imageMode && !image) {
    welcome.classList.add('hidden');
    addMessage('user', prompt);
    input.value = '';
    input.style.height = 'auto';
    busy = true;
    updateSendState();
    const reply = addMessage('assistant', 'Creating your image...');
    try {
      const generated = await window.CEMEL.generateImage(messageText);
      reply.replaceChildren();
      const imageElement = document.createElement('img');
      imageElement.className = 'message-image generated-image';
      imageElement.src = generated;
      imageElement.alt = 'Image generated by CEMEL AI';
      const saveButton = document.createElement('button');
      saveButton.className = 'save-image';
      saveButton.type = 'button';
      saveButton.textContent = 'Save image';
      saveButton.addEventListener('click', () => {
        const link = document.createElement('a');
        link.href = generated;
        link.download = 'cemel-ai-image-' + Date.now() + '.jpg';
        link.click();
      });
      reply.append(imageElement, saveButton);
    } catch (error) {
      reply.className = 'error';
      reply.textContent = error.message || 'Image generation failed. Please try again.';
    } finally {
      busy = false;
      updateSendState();
      input.focus();
    }
    return;
  }
  welcome.classList.add('hidden');
  history.push({ role: 'user', content: messageText });
  addMessage('user', prompt, image?.dataUrl || null);
  input.value = '';
  input.style.height = 'auto';
  clearImage();
  busy = true;
  updateSendState();
  const reply = addMessage('assistant', 'Thinking...');
  try {
    const payload = { messages: history };
    if (image) payload.image = image.dataUrl;
    const response = await fetch(API_ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json', Authorization: 'Bearer ' + window.CEMEL.session.access_token },
      body: JSON.stringify(payload)
    });
    const data = await response.json();
    if (!response.ok) {
      let message = data.error || 'Request failed';
      if (data.reset_at) message += '\nAvailable again: ' + new Date(data.reset_at).toLocaleString();
      throw new Error(message);
    }
    if (data.usage) document.getElementById('usage-status').textContent = 'Chats: ' + data.usage.used + '/' + data.usage.quota + ' used';
    renderAssistantReply(reply, data.reply);
    history.push({ role: 'assistant', content: data.reply });
  } catch (error) {
    reply.className = 'error';
    reply.textContent = (error.message || 'Something went wrong.') + ' Please try again.';
    history.pop();
  } finally {
    busy = false;
    updateSendState();
    input.focus();
  }
}

form.addEventListener('submit', event => { event.preventDefault(); ask(input.value); });
input.addEventListener('input', () => {
  input.style.height = 'auto';
  input.style.height = Math.min(input.scrollHeight, 140) + 'px';
  updateSendState();
});
input.addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});
attachButton.addEventListener('click', () => {
  const open = attachMenu.classList.contains('hidden');
  attachMenu.classList.toggle('hidden', !open);
  attachButton.setAttribute('aria-expanded', String(open));
});
document.getElementById('pick-gallery').addEventListener('click', () => openImagePicker('gallery'));
document.getElementById('take-photo').addEventListener('click', () => openImagePicker('camera'));
galleryInput.addEventListener('change', () => chooseImage(galleryInput.files?.[0]));
cameraInput.addEventListener('change', () => chooseImage(cameraInput.files?.[0]));
removeImage.addEventListener('click', clearImage);
document.addEventListener('click', event => {
  if (!attachMenu.contains(event.target) && !attachButton.contains(event.target)) closeAttachMenu();
});
document.querySelectorAll('[data-p]').forEach(button => button.addEventListener('click', () => ask(button.dataset.p)));

if ('serviceWorker' in navigator) window.addEventListener('load', async () => { try { const registration = await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }); registration.update().catch(() => {}); } catch {} });
