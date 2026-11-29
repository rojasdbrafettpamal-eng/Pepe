(() => {
  const $ = id => document.getElementById(id);
  const prompt = $('gamePrompt'), title = $('gameTitle'), description = $('gameDescription');
  const code = $('gameCode'), preview = $('gamePreview'), status = $('gameStatus');
  const generate = $('generateGame'), run = $('runGame'), save = $('saveGame'), publish = $('publishGame');
  const localList = $('saved3DProjects'), gallery = $('publicGames');
  if (!prompt || !code || !preview) return;
  let activeId = null;

  const readSaved = () => {
    try { const x = JSON.parse(localStorage.getItem('dania-3d-projects') || '[]'); return Array.isArray(x) ? x : []; }
    catch { return []; }
  };
  const writeSaved = items => {
    try { localStorage.setItem('dania-3d-projects', JSON.stringify(items)); return true; }
    catch { status.textContent = 'No hay espacio disponible para guardar este proyecto en el dispositivo.'; return false; }
  };
  const showStatus = message => { status.textContent = message; };
  const runCode = () => {
    const html = code.value.trim();
    if (!html) { showStatus('Primero crea o carga un juego.'); return; }
    preview.srcdoc = html;
    showStatus('Juego ejecutándose en la vista previa.');
  };
  const renderLocal = () => {
    const items = readSaved();
    localList.replaceChildren();
    if (!items.length) { const p = document.createElement('p'); p.className = 'muted small'; p.textContent = 'Todavía no has guardado juegos 3D en este dispositivo.'; localList.append(p); return; }
    items.forEach(item => {
      const row = document.createElement('div'); row.className = 'saved-game';
      const info = document.createElement('div'); const h = document.createElement('b'); h.textContent = item.title;
      const sub = document.createElement('small'); sub.textContent = new Date(item.updated).toLocaleString(); info.append(h, sub);
      const open = document.createElement('button'); open.textContent = 'Abrir'; open.addEventListener('click', () => {
        activeId = item.id; title.value = item.title; description.value = item.description || ''; prompt.value = item.prompt || ''; code.value = item.html; runCode(); showStatus('Proyecto local cargado.');
      });
      row.append(info, open); localList.append(row);
    });
  };
  generate.addEventListener('click', async () => {
    const request = prompt.value.trim();
    if (!request) { showStatus('Describe el juego 3D que quieres crear.'); prompt.focus(); return; }
    generate.disabled = true; showStatus('danIA está construyendo tu juego 3D…');
    try {
      const gameSystem = `Eres el motor de creación de danIA Game Studio. Genera un videojuego 3D COMPLETO en un único documento HTML ejecutable en navegador móvil y escritorio. Usa Three.js desde https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js. Devuelve ÚNICAMENTE el HTML completo, empezando por <!doctype html>, sin Markdown ni explicaciones. Debe incluir escena 3D, cámara, luces, materiales, geometría, bucle de animación, resize, controles táctiles en pantalla y teclado, objetivo claro y HUD. No uses recursos locales ni APIs secretas. Usa primitivas y materiales procedurales si no hay assets. Optimiza para Android, evita cargar archivos enormes y añade mensajes visibles si WebGL no está disponible. El código debe ser seguro: no intentes acceder al documento padre, cookies, almacenamiento externo, red salvo la biblioteca Three.js, ni abrir ventanas. No incluyas contenido violento gráfico ni instrucciones peligrosas. El juego debe iniciar al abrir la página.`;
      let html = await window.DaniaGemini(gameSystem, request, false);
      html = html.replace(/^\`\`\`(?:html)?\\s*/i, '').replace(/\\s*\`\`\`$/, '');
      code.value = html;
      if (!code.value.trim()) throw new Error('La IA no devolvió el juego.');
      if (!title.value.trim()) title.value = request.slice(0, 48);
      runCode(); showStatus('¡Juego creado! Pruébalo, edita el código o guárdalo como proyecto.');
    } catch (error) { showStatus(error.message + ' Comprueba el despliegue y la configuración de Gemini.'); }
    finally { generate.disabled = false; }
  });
  run.addEventListener('click', runCode);
  save.addEventListener('click', () => {
    if (!code.value.trim()) { showStatus('No hay juego que guardar.'); return; }
    const items = readSaved();
    const item = { id: activeId || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())), title: title.value.trim() || 'Mi juego 3D', description: description.value.trim(), prompt: prompt.value.trim(), html: code.value, updated: new Date().toISOString() };
    const index = items.findIndex(x => x.id === item.id);
    if (index >= 0) items[index] = item; else items.unshift(item);
    if (writeSaved(items)) { activeId = item.id; renderLocal(); showStatus('Proyecto guardado en este dispositivo.'); }
  });
  publish.addEventListener('click', async () => {
    if (!code.value.trim()) { showStatus('Primero crea o carga un juego.'); return; }
    publish.disabled = true; showStatus('Publicando en la galería…');
    try {
      const response = await fetch('./api/games', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: title.value.trim() || 'Juego 3D', description: description.value.trim(), html: code.value }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'No se pudo publicar.');
      const share = data.url || (location.origin + location.pathname + '?play=' + data.id);
      $('shareUrl').value = share; $('sharePanel').classList.remove('hidden');
      showStatus('¡Publicado! Copia el enlace para compartirlo.');
      loadGallery();
    } catch (error) { showStatus(error.message + ' La galería requiere configurar Cloudflare D1.'); }
    finally { publish.disabled = false; }
  });
  $('copyShare').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('shareUrl').value); showStatus('Enlace copiado.'); }
    catch { $('shareUrl').select(); showStatus('Selecciona y copia el enlace.'); }
  });

  async function loadGallery() {
    gallery.replaceChildren();
    const loading = document.createElement('p'); loading.className = 'muted small'; loading.textContent = 'Cargando juegos publicados…'; gallery.append(loading);
    try {
      const response = await fetch('./api/games');
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Galería no disponible.');
      gallery.replaceChildren();
      if (!data.games?.length) { const empty = document.createElement('p'); empty.className = 'muted'; empty.textContent = 'Todavía no hay juegos publicados. ¡Puedes ser el primero!'; gallery.append(empty); return; }
      data.games.forEach(game => {
        const card = document.createElement('article'); card.className = 'project-card';
        const h = document.createElement('h3'); h.textContent = game.title;
        const p = document.createElement('p'); p.textContent = game.description || 'Juego creado con danIA';
        const play = document.createElement('button'); play.className = 'primary'; play.textContent = '▶ Jugar'; play.addEventListener('click', () => openPublicGame(game.id));
        const share = document.createElement('button'); share.textContent = 'Compartir'; share.addEventListener('click', () => { const url = location.origin + location.pathname + '?play=' + game.id; $('shareUrl').value = url; $('sharePanel').classList.remove('hidden'); });
        card.append(h, p, play, share); gallery.append(card);
      });
    } catch (error) { gallery.replaceChildren(); const p = document.createElement('p'); p.className = 'muted'; p.textContent = error.message; gallery.append(p); }
  }
  async function openPublicGame(id) {
    showView('play'); $('publicGameTitle').textContent = 'Cargando juego…'; $('publicGameFrame').srcdoc = '<p style="font-family:system-ui;padding:20px">Cargando juego…</p>';
    try {
      const response = await fetch('./api/games?id=' + encodeURIComponent(id));
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudo abrir el juego.');
      $('publicGameTitle').textContent = data.game.title;
      $('publicGameFrame').srcdoc = data.game.html;
    } catch (error) { $('publicGameTitle').textContent = error.message; }
  }
  function showView(name) {
    document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
    $(name + 'View').classList.remove('hidden');
    document.querySelectorAll('.nav').forEach(b => b.classList.toggle('active', b.dataset.view === name));
  }
  $('refreshGallery').addEventListener('click', loadGallery);
  document.querySelectorAll('.nav').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.view === 'gallery') loadGallery();
  }));
  renderLocal(); loadGallery();
  const sharedId = new URLSearchParams(location.search).get('play');
  if (sharedId) openPublicGame(sharedId);
})();
