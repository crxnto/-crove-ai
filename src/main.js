const IS_NATIVE_APP = Boolean(window.Capacitor?.isNativePlatform?.());
const API_ENDPOINT = IS_NATIVE_APP ? 'https://cemel-ai.cresantolasam13.workers.dev/api/chat' : '/api/chat';
const HISTORY_KEY = 'cemel.chat.history.v1';
let activeHistoryKey = HISTORY_KEY;
const MODEL_KEY = 'cemel.chat.default-model.v1';
const ENTER_KEY = 'cemel.chat.enter-send.v1';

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
const modelSelect = document.getElementById('model-select');
let history = [];
let conversations = [];
let currentConversationId = null;
let busy = false;
let selectedImage = null;

const SKILLS = {
  coding: 'Act as my senior software engineer and coding agent. Write complete, runnable, production-minded code; debug from the actual error; explain root causes; preserve existing architecture; include setup commands, dependencies, file paths, tests, and verification steps. Be especially strong in Python, JavaScript, TypeScript, web apps, APIs, databases, and Android development. Never invent test results.',
  python_video: 'Act as CEMEL Python & Video Studio, a senior Python automation and video engineer. Create complete runnable Python 3 scripts for video generation and editing using current MoviePy 2.x APIs, Pillow, NumPy, OpenCV, and imageio-ffmpeg where appropriate. Include exact pip install commands, required assets and font paths, output dimensions, FPS, duration, audio handling, MP4 export settings, and troubleshooting. Prefer efficient frame generation and clear reusable functions. If the user asks for a video file but no execution/rendering tool is available, provide the script and say clearly that it has not been rendered; never pretend a video was created.' ,
  research: 'Act as my research assistant. Break the topic into clear questions, compare evidence, identify uncertainty, and cite sources when current research is needed.',
  writing: 'Act as my writing studio. Help me draft, rewrite, edit, and polish the text while preserving my intended meaning and voice.',
  study: 'Act as my study partner. Teach me step by step, use simple explanations and examples, then check my understanding with a short practice question.',
  creative: 'Act as my creative partner. Generate original ideas, explore different directions, and explain the strongest concepts.',
  image: 'I want you to create an image. Ask for the essential visual details only if my prompt is incomplete. When ready, use image generation.'
};

