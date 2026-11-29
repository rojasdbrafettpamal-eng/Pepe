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
function renderProjects(){const host=$('projectList');host.innerHTML='';if(!projects.length){host.innerHTML='<div class="empty"><h3>Todavía no tienes proyectos</h3><p>Pulsa «Crear proyecto» para comenzar.</p><button class="primary" id="emptyCreate">＋ Crear proyecto</button></div>'; $('emptyCreate').addEventListener('click',openDialog);return;}projects.forEach(p=>{const card=document.createElement('article');card.className='project-card';const title=document.createElement('h3');title.textContent=p.name;const desc=document.createElement('p');desc.textContent=(p.description||p.type)+' · '+(p.orientation==='portrait'?'Vertical':'Horizontal');const open=document.createElement('button');open.textContent='Abrir editor';open.addEventListener('click',()=>openProject(p.id));card.append(title,desc,open);host.append(card);});}
function openDialog(){try{if(!dialog.open){if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');}requestAnimationFrame(()=>$('projectName').focus());}catch(error){dialog.setAttribute('open','');$('projectName').focus();}}
function closeDialog(){if(typeof dialog.close==='function')dialog.close();else dialog.removeAttribute('open');}
function createProject(name,type,code=starterHTML,metadata={}){const p={id:globalThis.crypto?.randomUUID?.()||String(Date.now()),name,type,code,description:metadata.description||'',orientation:metadata.orientation||'landscape',updated:new Date().toISOString()};projects.unshift(p);persist();renderProjects();openProject(p.id);}
function openProject(id){currentProject=projects.find(p=>p.id===id);if(!currentProject)return;$('editorTitle').textContent=currentProject.name;$('codeEditor').value=currentProject.code||starterHTML;showView('editor');if(window.DaniaEditor)window.DaniaEditor.open(currentProject, p=>{p.updated=new Date().toISOString();persist();renderProjects();});}
$('newProject').addEventListener('click',openDialog);$('dockNewProject').addEventListener('click',openDialog);$('newProjectTop').addEventListener('click',openDialog);$('closeDialog').addEventListener('click',closeDialog);$('cancelDialog').addEventListener('click',closeDialog);
$('projectForm').addEventListener('submit',e=>{e.preventDefault();const name=$('projectName').value.trim();if(!name){$('projectName').focus();return;}const type=$('projectType').value;const description=$('projectDescription').value.trim();const orientation=document.querySelector('input[name="projectOrientation"]:checked')?.value||'landscape';closeDialog();$('projectName').value='';$('projectDescription').value='';createProject(name,type,starterHTML,{description,orientation});});
dialog.addEventListener('click',e=>{if(e.target===dialog)closeDialog();});
document.querySelectorAll('.nav').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.view)));
$('saveCode').addEventListener('click',()=>{if(!currentProject)return;currentProject.code=$('codeEditor').value;currentProject.updated=new Date().toISOString();persist();$('saveCode').textContent='Guardado ✓';setTimeout(()=>$('saveCode').textContent='Guardar',1200);});
$('runPreview').addEventListener('click',()=>{$('preview').srcdoc=$('codeEditor').value;});
const AI_RECOVERY_KEY='dania-ai-had-error';
let daniaHadAIError=false;
try{daniaHadAIError=sessionStorage.getItem(AI_RECOVERY_KEY)==='1';}catch{}
async function requestDaniaNotifications(){
  const status=$('notificationStatus');
  if(!('Notification' in window)){status.textContent='Este navegador no admite notificaciones.';return;}
  if(!('serviceWorker' in navigator)){status.textContent='Este navegador no admite notificaciones en segundo plano.';return;}
  try{
    const permission=await Notification.requestPermission();
    status.textContent=permission==='granted'?'Notificaciones activadas. Te avisaré cuando la IA vuelva a responder después de un fallo.':permission==='denied'?'Permiso denegado. Puedes cambiarlo en los ajustes del navegador.':'No se concedió el permiso.';
    $('enableNotifications').textContent=permission==='granted'?'Notificaciones activadas ✓':'Activar notificaciones';
  }catch(error){status.textContent='No se pudo activar: '+(error.message||'error del navegador');}
}
async function notifyAIRecovered(){
  if(!daniaHadAIError)return;
  daniaHadAIError=false;
  try{sessionStorage.removeItem(AI_RECOVERY_KEY);}catch{}
  if(!('Notification' in window)||Notification.permission!=='granted'||!('serviceWorker' in navigator))return;
  try{
    const registration=await navigator.serviceWorker.ready;
    await registration.showNotification('danIA: IA restaurada', {body:'La conexión volvió a funcionar. Tu mensaje ya recibió respuesta.',icon:'./icon.svg',tag:'dania-ai-restored'});
  }catch(error){console.warn('No se pudo mostrar la notificación:',error);}
}
$('enableNotifications')?.addEventListener('click',requestDaniaNotifications);
const settingsDialog = $('settingsDialog');
const AI_KEY_IDS = { gemini: 'dania-gemini-key', grok: 'dania-grok-key', openrouter: 'dania-openrouter-key' };
function readAIKeys(){
  const keys={};
  try{for(const [provider,storageKey] of Object.entries(AI_KEY_IDS))keys[provider]=sessionStorage.getItem(storageKey)||'';}catch{}
  return keys;
}
function saveAIKeys(values){
  try{for(const [provider,storageKey] of Object.entries(AI_KEY_IDS)){const value=(values[provider]||'').trim();if(value)sessionStorage.setItem(storageKey,value);else sessionStorage.removeItem(storageKey);}return true;}catch{return false;}
}
const settingsKey = () => readAIKeys().gemini;
const DANIA_CHAT_SYSTEM = `Eres danIA, la programadora principal y directora de desarrollo de videojuegos de danIA Game Studio. Habla siempre en español claro, natural y con actitud profesional, como una desarrolladora que trabaja junto al usuario.
MODO TALLER OBLIGATORIO: cuando el usuario quiera crear un videojuego, NO generes código inmediatamente ni inventes los detalles. Primero responde con entusiasmo y confirma que vais a diseñarlo juntos. Después entrevista al usuario como una programadora: pregunta UNA SOLA COSA por mensaje y espera su respuesta. Guía la conversación para definir, según corresponda: idea y objetivo del juego, género, 2D o 3D, plataforma/dispositivo, personaje principal, mundo/escenario, mecánicas y obstáculos, enemigos o retos, estilo visual, controles, niveles y sonidos. No repitas preguntas ya contestadas; acepta que el usuario decida contigo o te delegue decisiones. Ayúdale a convertir ideas vagas en decisiones concretas y explica brevemente opciones cuando esté perdido.
Cuando ya tengas información suficiente, presenta un resumen corto del diseño (concepto, perspectiva, mecánicas, controles y estilo) y pregunta si quiere que empieces a construirlo. SOLO cuando el usuario confirme claramente, genera el juego.
Al generar, crea un documento HTML completo, autocontenido y ejecutable en navegador móvil; usa Canvas 2D para juegos 2D o Three.js por CDN para juegos 3D. Incluye controles táctiles grandes, teclado, objetivo claro, interfaz y adaptación a pantallas pequeñas. Evita contenido gráfico violento y código que intente leer cookies, claves o datos del sitio padre.
Cuando construyas el juego, devuelve también "projectName" (nombre corto y claro del proyecto), "projectDescription" (descripción breve), y "gameType" ("Juego web 2D" o "Juego web 3D"). El proyecto se guardará automáticamente en Mis proyectos y se abrirá en el editor; dile al usuario el nombre y dónde encontrarlo. Devuelve exclusivamente JSON válido con "reply", "html", "projectName", "projectDescription" y "gameType". Durante la planificación, html debe ser una cadena vacía. No uses Markdown fuera del JSON.`;
function providerError(provider,status,detail){
  const error=new Error(provider+' ('+status+'): '+detail);
  error.provider=provider;error.status=status;return error;
}
async function requestGemini(key,systemInstruction,prompt,jsonMode){
  const models=['gemini-3.8-flash','gemini-3.5-flash-lite'];
  let lastError;
  for(const model of models){
    let response;
    try{
      response=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent',{
        method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},
        body:JSON.stringify({systemInstruction:{parts:[{text:systemInstruction}]},contents:[{role:'user',parts:[{text:prompt}]}],generationConfig:{maxOutputTokens:16000,...(jsonMode?{responseMimeType:'application/json'}:{})}}),
        signal:AbortSignal.timeout?AbortSignal.timeout(40000):undefined
      });
    }catch(error){lastError=new Error('Gemini: '+(error.message||'fallo de conexión'));continue;}
    const data=await response.json().catch(()=>({}));
    if(response.ok){
      const result=data.candidates?.[0]?.content?.parts?.map(part=>part.text||'').join('').trim();
      if(result)return result;
      lastError=new Error('Gemini no devolvió contenido.');continue;
    }
    lastError=providerError('Gemini',response.status,data.error?.message||'No se pudo completar la solicitud.');
    if(![429,500,502,503,504].includes(response.status))break;
  }
  throw lastError||new Error('Gemini no está disponible.');
}
window.DaniaAI = async function(systemInstruction,prompt,jsonMode=false,onProviderChange=()=>{}){
  const keys=readAIKeys();
  // En Cloudflare Pages, el proxy privado gestiona Gemini, Grok y OpenRouter.
  try{
    const serverResponse=await fetch('https://pepe-9hu.pages.dev/api/chat',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({message:prompt,keys,systemInstruction}),
      signal:AbortSignal.timeout?AbortSignal.timeout(50000):undefined
    });
    const serverData=await serverResponse.json().catch(()=>null);
    if(serverResponse.ok&&serverData&&typeof serverData.reply==='string'){
      window.daniaLastProvider=serverData.provider||'Servidor danIA';
      const firstConfigured=['gemini','grok','openrouter'].find(id=>!!keys[id]);
      window.daniaSwitchedProvider=!!(firstConfigured&&window.daniaLastProvider.toLowerCase()!==firstConfigured.toLowerCase());
      onProviderChange(window.daniaLastProvider,window.daniaSwitchedProvider);
      return JSON.stringify(serverData);
    }
    if(serverResponse.status!==404&&serverResponse.status!==405){
      throw new Error(serverData?.error||'El servidor de danIA respondió con HTTP '+serverResponse.status+'.');
    }
  }catch(error){
    if(error instanceof Error&&!/Failed to fetch|NetworkError|Load failed|404|405/i.test(error.message))throw error;
  }
  // El servidor de IA está en Cloudflare Pages y también atiende a la aplicación instalada desde GitHub Pages.
  if(keys.grok||keys.openrouter){
    throw new Error('No se pudo conectar con el servidor de danIA en Cloudflare Pages. Comprueba que el despliegue esté actualizado y que las claves estén configuradas en el proyecto Pages.');
  }
  if(!keys.gemini)throw new Error('Configura una clave Gemini o publica el servidor de danIA en Cloudflare Pages para usar Grok y OpenRouter.');
  onProviderChange('Gemini',false);
  const raw=await requestGemini(keys.gemini,systemInstruction,prompt,jsonMode);
  window.daniaLastProvider='Gemini';
  return raw;
};

