const SYSTEM = `Eres danIA, un asistente amable y experto en desarrollo de videojuegos 2D y 3D para danIA Game Studio. Habla en español claro. Ayuda a planificar, explicar y mejorar juegos. Si el usuario pide explícitamente crear un juego o una función jugable, genera también un documento HTML completo, autocontenido y ejecutable en un navegador móvil; usa Canvas 2D para juegos 2D o Three.js por CDN para juegos 3D. Incluye controles táctiles grandes, controles de teclado, objetivo, interfaz visible y adaptación a pantallas pequeñas. Evita contenido gráfico violento y código que intente leer cookies, claves o datos del sitio padre. Devuelve exclusivamente un objeto JSON válido con las propiedades "reply" (respuesta breve en español) y "html" (HTML completo cuando pidió crear/modificar un juego; cadena vacía para conversación normal). No uses Markdown fuera del JSON.`;

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const userKey = typeof body.apiKey === 'string' ? body.apiKey.trim() : '';
    const apiKey = userKey || env.GEMINI_API_KEY;
    if (!apiKey || apiKey.length > 512) return Response.json({ error: 'Configura una clave API válida de Gemini en Ajustes.' }, { status: 400 });
    if (!message || message.length > 8000) return Response.json({ error: 'Escribe un mensaje de hasta 8000 caracteres.' }, { status: 400 });
    const primaryModel = env.GEMINI_MODEL || 'gemini-3.8-flash';
    const models = [...new Set([primaryModel, 'gemini-3.5-flash-lite'])];
    let result;
    let data = {};
    for (const model of models) {
      for (let attempt = 0; attempt < 2; attempt++) {
        result = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM }] },
            contents: [{ role: 'user', parts: [{ text: message }] }],
            generationConfig: { temperature: 0.45, maxOutputTokens: 16000, responseMimeType: 'application/json' }
          })
        });
        data = await result.json().catch(() => ({}));
        if (result.ok || result.status !== 503) break;
        if (attempt === 0) await new Promise(resolve => setTimeout(resolve, 1800));
      }
      if (result.ok || result.status !== 503) break;
    }
    if (!result.ok) {
      const detail = data.error?.message || 'Gemini no pudo responder.';
      if (result.status === 503) {
        return Response.json({ error: 'Gemini está saturado en sus modelos disponibles (503). Se probaron reintentos y un modelo alternativo. Inténtalo más tarde.' }, { status: 503 });
      }
      return Response.json({ error: detail }, { status: result.status });
    }
    const raw = data.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('').trim() || '';
    let parsed;
    try { parsed = JSON.parse(raw); } catch { return Response.json({ error: 'La respuesta de la IA no llegó en el formato esperado. Inténtalo otra vez.' }, { status: 502 }); }
    const reply = typeof parsed.reply === 'string' ? parsed.reply.slice(0, 12000) : '¡Vamos a trabajar en tu juego!';
    const html = typeof parsed.html === 'string' && (/^<!doctype html/i.test(parsed.html.trim()) || /^<html/i.test(parsed.html.trim())) ? parsed.html : '';
    if (html.length > 900000) return Response.json({ error: 'El juego generado es demasiado grande. Pide una versión más sencilla.' }, { status: 502 });
    return Response.json({ reply, html });
  } catch (error) {
    return Response.json({ error: 'No se pudo procesar el mensaje: ' + (error?.message || 'error desconocido') }, { status: 500 });
  }
}