// Runs the real server code against an in-memory database, with a clock we control.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import * as ece from 'http_ece';
import { handle, sweep } from '../src/index.js';
import { nextDue } from '../src/time.js';
import { validEndpoint } from '../src/push.js';

const MIN = 60000, HOUR = 60 * MIN;
const at = s => Date.parse(s + '+05:00'); // Karachi time
let env, now, pushes, phones, waiting, pushStatus;

function d1(db) {
  const wrap = (sql, args = []) => ({
    bind: (...a) => { // ?1, ?2 become plain ? in order
      const args = [];
      const plain = /\?\d/.test(sql) ? sql.replace(/\?(\d)/g, (_, i) => { args.push(a[i - 1]); return '?'; }) : (args.push(...a), sql);
      return wrap(plain, args);
    },
    all: async () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })) }),
    first: async () => { const r = db.prepare(sql).all(...args)[0]; return r ? { ...r } : null; },
    run: async () => { db.prepare(sql).run(...args); return {}; }
  });
  return { prepare: sql => wrap(sql), batch: async list => { const out = []; for (const s of list) out.push(await s.all()); return out; } };
}

beforeEach(() => {
  const db = new DatabaseSync(':memory:');
  for (const f of ['0001_init', '0002_own_message']) db.exec(readFileSync(new URL(`../migrations/${f}.sql`, import.meta.url), 'utf8'));
  env = { DB: d1(db) };
  now = at('2026-12-18T14:00');
  pushes = []; phones = new Map(); waiting = []; pushStatus = 201;
  globalThis.fetch = async (url, o) => {
    const { owner, ecdh, auth } = phones.get(url);
    const msg = JSON.parse(ece.decrypt(Buffer.from(o.body), { version: 'aes128gcm', privateKey: ecdh, authSecret: auth }));
    pushes.push({ to: owner, headers: o.headers, ...msg });
    return new Response(null, { status: pushStatus });
  };
});

async function call(token, method, path, body) {
  const req = new Request('https://zinda.test/api/' + path, { method, headers: token ? { authorization: 'Bearer ' + token } : {}, body: body && JSON.stringify(body) });
  const res = await handle(req, env, { waitUntil: p => waiting.push(p) }, now);
  await Promise.all(waiting.splice(0));
  return res.json();
}
const fails = (p, code) => assert.rejects(p, e => e.message === code);
const signup = async (name, time = 22 * 60, lang = 'en') => (await call(null, 'POST', 'signup', { name, time, lang, tz: 'Asia/Karachi' })).token;
async function phone(token, owner) {
  const ecdh = crypto.createECDH('prime256v1'); ecdh.generateKeys();
  const auth = crypto.randomBytes(16).toString('base64url'), endpoint = 'https://fcm.googleapis.com/fcm/send/' + owner;
  phones.set(endpoint, { owner, ecdh, auth });
  await call(token, 'POST', 'push', { sub: { endpoint, keys: { p256dh: ecdh.getPublicKey('base64url'), auth } } });
}
async function family() {
  const ali = await signup('Ali'), ammi = await signup('Fatima', null, 'roman');
  const { code, url } = await call(ali, 'POST', 'invite', { nick: 'Ammi' });
  assert.equal(url, 'https://zinda.test/?i=' + code);
  const s = await call(ammi, 'POST', 'join', { code, nick: 'Beta' });
  await phone(ali, 'ali'); await phone(ammi, 'ammi');
  pushes = [];
  return { ali, ammi, aliId: s.family[0].id };
}
const run = async t => { now = t; await sweep(env, now); };
const titles = () => pushes.splice(0).map(p => `${p.to}: ${p.title}`);

test('reminder, late notice and family alert each go out once, in order', async () => {
  const { ali, ammi, aliId } = await family();
  await run(at('2026-12-18T20:59')); assert.deepEqual(titles(), []);
  await run(at('2026-12-18T21:00')); assert.deepEqual(titles(), ['ali: You okay?']);
  await run(at('2026-12-18T21:01')); assert.deepEqual(titles(), []);
  await run(at('2026-12-18T22:00')); assert.deepEqual(titles(), ["ali: Time's up. You okay?"]);
  await run(at('2026-12-18T22:29')); assert.deepEqual(titles(), []);
  await run(at('2026-12-18T22:30')); assert.deepEqual(titles(), ['ammi: Beta ne aaj tap nahi kiya']);
  await run(at('2026-12-18T22:31')); assert.deepEqual(titles(), []);
  assert.equal((await call(ammi, 'GET', 'state')).family[0].stage, 3);
  await call(ali, 'POST', 'tap');
  assert.deepEqual(titles(), ['ammi: Beta ne tap kar diya']);
  assert.equal((await call(ammi, 'GET', 'state')).family.find(f => f.id === aliId).stage, 0);
});

