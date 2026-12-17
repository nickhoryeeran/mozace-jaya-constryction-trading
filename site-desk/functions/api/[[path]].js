// Site daily desk API (Cloudflare Pages Function)
// Bindings: DB (D1), FILES (R2). Secret: SETUP_KEY (used once, to create the first supervisor).
//
// Roles
//   sup  : supervisor, can do everything, manages people
//   boss : reads everything, writes nothing
//   crew : a subcon; reads everything, uploads photos, reports own manpower,
//          requests hardware for own crew, marks own defects fixed

const KINDS = ['setup', 'task', 'defect', 'delay', 'order', 'drawing', 'photo', 'day', 'men', 'work'];
const MAX_FILE = 25 * 1024 * 1024;

const J = (d, s = 200, h = {}) =>
  new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...h } });
const rid = () => crypto.randomUUID().replace(/-/g, '');
const newToken = () => rid() + rid();
const cookie = t => `sd=${t}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax`;
const same = (a, b, keys) => keys.every(k => JSON.stringify(a?.[k]) === JSON.stringify(b?.[k]));

async function who(req, env) {
  const m = (req.headers.get('cookie') || '').match(/(?:^|;\s*)sd=([a-f0-9]{64})/);
  if (!m) return null;
  return env.DB.prepare('SELECT id, name, role, crew FROM people WHERE token = ?').bind(m[1]).first();
}

// May this person write this record?
function may(u, op, id, kind, data, old) {
  if (u.role === 'sup') return true;
  if (u.role !== 'crew') return false;
  switch (kind) {
    case 'photo':
      return op === 'create' && data.w === u.crew;
    case 'order':
      return op === 'create' && data.f === u.crew && data.st === 'Requested';
    case 'work':
      return op === 'create' && data.w === u.crew;
    case 'men':
      return data.w === u.crew && id.endsWith(':' + u.crew);
    case 'defect':
      // a subcon may only move their own defect between Open and Fixed, and add an "after" photo
      return op === 'update' && old.w === u.crew &&
        same(old, data, ['loc', 'desc', 'w', 'due', 'ph']) && ['Open', 'Fixed'].includes(data.st);
    default:
      return false;
  }
}

