(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('sceneCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let project = null, onSave = () => {}, selected = null, scale = 1, playing = false;
  const palette = { player:'#55a7ff', platform:'#8b9bb4', enemy:'#ff6878', coin:'#ffd45a', tree:'#55c58a', cube:'#8d7cff', light:'#fff1a8' };
  const defaults = type => type === 'Juego web 2D'
    ? [{id:'player',name:'Jugador',type:'player',x:150,y:180,w:42,h:52},{id:'platform',name:'Plataforma',type:'platform',x:220,y:290,w:230,h:28}]
    : [{id:'player',name:'Jugador',type:'cube',x:0,y:0,z:0,w:1,h:1,d:1},{id:'cube',name:'Cubo',type:'cube',x:2,y:0,z:0,w:1,h:1,d:1}];
  function ensureScene(){ if(!project.scene) project.scene={objects:defaults(project.type),background:'#18253b'}; if(!Array.isArray(project.scene.objects))project.scene.objects=[]; }
  function resize(){const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.max(1,Math.floor(r.width*dpr));canvas.height=Math.max(1,Math.floor(r.height*dpr));ctx.setTransform(dpr,0,0,dpr,0,0);draw();}
  function draw2D(w,h){ctx.fillStyle=project.scene.background||'#18253b';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#ffffff12';ctx.lineWidth=1;for(let x=0;x<w;x+=32){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke()}for(let y=0;y<h;y+=32){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}
    project.scene.objects.forEach(o=>{const x=Number(o.x)||0,y=Number(o.y)||0,ow=Number(o.w)||40,oh=Number(o.h)||40;ctx.fillStyle=palette[o.type]||'#8d7cff';if(o.type==='coin'){ctx.beginPath();ctx.arc(x,y,Math.max(8,ow/2),0,Math.PI*2);ctx.fill()}else{ctx.fillRect(x,y,ow,oh)}if(selected===o.id){ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.strokeRect(x-3,y-3,ow+6,oh+6)}ctx.fillStyle='#fff';ctx.font='12px system-ui';ctx.fillText(o.name,x,y-7);});
  }
  function draw3D(w,h){ctx.fillStyle=project.scene.background||'#101b2d';ctx.fillRect(0,0,w,h);const cx=w/2,cy=h*.63,s=Math.min(w,h)*.16;ctx.strokeStyle='#526782';ctx.lineWidth=1;for(let i=-9;i<=9;i++){ctx.beginPath();ctx.moveTo(cx+i*s*.5,cy+i*s*.25);ctx.lineTo(cx+i*s*.5-s*5,cy+i*s*.25+s*2.5);ctx.stroke();ctx.beginPath();ctx.moveTo(cx+i*s*.5,cy+i*s*.25);ctx.lineTo(cx+i*s*.5+s*5,cy+i*s*.25+s*2.5);ctx.stroke()}
    project.scene.objects.forEach(o=>{const x=cx+(Number(o.x)||0)*s*.7-(Number(o.z)||0)*s*.35,y=cy-(Number(o.y)||0)*s*.7+(Number(o.z)||0)*s*.18,size=s*(Number(o.w)||1)*.55;const topY=y-size*.65;ctx.fillStyle=palette[o.type]||'#8d7cff';ctx.beginPath();ctx.moveTo(x,topY-size*.35);ctx.lineTo(x+size*.5,topY-size*.1);ctx.lineTo(x,topY+size*.15);ctx.lineTo(x-size*.5,topY-size*.1);ctx.closePath();ctx.fill();ctx.fillStyle='#526a9a';ctx.beginPath();ctx.moveTo(x-size*.5,topY-size*.1);ctx.lineTo(x,topY+size*.15);ctx.lineTo(x,y+size*.55);ctx.lineTo(x-size*.5,y+size*.3);ctx.closePath();ctx.fill();ctx.fillStyle='#354a70';ctx.beginPath();ctx.moveTo(x+size*.5,topY-size*.1);ctx.lineTo(x,topY+size*.15);ctx.lineTo(x,y+size*.55);ctx.lineTo(x+size*.5,y+size*.3);ctx.closePath();ctx.fill();if(selected===o.id){ctx.strokeStyle='white';ctx.lineWidth=2;ctx.strokeRect(x-size*.6,topY-size*.5,size*1.2,size*1.5)}ctx.fillStyle='white';ctx.font='12px system-ui';ctx.fillText(o.name,x-size*.5,topY-size*.6);});
  }
  function draw(){if(!project)return;const r=canvas.getBoundingClientRect(),w=r.width||600,h=r.height||400;if(project.type==='Juego web 2D')draw2D(w,h);else draw3D(w,h);}
  function renderTree(){const host=$('sceneObjects');host.replaceChildren();project.scene.objects.forEach(o=>{const b=document.createElement('button');b.className='scene-object'+(selected===o.id?' selected':'');b.textContent='◈ '+o.name;b.addEventListener('click',()=>select(o.id));host.append(b)});if(!project.scene.objects.length){host.textContent='Escena vacía';}}
  function select(id){selected=id;const o=project.scene.objects.find(x=>x.id===id);$('objectInspector').classList.toggle('hidden',!o);$('noSelection').classList.toggle('hidden',!!o);if(o){$('objectName').value=o.name;$('objectX').value=o.x??0;$('objectY').value=o.y??0;$('objectZ').value=o.z??0;$('objectWidth').value=o.w??1;$('objectHeight').value=o.h??1;$('objectScript').value=o.script||'';$('scriptStatus').textContent='Editando el script de '+o.name+'.';}else{$('objectScript').value='';$('scriptStatus').textContent='Selecciona un objeto para editar su script.';}renderTree();draw();}
  function add(type){if(!project){alert('Primero crea o abre un proyecto desde Proyectos.');return;}const n=project.scene.objects.length+1,o={id:'obj-'+Date.now(),name:type[0].toUpperCase()+type.slice(1)+' '+n,type,x:project.type==='Juego web 2D'?80+n*18:n%4,y:project.type==='Juego web 2D'?90+n*18:0,z:0,w:project.type==='Juego web 2D'?42:1,h:project.type==='Juego web 2D'?42:1,d:1};project.scene.objects.push(o);select(o.id);}

  let dragObject=null,dragStart=null;
  function canvasPoint(event){const r=canvas.getBoundingClientRect();return {x:event.clientX-r.left,y:event.clientY-r.top};}
  function hitTest(point){
    const list=[...project.scene.objects].reverse();
    for(const o of list){
      if(project.type==='Juego web 2D'){
        const x=Number(o.x)||0,y=Number(o.y)||0,w=Number(o.w)||40,h=Number(o.h)||40;
        if(point.x>=x-8&&point.x<=x+w+8&&point.y>=y-18&&point.y<=y+h+8)return o;
      }else{
        const r=canvas.getBoundingClientRect(),s=Math.min(r.width,r.height)*.16,cx=r.width/2,cy=r.height*.63;
        const x=cx+(Number(o.x)||0)*s*.7-(Number(o.z)||0)*s*.35,y=cy-(Number(o.y)||0)*s*.7+(Number(o.z)||0)*s*.18,size=s*(Number(o.w)||1)*.55;
        if(Math.abs(point.x-x)<=size*.75&&Math.abs(point.y-(y-size*.1))<=size)return o;
      }
    }
    return null;
  }
  canvas.addEventListener('pointerdown',event=>{
    if(!project||playing)return;const point=canvasPoint(event),o=hitTest(point);if(!o){select(null);return;}
    select(o.id);dragObject=o;dragStart={point,x:Number(o.x)||0,y:Number(o.y)||0};canvas.setPointerCapture?.(event.pointerId);event.preventDefault();
  });
  canvas.addEventListener('pointermove',event=>{
    if(!dragObject||!dragStart||!project)return;const point=canvasPoint(event),dx=point.x-dragStart.point.x,dy=point.y-dragStart.point.y;
    if(project.type==='Juego web 2D'){dragObject.x=Math.round(dragStart.x+dx);dragObject.y=Math.round(dragStart.y+dy);}
    else{const scale=Math.min(canvas.clientWidth,canvas.clientHeight)*.16||1;dragObject.x=Number((dragStart.x+dx/(scale*.7)).toFixed(1));dragObject.y=Number((dragStart.y-dy/(scale*.7)).toFixed(1));}
    select(dragObject.id);event.preventDefault();
  });
  const stopDrag=()=>{if(dragObject){save();dragObject=null;dragStart=null;}};
  canvas.addEventListener('pointerup',stopDrag);canvas.addEventListener('pointercancel',stopDrag);canvas.addEventListener('lostpointercapture',stopDrag);

  function save(){if(!project)return;onSave(project);$('editorSaveState').textContent='Guardado ✓';}
  function open(p,callback){if(!p)return;project=p;onSave=callback||(()=>{});ensureScene();selected=project.scene.objects[0]?.id||null;$('editorProjectName').textContent=project.name;$('editorMode').textContent=project.type==='Juego web 2D'?'2D':'3D';$('add2DTools').classList.toggle('hidden',project.type!=='Juego web 2D');$('add3DTools').classList.toggle('hidden',project.type==='Juego web 2D');renderTree();select(selected);resize();document.body.classList.add('in-game-editor');requestAnimationFrame(resize);}
  function close(){document.body.classList.remove('in-game-editor');$('editorView').classList.remove('editor-landscape-fallback');try{if(screen.orientation&&screen.orientation.unlock)screen.orientation.unlock()}catch{}try{if(document.fullscreenElement)document.exitFullscreen()}catch{}}
  $('addPlayer').addEventListener('click',()=>add(project.type==='Juego web 2D'?'player':'cube'));
  $('addPlatform').addEventListener('click',()=>add('platform'));$('addEnemy').addEventListener('click',()=>add('enemy'));$('addCoin').addEventListener('click',()=>add('coin'));
  $('addCube').addEventListener('click',()=>add('cube'));$('addTree').addEventListener('click',()=>add('tree'));$('addLight').addEventListener('click',()=>add('light'));
  ['objectName','objectX','objectY','objectZ','objectWidth','objectHeight'].forEach(id=>$(id).addEventListener('input',()=>{const o=project?.scene.objects.find(x=>x.id===selected);if(!o)return;const map={objectName:'name',objectX:'x',objectY:'y',objectZ:'z',objectWidth:'w',objectHeight:'h'};const key=map[id];o[key]=id==='objectName'?$(id).value:Number($(id).value);renderTree();draw()}));
  $('scriptTemplate').addEventListener('click',()=>{const o=project?.scene.objects.find(x=>x.id===selected);if(!o){$('scriptStatus').textContent='Selecciona primero un objeto.';return;}const label=o.type==='player'?'Jugador':o.name;$('objectScript').value=`// Script de ${label}\n// Añade aquí las reglas y comportamientos de este objeto.\nfunction update(deltaTime) {\n  // Tu lógica va aquí.\n}\n`;});
  $('saveObjectScript').addEventListener('click',()=>{const o=project?.scene.objects.find(x=>x.id===selected);if(!o){$('scriptStatus').textContent='Selecciona primero un objeto.';return;}o.script=$('objectScript').value;save();$('scriptStatus').textContent='Script de '+o.name+' guardado en el proyecto.';});
  $('objectScript').addEventListener('input',()=>{const o=project?.scene.objects.find(x=>x.id===selected);if(o)o.script=$('objectScript').value;});
  $('deleteObject').addEventListener('click',()=>{if(!project)return;project.scene.objects=project.scene.objects.filter(o=>o.id!==selected);select(project.scene.objects[0]?.id||null)});
  $('editorSave').addEventListener('click',save);$('editorBack').addEventListener('click',()=>{save();close();document.querySelector('[data-view="projects"]').click()});
  $('editorTest').addEventListener('click',()=>{playing=!playing;$('editorTest').textContent=playing?'■ Detener':'▶ Probar';$('editorPlayOverlay').classList.toggle('hidden',!playing);});
  $('editorFullscreen').addEventListener('click',()=>{const el=$('editorView');if(!document.fullscreenElement)el.requestFullscreen?.().catch(()=>{});else document.exitFullscreen?.();});
  $('editorPlayClose').addEventListener('click',()=>{playing=false;$('editorTest').textContent='▶ Probar';$('editorPlayOverlay').classList.add('hidden')});
  new ResizeObserver(resize).observe(canvas);
  window.DaniaEditor={open,close};
})();