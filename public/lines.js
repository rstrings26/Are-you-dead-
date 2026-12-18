// The life signal: the icon's one line, and the lines flowing behind every screen.
const phone = document.getElementById('phone'), cv = document.getElementById('lines'), cx = cv.getContext('2d');
const still = matchMedia('(prefers-reduced-motion:reduce)');
const lerp = (a, b, k) => a + (b - a) * k;

/* ---------- one line, three shapes: beating, confirmed, silent ---------- */
const SHAPE = {
  pulse: [6, 32, 30, 32, 40, 12, 54, 52, 64, 22, 70, 32, 94, 32],
  tick: [24, 32, 30.3, 38, 36.7, 44, 43, 50, 54.3, 37.3, 65.7, 24.7, 77, 12],
  flat: [6, 32, 30, 32, 40, 32, 54, 32, 64, 32, 70, 32, 94, 32]
};
export function mark(kind, moving) {
  const p = SHAPE[kind].join(' ');
  return `<svg class="mark${moving ? ' moving' : ''}" viewBox="0 0 100 64" aria-hidden="true"><polyline class="base" points="${p}"/>${moving ? `<polyline class="sweep" points="${p}" pathLength="100"/>` : ''}</svg>`;
}
let shape = [...SHAPE.pulse], shown = 'pulse', turn = 0;
export function morph(svgHost, kind) {
  if (kind === shown) return;
  shown = kind;
  const from = [...shape], to = SHAPE[kind], t0 = performance.now(), id = ++turn, lines = svgHost.querySelectorAll('polyline');
  (function step() {
    if (id !== turn) return;
    const t = still.matches ? 1 : Math.min(1, (performance.now() - t0) / 420), e = 1 - Math.pow(1 - t, 3);
    shape = from.map((v, i) => lerp(v, to[i], e));
    lines.forEach(p => p.setAttribute('points', shape.join(' ')));
    if (t < 1) requestAnimationFrame(step);
  })();
}

/* ---------- background: flows round the button, ripples on a tap, goes flat in silence ---------- */
const SCENE = {
  welcome: { amp: 7, a: .5 }, code: { y: .75, amp: 9, a: .3 }, setup: { y: .9, amp: 9, a: .2 }, invite: { y: .68, amp: 9, a: .3 },
  home: { amp: 7, a: .5 }, done: { amp: 11, a: .6, tint: 1 }, late: { amp: 0, a: .42, warm: 1 },
  family: { y: .7, amp: 10, a: .34 }, safar: { y: .56, amp: 8, a: .2 }, chat: { y: .5, amp: 6, a: .1 }, alert: { y: .2, f: 48, amp: 0, a: .5, warm: 1 }
};
const HUES = ['#ff6b3d', '#ffc23d', '#3fe0a0', '#35b6ff', '#ff6fb5'];
let cur = { tint: 0, f: 150, y: .45, r: 0, amp: 7, a: 0, warm: 0 }, goal = { ...cur }, hit = -1e9, W = 0, H = 0, scene = 'welcome';

export function aim(k) {
  scene = k;
  const s = SCENE[k] || SCENE.family, tap = document.querySelector('.screen.on .tap');
  goal = { tint: s.tint || 0, f: s.f || 150, y: s.y || .45, r: 0, amp: s.amp, a: s.a, warm: s.warm || 0 };
  if (tap) {
    let y = tap.offsetHeight / 2, e = tap;
    while (e && e !== phone) { y += e.offsetTop; e = e.offsetParent; }
    goal.y = y / phone.clientHeight;
    goal.r = tap.offsetWidth / 2 + 12;
  }
  if (still.matches) { cur = { ...goal }; draw(0); }
}
export function ripple() { if (!still.matches) hit = performance.now(); }

function size() {
  const d = Math.min(2, devicePixelRatio || 1);
  W = phone.clientWidth; H = phone.clientHeight;
  cv.width = W * d; cv.height = H * d;
  cx.setTransform(d, 0, 0, d, 0, 0);
}
function draw(now) {
  const t = now / 1000, rt = (now - hit) / 1000, cy = cur.y * H, mx = W / 2, R = cur.r < 8 ? 0 : cur.r;
  cx.clearRect(0, 0, W, H);
  cx.lineWidth = 1;
  const hue = cx.createLinearGradient(0, 0, W, 0);
  HUES.forEach((c, i) => hue.addColorStop(i / 4, c));
  const g = Math.round(lerp(255, 120, cur.warm)), b = Math.round(lerp(255, 90, cur.warm));
  for (let i = -15; i < 15; i++) {
    const d0 = (i + .5) * 15, al = cur.a * Math.exp(-Math.pow(d0 / cur.f, 2));
    if (al < .012) continue;
    cx.beginPath();
    for (let x = -4; x <= W + 6; x += 6) {
      const dx = x - mx, lift = R ? R * R * Math.exp(-.6 * (dx / R) ** 2 - (dx / R) ** 4) : 0;
      const edge = R ? 1 - .75 * Math.exp(-dx * dx / (R * R)) : 1;
      let y = Math.sign(d0) * Math.sqrt(d0 * d0 + lift) + cur.amp * edge * (Math.sin(x * .014 + t * .7 + i * .22) + .5 * Math.sin(x * .031 - t * .95 + i * .13));
      if (rt < 2.2) { const f = Math.hypot(dx, y) - R - rt * 260; y += Math.sign(d0) * 15 * Math.exp(-f * f / 1400) * (1 - rt / 2.2); }
      x < 0 ? cx.moveTo(x, cy + y) : cx.lineTo(x, cy + y);
    }
    cx.strokeStyle = `rgba(255,${g},${b},${al * (1 - cur.tint)})`;
    cx.stroke();
    if (cur.tint > .02) { cx.globalAlpha = Math.min(1, al * 1.5) * cur.tint; cx.strokeStyle = hue; cx.stroke(); cx.globalAlpha = 1; }
  }
}
function loop(now) {
  if (!still.matches) { for (const k in cur) cur[k] = lerp(cur[k], goal[k], .07); draw(now); }
  requestAnimationFrame(loop);
}
size();
new ResizeObserver(() => { size(); aim(scene); }).observe(phone);
document.fonts.ready.then(() => aim(scene));
requestAnimationFrame(loop);
