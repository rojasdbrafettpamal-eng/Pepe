const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({ error: 'La galería todavía no está conectada. Falta configurar la base de datos D1 llamada DB.' }, 503);
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    if (id) {
      const game = await env.DB.prepare('SELECT id, title, description, html, created_at FROM games WHERE id = ?').bind(id).first();
      return game ? json({ game }) : json({ error: 'No encontramos ese juego.' }, 404);
    }
    const { results } = await env.DB.prepare('SELECT id, title, description, created_at FROM games ORDER BY created_at DESC LIMIT 60').all();
    return json({ games: results || [] });
  } catch {
    return json({ error: 'No se pudo consultar la galería.' }, 500);
  }
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: 'La galería todavía no está conectada. Configura una base de datos Cloudflare D1 con el binding DB.' }, 503);
  try {
    const body = await request.json();
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 60) : '';
    const description = typeof body.description === 'string' ? body.description.trim().slice(0, 240) : '';
    const html = typeof body.html === 'string' ? body.html : '';
    if (!title || !/^<!doctype html/i.test(html) && !/^<html/i.test(html) || html.length > 900000) {
      return json({ error: 'El proyecto necesita un título y un juego HTML válido de menos de 900 KB.' }, 400);
    }
    const id = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
    await env.DB.prepare('INSERT INTO games (id, title, description, html, created_at) VALUES (?, ?, ?, ?, ?)').bind(id, title, description, html, new Date().toISOString()).run();
    return json({ id, url: new URL('/?play=' + id, request.url).toString() }, 201);
  } catch {
    return json({ error: 'No se pudo publicar el proyecto. Comprueba la base de datos.' }, 500);
  }
}
