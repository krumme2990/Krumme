// Figuren der viser tegnene: krop og ansigt til venstre, hånden i stort til højre.
// Den tegnes som et spejlbillede, så man kan gøre præcis det samme.
const FINGERS = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];
const SKIN = '#e8b48c', BACK = '#d49a70', EDGE = '#5b3420', NAIL = '#fbe3d2';
export const WIDTH = 960, HEIGHT = 600;

/** Ansigtsudtryk: bryn (op, skrå), mund (smil, åbning, bredde) og hvor meget kroppen læner sig frem. */
const FACES = {
  neutral: { brow: 2, tilt: 1, smile: 0.35, open: 0, wide: 1 }, smile: { brow: 3, tilt: 0, smile: 1, open: 0.1, wide: 1.15 },
  sorry: { brow: 4, tilt: 8, smile: -0.7, open: 0, wide: 0.9 }, surprised: { brow: 9, tilt: 0, smile: 0, open: 0.5, wide: 0.8 },
  doubt: { brow: 5, tilt: 5, smile: -0.1, open: 0.12, wide: 0.45 }, serious: { brow: 0, tilt: -1, smile: -0.25, open: 0.1, wide: 0.8 },
  question: { brow: 15, tilt: 0, smile: 0.2, open: 0.05, wide: 1, lean: 1 },
};

function drawHand(g, h, p, k) {
  const at = h.map(p), z = (i) => h[i][2];
  // Ser vi håndfladen eller håndryggen? Tommelfingeren afgør, hvilken hånd det er.
  const a = [at[5][0] - at[0][0], at[5][1] - at[0][1]], b = [at[17][0] - at[0][0], at[17][1] - at[0][1]];
  const turn = a[0] * b[1] - a[1] * b[0], palm = h.left ? turn < 0 : turn > 0, tone = palm ? SKIN : BACK;
  const w = 0.058 * k, path = (ids) => { g.beginPath(); ids.forEach((i, n) => (n ? g.lineTo(...at[i]) : g.moveTo(...at[i]))); };
  const parts = FINGERS.map((ids, n) => ({ z: (z(ids[1]) + z(ids[2]) + z(ids[3])) / 3, draw() {
    const width = w * [1.1, 1, 1.02, 0.98, 0.85][n];
    path(ids); g.strokeStyle = EDGE; g.lineWidth = width + 0.012 * k; g.stroke();
    path(ids); g.strokeStyle = tone; g.lineWidth = width; g.stroke();
    if (!palm && n) {                                       // negle viser, at det er håndryggen
      const [q, r] = [at[ids[2]], at[ids[3]]];
      g.beginPath(); g.moveTo(q[0] + (r[0] - q[0]) * 0.75, q[1] + (r[1] - q[1]) * 0.75); g.lineTo(...r);
      g.strokeStyle = NAIL; g.lineWidth = width * 0.5; g.stroke();
    }
  } }));
  parts.push({ z: (z(0) + z(5) + z(9) + z(17)) / 4, draw() {
    path([0, 1, 5, 9, 13, 17]); g.closePath();
    g.strokeStyle = EDGE; g.lineWidth = w + 0.012 * k; g.stroke();
    g.strokeStyle = g.fillStyle = tone; g.lineWidth = w; g.stroke(); g.fill();
  } });
  parts.sort((x, y) => y.z - x.z).forEach((part) => part.draw());
}
const arrowTo = (g, pts, size) => {
  g.strokeStyle = g.fillStyle = '#7ee787'; g.lineWidth = size / 3;
  g.setLineDash([size * 0.8, size * 0.8]); g.beginPath();
  pts.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.stroke(); g.setLineDash([]);
  const end = pts[pts.length - 1], from = pts.findLast((q) => Math.hypot(q[0] - end[0], q[1] - end[1]) > size) || pts[0];
  const a = Math.atan2(end[1] - from[1], end[0] - from[0]);
  g.beginPath(); [0, 2.5, -2.5].forEach((d, i) => g[i ? 'lineTo' : 'moveTo'](end[0] + Math.cos(a + d) * size, end[1] + Math.sin(a + d) * size)); g.fill();
};

