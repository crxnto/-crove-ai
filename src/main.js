import './style.css';
import { Capacitor } from '@capacitor/core';

const API_ENDPOINT = Capacitor.isNativePlatform() ? 'https://crove-ai.cresantolasam13.workers.dev/api/chat' : '/api/chat';

const form=document.getElementById('form');
const input=document.getElementById('input');
const send=document.getElementById('send');
const messages=document.getElementById('messages');
const welcome=document.getElementById('welcome');
let history=[];
let busy=false;

function addMessage(role,text){
  const element=document.createElement('div');
  element.className='msg '+role;
  const label=document.createElement('div');
  label.className='label';
  label.textContent=role==='user'?'YOU':'CROVE AI';
  const body=document.createElement('div');
  body.textContent=text;
  element.append(label,body);
  messages.append(element);
  element.scrollIntoView({behavior:'smooth',block:'end'});
  return body;
}

async function ask(value){
  const prompt=(value||'').trim();
  if(!prompt||busy)return;
  welcome.classList.add('hidden');
  history.push({role:'user',content:prompt});
  addMessage('user',prompt);
  input.value='';
  input.style.height='auto';
  busy=true;
  send.disabled=true;
  const reply=addMessage('assistant','Thinking...');
  try{
    const response=await fetch(API_ENDPOINT,{
      method:'POST',
      headers:{'content-type':'application/json'},
      body:JSON.stringify({messages:history})
    });
    const data=await response.json();
    if(!response.ok)throw new Error(data.error||'Request failed');
    reply.textContent=data.reply;
    history.push({role:'assistant',content:data.reply});
  }catch(error){
    reply.className='error';
    reply.textContent=(error.message||'Something went wrong.')+' Please try again.';
    history.pop();
  }finally{
    busy=false;
    send.disabled=false;
    input.focus();
  }
}

form.addEventListener('submit',event=>{event.preventDefault();ask(input.value)});
input.addEventListener('input',()=>{input.style.height='auto';input.style.height=Math.min(input.scrollHeight,140)+'px'});
input.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();form.requestSubmit()}});
document.querySelectorAll('[data-p]').forEach(button=>button.addEventListener('click',()=>ask(button.dataset.p)));

if('serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));