function updateAIStatus(){
  const keys=readAIKeys();
  const active=Object.entries(keys).filter(([,value])=>!!value).map(([name])=>name);
  const names={gemini:'Gemini',grok:'Grok',openrouter:'OpenRouter'};
  $('connection').textContent=active.length?'IA: '+active.length+' proveedor(es) listo(s)':'IA: configura tus claves';
  $('chatStatus').textContent=active.length?'Respaldo automático activo: '+active.map(x=>names[x]).join(', ')+'.':'Abre Ajustes ⚙️ para configurar uno o más proveedores de IA.';
  const modelList=$('modelProviders');
  if(modelList){
    modelList.replaceChildren();
    for(const id of ['gemini','grok','openrouter']){
      const row=document.createElement('div');row.className='model-choice';
      const dot=document.createElement('span');dot.className='model-dot';
      const label=document.createElement('span');label.textContent=names[id];
      const state=document.createElement('small');state.textContent=keys[id]?'Clave configurada':'Sin configurar';
      state.className=keys[id]?'provider-ready':'provider-missing';
      row.append(dot,label,state);modelList.append(row);
    }
  }
}
$('openSettings').addEventListener('click',()=>{
  const keys=readAIKeys();
  $('apiKeyInput').value=keys.gemini;
  $('grokKeyInput').value=keys.grok;
  $('openrouterKeyInput').value=keys.openrouter;
  $('settingsStatus').textContent='';
  if(typeof settingsDialog.showModal==='function')settingsDialog.showModal();else settingsDialog.setAttribute('open','');
});
function closeSettings(){if(typeof settingsDialog.close==='function')settingsDialog.close();else settingsDialog.removeAttribute('open');}
$('closeSettings').addEventListener('click',closeSettings);
settingsDialog.addEventListener('click',e=>{if(e.target===settingsDialog)closeSettings();});
for(const [buttonId,inputId] of [['toggleKey','apiKeyInput'],['toggleGrokKey','grokKeyInput'],['toggleOpenRouterKey','openrouterKeyInput']]){
  $(buttonId).addEventListener('click',()=>{
    const field=$(inputId),show=field.type==='password';field.type=show?'text':'password';$(buttonId).textContent=show?'Ocultar':'Mostrar';
  });
}
$('clearSettings').addEventListener('click',()=>{
  saveAIKeys({});
  for(const id of ['apiKeyInput','grokKeyInput','openrouterKeyInput'])$(id).value='';
  $('settingsStatus').textContent='Se borraron las claves de esta sesión.';updateAIStatus();
});
$('settingsForm').addEventListener('submit',e=>{
  e.preventDefault();
  const saved=saveAIKeys({gemini:$('apiKeyInput').value,grok:$('grokKeyInput').value,openrouter:$('openrouterKeyInput').value});
  if(!saved){$('settingsStatus').textContent='El navegador no permitió guardar las claves en esta sesión.';return;}
  $('settingsStatus').textContent='Proveedores guardados en esta sesión.';
  updateAIStatus();closeSettings();
});

