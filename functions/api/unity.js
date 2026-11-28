const SYSTEM_PROMPT = `Eres un asistente experto en Unity 3D y C#. Tu tarea es generar UN SOLO archivo C# válido para Unity Editor que construya la escena o sistema solicitado. Devuelve únicamente código C#, sin Markdown ni explicaciones. Para crear escenas y objetos desde el editor, usa APIs de UnityEditor y coloca la clase dentro de #if UNITY_EDITOR. Si la petición es para una escena, crea un menú accesible desde Tools/danIA/Crear escena para que el usuario pueda ejecutarlo manualmente. No borres escenas, archivos ni assets existentes. No uses operaciones destructivas. Añade comentarios claros, valida referencias y usa primitivas/materiales básicos cuando no se proporcionen modelos. Evita paquetes externos. El código debe ser razonablemente compatible con versiones modernas de Unity.`;

export async function onRequestPost({ request, env }) {
  try {
    if (!env.GEMINI_API_KEY) {
      return Response.json({ error: 'El servidor todavía no tiene configurada la variable secreta GEMINI_API_KEY.' }, { status: 503 });
    }
    const body = await request.json();
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    if (!prompt || prompt.length > 5000) {
      return Response.json({ error: 'La descripción debe tener entre 1 y 5000 caracteres.' }, { status: 400 });
    }
    const model = env.GEMINI_MODEL || 'gemini-2.5-flash';
    const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
    const result = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.25, maxOutputTokens: 8192 }
      })
    });
    const data = await result.json();
    if (!result.ok) {
      return Response.json({ error: data.error?.message || 'Gemini no pudo generar el script.' }, { status: result.status });
    }
    const code = data.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('').trim();
    if (!code) return Response.json({ error: 'Gemini no devolvió código. Inténtalo de nuevo.' }, { status: 502 });
    return Response.json({ code });
  } catch (error) {
    return Response.json({ error: 'Error procesando la solicitud: ' + (error?.message || 'desconocido') }, { status: 500 });
  }
}