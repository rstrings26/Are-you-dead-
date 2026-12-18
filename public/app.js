import { t, setLang, lang, LANGS, clock, minutes, when } from './i18n.js';
import { mark, morph, aim, ripple } from './lines.js';

const $ = id => document.getElementById(id), phone = $('phone'), store = localStorage;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const MIN = 60000, HALF = 30 * MIN;
let S = null;            // latest state from the server
let skew = 0;            // server clock minus this phone's clock
let invite = null;       // { code, name } while joining someone
let screen = '', person = '';
const now = () => Date.now() + skew;

/* ---------- server ---------- */
class ApiError extends Error {}
async function api(method, path, body) {
  let res;
  try {
    res = await fetch('/api/' + path, {
      method, body: body && JSON.stringify(body),
      signal: AbortSignal.timeout?.(20000), // a request stuck on weak internet must not stop later ones
      headers: { 'content-type': 'application/json', ...(store.token && { authorization: 'Bearer ' + store.token }) }
    });
  } catch { throw new ApiError('net'); }
  const data = await res.json().catch(() => ({ error: 'server' }));
  if (res.ok) return data;
  if (res.status === 401) { signOut(); go('welcome'); }
  throw new ApiError(data.error);
}
const say = e => {
  if (!(e instanceof ApiError)) { console.error(e); return toast(t('e_server')); }
  if (e.message === 'net') return toast(t('eNet'));
  if (e.message === 'alone') return toast(t('alone'));
  if (e.message !== 'signin') toast(t(['code', 'slow', 'text', 'phone', 'time'].includes(e.message) ? 'e_' + e.message : 'e_server'));
};
/** Runs an action once at a time, with the button held while it works. */
const busy = async (button, fn) => {
  if (button?.disabled) return;
  if (button) button.disabled = true;
  try { return await fn(); } catch (e) { say(e); } finally { if (button) button.disabled = false; }
};

// The service worker needs the key too, so a tap can be sent straight from a notification.
async function signIn(token) {
  store.token = token;
  if (window.caches) await (await caches.open('zinda-key')).put('/key', new Response(token));
}
function signOut() {
  delete store.token;
  S = null;
  if (window.caches) caches.delete('zinda-key');
}
function use(s) { S = s; skew = s.now - Date.now(); render(); return s; }
let refreshing = false;
async function refresh() {
  if (!store.token || refreshing) return;
  refreshing = true;
  try {
    const before = store.token, s = await api('GET', 'state');
    if (store.token === before && !tapping) use(s);
    if (screen === 'chat') await loadChat();
  } catch (e) { if (e.message !== 'net') say(e); } finally { refreshing = false; }
}