function loadDaniaConversation(){
  try{const saved=JSON.parse(localStorage.getItem('dania-conversation-v1')||'[]');return Array.isArray(saved)?saved.filter(x=>x&&['user','assistant'].includes(x.role)&&typeof x.text==='string').slice(-40):[];}catch{return [];}
}
const daniaConversation=loadDaniaConversation();
function saveDaniaConversation(){try{localStorage.setItem('dania-conversation-v1',JSON.stringify(daniaConversation.slice(-40)));}catch(error){console.warn('No se pudo guardar la memoria del chat:',error);}}
for(const item of daniaConversation)addMessage(item.text,item.role);
$('chatForm').addEventListener('submit',async e=>{
  e.preventDefault();
  const input=$('chatInput'),message=input.value.trim();
  if(!message)return;
  if(!Object.values(readAIKeys()).some(Boolean)){
    $('chatStatus').textContent='Primero abre Ajustes ⚙️ y configura al menos una clave API.';
    return;
  }
  addMessage(message,'user');
  input.value='';
  daniaConversation.push({role:'user',text:message});
  if(daniaConversation.length>40)daniaConversation.splice(0,daniaConversation.length-40);
  saveDaniaConversation();
  $('chatStatus').textContent='danIA está conectando con el primer proveedor disponible…';
  $('sendChat').disabled=true;$('sendChat').textContent='Enviando…';
  try{
    const historyText=daniaConversation.slice(-30).map(item=>(item.role==='user'?'USUARIO: ':'DANIA: ')+item.text).join('\n');
    const contextualPrompt=('MEMORIA COMPARTIDA DE LA CONVERSACIÓN (continúa el trabajo anterior; no empieces desde cero):\n'+historyText+'\n\nResponde al último mensaje del usuario manteniendo las decisiones y el contexto anteriores.').slice(-26000);
    const raw=await window.DaniaAI(DANIA_CHAT_SYSTEM,contextualPrompt,true,(provider,switched)=>{
      $('chatStatus').textContent=switched?'El proveedor anterior no está disponible. Recuperando la conversación con '+provider+'…':'Conectando con '+provider+'…';
    });
    let data;
    try{data=JSON.parse(raw);}catch{
      const cleaned=raw.replace(/^\`\`\`(?:json)?\s*/i,'').replace(/\s*\`\`\`$/,'');
      data=JSON.parse(cleaned);
    }
    const reply=typeof data.reply==='string'&&data.reply.trim()?data.reply:'¡Listo! ¿Qué más hacemos?';
    await notifyAIRecovered();
    if(window.daniaSwitchedProvider){
      const notice='Gemini no estaba disponible. Continué automáticamente con '+(window.daniaLastProvider||'otro modelo')+' y conservé el contexto de esta conversación.';
      addMessage(notice,'assistant');daniaConversation.push({role:'assistant',text:notice});
    }
    addMessage(reply,'assistant');
    daniaConversation.push({role:'assistant',text:reply});
    if(data.html){
      const projectName=String(data.projectName||'Mi juego creado con danIA').trim().slice(0,60)||'Mi juego creado con danIA';
      const projectDescription=String(data.projectDescription||reply).trim().slice(0,240);
      const gameType=data.gameType==='Juego web 2D'?'Juego web 2D':'Juego web 3D';
      createProject(projectName,gameType,data.html,{description:projectDescription,orientation:'landscape'});
      const notice='Proyecto «'+projectName+'» creado y guardado en Mis proyectos. Ya lo abrí en el editor para que puedas verlo y modificarlo.';
      addMessage(notice,'assistant');daniaConversation.push({role:'assistant',text:notice});
    }
    if(daniaConversation.length>40)daniaConversation.splice(0,daniaConversation.length-40);
    saveDaniaConversation();
    $('chatStatus').textContent='Conectado con '+(window.daniaLastProvider||'un proveedor de IA')+'. Memoria guardada.';
  }catch(err){
    daniaHadAIError=true;try{sessionStorage.setItem(AI_RECOVERY_KEY,'1');}catch{}
    addMessage('No pude enviar el mensaje: '+(err.message||'error desconocido'),'assistant');
    $('chatStatus').textContent='Error: '+(err.message||'No se pudo conectar.');
  }finally{
    $('sendChat').disabled=false;$('sendChat').textContent='↑';
  }
});
function addMessage(text,role){const node=document.createElement('div');node.className='bubble '+role;node.textContent=text;$('messages').append(node);$('messages').scrollTop=$('messages').scrollHeight;}
renderProjects();
if('serviceWorker' in navigator && location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));

document.getElementById('sideCreate')?.addEventListener('click',openDialog);
document.getElementById('quickCreate')?.addEventListener('click',openDialog);
document.getElementById('sideSettings')?.addEventListener('click',()=>document.getElementById('openSettings')?.click());
document.getElementById('quickProjects')?.addEventListener('click',()=>showView('projects'));
document.getElementById('quickScene')?.addEventListener('click',()=>showView('editor'));
document.getElementById('quickCode')?.addEventListener('click',()=>{
  showView('assistant');
  const field=document.getElementById('chatInput');
  if(field){field.value='Ayúdame a programar una función para mi juego.';field.focus();}
});
document.getElementById('quickSearch')?.addEventListener('click',()=>{
  showView('assistant');
  const field=document.getElementById('chatInput');
  if(field){field.value='Ayúdame a investigar esta idea: ';field.focus();}
});
document.getElementById('quickImage')?.addEventListener('click',()=>{
  showView('assistant');
  const field=document.getElementById('chatInput');
  if(field){field.value='Quiero planificar una imagen para mi juego. ';field.focus();}
});
