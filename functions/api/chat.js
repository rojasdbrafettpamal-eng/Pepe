const DEFAULT_SYSTEM = `Eres danIA, un asistente amable y experto en desarrollo de videojuegos 2D y 3D para danIA Game Studio. Habla en español claro. Ayuda a planificar, explicar y mejorar juegos. Devuelve exclusivamente JSON válido con "reply" y "html".`;

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const userKey = typeof body.apiKey === 'string' ? body.apiKey.trim() : '';
    const apiKey = userKey || env.GEMINI_API_KEY;
    const systemInstruction = typeof body.systemInstruction === 'string' && body.systemInstruction.trim()
      ? body.systemInstruction.trim().slice(0, 14000)
      : DEFAULT_SYSTEM;

    if (!apiKey || apiKey.length > 512) return Response.json({ error: 'Configura una clave API válida de Gemini en Ajustes.' }, { status: 400 });
    if (!message || message.length > 14000) return Response.json({ error: 'El mensaje o contexto es demasiado largo.' }, { status: 400 });

    const primaryModel = env.GEMINI_MODEL || 'gemini-3.8-flash';
    const models = [...new Set([primaryModel, 'gemini-3.5-flash-lite'])];
    let lastStatus = 503;
    let lastMessage = 'Gemini no pudo responder.';
    let data = {};

    for (const model of models) {
      for (let attempt = 0; attempt < 2; attempt++) {
        let result;
        try {
          result = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemInstruction }] },
              contents: [{ role: 'user', parts: [{ text: message }] }],
              generationConfig: { temperature: 0.45, maxOutputTokens: 12000, responseMimeType: 'application/json' }
            }),
            signal: AbortSignal.timeout(45000)
          });
        } catch (error) {
          if (error?.name === 'TimeoutError') {
            lastStatus = 504;
            lastMessage = 'Gemini tardó demasiado en responder (45 segundos).';
            break;
          }
          throw error;
        }

        data = await result.json().catch(() => ({}));
        if (result.ok) {
          const raw = data.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('').trim() || '';
          let parsed;
          try { parsed = JSON.parse(raw); }
          catch { return Response.json({ error: 'La IA respondió, pero el formato no era válido. Inténtalo otra vez.' }, { status: 502 }); }

          const reply = typeof parsed.reply === 'string' ? parsed.reply.slice(0, 12000) : '¡Vamos a trabajar en tu juego!';
          const html = typeof parsed.html === 'string' && (/^<!doctype html/i.test(parsed.html.trim()) || /^<html/i.test(parsed.html.trim())) ? parsed.html : '';
          if (html.length > 900000) return Response.json({ error: 'El juego generado es demasiado grande. Pide una versión más sencilla.' }, { status: 502 });
          return Response.json({ reply, html });
        }

        lastStatus = result.status;
        lastMessage = data.error?.message || 'Gemini no pudo responder.';
        const retryable = [429, 500, 502, 503, 504].includes(result.status);
        if (!retryable) return Response.json({ error: lastMessage }, { status: result.status });
        if (attempt === 0) await new Promise(resolve => setTimeout(resolve, 1200));
      }
    }

    const friendly = lastStatus === 429
      ? 'Gemini alcanzó temporalmente su límite de solicitudes. Espera un poco y vuelve a intentarlo.'
      : lastStatus === 503
        ? 'Gemini está temporalmente saturado. Se probaron dos modelos y reintentos; inténtalo de nuevo en un momento.'
        : lastStatus === 504
          ? lastMessage
          : 'Gemini no pudo responder. Código HTTP: ' + lastStatus + '. ' + lastMessage;
    return Response.json({ error: friendly }, { status: lastStatus });
  } catch (error) {
    return Response.json({ error: 'No se pudo procesar el mensaje: ' + (error?.message || 'error desconocido') }, { status: 500 });
  }
}