test('a tap keeps everyone quiet until the next day', async () => {
  const { ali } = await family();
  const s = await call(ali, 'POST', 'tap');
  assert.equal(s.me.streak, 1); assert.equal(s.me.today, true);
  assert.equal(s.me.due, at('2026-12-19T22:00'));
  await run(at('2026-12-18T23:30')); assert.deepEqual(titles(), []);
  now = at('2026-12-19T09:00');
  assert.equal((await call(ali, 'POST', 'tap')).me.streak, 2);
  assert.equal((await call(ali, 'POST', 'tap')).me.streak, 2);
  now = at('2026-12-21T09:00');
  assert.equal((await call(ali, 'GET', 'state')).me.streak, 0);
  assert.equal((await call(ali, 'POST', 'tap')).me.streak, 1);
});

test('a server outage past the deadline still ends in one family alert', async () => {
  await family();
  await run(at('2026-12-19T03:00'));
  assert.deepEqual(titles(), ['ammi: Beta ne aaj tap nahi kiya']);
});

test('a relative can say they are fine, and the next day works as usual', async () => {
  const { ammi, aliId } = await family();
  await run(at('2026-12-18T22:30')); titles();
  const s = await call(ammi, 'POST', 'fine/' + aliId);
  assert.equal(s.family[0].stage, 0); assert.equal(s.family[0].due, at('2026-12-19T22:00'));
  await run(at('2026-12-19T22:30')); assert.deepEqual(titles(), ['ammi: Beta ne aaj tap nahi kiya']);
});

test('the two-minute test is labelled as a test and leaves the real time alone', async () => {
  const { ali, ammi, aliId } = await family();
  await call(ali, 'POST', 'test');
  await run(now + MIN); assert.deepEqual(titles(), ["ali: Time's up. You okay?"]);
  await run(now + MIN); assert.deepEqual(titles(), ['ammi: Test: Beta ne tap nahi kiya']);
  const s = await call(ammi, 'POST', 'fine/' + aliId);
  assert.equal(s.family[0].due, at('2026-12-18T22:00'));
  await fails(call(await signup('Solo'), 'POST', 'test'), 'alone');
});

test('travel: asks first, then tells the family with the last location', async () => {
  const { ali, ammi } = await family();
  await call(ali, 'POST', 'trip', { due: now + HOUR });
  await call(ali, 'POST', 'place', { lat: 24.86, lng: 67.01 });
  assert.equal((await call(ammi, 'GET', 'state')).family[0].trip.loc, null, 'location stays private while on time');
  await run(now + HOUR); assert.deepEqual(titles(), ['ali: Home yet?']);
  await run(now + 10 * MIN); assert.deepEqual(titles(), ['ammi: Beta abhi ghar nahi pohnche']);
  assert.equal((await call(ammi, 'GET', 'state')).family[0].trip.loc.lat, 24.86);
  assert.equal((await call(ali, 'DELETE', 'trip')).me.trip, null);
  assert.deepEqual(titles(), ['ammi: Beta ghar pohnch gaye']);
  await fails(call(ali, 'POST', 'trip', { due: now - 1 }), 'time');
});

test('chat reaches only family, in the reader\'s language', async () => {
  const { ali, ammi, aliId } = await family();
  await call(ammi, 'POST', 'chat/' + aliId, { kind: 'yaad' });
  await call(ammi, 'POST', 'chat/' + aliId, { kind: 'ask', body: 'Khana khaya?' });
  assert.deepEqual(pushes.map(p => [p.title, p.body]), [['Ammi is thinking of you', 'Let them know you are too.'], ['Ammi just asked you something', 'Khana khaya?']]);
  const ammiId = (await call(ali, 'GET', 'state')).family[0].id;
  assert.equal((await call(ali, 'GET', 'state')).family[0].unread, 2);
  const msgs = await call(ali, 'GET', 'chat/' + ammiId);
  assert.deepEqual(msgs.map(m => [m.kind, m.mine]), [['yaad', false], ['ask', false]]);
  assert.equal((await call(ali, 'GET', 'state')).family[0].unread, 0);
  assert.equal((await call(ali, 'GET', `chat/${ammiId}?after=${msgs[1].id}`)).length, 0);
  const stranger = await signup('Stranger');
  await fails(call(stranger, 'GET', 'chat/' + aliId), 'person');
  await fails(call(stranger, 'POST', 'chat/' + aliId, { body: 'hi' }), 'person');
  await fails(call(stranger, 'POST', 'fine/' + aliId), 'person');
  await fails(call(ali, 'POST', 'chat/' + ammiId, { body: '   ' }), 'text');
  for (let i = 0; i < 30; i++) await call(ali, 'POST', 'chat/' + ammiId, { body: 'x' });
  await fails(call(ali, 'POST', 'chat/' + ammiId, { body: 'x' }), 'slow');
});

