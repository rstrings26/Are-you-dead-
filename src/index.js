import { push, vapid, validEndpoint, b64 } from './push.js';
import { note, LANGS } from './texts.js';
import { nextDue, localDay, liveStreak, validTz, DAY } from './time.js';

const MIN = 60000, GRACE = 30 * MIN, TRIP_GRACE = 10 * MIN;
const LETTERS = 'ABCDEFGHJKMNPQRSTVWXYZ23456789';

class Bad extends Error {
  constructor(code, status = 400) { super(code); this.status = status; }
}
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

const random = n => b64(crypto.getRandomValues(new Uint8Array(n)));
const newCode = () => [...crypto.getRandomValues(new Uint8Array(8))].map(x => LETTERS[x % LETTERS.length]).join('');
const cleanCode = v => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(-8);
const hash = async s => b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const pick = (v, list, fallback) => list.includes(v) ? v : fallback;
const words = (v, max) => {
  const s = typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim() : '';
  if (!s || [...s].length > max) throw new Bad('text');
  return s;
};
const phoneNo = v => {
  const s = String(v || '').replace(/[\s()-]/g, '');
  if (!s) return null;
  if (!/^\+?\d{3,15}$/.test(s)) throw new Bad('phone');
  return s;
};
const ownWords = v => typeof v === 'string' && !v.trim() ? null : words(v, 30);
const checkin = v => {
  if (v === null) return null;
  if (!Number.isInteger(v) || v < 0 || v > 1439) throw new Bad('time');
  return v;
};

/** Everyone linked to this person, with what each of them calls this person. */
const watchers = async (env, id) => (await env.DB.prepare('SELECT u.id, u.lang, l.nick FROM links l JOIN users u ON u.id = l.owner WHERE l.peer = ?').bind(id).all()).results;
async function tellFamily(env, id, key, now, except) {
  for (const w of await watchers(env, id)) {
    if (w.id !== except) await push(env, w.id, note(key, w.lang, { n: w.nick, from: id }), now);
  }
}

/* ---------- the every-minute check ---------- */
// Each step claims its rows as it updates them, so two runs can never alert twice.
// Small batches keep one run inside the free plan's limits; the rest go a minute later.
export async function sweep(env, now = Date.now()) {
  const people = async (stage, where) => (await env.DB.prepare(
    `UPDATE users SET stage = ${stage} WHERE stage < ${stage} AND id IN
      (SELECT id FROM users WHERE stage < ${stage} AND due IS NOT NULL AND ${where} <= ? ORDER BY due LIMIT 5) RETURNING *`).bind(now).all()).results;
  for (const u of await people(3, 'due + grace')) await tellFamily(env, u.id, u.test ? 'test' : 'missed', now);
  for (const u of await people(2, 'due')) await push(env, u.id, note('late', u.lang, { say: u.say }), now);
  for (const u of await people(1, 'due - 3600000')) await push(env, u.id, note('remind', u.lang, { say: u.say }), now);

  const trips = async (stage, before) => (await env.DB.prepare(
    `UPDATE trips SET stage = ${stage} WHERE stage < ${stage} AND owner IN
      (SELECT owner FROM trips WHERE stage < ${stage} AND due <= ? ORDER BY due LIMIT 5) RETURNING owner`).bind(before).all()).results;
  for (const t of await trips(2, now - TRIP_GRACE)) await tellFamily(env, t.owner, 'astray', now);
  for (const t of await trips(1, now)) {
    const u = await env.DB.prepare('SELECT lang FROM users WHERE id = ?').bind(t.owner).first();
    if (u) await push(env, t.owner, note('arrive', u.lang), now);
  }
  await env.DB.prepare('DELETE FROM codes WHERE expires < ?').bind(now).run();
}

