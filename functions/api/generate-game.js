const SYSTEM_PROMPT = `Eres el motor de creación de danIA Game Studio. Genera un videojuego 3D COMPLETO en un único documento HTML ejecutable en navegador móvil y escritorio. Usa Three.js desde https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js (o importmap si lo necesitas, pero prioriza compatibilidad). Devuelve ÚNICAMENTE el HTML completo, empezando por <!doctype html>, sin Markdown ni explicaciones. Debe incluir escena 3D, cámara, luces, materiales, geometría, bucle de animación, resize, controles táctiles en pantalla y teclado, objetivo claro y HUD. No uses recursos locales ni APIs secretas. Usa primitivas y materiales procedurales si no hay assets. Optimiza para Android, evita cargar archivos enormes y añade mensajes visibles si WebGL no está disponible. El código debe ser seguro: no intentes acceder al documento padre, cookies, almacenamiento externo, red salvo la biblioteca Three.js, ni abrir ventanas. No incluyas contenido violento gráfico ni instrucciones peligrosas. El juego debe iniciar al abrir la página.`;

export async function onRequestPost({ request, env }) {
  try {
    if (!env.GEMINI_API_KEY) return Response.json({ error: 'Falta configurar GEMINI_API_KEY en Cloudflare Pages.' }, { status: 503 });
    const body = await request.json();
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    if (!prompt || prompt.length > 5000) return Response.json({ error: 'La descripción debe tener entre 1 y 5000 caracteres.' }, { status: 400 });
    const model = env.GEMINI_MODEL || 'gemini-2.5-flash';
    const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
    const result = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.35, maxOutputTokens: 16000 }
      })
    });
    const data = await result.json();
    if (!result.ok) return Response.json({ error: data.error?.message || 'Gemini no pudo crear el juego.' }, { status: result.status });
    let html = data.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('').trim() || '';
    html = html.replace(/^```(?:html)?\\s*/i, '');
    html = html.replace(/\s*```$/, '');
    if (!/^<!doctype html/i.test(html) && !/^<html/i.test(html)) return Response.json({ error: 'La IA no devolvió un documento HTML válido. Inténtalo con más detalles.' }, { status: 502 });
    return Response.json({ html });
  } catch (error) {
    return Response.json({ error: 'Error creando el juego: ' + (error?.message || 'desconocido') }, { status: 500 });
  }
}