/* ---------- moving between screens ---------- */
const OPEN = ['welcome', 'code', 'setup'], TABS = ['home', 'family', 'safar'];
const go = (k, id) => {
  const hash = '#' + k + (id ? '/' + id : '');
  if (location.hash === hash) show(); else location.hash = hash;
};
function show() {
  let [k, id] = location.hash.slice(1).split('/');
  if (!store.token && !OPEN.includes(k)) k = 'welcome';
  if (store.token && (OPEN.includes(k) || !document.querySelector(`[data-s="${k}"]`))) k = 'home';
  if (['chat', 'alert'].includes(k) && S && !S.family.some(f => f.id === id)) k = 'family';
  const changed = screen !== k || person !== (id || '');
  screen = k; person = id || '';
  document.querySelectorAll('.screen').forEach(e => e.classList.toggle('on', e.dataset.s === k));
  $('tabs').hidden = !TABS.includes(k);
  $('tabs').dataset.at = TABS.indexOf(k);
  $('tabs').querySelectorAll('button').forEach(b => b.dataset.go === k ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  if (changed && k === 'chat') { chat = []; $('msgs').replaceChildren(); loadChat().catch(say); }
  if (k === 'setup') fillSetup();
  render();
}
addEventListener('hashchange', show);

/* ---------- drawing ---------- */
const lost = f => f.stage === 3 || f.trip?.stage === 2;
const last = m => !m ? '' : (s => m.mine ? t('you', { t: s }) : s)(m.kind === 'yaad' ? t('yaadMsg') : m.body);
function status(f) {
  if (f.trip?.stage === 2) return t('notHome');
  if (f.stage === 3) return t(f.test ? 'silentTest' : 'silent');
  if (f.trip) return t('onTrip', { t: clock(f.trip.due) });
  if (f.today) return f.say ? `\u2068${f.say}\u2069 · \u2068${when(f.lastTap)}\u2069` : t('okayAt', { t: when(f.lastTap) });
  if (f.lastTap) return t('lastAt', { t: when(f.lastTap) });
  return t(f.time == null ? 'watching' : 'never');
}

function render() {
  let mode = screen;
  if (S) {
    if (screen === 'home') mode = renderHome();
    if (screen === 'family') renderFamily();
    if (screen === 'chat') renderChatHead();
    if (screen === 'safar') renderTrip();
    if (screen === 'alert') renderAlert();
    const news = S.family.find(f => lost(f) && !seenAlerts.has(alertKey(f)));
    if (news && TABS.includes(screen) && !$('settings').open && !$('sheet').open) { seenAlerts.add(alertKey(news)); go('alert', news.id); }
  }
  const cls = 'phone' + (['done', 'late'].includes(mode) ? ' ' + mode : '') + (TABS.includes(screen) ? ' bar' : '');
  if (phone.className !== cls) phone.className = cls;
  if (render.mode !== mode || render.lang !== lang) { render.mode = mode; render.lang = lang; aim(mode); }
}
const seenAlerts = new Set(), alertKey = f => f.id + (f.trip?.stage === 2 ? f.trip.due : f.due);
const set = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text; };

function renderHome() {
  const me = S.me, n = S.family[0]?.nick, left = me.due ? me.due - now() : 0;
  const mode = me.stage >= 2 ? 'late' : me.today && !me.test ? 'done' : 'home';
  const line = (key, vars) => n ? t(key, { n }) : t(key + 'None', vars);
  let arc = 100, under;
  if (mode === 'late') {
    const grace = me.due + me.grace - now();
    arc = me.stage === 3 ? 0 : Math.max(0, grace / me.grace * 100);
    under = !n ? t('noOneTold') : me.stage === 3 ? t('told') : me.test ? t('testLeft', { t: Math.max(0, Math.ceil(grace / 1000)) }) : t('toldIn', { t: Math.max(1, Math.ceil(grace / MIN)) });
  } else if (mode === 'done') under = t('tappedAt', { t: when(me.lastTap) });
  else {
    if (me.due) arc = Math.max(0, Math.min(100, left / (me.test ? MIN : 24 * 60 * MIN) * 100));
    under = me.test ? t('testLeft', { t: Math.max(0, Math.ceil((left + me.grace) / 1000)) }) : me.due ? t('tapBy', { t: when(me.due) }) : t('tapAny');
  }
  set('streak', me.streak > 1 ? t('days', { t: me.streak }) : me.streak ? t('day') : '');
  set('label', me.say || t('okay'));
  set('line', line({ home: 'waits', done: 'relieved', late: 'worried' }[mode]));
  set('under', under);
  $('edit').hidden = mode === 'late'; // nothing should sit beside the tap when time is up
  $('arc').style.strokeDashoffset = 100 - arc;
  $('arc').style.opacity = arc > .5 ? 1 : 0; // an empty ring would still draw a dot
  morph($('tap'), { home: 'pulse', done: 'tick', late: 'flat' }[mode]);
  renderHint();
  return mode;
}