/* ---------- what the app shows ---------- */
async function state(env, me, now) {
  const [family, last, unread, trips, subs] = (await env.DB.batch([
    env.DB.prepare('SELECT u.*, l.nick FROM links l JOIN users u ON u.id = l.peer WHERE l.owner = ? ORDER BY l.created').bind(me.id),
    env.DB.prepare('SELECT * FROM messages WHERE id IN (SELECT MAX(id) FROM messages WHERE sender = ?1 OR receiver = ?1 GROUP BY CASE WHEN sender = ?1 THEN receiver ELSE sender END)').bind(me.id),
    env.DB.prepare('SELECT sender, COUNT(*) AS n FROM messages WHERE receiver = ? AND seen = 0 GROUP BY sender').bind(me.id),
    env.DB.prepare('SELECT * FROM trips WHERE owner = ?1 OR owner IN (SELECT peer FROM links WHERE owner = ?1)').bind(me.id),
    env.DB.prepare('SELECT DISTINCT owner FROM subs WHERE owner = ?1 OR owner IN (SELECT peer FROM links WHERE owner = ?1)').bind(me.id)
  ])).map(r => r.results);
  const reachable = new Set(subs.map(s => s.owner));
  const view = u => ({
    id: u.id, name: u.name, phone: u.phone, say: u.say, time: u.checkin, streak: liveStreak(u, now), lastTap: u.last_tap,
    today: u.last_day === localDay(now, u.tz), due: u.due, stage: u.stage, test: !!u.test, push: reachable.has(u.id)
  });
  const trip = id => {
    const t = trips.find(t => t.owner === id);
    if (!t) return null;
    // Location reaches the family only once the person is overdue.
    const shown = (id === me.id || t.stage === 2) && t.lat != null;
    return { due: t.due, stage: t.stage, started: t.started, loc: shown ? { lat: t.lat, lng: t.lng, at: t.loc_at } : null };
  };
  return {
    now,
    me: { ...view(me), lang: me.lang, grace: me.grace, trip: trip(me.id) },
    family: family.map(u => {
      const m = last.find(m => m.sender === u.id || m.receiver === u.id);
      return {
        ...view(u), nick: u.nick, trip: trip(u.id), unread: unread.find(x => x.sender === u.id)?.n || 0,
        last: m ? { kind: m.kind, body: m.body, mine: m.sender === me.id, at: m.created } : null
      };
    })
  };
}

async function newSession(env, owner, now) {
  const token = random(32);
  await env.DB.prepare('INSERT INTO sessions (token, owner, created) VALUES (?, ?, ?)').bind(await hash(token), owner, now).run();
  return token;
}

async function join(env, me, code, nick, now) {
  // Deleting the code first makes it single use, even if two people press at once.
  const inv = await env.DB.prepare("DELETE FROM codes WHERE code = ? AND kind = 'invite' AND expires > ? AND owner <> ? RETURNING *").bind(code, now, me.id).first();
  const owner = inv && await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(inv.owner).first();
  if (!owner) throw new Bad('code', 404);
  const add = env.DB.prepare('INSERT OR REPLACE INTO links (owner, peer, nick, created) VALUES (?, ?, ?, ?)');
  await env.DB.batch([add.bind(owner.id, me.id, inv.nick, now), add.bind(me.id, owner.id, nick || owner.name, now)]);
  return { owner, nick: inv.nick };
}

