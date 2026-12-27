import { DurableObject } from 'cloudflare:workers';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export class SyncStore extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS sync_state (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          payload TEXT NOT NULL,
          updated_at INTEGER NOT NULL
        );
      `);
    });
  }

  async getState() {
    const rows = this.ctx.storage.sql
      .exec('SELECT payload FROM sync_state WHERE id = 1')
      .toArray();
    if (!rows.length) return null;
    try {
      return JSON.parse(rows[0].payload);
    } catch {
      return null;
    }
  }

  async saveState(data) {
    const now = typeof data?.updatedAt === 'number' ? data.updatedAt : Date.now();
    const payload = JSON.stringify({ ...data, updatedAt: now });
    this.ctx.storage.sql.exec(
      `INSERT INTO sync_state (id, payload, updated_at)
       VALUES (1, ?, ?)
       ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`,
      payload,
      now
    );
    return { ok: true, updatedAt: now };
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/sync') {
      if (request.method === 'OPTIONS') {
        return new Response(null, { headers: CORS_HEADERS });
      }

      const room = (url.searchParams.get('room') || '').trim().toLowerCase();
      if (!/^[a-z0-9_-]{3,40}$/.test(room)) {
        return Response.json(
          { ok: false, error: 'INVALID_ROOM' },
          { status: 400, headers: CORS_HEADERS }
        );
      }

      try {
        if (env.SYNC_DO) {
          const id = env.SYNC_DO.idFromName(room);
          const stub = env.SYNC_DO.get(id);

          if (request.method === 'GET') {
            const data = await stub.getState();
            return Response.json({ ok: true, data }, { headers: CORS_HEADERS });
          }

          if (request.method === 'POST') {
            const body = await request.json();
            const result = await stub.saveState(body);
            return Response.json(result, { headers: CORS_HEADERS });
          }
        } else if (env.SYNC_KV) {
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
        } else {
          return Response.json(
            { ok: false, error: 'NO_STORAGE' },
            { status: 503, headers: CORS_HEADERS }
          );
        }
      } catch (err) {
        return Response.json(
          { ok: false, error: String(err?.message || err) },
          { status: 500, headers: CORS_HEADERS }
        );
      }

      return Response.json(
        { ok: false, error: 'METHOD_NOT_ALLOWED' },
        { status: 405, headers: CORS_HEADERS }
      );
    }

    return env.ASSETS.fetch(request);
  },
};