function renderFamily() {
  const key = JSON.stringify([S.family, lang, new Date().toDateString()]);
  if (renderFamily.key === key) return;
  renderFamily.key = key;
  const box = $('people');
  box.replaceChildren();
  if (!S.family.length) return box.append(el('p', 'sub', t('familyNone')));
  for (const f of S.family) {
    const row = el('div', 'who' + (lost(f) ? ' lost' : f.today ? '' : ' wait')), open = el('button', 'open'), dot = el('span', 'dot'), text = el('span', 't');
    dot.innerHTML = mark(lost(f) ? 'flat' : f.today ? 'tick' : 'pulse');
    text.append(el('strong', '', f.nick), el('small', '', f.unread && !lost(f) && !f.trip ? last(f.last) : status(f)));
    open.append(dot, text);
    open.onclick = () => go(lost(f) ? 'alert' : 'chat', f.id);
    row.append(open);
    if (lost(f)) { const b = el('button', 'nudge', t('look')); b.onclick = open.onclick; row.append(b); }
    else if (f.unread) row.append(el('span', 'new', f.unread));
    box.append(row);
  }
  const off = S.family.filter(f => !f.push).map(f => f.nick);
  if (off.length) box.append(el('p', 'sub small', t('pushOff', { n: off.join(', ') })));
}

function renderTrip() {
  const trip = S.me.trip;
  if (!trip && (!goal || goal < now() + 10 * MIN)) goal = Math.ceil((now() + 60 * MIN) / HALF) * HALF;
  const due = trip ? trip.due : goal, over = trip?.stage >= 1 || trip && trip.due <= now();
  set('tripHead', t(!trip ? 'tripQ' : over ? 'tripLate' : 'tripOn'));
  set('tripSub', t(over ? 'tripLateSub' : 'tripSub'));
  const d = new Date(due);
  set('clock', (d.getHours() % 12 || 12) + ':' + String(d.getMinutes()).padStart(2, '0'));
  set('tripDay', when(due));
  set('trip', t(trip ? 'tripDone' : 'tripGo'));
  $('road').style.setProperty('--p', trip ? Math.max(.04, Math.min(1, (now() - trip.started) / (trip.due - trip.started))) : 0);
  $('minus').hidden = $('plus').hidden = $('locRow').hidden = !!trip;
  $('minus').disabled = due - HALF < now() + 10 * MIN;
  $('plus').disabled = due + HALF > now() + 23 * 60 * MIN;
}

function renderAlert() {
  const f = S.family.find(f => f.id === person);
  if (!f) return go('family');
  if (!lost(f)) return go('family');
  const trip = f.trip?.stage === 2, n = f.nick;
  set('alertHead', t(trip ? 'alertTrip' : f.test ? 'alertTest' : 'alertMiss', { n }));
  set('alertSub', t('alertSub'));
  const rows = [[t('lastTap'), f.lastTap ? when(f.lastTap) : t('never')], [t('dueWas'), when(trip ? f.trip.due : f.due)]];
  const box = $('facts');
  box.replaceChildren(...rows.map(([a, b]) => { const d = el('div'); d.append(el('dt', '', a), el('dd', '', b)); return d; }));
  if (trip && f.trip.loc) {
    const d = el('div'), dd = el('dd'), a = el('a', '', t('map') + ' (' + clock(f.trip.loc.at) + ')');
    a.href = `https://www.google.com/maps?q=${f.trip.loc.lat},${f.trip.loc.lng}`; a.target = '_blank'; a.rel = 'noreferrer';
    dd.append(a); d.append(el('dt', '', t('lastPlace')), dd); box.append(d);
  }
  set('alertCall', t(f.phone ? 'call' : 'askNow', { n }));
  $('alertCall').href = f.phone ? 'tel:' + f.phone : '#chat/' + f.id;
}

/* ---------- the tap ---------- */
let tapping = false;
async function tap() {
  if (tapping || !S) return;
  ripple();
  navigator.vibrate?.([30, 50, 30]);
  if (S.me.today && !S.me.test && S.me.stage < 2) return toast(t('already'));
  const before = S;
  tapping = true;
  S = { ...S, me: { ...S.me, today: true, stage: 0, test: false, lastTap: now() } };
  render();
  try { const s = await api('POST', 'tap'); tapping = false; store.removeItem('owed'); use(s); }
  catch (e) {
    tapping = false;
    if (S) { S = before; render(); }  // never show a tick for a tap that didn't arrive
    if (e.message === 'net') { store.owed = '1'; toast(t('eTap'), 6000); } else say(e);
  }
}
$('tap').onclick = tap;
addEventListener('online', () => { if (store.owed && S) tap(); else refresh(); });

