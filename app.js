const $ = (id) => document.getElementById(id);
const dialog = $('projectDialog');
function loadProjects(){
  try {
    const saved = localStorage.getItem('dania-projects');
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed.filter(p => p && typeof p === 'object' && typeof p.id === 'string') : [];
  } catch (error) {
    console.warn('No se pudieron recuperar los proyectos guardados:', error);
    return [];
  }
}
let projects = loadProjects();
let currentProject = null;
const starterHTML = '<!doctype html>\n<html lang="es">\n<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>\n<body style="font-family:system-ui;text-align:center;padding:30px">\n  <h1>¡Mi primer juego!</h1>\n  <p>Modifica este HTML para empezar.</p>\n  <button onclick="alert(\'¡Funciona!\')">Probar botón</button>\n</body>\n</html>';
function persist(){try{localStorage.setItem('dania-projects',JSON.stringify(projects));}catch(error){console.error('No se pudieron guardar los proyectos:',error);$('chatStatus').textContent='No se pudieron guardar los cambios en este navegador.';}}
function showView(name){document.querySelectorAll('.view').forEach(v=>v.classList.add('hidden'));$(name+'View').classList.remove('hidden');document.querySelectorAll('.nav').forEach(b=>b.classList.toggle('active',b.dataset.view===name));}
function renderProjects(){const host=$('projectList');host.innerHTML='';if(!projects.length){host.innerHTML='<div class="empty"><h3>Todavía no tienes proyectos</h3><p>Pulsa «Crear proyecto» para comenzar.</p><button class="primary" id="emptyCreate">＋ Crear proyecto</button></div>'; $('emptyCreate').addEventListener('click',openDialog);return;}projects.forEach(p=>{const card=document.createElement('article');card.className='project-card';const title=document.createElement('h3');title.textContent=p.name;const desc=document.createElement('p');desc.textContent=p.type+' · Proyecto local';const open=document.createElement('button');open.textContent='Abrir editor';open.addEventListener('click',()=>openProject(p.id));card.append(title,desc,open);host.append(card);});}
function openDialog(){if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');$('projectName').focus();}
function closeDialog(){if(typeof dialog.close==='function')dialog.close();else dialog.removeAttribute('open');}
function createProject(name,type,code=starterHTML){const p={id:globalThis.crypto?.randomUUID?.()||String(Date.now()),name,type,code,updated:new Date().toISOString()};projects.unshift(p);persist();renderProjects();openProject(p.id);}
function openProject(id){currentProject=projects.find(p=>p.id===id);if(!currentProject)return;$('editorTitle').textContent=currentProject.name;$('codeEditor').value=currentProject.code||starterHTML;showView('editor');if(window.DaniaEditor)window.DaniaEditor.open(currentProject, p=>{p.updated=new Date().toISOString();persist();renderProjects();});}
$('newProject').addEventListener('click',openDialog);$('newProjectTop').addEventListener('click',openDialog);$('closeDialog').addEventListener('click',closeDialog);$('cancelDialog').addEventListener('click',closeDialog);
$('projectForm').addEventListener('submit',e=>{e.preventDefault();const name=$('projectName').value.trim();if(!name){$('projectName').focus();return;}const type=$('projectType').value;closeDialog();$('projectName').value='';createProject(name,type);});
dialog.addEventListener('click',e=>{if(e.target===dialog)closeDialog();});
document.querySelectorAll('.nav').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.view)));
$('saveCode').addEventListener('click',()=>{if(!currentProject)return;currentProject.code=$('codeEditor').value;currentProject.updated=new Date().toISOString();persist();$('saveCode').textContent='Guardado ✓';setTimeout(()=>$('saveCode').textContent='Guardar',1200);});
$('runPreview').addEventListener('click',()=>{$('preview').srcdoc=$('codeEditor').value;});
const settingsDialog = $('settingsDialog');
const settingsKey = () => { try { return sessionStorage.getItem('dania-gemini-key') || ''; } catch { return ''; } };
function updateAIStatus(){
  const ready = !!settingsKey();
  $('connection').textContent = ready ? 'IA: Gemini configurado' : 'IA: configura tu clave';
  $('chatStatus').textContent = ready ? 'Gemini está configurado. Escribe o dicta para comenzar.' : 'Abre Ajustes ⚙️ para añadir tu clave API de Gemini.';
}
$('openSettings').addEventListener('click',()=>{
  $('apiKeyInput').value=settingsKey();
  $('settingsStatus').textContent='';
  if(typeof settingsDialog.showModal==='function') settingsDialog.showModal(); else settingsDialog.setAttribute('open','');
});
function closeSettings(){if(typeof settingsDialog.close==='function')settingsDialog.close();else settingsDialog.removeAttribute('open');}
$('closeSettings').addEventListener('click',closeSettings);
settingsDialog.addEventListener('click',e=>{if(e.target===settingsDialog)closeSettings();});
$('toggleKey').addEventListener('click',()=>{
  const field=$('apiKeyInput'); const show=field.type==='password';
  field.type=show?'text':'password'; $('toggleKey').textContent=show?'Ocultar':'Mostrar';
});
$('clearSettings').addEventListener('click',()=>{
  try{sessionStorage.removeItem('dania-gemini-key');}catch{}
  $('apiKeyInput').value=''; $('settingsStatus').textContent='Clave borrada de esta sesión.'; updateAIStatus();
});
$('settingsForm').addEventListener('submit',e=>{
  e.preventDefault(); const key=$('apiKeyInput').value.trim();
  if(!key){$('settingsStatus').textContent='Escribe una clave o pulsa «Borrar clave».';return;}
  try{sessionStorage.setItem('dania-gemini-key',key);}
  catch{$('settingsStatus').textContent='El navegador no permitió guardar la clave en esta sesión.';return;}
  $('settingsStatus').textContent='Ajustes guardados en esta sesión.'; updateAIStatus(); closeSettings();
});
let speechEnabled=false;
$('toggleSpeech').addEventListener('click',()=>{
  speechEnabled=!speechEnabled;
  $('toggleSpeech').setAttribute('aria-pressed',String(speechEnabled));
  $('toggleSpeech').textContent=speechEnabled?'🔊 Leer respuestas: activado':'🔊 Leer respuestas: desactivado';
  if(!speechEnabled && 'speechSynthesis' in window) window.speechSynthesis.cancel();
});
function speakReply(text){
  if(!speechEnabled || !('speechSynthesis' in window))return;
  window.speechSynthesis.cancel();
  const utterance=new SpeechSynthesisUtterance(text);
  utterance.lang='es-ES'; window.speechSynthesis.speak(utterance);
}
let recognition=null;
$('voiceInput').addEventListener('click',()=>{
  const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SpeechRecognition){$('voiceStatus').textContent='Este navegador no admite dictado. Puedes escribir el mensaje.';return;}
  if(recognition){recognition.stop();recognition=null;$('voiceInput').textContent='🎙️ Dictar';return;}
  recognition=new SpeechRecognition(); recognition.lang='es-ES'; recognition.interimResults=true; recognition.continuous=false;
  $('voiceInput').textContent='⏹ Detener'; $('voiceStatus').textContent='Escuchando… habla ahora.';
  recognition.onresult=event=>{
    let transcript=''; for(let i=event.resultIndex;i<event.results.length;i++) transcript+=event.results[i][0].transcript;
    $('chatInput').value=transcript;
  };
  recognition.onerror=()=>{$('voiceStatus').textContent='No se pudo usar el micrófono. Revisa el permiso del navegador.';};
  recognition.onend=()=>{recognition=null;$('voiceInput').textContent='🎙️ Dictar';if($('chatInput').value.trim())$('voiceStatus').textContent='Dictado listo. Pulsa Enviar.';};
  try{recognition.start();}catch{$('voiceStatus').textContent='No se pudo iniciar el micrófono.';recognition=null;$('voiceInput').textContent='🎙️ Dictar';}
});
$('chatForm').addEventListener('submit',async e=>{
  e.preventDefault(); const input=$('chatInput'); const message=input.value.trim(); if(!message)return;
  const apiKey=settingsKey();
  if(!apiKey){$('chatStatus').textContent='Primero abre Ajustes ⚙️ y configura tu clave API de Gemini.';return;}
  addMessage(message,'user'); input.value=''; $('chatStatus').textContent='danIA está pensando…'; $('sendChat').disabled=true;
  try{
    const response=await fetch('./api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message,apiKey})});
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.error||'No se pudo contactar con Gemini.');
    const reply=data.reply||'¡Listo!'; addMessage(reply,'assistant'); speakReply(reply);
    if(data.html){const name=message.slice(0,48)||'Juego creado con danIA';createProject(name,'Juego web 3D',data.html);addMessage('He creado el proyecto y lo abrí en el editor. Ya puedes guardarlo, modificarlo y probarlo.','assistant');}
    $('chatStatus').textContent='Conectado a Gemini.';
  }catch(err){addMessage('No pude responder: '+err.message,'assistant');$('chatStatus').textContent='No se pudo conectar con Gemini. Revisa la clave y vuelve a intentarlo.';}
  finally{$('sendChat').disabled=false;}
});
updateAIStatus();
function addMessage(text,role){const node=document.createElement('div');node.className='bubble '+role;node.textContent=text;$('messages').append(node);$('messages').scrollTop=$('messages').scrollHeight;}
renderProjects();
if('serviceWorker' in navigator && location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