/* ---------- requests ---------- */
export async function handle(req, env, ctx, now = Date.now()) {
  const url = new URL(req.url), [, , what, id] = url.pathname.split('/'), route = `${req.method} ${what}`;
  const later = p => ctx.waitUntil(p.catch(e => console.error(e)));
  let body = {};
  if (req.method === 'POST') {
    const raw = await req.text();
    if (raw.length > 8000) throw new Bad('size', 413);
    try { body = raw ? JSON.parse(raw) : {}; } catch { throw new Bad('json'); }
    if (!body || typeof body !== 'object') throw new Bad('json');
  }

  /* before signing in */
  if (route === 'GET key') return json({ key: (await vapid(env)).pub });
  if (route === 'GET code') {
    const c = await env.DB.prepare('SELECT c.kind, u.name FROM codes c JOIN users u ON u.id = c.owner WHERE c.code = ? AND c.expires > ?').bind(cleanCode(id), now).first();
    if (!c) throw new Bad('code', 404);
    return json({ kind: c.kind, name: c.name });
  }
  if (route === 'POST login') {
    const c = await env.DB.prepare("DELETE FROM codes WHERE code = ? AND kind = 'login' AND expires > ? RETURNING owner").bind(cleanCode(body.code), now).first();
    if (!c) throw new Bad('code', 404);
    return json({ token: await newSession(env, c.owner, now) });
  }
  if (route === 'POST signup') {
    const u = {
      id: random(12), name: words(body.name, 40), phone: phoneNo(body.phone), lang: pick(body.lang, LANGS, 'roman'),
      tz: body.tz && validTz(body.tz) ? body.tz : 'Asia/Karachi', checkin: checkin(body.time ?? null)
    };
    await env.DB.prepare('INSERT INTO users (id, name, phone, lang, tz, checkin, due, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(u.id, u.name, u.phone, u.lang, u.tz, u.checkin, nextDue(u, now, false), now).run();
    return json({ token: await newSession(env, u.id, now) });
  }

  const token = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  const me = token && await env.DB.prepare('SELECT u.* FROM sessions s JOIN users u ON u.id = s.owner WHERE s.token = ?').bind(await hash(token)).first();
  if (!me) throw new Bad('signin', 401);

  const relative = async () => {
    const p = await env.DB.prepare('SELECT u.*, l.nick FROM links l JOIN users u ON u.id = l.peer WHERE l.owner = ? AND l.peer = ?').bind(me.id, id || '').first();
    if (!p) throw new Bad('person', 404);
    return p;
  };
  const fresh = async () => json(await state(env, await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(me.id).first(), now));

  switch (route) {
    case 'GET state': {
      const s = await state(env, me, now);
      // Someone is due right now: don't wait for the next minute.
      if ([s.me, ...s.family].some(u => u.due && u.stage < 3 && u.due <= now)) later(sweep(env, now));
      return json(s);
    }

    case 'POST tap': {
      const today = localDay(now, me.tz), yesterday = localDay(now - DAY, me.tz);
      const streak = me.last_day === today ? me.streak : me.last_day === yesterday ? me.streak + 1 : 1;
      await env.DB.prepare('UPDATE users SET streak = ?, last_day = ?, last_tap = ?, due = ?, stage = 0, test = 0, grace = ? WHERE id = ?').bind(streak, today, now, nextDue(me, now, true), GRACE, me.id).run();
      if (me.stage === 3) later(tellFamily(env, me.id, 'back', now));
      return fresh();
    }

    case 'POST me': {
      const u = {
        ...me,
        name: body.name === undefined ? me.name : words(body.name, 40),
        phone: body.phone === undefined ? me.phone : phoneNo(body.phone),
        say: body.say === undefined ? me.say : ownWords(body.say),
        lang: pick(body.lang, LANGS, me.lang),
        tz: body.tz && validTz(body.tz) ? body.tz : me.tz,
        checkin: body.time === undefined ? me.checkin : checkin(body.time)
      };
      const moved = u.checkin !== me.checkin || u.tz !== me.tz;
      if (moved) Object.assign(u, { due: nextDue(u, now, me.last_day === localDay(now, u.tz)), stage: 0, test: 0, grace: GRACE });
      await env.DB.prepare('UPDATE users SET name = ?, phone = ?, say = ?, lang = ?, tz = ?, checkin = ?, due = ?, stage = ?, test = ?, grace = ? WHERE id = ?').bind(u.name, u.phone, u.say, u.lang, u.tz, u.checkin, u.due, u.stage, u.test, u.grace, me.id).run();
      return fresh();
    }

    case 'DELETE me':
      await env.DB.batch([
        ...['sessions', 'links', 'codes', 'trips', 'subs'].map(t => env.DB.prepare(`DELETE FROM ${t} WHERE owner = ?`).bind(me.id)),
        env.DB.prepare('DELETE FROM links WHERE peer = ?').bind(me.id),
        env.DB.prepare('DELETE FROM messages WHERE sender = ?1 OR receiver = ?1').bind(me.id),
        env.DB.prepare('DELETE FROM users WHERE id = ?').bind(me.id)
      ]);
      return json({ ok: true });

    case 'POST test':
      if (!(await watchers(env, me.id)).length) throw new Bad('alone');
      await env.DB.prepare('UPDATE users SET due = ?, grace = ?, stage = 1, test = 1 WHERE id = ?').bind(now + MIN, MIN, me.id).run();
      return fresh();

    case 'POST invite':
    case 'POST move': {
      const invite = what === 'invite', code = newCode();
      const { n } = await env.DB.prepare('SELECT COUNT(*) AS n FROM codes WHERE owner = ? AND expires > ?').bind(me.id, now).first();
      if (n >= 20) throw new Bad('slow', 429);
      await env.DB.prepare('INSERT INTO codes (code, kind, owner, nick, expires) VALUES (?, ?, ?, ?, ?)')
        .bind(code, invite ? 'invite' : 'login', me.id, invite ? words(body.nick, 40) : null, now + (invite ? 7 * DAY : 10 * MIN)).run();
      return json({ code, url: invite ? `${url.origin}/?i=${code}` : null });
    }

    case 'POST join': {
      const { owner, nick } = await join(env, me, cleanCode(body.code), body.nick ? words(body.nick, 40) : '', now);
      later(push(env, owner.id, note('joined', owner.lang, { n: nick, from: me.id }), now));
      return fresh();
    }

    case 'DELETE link':
      await relative();
      await env.DB.batch([
        env.DB.prepare('DELETE FROM links WHERE (owner = ?1 AND peer = ?2) OR (owner = ?2 AND peer = ?1)').bind(me.id, id),
        env.DB.prepare('DELETE FROM messages WHERE (sender = ?1 AND receiver = ?2) OR (sender = ?2 AND receiver = ?1)').bind(me.id, id)
      ]);
      return fresh();

    case 'POST fine': { // a relative has spoken to them
      const p = await relative();
      const skipToday = !p.test || p.last_day === localDay(now, p.tz);
      const trip = await env.DB.prepare('DELETE FROM trips WHERE owner = ? AND stage = 2 RETURNING owner').bind(p.id).first();
      const alert = await env.DB.prepare('UPDATE users SET due = ?, stage = 0, test = 0, grace = ? WHERE id = ? AND stage = 3 RETURNING id').bind(nextDue(p, now, skipToday), GRACE, p.id).first();
      if (trip || alert) later(tellFamily(env, p.id, 'fine', now, me.id));
      return fresh();
    }

    case 'GET chat': {
      await relative();
      const after = Math.max(0, parseInt(url.searchParams.get('after')) || 0);
      const { results } = await env.DB.prepare('SELECT * FROM (SELECT * FROM messages WHERE ((sender = ?1 AND receiver = ?2) OR (sender = ?2 AND receiver = ?1)) AND id > ?3 ORDER BY id DESC LIMIT 100) ORDER BY id').bind(me.id, id, after).all();
      if (results.some(m => m.receiver === me.id && !m.seen)) await env.DB.prepare('UPDATE messages SET seen = 1 WHERE sender = ? AND receiver = ? AND seen = 0').bind(id, me.id).run();
      return json(results.map(m => ({ id: m.id, kind: m.kind, body: m.body, mine: m.sender === me.id, at: m.created })));
    }

    case 'POST chat': {
      const p = await relative(), kind = pick(body.kind, ['text', 'ask', 'yaad'], 'text');
      const text = kind === 'yaad' ? '' : words(body.body, 1000);
      const { n } = await env.DB.prepare('SELECT COUNT(*) AS n FROM messages WHERE sender = ? AND receiver = ? AND created > ?').bind(me.id, p.id, now - MIN).first();
      if (n >= 30) throw new Bad('slow', 429);
      const m = await env.DB.prepare('INSERT INTO messages (sender, receiver, kind, body, created) VALUES (?, ?, ?, ?, ?) RETURNING id').bind(me.id, p.id, kind, text, now).first();
      later(watchers(env, me.id).then(all => {
        const w = all.find(w => w.id === p.id);
        return w && push(env, p.id, note(kind, w.lang, { n: w.nick, b: text, from: me.id }), now);
      }));
      return json({ id: m.id, kind, body: text, mine: true, at: now });
    }

    case 'POST trip':
      if (!Number.isFinite(body.due) || body.due < now + MIN || body.due > now + DAY) throw new Bad('time');
      await env.DB.prepare('INSERT OR REPLACE INTO trips (owner, due, stage, started) VALUES (?, ?, 0, ?)').bind(me.id, Math.round(body.due), now).run();
      return fresh();

    case 'POST place': {
      const { lat, lng } = body;
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) throw new Bad('place');
      await env.DB.prepare('UPDATE trips SET lat = ?, lng = ?, loc_at = ? WHERE owner = ?').bind(lat, lng, now, me.id).run();
      return json({ ok: true });
    }

    case 'DELETE trip': { // reached home; the location is deleted with the trip
      const t = await env.DB.prepare('DELETE FROM trips WHERE owner = ? RETURNING owner').bind(me.id).first();
      if (t) later(tellFamily(env, me.id, 'home', now));
      return fresh();
    }

    case 'POST push': {
      const { endpoint, keys } = body.sub || {};
      if (!validEndpoint(endpoint) || !/^[\w-]{87}$/.test(keys?.p256dh) || !/^[\w-]{22}$/.test(keys?.auth)) throw new Bad('push');
      await env.DB.prepare('INSERT OR REPLACE INTO subs (endpoint, owner, p256dh, auth) VALUES (?, ?, ?, ?)').bind(endpoint, me.id, keys.p256dh, keys.auth).run();
      return json({ ok: true });
    }
  }
  throw new Bad('unknown', 404);
}

export default {
  async fetch(req, env, ctx) {
    if (!new URL(req.url).pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    try {
      return await handle(req, env, ctx);
    } catch (e) {
      if (e instanceof Bad) return json({ error: e.message }, e.status);
      console.error(e.stack || e);
      return json({ error: 'server' }, 500);
    }
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(sweep(env));
  }
};