/* ---------- chat ---------- */
let chat = [];
async function loadChat() {
  const id = person, got = await api('GET', `chat/${id}?after=${chat.at(-1)?.id || 0}`);
  if (screen === 'chat' && person === id) addMessages(got);
}
function addMessages(list) {
  const box = $('msgs'), fresh = list.filter(m => !chat.some(c => c.id === m.id));
  if (!fresh.length) { if (!chat.length && !box.firstChild) box.append(el('p', 'sub none', t('chatNone'))); return; }
  if (!chat.length) box.replaceChildren();
  const first = !chat.length, low = first || box.scrollHeight - box.scrollTop - box.clientHeight < 120;
  chat = [...chat, ...fresh].sort((a, b) => a.id - b.id);
  for (const m of fresh) {
    const b = el('div', 'msg' + (m.mine ? ' me' : '') + (m.kind === 'yaad' ? ' yaad' : ''), m.kind === 'yaad' ? t('yaadMsg') : m.body);
    b.dir = 'auto'; b.title = when(m.at);
    box.append(b);
  }
  if (low || fresh.some(m => m.mine)) box.scrollTop = box.scrollHeight;
}
function renderChatHead() {
  const f = S.family.find(f => f.id === person);
  if (!f) return go('family');
  set('cname', f.nick); set('cstate', status(f));
  $('ccall').hidden = !f.phone;
  if (f.phone) { $('ccall').href = 'tel:' + f.phone; $('ccall').setAttribute('aria-label', t('call', { n: f.nick })); }
  $('cremove').setAttribute('aria-label', t('removeP', { n: f.nick }));
}
async function send(kind, body) {
  const id = person, m = await api('POST', 'chat/' + id, { kind, body });
  if (screen === 'chat' && person === id) addMessages([m]);
  navigator.vibrate?.(20);
}
$('write').onsubmit = e => {
  e.preventDefault();
  const box = e.target.text, text = box.value.trim();
  if (!text) return;
  busy(e.submitter, async () => { await send(/[?؟]\s*$/.test(text) ? 'ask' : 'text', text); if (box.value.trim() === text) box.value = ''; box.focus(); });
};

/* ---------- travel ---------- */
let goal = 0, watch = null, placed = 0;
$('minus').onclick = () => { goal -= HALF; renderTrip(); };
$('plus').onclick = () => { goal += HALF; renderTrip(); };
$('trip').onclick = e => busy(e.currentTarget, async () => {
  if (S.me.trip) {
    stopPlace(); goal = 0; delete store.place;
    use(await api('DELETE', 'trip'));
    ripple(); toast(t('tripThanks'));
  } else {
    use(await api('POST', 'trip', { due: goal }));
    if ($('loc').checked) { store.place = '1'; followPlace(); }
  }
});
function followPlace() {
  if (watch != null || !store.place || !S?.me.trip) return;
  if (!navigator.geolocation) return toast(t('locNo'));
  watch = navigator.geolocation.watchPosition(p => {
    if (Date.now() - placed < MIN) return;
    placed = Date.now();
    api('POST', 'place', { lat: p.coords.latitude, lng: p.coords.longitude }).catch(() => { placed = 0; });
  }, () => { stopPlace(); delete store.place; toast(t('locNo'), 4000); }, { enableHighAccuracy: true, maximumAge: MIN, timeout: 30000 });
}
function stopPlace() { if (watch != null) navigator.geolocation.clearWatch(watch); watch = null; placed = 0; }

/* ---------- notifications and home screen ---------- */
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const canPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
let installEvent = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; if (screen === 'home') render(); });
addEventListener('appinstalled', () => { installEvent = null; render(); });

