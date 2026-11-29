const DEFAULT_SYSTEM = `Eres danIA, asistente y programadora de videojuegos 2D y 3D. Habla en español claro. Devuelve exclusivamente JSON válido con las propiedades "reply" y "html".`;
const ALLOWED_ORIGINS = new Set([
  'https://rojasdbrafettpamal-eng.github.io',
  'https://pepe-9hu.pages.dev'
]);
function corsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  const headers = new Headers({
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  });
  if (ALLOWED_ORIGINS.has(origin)) headers.set('Access-Control-Allow-Origin', origin);
  return headers;
}
const json = (data, status = 200, request) => {
  const headers = corsHeaders(request);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  return new Response(JSON.stringify(data), { status, headers });
};
export async function onRequestOptions({ request }) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}
const timeout = () => AbortSignal.timeout ? AbortSignal.timeout(45000) : undefined;

async function gemini(key, systemInstruction, message) {
  let lastError = 'Gemini no pudo responder.';
  for (const model of ['gemini-3.8-flash', 'gemini-3.5-flash-lite']) {
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: 'user', parts: [{ text: message }] }],
        generationConfig: { temperature: 0.45, maxOutputTokens: 12000, responseMimeType: 'application/json' }
      }),
      signal: timeout()
    });
    const data = await response.json().catch(() => ({}));
    if (response.ok) {
      const text = data.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('').trim();
      if (text) return text;
      throw new Error('Gemini devolvió una respuesta vacía.');
    }
    lastError = 'Gemini HTTP ' + response.status + ': ' + (data.error?.message || 'solicitud rechazada');
    if (![429, 500, 502, 503, 504].includes(response.status)) break;
  }
  throw new Error(lastError);
}

async function grok(key, systemInstruction, message) {
  const response = await fetch('https://api.x.ai/v1/responses', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
    body: JSON.stringify({
      model: 'grok-4.7',
      input: [
        { role: 'system', content: systemInstruction },
        { role: 'user', content: message }
      ],
      max_output_tokens: 12000,
      temperature: 0.45,
      store: false
    }),
    signal: timeout()
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error('Grok HTTP ' + response.status + ': ' + (data.error?.message || data.message || 'solicitud rechazada'));
  const text = (data.output || []).flatMap(item => item.content || [])
    .filter(part => part.type === 'output_text' && typeof part.text === 'string')
    .map(part => part.text).join('').trim();
  if (!text) throw new Error('Grok devolvió una respuesta vacía.');
  return text;
}

async function compatible(provider, endpoint, key, model, systemInstruction, message) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
    body: JSON.stringify({
      model,
      messages: [{ role: 'system', content: systemInstruction }, { role: 'user', content: message }],
      temperature: 0.45,
      max_tokens: 12000,
      response_format: { type: 'json_object' }
    }),
    signal: timeout()
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(provider + ' HTTP ' + response.status + ': ' + (data.error?.message || data.message || 'solicitud rechazada'));
  const text = data.choices?.[0]?.message?.content;
  if (typeof text !== 'string' || !text.trim()) throw new Error(provider + ' devolvió una respuesta vacía.');
  return text.trim();
}

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const keys = body.keys && typeof body.keys === 'object' ? body.keys : {};
    const systemInstruction = typeof body.systemInstruction === 'string' && body.systemInstruction.trim()
      ? body.systemInstruction.trim().slice(0, 14000)
      : DEFAULT_SYSTEM;
    if (!message || message.length > 30000) return json({ error: 'El contexto o mensaje es demasiado largo.' }, 400, request);

    const providers = [
      { id: 'gemini', name: 'Gemini', key: keys.gemini || env.GEMINI_API_KEY, run: key => gemini(key, systemInstruction, message) },
      { id: 'grok', name: 'Grok', key: keys.grok || env.XAI_API_KEY, run: key => grok(key, systemInstruction, message) },
      { id: 'openrouter', name: 'OpenRouter', key: keys.openrouter || env.OPENROUTER_API_KEY, run: key => compatible('OpenRouter', 'https://openrouter.ai/api/v1/chat/completions', key, 'openrouter/free', systemInstruction, message) }
    ].filter(provider => typeof provider.key === 'string' && provider.key.trim());

    if (!providers.length) return json({ error: 'Configura al menos una clave API en Ajustes o en las variables seguras del servidor.' }, 400, request);

    const failures = [];
    for (const provider of providers) {
      try {
        const raw = await provider.run(provider.key.trim());
        let parsed;
        try { parsed = JSON.parse(raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')); }
        catch { throw new Error(provider.name + ' respondió, pero el formato JSON no era válido.'); }
        const reply = typeof parsed.reply === 'string' ? parsed.reply.slice(0, 12000) : '¡Vamos a trabajar en tu juego!';
        const html = typeof parsed.html === 'string' && (/^<!doctype html/i.test(parsed.html.trim()) || /^<html/i.test(parsed.html.trim())) ? parsed.html : '';
        if (html.length > 900000) throw new Error('El juego generado es demasiado grande.');
        return json({ reply, html, provider: provider.name }, 200, request);
      } catch (error) {
        failures.push(error?.message || provider.name + ' no disponible');
      }
    }
    return json({ error: 'Ningún proveedor pudo responder. ' + failures.join(' | ') }, 503, request);
  } catch (error) {
    return json({ error: 'No se pudo procesar la solicitud: ' + (error?.message || 'error desconocido') }, 500, request);
  }
}
