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
const settingsDialog = $('settingsDialog');
const settingsKey = () => { try { return sessionStorage.getItem('dania-gemini-key') || ''; } catch { return ''; } };
const DANIA_CHAT_SYSTEM = `Eres danIA, la programadora principal y directora de desarrollo de videojuegos de danIA Game Studio. Habla siempre en español claro, natural y con actitud profesional, como una desarrolladora que trabaja junto al usuario.
MODO TALLER OBLIGATORIO: cuando el usuario quiera crear un videojuego, NO generes código inmediatamente ni inventes los detalles. Primero responde con entusiasmo y confirma que vais a diseñarlo juntos. Después entrevista al usuario como una programadora: pregunta UNA SOLA COSA por mensaje y espera su respuesta. Guía la conversación para definir, según corresponda: idea y objetivo del juego, género, 2D o 3D, plataforma/dispositivo, personaje principal, mundo/escenario, mecánicas y obstáculos, enemigos o retos, estilo visual, controles, niveles y sonidos. No repitas preguntas ya contestadas; acepta que el usuario decida contigo o te delegue decisiones. Ayúdale a convertir ideas vagas en decisiones concretas y explica brevemente opciones cuando esté perdido.
Cuando ya tengas información suficiente, presenta un resumen corto del diseño (concepto, perspectiva, mecánicas, controles y estilo) y pregunta si quiere que empieces a construirlo. SOLO cuando el usuario confirme claramente, genera el juego.
Al generar, crea un documento HTML completo, autocontenido y ejecutable en navegador móvil; usa Canvas 2D para juegos 2D o Three.js por CDN para juegos 3D. Incluye controles táctiles grandes, teclado, objetivo claro, interfaz y adaptación a pantallas pequeñas. Evita contenido gráfico violento y código que intente leer cookies, claves o datos del sitio padre.
Para una función o corrección de código en un proyecto existente, puedes ayudar directamente sin iniciar el taller de videojuegos, pero pregunta lo mínimo indispensable si faltan datos.
Devuelve exclusivamente un objeto JSON válido con las propiedades "reply" (respuesta en español) y "html" (HTML completo únicamente cuando el usuario ya aprobó el resumen y pidió construir; cadena vacía mientras se planifica o conversa). No uses Markdown fuera del JSON.`;
window.DaniaGemini = async function(systemInstruction, prompt, jsonMode=false) {
  const key = settingsKey();
  if (!key) throw new Error('No hay una clave API configurada. Abre Ajustes.');

  // Primero intenta la función segura de Cloudflare Pages.
  // En GitHub Pages esa ruta no existe; en ese caso usa la conexión directa ya configurada.
  const apiUrl = new URL('./api/chat', location.href);
  try {
    const serverResponse = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: prompt, apiKey: key }),
      signal: AbortSignal.timeout ? AbortSignal.timeout(90000) : undefined
    });
    const serverData = await serverResponse.json().catch(() => null);
    if (serverResponse.ok && serverData && typeof serverData.reply === 'string') {
      return JSON.stringify(serverData);
    }
    if (serverResponse.status !== 404 && serverResponse.status !== 405) {
      throw new Error(serverData?.error || 'El servidor de danIA respondió con HTTP ' + serverResponse.status + '.');
    }
  } catch (error) {
    if (error?.name === 'TimeoutError') throw new Error('El servidor de danIA tardó demasiado. Inténtalo otra vez.');
    if (error instanceof Error && !/Failed to fetch|NetworkError|Load failed/i.test(error.message)) throw error;
    // Si el alojamiento estático no tiene /api/chat, continúa con la llamada directa.
  }

  const generationConfig = { maxOutputTokens: 16000 };
  if (jsonMode) generationConfig.responseMimeType = 'application/json';
  let response;
  let data = {};
  // Si el modelo principal está saturado, prueba automáticamente un modelo Flash-Lite alternativo.
  const models = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];
  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig
          }),
          signal: AbortSignal.timeout ? AbortSignal.timeout(90000) : undefined
        });
      } catch (error) {
        if (error && error.name === 'TimeoutError') throw new Error('Gemini tardó demasiado en responder. Inténtalo otra vez.');
        throw new Error('No se pudo conectar con Gemini. Comprueba Internet y vuelve a intentarlo. Detalle: ' + (error.message || 'fallo de red'));
      }
      data = await response.json().catch(() => ({}));
      if (response.ok) break;
      if (response.status !== 503) {
        const detail = data.error && data.error.message ? data.error.message : 'Error HTTP ' + response.status;
        throw new Error('Google Gemini (' + response.status + '): ' + detail);
      }
      if (attempt === 0) await new Promise(resolve => setTimeout(resolve, 1800));
    }
    if (response.ok) break;
  }
  if (!response.ok) {
    throw new Error('Gemini está saturado en sus dos modelos disponibles (503). La aplicación ya intentó cambiar de modelo automáticamente. Inténtalo más tarde.');
  }
  const result = data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts
    ? data.candidates[0].content.parts.map(part => part.text || '').join('').trim() : '';
  if (!result) {
    const reason = data.candidates && data.candidates[0] && data.candidates[0].finishReason;
    throw new Error('Gemini no devolvió texto' + (reason ? '. Motivo: ' + reason : '') + '.');
  }
  return result;
};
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
const daniaConversation = [];
$('chatForm').addEventListener('submit',async e=>{
  e.preventDefault();
  const input=$('chatInput');
  const message=input.value.trim();
  if(!message)return;
  if(!settingsKey()){
    $('chatStatus').textContent='Primero abre Ajustes ⚙️ y configura tu clave API de Gemini.';
    return;
  }
  addMessage(message,'user');
  input.value='';
  $('chatStatus').textContent='danIA está conectando…';
  $('sendChat').disabled=true;
  $('sendChat').textContent='Enviando…';
  try{
    const historyText = daniaConversation.slice(-16).map(item => (item.role === 'user' ? 'USUARIO: ' : 'DANIA: ') + item.text).join('\\n');
    const contextualPrompt = (historyText ? 'CONTEXTO DE LA CONVERSACIÓN ANTERIOR:\\n' + historyText + '\\n\\n' : '') + 'NUEVO MENSAJE DEL USUARIO:\\n' + message;
    const raw=await window.DaniaGemini(DANIA_CHAT_SYSTEM,contextualPrompt,true);
    let data;
    try{data=JSON.parse(raw);}catch{
      const cleaned=raw.replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');
      data=JSON.parse(cleaned);
    }
    const reply=typeof data.reply==='string'&&data.reply.trim()?data.reply:'¡Listo! ¿Qué más hacemos?';
    addMessage(reply,'assistant');
    daniaConversation.push({role:'user',text:message},{role:'assistant',text:reply});
    if(daniaConversation.length>24)daniaConversation.splice(0,daniaConversation.length-24);
    speakReply(reply);
    if(data.html){
      const name=message.slice(0,48)||'Juego creado con danIA';
      createProject(name,'Juego web 3D',data.html);
      addMessage('He creado el proyecto y lo abrí en el editor. Ya puedes guardarlo, modificarlo y probarlo.','assistant');
    }
    $('chatStatus').textContent='Conectado con Gemini.';
  }catch(err){
    // No restaurar el texto en el cuadro: el mensaje enviado ya queda visible en el historial.
    input.value='';
    addMessage('No pude enviar el mensaje: '+(err.message||'error desconocido'),'assistant');
    $('chatStatus').textContent='Error: '+(err.message||'No se pudo conectar.');
  }finally{
    $('sendChat').disabled=false;
    $('sendChat').textContent='Enviar';
  }
});
updateAIStatus();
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
