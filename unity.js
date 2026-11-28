(() => {
  const prompt = document.getElementById('unityPrompt');
  const output = document.getElementById('unityCode');
  const status = document.getElementById('unityStatus');
  const generate = document.getElementById('generateUnity');
  const download = document.getElementById('downloadUnity');
  if (!prompt || !output || !status || !generate || !download) return;

  generate.addEventListener('click', async () => {
    const request = prompt.value.trim();
    if (!request) { status.textContent = 'Escribe primero qué quieres crear.'; prompt.focus(); return; }
    generate.disabled = true;
    status.textContent = 'Generando el script C#…';
    try {
      const response = await fetch('./api/unity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: request })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'No se pudo generar el script.');
      const code = String(data.code || '').trim();
      if (!code) throw new Error('La IA no devolvió código. Inténtalo con una descripción más concreta.');
      output.value = code.replace(/^\x60{3}(?:csharp|cs)?\s*/i, '').replace(/\s*\x60{3}$/,'');
      download.disabled = false;
      status.textContent = 'Script generado. Descárgalo y colócalo en Assets/Editor de tu proyecto Unity.';
    } catch (error) {
      status.textContent = error.message + ' Comprueba que el sitio esté desplegado con la función de servidor y GEMINI_API_KEY configurada.';
    } finally {
      generate.disabled = false;
    }
  });

  download.addEventListener('click', () => {
    if (!output.value.trim()) return;
    const blob = new Blob([output.value], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'DaniaGeneratedScene.cs';
    anchor.click();
    URL.revokeObjectURL(url);
  });
})();