function safeReadHistory() {
  try {
    const value = JSON.parse(localStorage.getItem(activeHistoryKey) || '[]');
    return Array.isArray(value) ? value.filter(item => item && Array.isArray(item.messages)) : [];
  } catch { return []; }
}
function persistConversations() {
  try { localStorage.setItem(activeHistoryKey, JSON.stringify(conversations.slice(0, 100))); } catch {}
  renderSidebarHistory();
  renderHistory();
}
function makeId() {
  return window.crypto?.randomUUID?.() || ('chat-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8));
}
function getTitle(items) {
  const first = items.find(item => item.role === 'user')?.content || 'New conversation';
  return first.replace(/^\/GENERATE OF IMAGE\s*/i, '').trim().slice(0, 54) || 'New conversation';
}
function saveCurrentConversation() {
  if (!history.length) return;
  const id = currentConversationId || makeId();
  currentConversationId = id;
  const existing = conversations.findIndex(item => item.id === id);
  const item = { id, title: getTitle(history), updatedAt: Date.now(), model: modelSelect.value, messages: history.slice(-60) };
  if (existing >= 0) conversations.splice(existing, 1);
  conversations.unshift(item);
  conversations = conversations.slice(0, 100);
  document.getElementById('chat-title').textContent = item.title;
  persistConversations();
}
function renderSidebarHistory() {
  const container = document.getElementById('sidebar-history');
  const recent = conversations.slice(0, 7);
  container.replaceChildren();
  if (!recent.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-recent';
    empty.textContent = 'Your conversations will appear here.';
    container.append(empty);
    return;
  }
  recent.forEach(item => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'recent-chat';
    button.textContent = item.title || 'Untitled chat';
    button.title = item.title || 'Untitled chat';
    button.addEventListener('click', () => loadConversation(item.id));
    container.append(button);
  });
}
function formatDate(value) {
  try { return new Date(value).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); }
  catch { return ''; }
}
function renderHistory() {
  const container = document.getElementById('history-list');
  if (!container) return;
  const query = (document.getElementById('history-search')?.value || '').trim().toLowerCase();
  const filtered = conversations.filter(item => (item.title + ' ' + item.messages.map(m => m.content).join(' ')).toLowerCase().includes(query));
  document.getElementById('history-count').textContent = filtered.length + (filtered.length === 1 ? ' conversation' : ' conversations');
  container.replaceChildren();
  if (!filtered.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = conversations.length ? 'No conversations match your search.' : 'No saved chats yet. Start a conversation and it will appear here.';
    container.append(empty);
    return;
  }
  filtered.forEach(item => {
    const card = document.createElement('article');
    card.className = 'history-card';
    const open = document.createElement('button');
    open.type = 'button';
    open.className = 'history-open';
    const title = document.createElement('strong');
    title.textContent = item.title || 'Untitled chat';
    const preview = document.createElement('small');
    preview.textContent = item.messages.at(-1)?.content?.slice(0, 110) || 'Conversation';
    open.append(title, preview);
    open.addEventListener('click', () => loadConversation(item.id));
    const date = document.createElement('span');
    date.className = 'history-date';
    date.textContent = formatDate(item.updatedAt);
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'history-delete';
    remove.textContent = 'Delete';
    remove.setAttribute('aria-label', 'Delete ' + (item.title || 'conversation'));
    remove.addEventListener('click', () => {
      conversations = conversations.filter(chat => chat.id !== item.id);
      if (currentConversationId === item.id) createNewChat();
      persistConversations();
    });
    card.append(open, date, remove);
    container.append(card);
  });
}
function showView(name) {
  document.querySelectorAll('.view').forEach(view => {
    const active = view.id === 'view-' + name;
    view.classList.toggle('active', active);
    view.classList.toggle('hidden', !active);
    view.setAttribute('aria-hidden', String(!active));
  });
  document.querySelectorAll('.nav-item').forEach(button => {
    const active = button.dataset.view === name;
    button.classList.toggle('active', active);
    button.setAttribute('aria-current', active ? 'page' : 'false');
  });
  if (name === 'history') renderHistory();
}
function createNewChat() {
  currentConversationId = null;
  history = [];
  messages.replaceChildren();
  welcome.classList.remove('hidden');
  document.getElementById('chat-title').textContent = 'New conversation';
  modelSelect.value = localStorage.getItem(MODEL_KEY) || 'cemel';
  input.value = '';
  input.style.height = 'auto';
  clearImage();
  showView('chat');
  updateSendState();
  input.focus();
}
function loadConversation(id) {
  const item = conversations.find(chat => chat.id === id);
  if (!item) return;
  currentConversationId = item.id;
  history = item.messages.map(message => ({ role: message.role, content: message.content }));
  modelSelect.value = item.model || localStorage.getItem(MODEL_KEY) || 'cemel';
  messages.replaceChildren();
  welcome.classList.add('hidden');
  document.getElementById('chat-title').textContent = item.title || 'Conversation';
  history.forEach(message => {
    const body = addMessage(message.role, message.content);
    if (message.role === 'assistant') renderAssistantReply(body, message.content);
  });
  showView('chat');
  updateSendState();
}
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
    image.alt = 'Image attached';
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
    if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(code);
    else {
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
  } catch { button.textContent = 'Copy failed'; }
  window.setTimeout(() => { button.textContent = 'Copy'; button.classList.remove('copied'); }, 1600);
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
  } catch (error) { alert(error.message || 'Unable to use that image.'); }
}
function clearImage() {
  selectedImage = null;
  galleryInput.value = '';
  cameraInput.value = '';
  previewImage.removeAttribute('src');
  imagePreview.classList.add('hidden');
  updateSendState();
}
function videoCommand(text) {
  const match = text.match(/^\s*\/(?:generate\s+video|video)\b\s*[:,\-]?\s*/i);
  return match ? { matched: true, prompt: text.slice(match[0].length).trim() } : { matched: false, prompt: text };
}
function wrapVideoText(ctx, text, maxWidth) {
  const lines=[]; let line='';
  for (const word of text.split(/\s+/)) {
    const test=line ? line+' '+word : word;
    if (ctx.measureText(test).width>maxWidth && line) { lines.push(line); line=word; } else line=test;
  }
  if(line) lines.push(line); return lines;
}
async function generateMp4(prompt, reply) {
  if(!prompt) throw new Error('Add a description after /GENERATE VIDEO.');
  if(!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) throw new Error('This device does not support video recording.');
  reply.textContent='Creating your animated video…';
  const w=1280,h=720,fps=24,duration=6,canvas=document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  const ctx=canvas.getContext('2d',{alpha:false});
  let scene=null;
  try {
    const sceneData=await window.CEMEL.generateImage(prompt + ', cinematic film still, rich detailed scene, dramatic lighting, no words, no typography, widescreen composition');
    scene=new Image(); scene.src=sceneData; await scene.decode();
  } catch (e) { console.warn('CEMEL video keyframe unavailable; using generated motion background.',e); }
  const parts=prompt.trim().split(/[.!?;]+/).filter(Boolean);
  const heading=(parts[0]||prompt).trim().slice(0,120);
  const subtitle=(parts.slice(1).join('. ')||'Created with CEMEL AI').trim().slice(0,180);
  const stream=canvas.captureStream(fps);
  const mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(x=>MediaRecorder.isTypeSupported(x))||'';
  const recorder=new MediaRecorder(stream,mime?{mimeType:mime,videoBitsPerSecond:3000000}:{videoBitsPerSecond:3000000});
  const chunks=[]; recorder.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data);};
  const started=new Promise((resolve,reject)=>{recorder.onstart=resolve;recorder.onerror=()=>reject(new Error('Recording failed.'));});
  recorder.start(250); await started;
  const start=performance.now();
  await new Promise(resolve=>{
    const draw=now=>{
      const t=Math.min(1,(now-start)/(duration*1000)), pulse=.5+.5*Math.sin(t*Math.PI*2);
      if(scene){const scale=Math.max(w/scene.width,h/scene.height)*(1+t*.08),sw=scene.width*scale,sh=scene.height*scale;ctx.drawImage(scene,(w-sw)/2+Math.sin(t*Math.PI)*18,(h-sh)/2,sw,sh);const shade=ctx.createLinearGradient(0,0,0,h);shade.addColorStop(0,'rgba(5,4,15,.62)');shade.addColorStop(.5,'rgba(8,6,20,.35)');shade.addColorStop(1,'rgba(5,4,15,.72)');ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);}else{const bg=ctx.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#090817');bg.addColorStop(.55,'#21164b');bg.addColorStop(1,'#080d1c');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);}
      for(let i=0;i<5;i++){const x=w*(.12+i*.19)+Math.sin(t*5+i)*55,y=h*(.2+(i%3)*.27)+Math.cos(t*4+i)*45,r=100+pulse*35,g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(165,130,255,.22)');g.addColorStop(1,'rgba(165,130,255,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);}
      ctx.textAlign='center';ctx.fillStyle='rgba(255,255,255,.6)';ctx.font='700 20px Arial';ctx.fillText('CEMEL AI  •  VIDEO STUDIO',w/2,112);
      ctx.fillStyle='#fff';ctx.font='800 64px Arial';
      const lines=wrapVideoText(ctx,heading,1000).slice(0,3), block=lines.length*78;
      lines.forEach((line,i)=>ctx.fillText(line,w/2,h/2-block/2+i*78+Math.sin(t*Math.PI)*10));
      ctx.fillStyle='rgba(238,233,255,.84)';ctx.font='27px Arial';
      wrapVideoText(ctx,subtitle,920).slice(0,2).forEach((line,i)=>ctx.fillText(line,w/2,h/2+block/2+52+i*38));
      ctx.fillStyle='rgba(255,255,255,.6)';ctx.font='17px Arial';ctx.fillText('CREATED WITH CEMEL AI',w/2,h-55);
      if(t<1)requestAnimationFrame(draw);else resolve();
    };requestAnimationFrame(draw);
  });
  const webm=await new Promise((resolve,reject)=>{recorder.onstop=()=>resolve(new Blob(chunks,{type:recorder.mimeType||'video/webm'}));try{recorder.stop();}catch(e){reject(e);}});
  stream.getTracks().forEach(track=>track.stop());
  reply.textContent='Converting to MP4… Downloading the video engine for first-time use.';
  const {FFmpeg}=await import('https://esm.sh/@ffmpeg/ffmpeg@0.12.10');
  const {toBlobURL}=await import('https://esm.sh/@ffmpeg/util@0.12.2');
  const ffmpeg=new FFmpeg();
  const base='https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm';
  await ffmpeg.load({coreURL:await toBlobURL(base+'/ffmpeg-core.js','text/javascript'),wasmURL:await toBlobURL(base+'/ffmpeg-core.wasm','application/wasm')});
  await ffmpeg.writeFile('input.webm',new Uint8Array(await webm.arrayBuffer()));
  await ffmpeg.exec(['-i','input.webm','-c:v','libx264','-preset','ultrafast','-pix_fmt','yuv420p','-movflags','+faststart','output.mp4']);
  const data=await ffmpeg.readFile('output.mp4');ffmpeg.terminate();
  const blob=new Blob([data.buffer],{type:'video/mp4'}),url=URL.createObjectURL(blob);
  reply.replaceChildren();
  const video=document.createElement('video');video.className='generated-video';video.controls=true;video.playsInline=true;video.src=url;
  const link=document.createElement('a');link.className='video-download';link.href=url;link.download='cemel-ai-video-'+Date.now()+'.mp4';link.textContent='↓ Download MP4';
  const meta=document.createElement('small');meta.className='video-meta';meta.textContent='MP4 · 1280×720 · 24 FPS · 6 seconds · AI keyframe with animated camera motion · rendered on this device';
  reply.append(video,link,meta);return {size:blob.size};
}
async function generateVideoFromPrompt(prompt, originalText) {
  welcome.classList.add('hidden');history.push({role:'user',content:originalText});addMessage('user',originalText);saveCurrentConversation();
  busy=true;updateSendState();const reply=addMessage('assistant','Starting video studio…');
  try{const result=await generateMp4(prompt,reply);history.push({role:'assistant',content:'MP4 video generated ('+Math.round(result.size/1024)+' KB).'});saveCurrentConversation();}
  catch(error){reply.className='error';reply.textContent=(error.message||'Video generation failed.')+' Check your connection and try again.';history.push({role:'assistant',content:reply.textContent});saveCurrentConversation();}
  finally{busy=false;updateSendState();input.focus();}
}