/** mood = ansigtsudtryk, talk = 0..1 hvor åben munden er, trail = [punkter] hånden skal følge. */
export function drawFigure(c, f, { mood = 'neutral', talk = 0, trail = null } = {}) {
  const g = c.getContext('2d'), face = FACES[mood] || FACES.neutral;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#0b1622'; g.fillRect(0, 0, WIDTH, HEIGHT);
  g.lineCap = g.lineJoin = 'round';
  const [nose, ls, rs, le, re] = f.body;
  const s = 200 * (face.lean ? 1.1 : 1), p = ([x, y]) => [300 - x * s, 262 + y * s];
  const line = (pts, color, w) => { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(...p(q)) : g.moveTo(...p(q)))); g.stroke(); };
  g.save(); g.beginPath(); g.rect(0, 0, 600, HEIGHT); g.clip();
  // krop og hals
  g.fillStyle = g.strokeStyle = '#28527a'; g.lineWidth = 60;
  g.beginPath(); [ls, rs, [rs[0] * 0.8, 1.9], [ls[0] * 0.8, 1.9]].forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...p(q))); g.closePath(); g.fill(); g.stroke();
  const [nx, ny] = p(nose), u = s / 200;
  g.strokeStyle = BACK; g.lineWidth = 50 * u; g.beginPath(); g.moveTo(nx, ny + 50 * u); g.lineTo(nx, p([0, -0.1])[1]); g.stroke();
  // hoved
  const oval = (x, y, a, b, color) => { g.fillStyle = color; g.beginPath(); g.ellipse(nx + x * u, ny + y * u, a * u, b * u, 0, 0, 7); g.fill(); };
  oval(0, -22, 72, 82, '#4a3222'); oval(0, 0, 60, 76, SKIN); oval(0, -62, 56, 24, '#4a3222');
  for (const d of [-1, 1]) {
    oval(d * 24, -10, 10, 7, '#fff'); oval(d * 24, -10, 5, 6, '#222');
    g.strokeStyle = '#3a2618'; g.lineWidth = 6 * u; g.beginPath();
    g.moveTo(nx + d * 12 * u, ny + (-25 - face.brow - face.tilt) * u); g.quadraticCurveTo(nx + d * 25 * u, ny + (-33 - face.brow) * u, nx + d * 38 * u, ny + (-25 - face.brow + face.tilt) * u); g.stroke();
  }
  g.strokeStyle = BACK; g.lineWidth = 5 * u; g.beginPath(); g.moveTo(nx, ny); g.lineTo(nx + 4 * u, ny + 14 * u); g.lineTo(nx - 3 * u, ny + 15 * u); g.stroke();
  const m = 22 * face.wide * (1 - talk * 0.25) * u, my = ny + 38 * u, open = (face.open + talk * 0.6) * 22 * u, bend = face.smile * 14 * u;
  g.fillStyle = '#6b1f24'; g.strokeStyle = '#a8433f'; g.lineWidth = 6 * u;
  g.beginPath(); g.moveTo(nx - m, my - bend / 2); g.quadraticCurveTo(nx, my + bend - open, nx + m, my - bend / 2); g.quadraticCurveTo(nx, my + bend + open, nx - m, my - bend / 2); g.fill(); g.stroke();
  // arme og hænder
  const arms = [[ls, le, f.hands[0], true], [rs, re, f.hands[1], false]];
  for (const [a, b, h] of arms) line(h ? [a, b, h[0]] : [a, [a[0] * 1.35, 0.8], [a[0] * 1.25, 1.7]], '#1c3d5e', 56), line(h ? [a, b, h[0]] : [a, [a[0] * 1.35, 0.8], [a[0] * 1.25, 1.7]], '#336694', 46);
  if (trail) arrowTo(g, trail.map(p), 16);
  const both = arms.filter((x) => x[2]).map((x) => Object.assign([...x[2]], { left: x[3] })).sort((x, y) => y[9][2] - x[9][2]);
  for (const h of both) drawHand(g, h, p, s);
  for (const h of both) {
    if (h[8][2] > h[5][2] - 0.17 || h[12][1] < h[9][1] - 0.08) continue;   // kun når pegefingeren peger ud mod dig
    g.strokeStyle = '#7ee787'; g.lineWidth = 6;
    for (const r of [26, 42]) { g.beginPath(); g.arc(...p(h[8]), r, 0, 7); g.stroke(); }
  }
  g.restore();
  // hånden i stort
  const main = f.hands[1] || f.hands[0];
  g.fillStyle = '#13263a'; g.fillRect(612, 0, 348, HEIGHT);
  if (!main) return;
  const near = both.length > 1 && Math.hypot(both[0][9][0] - both[1][9][0], both[0][9][1] - both[1][9][1]) < 0.55;
  const mid = [0, 1].map((i) => { const v = (near ? both.flat() : main).map((q) => q[i]); return (Math.min(...v) + Math.max(...v)) / 2; });
  const k = near ? 380 : 520, q = ([x, y]) => [786 - (x - mid[0]) * k, 300 + (y - mid[1]) * k];
  g.save(); g.beginPath(); g.rect(612, 0, 348, HEIGHT); g.clip();
  for (const [, b, h] of arms) if (h) { g.strokeStyle = '#336694'; g.lineWidth = 76; const e = q(b), w = q(h[0]); g.beginPath(); g.moveTo(...e); g.lineTo(w[0] + (e[0] - w[0]) * 0.18, w[1] + (e[1] - w[1]) * 0.18); g.stroke(); g.strokeStyle = BACK; g.lineWidth = 54; g.beginPath(); g.moveTo(w[0] + (e[0] - w[0]) * 0.18, w[1] + (e[1] - w[1]) * 0.18); g.lineTo(...w); g.stroke(); }
  for (const h of both) drawHand(g, h, q, k);
  g.restore();
}