async function subscribe() {
  const reg = await navigator.serviceWorker.ready, { key } = await api('GET', 'key');
  const raw = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  let sub = await reg.pushManager.getSubscription();
  // A subscription made with another key would silently never arrive.
  if (sub && String(new Uint8Array(sub.options.applicationServerKey || [])) !== String(raw)) { await sub.unsubscribe(); sub = null; }
  // On weak internet this can hang for good, so give up after a while and say so.
  sub ||= await Promise.race([
    reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw }),
    new Promise((_, no) => setTimeout(() => no(new ApiError('net')), 45000))
  ]);
  await api('POST', 'push', { sub: sub.toJSON() });
}
async function notifications() {
  if (!canPush) return ios && !installed() ? install() : toast(t('pushNo'), 4000);
  if (await Notification.requestPermission() !== 'granted') return toast(t('pushBlocked'), 6000);
  try { await subscribe(); } catch (e) { if (e instanceof ApiError) throw e; console.error(e); return toast(t('pushNo'), 4000); }
  toast(t('pushOn'));
  await refresh();
}
async function install() {
  if (installEvent) { const e = installEvent; installEvent = null; e.prompt(); await e.userChoice; return render(); }
  const ol = el('ol', 'steps');
  if (ios) {
    const { code } = await api('POST', 'move'); // iPhone gives the home screen app its own empty storage
    ol.append(el('li', '', t('ios1')), el('li', '', t('ios2')), el('li', '', t('ios3')));
    return sheet(t('install'), [ol, el('p', 'bigcode', code)]);
  }
  ol.append(el('li', '', t('menu1')), el('li', '', t('menu2')));
  sheet(t('install'), [ol]);
}
function renderHint() {
  const asleep = k => +store['hush-' + k] > Date.now();
  const list = [
    ['Family', !S.family.length, 'hintFamily', 'invite', () => go('invite')],
    ['Push', !S.me.push && (canPush || ios && !installed()), 'hintPush', 'turnOn', notifications],
    ['Install', !installed() && (installEvent || ios || matchMedia('(pointer: coarse)').matches), 'hintInstall', 'add', install]
  ];
  const h = list.find(([k, on]) => on && !asleep(k));
  $('hint').hidden = !h;
  if (!h) return;
  set('hintText', t(h[2])); set('hintGo', t(h[3]));
  $('hintGo').onclick = e => busy(e.currentTarget, h[4]);
  $('hintX').onclick = () => { store['hush-' + h[0]] = Date.now() + 86400000; renderHint(); };
}

/* ---------- forms ---------- */
const TIMES = [720, 1080, 1320];
document.querySelectorAll('[data-times]').forEach(box => {
  const other = el('input'); other.type = 'time';
  TIMES.forEach(m => { const b = el('button'); b.type = 'button'; b.value = m; b.onclick = () => setTime(box, m); box.append(b); });
  other.oninput = () => { if (other.value) { const [h, m] = other.value.split(':'); setTime(box, h * 60 + +m); } };
  box.append(other);
});
function setTime(box, m) {
  box.dataset.value = m;
  const other = box.querySelector('input'), own = !TIMES.includes(m);
  box.querySelectorAll('button').forEach(b => { b.textContent = minutes(+b.value); b.setAttribute('aria-pressed', +b.value === m); });
  other.setAttribute('aria-label', t('byWhen'));
  other.classList.toggle('on', own);
  other.value = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
}
const timeOf = form => form.watch.checked ? null : +form.querySelector('[data-times]').dataset.value;
const follow = form => { form.querySelector('[data-times]').parentElement.hidden = form.watch.checked; };
for (const f of [$('setupForm'), $('settingsForm')]) f.watch.onchange = () => follow(f);