export async function onRequest({ request: req, env, params }) {
  try {
    const [a, b, ...rest] = params.path || [];
    const m = req.method;
    const url = new URL(req.url);
    const count = async () => (await env.DB.prepare('SELECT COUNT(*) AS n FROM people').first()).n;

    // ---- signing in -------------------------------------------------------
    if (a === 'bootstrap' && m === 'POST') {
      const { key, name } = await req.json();
      if (!env.SETUP_KEY || key !== env.SETUP_KEY) return J({ error: 'Wrong setup key' }, 403);
      if (await count()) return J({ error: 'Already set up. Sign in with your link.' }, 409);
      const t = newToken();
      await env.DB.prepare('INSERT INTO people (id, name, role, crew, token, created) VALUES (?, ?, ?, ?, ?, ?)')
        .bind(rid(), String(name || 'Supervisor').slice(0, 60), 'sup', null, t, Date.now()).run();
      return J({ ok: 1, token: t }, 200, { 'set-cookie': cookie(t) });
    }
    if (a === 'login' && m === 'POST') {
      const { token } = await req.json();
      const t = String(token || '');
      const u = /^[a-f0-9]{64}$/.test(t) && await env.DB.prepare('SELECT id FROM people WHERE token = ?').bind(t).first();
      if (!u) return J({ error: 'This link no longer works. Ask your supervisor for a new one.' }, 401);
      return J({ ok: 1 }, 200, { 'set-cookie': cookie(t) });
    }
    if (a === 'logout' && m === 'POST') {
      return J({ ok: 1 }, 200, { 'set-cookie': 'sd=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax' });
    }

    const u = await who(req, env);
    if (a === 'me') return u ? J(u) : J({ needsSetup: !(await count()) }, 401);
    if (!u) return J({ error: 'Not signed in' }, 401);

    // ---- records ----------------------------------------------------------
    if (a === 'sync' && m === 'GET') {
      const since = Number(url.searchParams.get('since')) || 0;
      const { results } = await env.DB.prepare(
        'SELECT id, kind, data, updated, del FROM rec WHERE updated > ? ORDER BY updated LIMIT 2000'
      ).bind(since).all();
      return J({ rows: results.map(r => ({ ...r, data: JSON.parse(r.data) })), more: results.length === 2000 });
    }

    if (a === 'rec' && b && m === 'PUT') {
      if (!/^[A-Za-z0-9:_-]{1,80}$/.test(b)) return J({ error: 'Bad id' }, 400);
      const { kind, data } = await req.json();
      if (!KINDS.includes(kind) || !data || typeof data !== 'object' || Array.isArray(data)) return J({ error: 'Bad record' }, 400);
      const s = JSON.stringify(data);
      if (s.length > 100000) return J({ error: 'Record too big' }, 413);
      const old = await env.DB.prepare('SELECT kind, data, del FROM rec WHERE id = ?').bind(b).first();
      if (old && old.kind !== kind) return J({ error: 'Id already used' }, 409);
      const live = old && !old.del;
      if (!may(u, live ? 'update' : 'create', b, kind, data, live ? JSON.parse(old.data) : null))
        return J({ error: 'Your role cannot change this' }, 403);
      const now = Date.now();
      await env.DB.prepare(
        `INSERT INTO rec (id, kind, data, by, updated, del) VALUES (?, ?, ?, ?, ?, 0)
         ON CONFLICT(id) DO UPDATE SET data = excluded.data, by = excluded.by, updated = excluded.updated, del = 0`
      ).bind(b, kind, s, u.id, now).run();
      return J({ updated: now });
    }

    if (a === 'rec' && b && m === 'DELETE') {
      if (u.role !== 'sup') return J({ error: 'Only the supervisor can delete' }, 403);
      const old = await env.DB.prepare('SELECT data FROM rec WHERE id = ?').bind(b).first();
      if (old) {
        const d = JSON.parse(old.data);
        for (const k of [d.key, d.ph, d.fx, d.file]) if (typeof k === 'string' && k) await env.FILES.delete(k);
      }
      const now = Date.now();
      await env.DB.prepare(`UPDATE rec SET del = 1, data = '{}', updated = ? WHERE id = ?`).bind(now, b).run();
      return J({ updated: now });
    }

    // ---- files (R2) -------------------------------------------------------
    if (a === 'upload' && m === 'POST') {
      const ct = (req.headers.get('content-type') || '').split(';')[0].trim();
      const isImg = /^image\/(jpeg|png|webp|gif)$/.test(ct);
      const isPdf = ct === 'application/pdf';
      if (u.role === 'boss') return J({ error: 'Your role cannot upload' }, 403);
      if (!(isImg || (isPdf && u.role === 'sup'))) return J({ error: 'Only photos (and PDF drawings for the supervisor)' }, 415);
      const len = Number(req.headers.get('content-length') || 0);
      if (len > MAX_FILE) return J({ error: 'File over 25 MB' }, 413);
      const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'application/pdf': 'pdf' }[ct];
      const day = new Date().toISOString().slice(0, 10);
      const key = `${isPdf ? 'd' : 'p'}/${day}/${rid()}.${ext}`;
      await env.FILES.put(key, req.body, { httpMetadata: { contentType: ct } });
      return J({ key });
    }

    if (a === 'f' && m === 'GET') {
      const key = [b, ...rest].join('/');
      if (!/^[pd]\/[0-9-]{10}\/[a-f0-9]{32}\.(jpg|png|webp|gif|pdf)$/.test(key)) return J({ error: 'Not found' }, 404);
      const obj = await env.FILES.get(key);
      if (!obj) return J({ error: 'Not found' }, 404);
      return new Response(obj.body, {
        headers: {
          'content-type': obj.httpMetadata?.contentType || 'application/octet-stream',
          'cache-control': 'private, max-age=604800, immutable',
          'x-content-type-options': 'nosniff',
        },
      });
    }

    // ---- people (supervisor only) ----------------------------------------
    if (a === 'people') {
      if (u.role !== 'sup') return J({ error: 'Supervisor only' }, 403);
      if (!b && m === 'GET') {
        const { results } = await env.DB.prepare('SELECT id, name, role, crew, token FROM people ORDER BY created').all();
        return J({ people: results });
      }
      if (!b && m === 'POST') {
        const { name, role, crew } = await req.json();
        if (!['sup', 'boss', 'crew'].includes(role) || !String(name || '').trim()) return J({ error: 'Name and role needed' }, 400);
        if (role === 'crew' && !crew) return J({ error: 'Pick which subcon' }, 400);
        const t = newToken();
        await env.DB.prepare('INSERT INTO people (id, name, role, crew, token, created) VALUES (?, ?, ?, ?, ?, ?)')
          .bind(rid(), String(name).trim().slice(0, 60), role, role === 'crew' ? String(crew) : null, t, Date.now()).run();
        return J({ ok: 1 });
      }
      if (b && rest[0] === 'reset' && m === 'POST') {
        await env.DB.prepare('UPDATE people SET token = ? WHERE id = ?').bind(newToken(), b).run();
        return J({ ok: 1 });
      }
      if (b && m === 'DELETE') {
        if (b === u.id) return J({ error: 'You cannot remove yourself' }, 400);
        await env.DB.prepare('DELETE FROM people WHERE id = ?').bind(b).run();
        return J({ ok: 1 });
      }
    }

    return J({ error: 'Not found' }, 404);
  } catch (e) {
    return J({ error: 'Server error: ' + (e && e.message || e) }, 500);
  }
}