/** Afspiller: først langsomt trin for trin, så i rigtig fart, og forfra. quiet skjuler teksten (til quiz). */
export function figurePlayer(sign, { quiet = false, mood = sign.mimic } = {}) {
  const c = Object.assign(document.createElement('canvas'), { width: WIDTH, height: HEIGHT });
  c.setAttribute('role', 'img');
  c.setAttribute('aria-label', quiet ? 'Animeret figur, der viser et tegn' : `Animeret figur, der viser tegnet for ${sign.word}`);
  const text = Object.assign(document.createElement('p'), { className: 'caption-text' });
  const node = Object.assign(document.createElement('div'), { className: 'demo' });
  node.append(c, ...(quiet ? [] : [text]));
  const frames = sign.samples[0], captions = sign.captions || [], show = [], seen = new Set();
  const gapAt = (i) => (i < frames.length - 1 ? Math.max(10, frames[i + 1].t - frames[i].t) : 700);
  if (!quiet && captions.length) {
    frames.forEach((f, i) => {
      const fresh = f.stop && !seen.has(f.step);
      if (fresh) seen.add(f.step);
      show.push({ f, ms: gapAt(i) * 2 + (fresh ? 1900 : 0), text: `${captions.length > 1 ? `${f.step + 1}. ` : ''}${captions[f.step]}` });
    });
  }
  for (let n = 0; n < 2; n++) frames.forEach((f, i) => show.push({ f, ms: gapAt(i), text: sign.face ? `🙂 ${sign.face}` : sign.word, talk: true }));
  const first = frames.findIndex((f) => f.stop), end = frames.findLastIndex((f) => f.stop);
  const path = sign.trail && first >= 0 && first < end ? frames.slice(first, end + 1).map((f) => f.hands[1][sign.trail]) : null;
  const length = path ? path.reduce((a, q, i) => (i ? a + Math.hypot(q[0] - path[i - 1][0], q[1] - path[i - 1][1]) : 0), 0) : 0;
  let raf = 0, i = 0, since = 0;
  const paint = (now) => {
    const x = show[i], up = x.f.hands.some((h) => h && h[9][1] < 0.8);
    drawFigure(c, x.f, { mood, talk: x.talk && up && mood !== 'question' ? Math.abs(Math.sin(now / 130)) : 0, trail: !x.talk && length > 0.15 ? path : null });
    if (text.textContent !== x.text) text.textContent = x.text;
  };
  const tick = (now) => {
    since ||= now;
    if (now - since > 3000) since = now - 1;                 // fanen har været skjult
    while (now - since >= show[i].ms) { since += show[i].ms; i = (i + 1) % show.length; }
    paint(now);
    raf = requestAnimationFrame(tick);
  };
  paint(0);
  const pause = () => { cancelAnimationFrame(raf); raf = 0; };
  return { node, play: () => { if (!raf) { i = 0; since = 0; raf = requestAnimationFrame(tick); } }, pause, free: pause };
}
