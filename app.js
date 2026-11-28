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
$('chatForm').addEventListener('submit',async e=>{e.preventDefault();const input=$('chatInput');const message=input.value.trim();if(!message)return;addMessage(message,'user');input.value='';$('chatStatus').textContent='danIA está pensando…';try{const response=await fetch('./api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message})});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'No se pudo contactar con el servidor.');addMessage(data.reply||'¡Listo!','assistant');if(data.html){const name=message.slice(0,48)||'Juego creado con danIA';createProject(name,'Juego web 3D',data.html);addMessage('He creado el proyecto y lo abrí en el editor. Ya puedes guardarlo, modificarlo y probarlo.','assistant');} $('chatStatus').textContent='Conectado a Gemini.';}catch(err){addMessage('No pude responder: '+err.message+' La IA necesita que danIA esté publicada con su servidor configurado.','assistant');$('chatStatus').textContent='IA sin conexión';}});
function addMessage(text,role){const node=document.createElement('div');node.className='bubble '+role;node.textContent=text;$('messages').append(node);$('messages').scrollTop=$('messages').scrollHeight;}
renderProjects();
if('serviceWorker' in navigator && location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