test('codes work once, expire, and cannot be mixed up', async () => {
  const ali = await signup('Ali'), sana = await signup('Sana');
  const { code } = await call(ali, 'POST', 'invite', { nick: 'Sana' });
  assert.deepEqual(await call(null, 'GET', 'code/' + code.toLowerCase()), { kind: 'invite', name: 'Ali' });
  await fails(call(ali, 'POST', 'join', { code }), 'code');
  await fails(call(null, 'POST', 'login', { code }), 'code');
  await call(sana, 'POST', 'join', { code });
  await fails(call(await signup('Other'), 'POST', 'join', { code }), 'code');
  const move = await call(ali, 'POST', 'move');
  await fails(call(sana, 'POST', 'join', { code: move.code }), 'code');
  const { token } = await call(null, 'POST', 'login', { code: move.code });
  assert.equal((await call(token, 'GET', 'state')).me.name, 'Ali');
  const late = await call(ali, 'POST', 'move');
  now += 11 * MIN;
  await fails(call(null, 'POST', 'login', { code: late.code }), 'code');
});

test('changing the time moves the deadline; watching only has none', async () => {
  const { ali } = await family();
  assert.equal((await call(ali, 'POST', 'me', { time: 18 * 60 })).me.due, at('2026-12-18T18:00'));
  assert.equal((await call(ali, 'POST', 'me', { time: 15 * 60 })).me.due, at('2026-12-19T15:00'), 'less than two hours away starts tomorrow');
  assert.equal((await call(ali, 'POST', 'me', { time: null })).me.due, null);
  await fails(call(ali, 'POST', 'me', { time: 5000 }), 'time');
});

test('deleting an account removes the person everywhere', async () => {
  const { ali, ammi } = await family();
  await call(ali, 'DELETE', 'me');
  await fails(call(ali, 'GET', 'state'), 'signin');
  assert.deepEqual((await call(ammi, 'GET', 'state')).family, []);
});

test('dead phones are forgotten and only real push services are accepted', async () => {
  const { ali, ammi, aliId } = await family();
  pushStatus = 410;
  await call(ammi, 'POST', 'chat/' + aliId, { kind: 'yaad' });
  assert.equal((await call(ali, 'GET', 'state')).me.push, false);
  assert.match(pushes[0].headers.authorization, /^vapid t=.+, k=.{87}$/);
  for (const bad of ['http://fcm.googleapis.com/x', 'https://evil.com/fcm.googleapis.com', 'https://fcm.googleapis.com.evil.com/x', 'https://fcm.googleapis.com:8443/x', 'https://127.0.0.1/', undefined]) assert.equal(validEndpoint(bad), false, String(bad));
  for (const ok of ['https://web.push.apple.com/a', 'https://wns2-par02p.notify.windows.com/w', 'https://updates.push.services.mozilla.com/w']) assert.ok(validEndpoint(ok));
});

test('deadlines follow the clock where the clock changes', () => {
  const u = { checkin: 22 * 60, tz: 'America/Toronto' };
  assert.equal(nextDue(u, Date.parse('2026-03-07T12:00-05:00'), true), Date.parse('2026-03-08T22:00-04:00'));
  assert.equal(nextDue({ checkin: 0, tz: 'Asia/Karachi' }, at('2026-12-18T23:00'), false), at('2026-12-20T00:00'), 'an hour away is too soon');
});

test('people can write their own message', async () => {
  const { ali, ammi } = await family();
  const seen = async () => (await call(ammi, 'GET', 'state')).family[0].say;
  assert.equal(await seen(), null);
  await call(ali, 'POST', 'me', { say: '  Ghar par hoon ' });
  assert.equal(await seen(), 'Ghar par hoon');
  await call(ali, 'POST', 'me', { lang: 'ur' });
  assert.equal(await seen(), 'Ghar par hoon');
  now = at('2026-12-18T21:00'); await sweep(env, now);
  assert.equal(pushes.find(p => p.to === 'ali' && p.kind === 'remind').actions[0].title, 'Ghar par hoon');
  await fails(call(ali, 'POST', 'me', { say: 'x'.repeat(31) }), 'text');
  await call(ali, 'POST', 'me', { say: '' });
  assert.equal(await seen(), null);
});