function fillSetup() {
  const f = $('setupForm'), box = f.querySelector('[data-times]');
  set('setupTitle', invite ? t('invitedBy', { n: invite.name }) : t('setupTitle'));
  $('nickField').hidden = !invite;
  if (invite) { $('nickLabel').textContent = t('callThem', { n: invite.name }); f.nick.placeholder = invite.name; }
  setTime(box, +box.dataset.value || 1320);
  follow(f);
}
$('setupForm').onsubmit = e => {
  e.preventDefault();
  const f = e.target;
  busy(e.submitter, async () => {
    const { token } = await api('POST', 'signup', { name: f.name.value, phone: f.phone.value, time: timeOf(f), lang, tz: Intl.DateTimeFormat().resolvedOptions().timeZone });
    await signIn(token);
    const from = invite; invite = null;
    use(await api('GET', 'state'));
    if (from) { try { use(await api('POST', 'join', { code: from.code, nick: f.nick.value.trim() })); } catch (e) { say(e); } }
    go(S.family.length ? 'home' : 'invite');
  });
};
const bare = v => (v.match(/[?&]i=([\w-]+)/)?.[1] || v).toUpperCase().replace(/[^A-Z0-9]/g, '');
$('codeForm').onsubmit = e => {
  e.preventDefault();
  busy(e.submitter, () => enterCode(bare(e.target.code.value)));
};
async function enterCode(code) {
  const c = await api('GET', 'code/' + code);
  if (c.kind === 'login') { await signIn((await api('POST', 'login', { code })).token); use(await api('GET', 'state')); setLang(S.me.lang); return go('home'); }
  invite = { code, name: c.name };
  if (!store.token) return go('setup');
  askJoin();
}
function askJoin() { // already has an account
  const { code, name } = invite, input = el('input'), label = el('label', 'field'), ok = el('button', 'cta', t('next'));
  input.value = name; input.maxLength = 40;
  label.append(el('span', '', t('callThem', { n: name })), input);
  ok.onclick = () => busy(ok, async () => { use(await api('POST', 'join', { code, nick: input.value.trim() })); invite = null; $('sheet').close(); go('family'); });
  sheet(t('invitedBy', { n: name }), [label, ok]);
}
$('inviteForm').onsubmit = e => {
  e.preventDefault();
  const f = e.target, nick = f.nick.value.trim();
  busy(e.submitter, async () => {
    const { url, code } = await api('POST', 'invite', { nick }), text = t('shareText', { n: S.me.name });
    const link = el('p', 'link', url), shareB = el('button', 'cta', t('share')), copyB = el('button', 'quiet', t('copy'));
    link.dir = 'ltr';
    const copy = async () => { try { await navigator.clipboard.writeText(text + '\n' + url); toast(t('copied')); } catch { getSelection().selectAllChildren(link); } };
    shareB.onclick = async () => { if (!navigator.share) return copy(); try { await navigator.share({ text, url }); } catch (e) { if (e.name !== 'AbortError') copy(); } };
    copyB.onclick = copy;
    f.reset();
    sheet(t('linkReady', { n: nick }), [el('p', 'sub', t('linkSub')), link, el('p', 'bigcode', code), shareB, copyB], () => go('home'));
  });
};
$('settingsForm').onsubmit = e => {
  e.preventDefault();
  const f = e.target;
  busy(e.submitter, async () => {
    use(await api('POST', 'me', { name: f.name.value, phone: f.phone.value, time: timeOf(f), lang, tz: Intl.DateTimeFormat().resolvedOptions().timeZone }));
    $('settings').close(); toast(t('saved'));
  });
};

/* ---------- sheets ---------- */
let afterSheet = null;
function sheet(title, parts, after) {
  $('settings').close();
  $('sheetHead').textContent = title;
  $('sheetBody').replaceChildren(...parts);
  afterSheet = after || null;
  if (!$('sheet').open) $('sheet').showModal();
}
$('sheet').addEventListener('close', () => { const f = afterSheet; afterSheet = null; f?.(); });
for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
function confirmSheet(title, text, action, fn) {
  const yes = el('button', 'cta danger', action), no = el('button', 'quiet', t('cancel'));
  yes.onclick = () => busy(yes, async () => { await fn(); $('sheet').close(); });
  no.onclick = () => $('sheet').close();
  sheet(title, [el('p', 'sub', text), yes, no]);
}
let toastTimer;
function toast(text, ms = 2400) {
  // Dialogs sit above the page, so the message moves into whichever one is open.
  ([...document.querySelectorAll('dialog[open]')].pop() || phone).append($('toast'));
  $('toast').textContent = text;
  $('toast').classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('on'), ms);
}