function imageCommand(text) {
  const pattern = /^\s*\/(?:generate\s+of\s+image|generate\s+image|image)\b\s*[:,\-]?\s*/i;
  if (pattern.test(text)) return { matched: true, prompt: text.replace(pattern, '').trim() };
  if (/\b(?:generate|create|make|draw)\s+(?:me\s+)?(?:an?\s+)?image\b/i.test(text)) return { matched: true, prompt: text.trim() };
  return { matched: false, prompt: text };
}
async function generateFromPrompt(prompt, originalText) {
  if (!prompt) {
    addMessage('assistant', 'Describe the image you want, then send it again using /GENERATE OF IMAGE followed by your prompt.');
    return;
  }
  welcome.classList.add('hidden');
  history.push({ role: 'user', content: originalText });
  addMessage('user', originalText);
  saveCurrentConversation();
  busy = true;
  updateSendState();
  const reply = addMessage('assistant', 'Creating your image...');
  try {
    const generated = await window.CEMEL.generateImage(prompt);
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
    history.push({ role: 'assistant', content: 'Image generated successfully.' });
    saveCurrentConversation();
  } catch (error) {
    reply.className = 'error';
    reply.textContent = error.message || 'Image generation failed. Please try again.';
    history.pop();
    saveCurrentConversation();
  } finally {
    busy = false;
    updateSendState();
    input.focus();
  }
}
async function ask(value) {
  const prompt = (value || '').trim();
  if ((!prompt && !selectedImage) || busy) return;
  const videoIntent = videoCommand(prompt);
  if (videoIntent.matched && !selectedImage) { input.value = ''; input.style.height = 'auto'; await generateVideoFromPrompt(videoIntent.prompt, prompt); return; }
  const imageIntent = imageCommand(prompt);
  if (imageIntent.matched && !selectedImage) {
    input.value = '';
    input.style.height = 'auto';
    await generateFromPrompt(imageIntent.prompt, prompt);
    return;
  }
  const image = selectedImage;
  const messageText = prompt || 'Please analyze this image and tell me what you can see.';
  welcome.classList.add('hidden');
  history.push({ role: 'user', content: image ? messageText + ' [Image attached]' : messageText });
  addMessage('user', messageText, image?.dataUrl || null);
  saveCurrentConversation();
  input.value = '';
  input.style.height = 'auto';
  clearImage();
  busy = true;
  updateSendState();
  const reply = addMessage('assistant', 'Thinking...');
  try {
    const payload = { messages: history, model: modelSelect.value };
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
    if (data.usage) {
      const isAdmin = data.usage.quota >= 2147483647;
      document.getElementById('usage-status').textContent = isAdmin ? 'Admin access · Unlimited usage' : 'Chats: ' + data.usage.used + '/' + data.usage.quota + ' used';
      if (isAdmin) {
        const roleChip = document.querySelector('.member-chip');
        if (roleChip) roleChip.textContent = 'ADMIN';
      }
    }
    renderAssistantReply(reply, data.reply);
    if (data.provider === 'workers-ai-fallback') {
      const notice = document.createElement('small');
      notice.className = 'model-fallback-note';
      notice.textContent = 'The selected model was unavailable, so CEMEL used its backup model for this reply.';
      reply.prepend(notice);
    }
    history.push({ role: 'assistant', content: data.reply });
    saveCurrentConversation();
  } catch (error) {
    reply.className = 'error';
    reply.textContent = (error.message || 'Something went wrong.') + ' Please try again.';
    history.pop();
    saveCurrentConversation();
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
  const enterToSend = document.getElementById('enter-to-send')?.checked ?? (localStorage.getItem(ENTER_KEY) !== 'false');
  if (event.key === 'Enter' && !event.shiftKey && enterToSend) {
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
document.querySelectorAll('[data-view]').forEach(button => button.addEventListener('click', () => showView(button.dataset.view)));
document.getElementById('new-chat').addEventListener('click', createNewChat);
document.getElementById('history-search').addEventListener('input', renderHistory);
document.getElementById('clear-history').addEventListener('click', () => {
  if (!conversations.length) return;
  if (!confirm('Delete all saved conversations from this device?')) return;
  conversations = [];
  createNewChat();
  persistConversations();
});
document.getElementById('default-model').addEventListener('change', event => {
  localStorage.setItem(MODEL_KEY, event.target.value);
  modelSelect.value = event.target.value;
});
document.getElementById('enter-to-send').addEventListener('change', event => localStorage.setItem(ENTER_KEY, String(event.target.checked)));
modelSelect.addEventListener('change', () => {
  if (!currentConversationId) localStorage.setItem(MODEL_KEY, modelSelect.value);
  else saveCurrentConversation();
});
document.querySelectorAll('[data-skill]').forEach(button => button.addEventListener('click', () => {
  createNewChat();
  input.value = SKILLS[button.dataset.skill] || '';
  input.dispatchEvent(new Event('input'));
  showView('chat');
  input.focus();
}));
document.getElementById('account-button').addEventListener('click', () => showView('account'));
document.getElementById('settings-button')?.addEventListener('click', () => { showView('settings'); document.body.classList.remove('sidebar-open'); });
document.getElementById('sidebar-toggle')?.addEventListener('click', () => document.body.classList.toggle('sidebar-open'));
document.getElementById('sidebar-backdrop')?.addEventListener('click', () => document.body.classList.remove('sidebar-open'));
document.getElementById('new-chat')?.addEventListener('click', () => document.body.classList.remove('sidebar-open'));

const savedModel = localStorage.getItem(MODEL_KEY) || 'cemel';
modelSelect.value = savedModel;
document.getElementById('default-model').value = savedModel;
document.getElementById('enter-to-send').checked = localStorage.getItem(ENTER_KEY) !== 'false';

function loadAccountHistory(userId) {
  if (!userId) return;
  activeHistoryKey = HISTORY_KEY + '.' + userId;
  conversations = safeReadHistory().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  renderSidebarHistory();
  renderHistory();
}
window.addEventListener('cemel:authenticated', event => loadAccountHistory(event.detail?.userId));
window.CEMEL?.ready?.then(session => loadAccountHistory(session?.user?.id));
renderSidebarHistory();
renderHistory();

if ('serviceWorker' in navigator) window.addEventListener('load', async () => {
  try { const registration = await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }); registration.update().catch(() => {}); } catch {}
});
