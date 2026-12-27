const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/sync') {
      if (request.method === 'OPTIONS') {
        return new Response(null, { headers: CORS_HEADERS });
      }

      if (!env.SYNC_KV) {
        return Response.json(
          { ok: false, error: 'NO_KV' },
          { status: 503, headers: CORS_HEADERS }
        );
      }

      const room = (url.searchParams.get('room') || '').trim().toLowerCase();
      if (!/^[a-z0-9_-]{3,40}$/.test(room)) {
        return Response.json(
          { ok: false, error: 'INVALID_ROOM' },
          { status: 400, headers: CORS_HEADERS }
        );
      }

      const key = `pepe_quest_room_${room}`;

      if (request.method === 'GET') {
        const raw = await env.SYNC_KV.get(key);
        return Response.json(
          { ok: true, data: raw ? JSON.parse(raw) : null },
          { headers: CORS_HEADERS }
        );
      }

      if (request.method === 'POST') {
        const body = await request.json();
        await env.SYNC_KV.put(key, JSON.stringify(body));
        return Response.json({ ok: true }, { headers: CORS_HEADERS });
      }

      return Response.json(
        { ok: false, error: 'METHOD_NOT_ALLOWED' },
        { status: 405, headers: CORS_HEADERS }
      );
    }

    return env.ASSETS.fetch(request);
  },
};