const DO = {
  settings() {
    const f = $('settingsForm'), box = f.querySelector('[data-times]');
    f.name.value = S.me.name; f.phone.value = S.me.phone || ''; f.watch.checked = S.me.time == null;
    setTime(box, S.me.time ?? 1320); follow(f);
    pushLabel();
    set('sayNow', S.me.say || t('okay'));
    $('installRow').hidden = installed();
    $('settings').showModal();
  },
  say() {
    const input = el('input'), label = el('label', 'field'), chips = el('div', 'chips ideas'), ok = el('button', 'cta', t('save'));
    input.value = S.me.say || t('okay'); input.maxLength = 30; input.dir = 'auto'; input.setAttribute('aria-label', t('sayTitle'));
    label.append(input);
    for (const idea of t('sayIdeas').split('|')) { const b = el('button', '', idea); b.type = 'button'; b.onclick = () => { input.value = idea; }; chips.append(b); }
    ok.onclick = () => busy(ok, async () => {
      const text = input.value.trim();
      use(await api('POST', 'me', { say: text === t('okay') ? '' : text })); // the usual words stay translated for each reader
      $('sheet').close(); toast(t('saved'));
    });
    input.onkeydown = e => { if (e.key === 'Enter') ok.click(); };
    sheet(t('sayTitle'), [el('p', 'sub', t('saySub')), label, chips, ok]);
  },
  notifications,
  install,
  async test() { use(await api('POST', 'test')); $('settings').close(); go('home'); },
  async move() { const { code } = await api('POST', 'move'); sheet(t('move'), [el('p', 'sub', t('moveSub')), el('p', 'bigcode', code)]); },
  delete() { confirmSheet(t('del'), t('delSure'), t('del'), async () => { await api('DELETE', 'me'); signOut(); for (const k of Object.keys(store)) if (k !== 'lang') store.removeItem(k); go('welcome'); }); },
  removePerson() {
    const f = S.family.find(f => f.id === person);
    confirmSheet(t('removeP', { n: f.nick }), t('removeSure', { n: f.nick }), t('remove'), async () => { use(await api('DELETE', 'link/' + f.id)); go('family'); });
  },
  yaad: () => send('yaad')
};
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.go) go(b.dataset.go);
  if (b.dataset.do) busy(b, async () => DO[b.dataset.do]());
  if (b.dataset.ask) busy(b, () => send('ask', t(b.dataset.ask)));
  if (b.dataset.lang) { setLang(b.dataset.lang); relabel(); if (S) api('POST', 'me', { lang }).then(use).catch(say); }
});
$('alertFine').onclick = e => busy(e.currentTarget, async () => { const s = await api('POST', 'fine/' + person); go('family'); use(s); });

/* ---------- start ---------- */
function relabel() {
  document.querySelectorAll('[data-times]').forEach(b => setTime(b, +b.dataset.value || 1320));
  if (S) pushLabel();
  if (screen === 'setup') fillSetup();
  if (screen === 'chat') { chat = []; $('msgs').replaceChildren(); loadChat().catch(say); }
  render();
}
const pushLabel = () => set('pushState', S.me.push && canPush && Notification.permission === 'granted' ? t('isOn') : t('turnOn'));

document.querySelectorAll('[data-mark]').forEach(e => e.insertAdjacentHTML('afterbegin', mark(e.dataset.mark, e.dataset.mark === 'pulse')));
document.querySelectorAll('.langs').forEach(box => { for (const [k, name] of Object.entries(LANGS)) { const b = el('button', '', name); b.type = 'button'; b.dataset.lang = k; b.lang = k === 'ur' ? 'ur' : 'en'; box.append(b); } });
setLang(lang);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(e => console.error(e));
  navigator.serviceWorker.addEventListener('message', e => { if (e.data?.go) location.hash = e.data.go; refresh(); });
}
(async () => {
  const code = new URLSearchParams(location.search).get('i');
  if (code) history.replaceState(null, '', '/' + location.hash);
  if (store.token) {
    try { use(await api('GET', 'state')); if (S.me.lang !== lang) setLang(S.me.lang); } catch (e) { say(e); }
  }
  show();
  if (code) await enterCode(bare(code)).catch(say);
  if (S) {
    followPlace();
    if (store.owed) tap();
    if (canPush && Notification.permission === 'granted') subscribe().then(refresh).catch(e => console.error(e));
  }
})();
// Polling keeps the open app live; closed phones are reached by notifications.
setInterval(() => { if (!document.hidden) refresh(); }, 5000);
setInterval(() => { if (!document.hidden && S && !tapping && TABS.includes(screen)) render(); }, 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
