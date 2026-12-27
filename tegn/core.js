// Ren logik uden DOM: landmarks -> sammenlignelige tegn. Testes i core.test.mjs.
//
// Alle koordinater er i "krops-enheder": nulpunkt midt mellem skuldrene, og
// 1 enhed = skulderbredden. Så er det ligegyldigt, hvor langt man står fra kameraet.

const SAMPLES = 20;          // frames et tegn omregnes til før sammenligning
const REST_Y = 0.95;         // hænder længere nede end dette (ved bæltet) er i hvile
const Z_WEIGHT = 0.4;        // dybden er kun et skøn fra ét kamera
const POS_WEIGHT = 0.8;
const MISSING_HAND = 1;
const DEFAULT_LIMIT = 0.42;

const dist2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Omregn MediaPipe-resultater til én frame. null hvis skuldrene ikke kan ses. */
export function makeFrame(t, handLandmarks, pose, aspect) {
  if (!pose || pose.length < 17) return null;
  const pt = (p) => [p.x * aspect, p.y, (p.z || 0) * aspect];
  const l = pt(pose[11]), r = pt(pose[12]);
  const unit = dist2(l, r);
  const visible = (p) => p.visibility === undefined || p.visibility > 0.5;
  if (unit < 0.05 || !visible(pose[11]) || !visible(pose[12])) return null;
  const mid = [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2];
  const norm = (p) => [(p[0] - mid[0]) / unit, (p[1] - mid[1]) / unit, p[2] / unit];
  const body = [0, 11, 12, 13, 14].map((i) => norm(pt(pose[i])));
  const wrists = [norm(pt(pose[15])), norm(pt(pose[16]))];

  // Kroppens håndled afgør, hvilken hånd der er hvilken: mere stabilt end
  // håndmodellens eget højre/venstre-gæt.
  const found = (handLandmarks || []).slice(0, 2).map((h) => h.map((p) => norm(pt(p))));
  const hands = [null, null];
  const cost = (h, side) => dist2(h[0], wrists[side]);
  if (found.length === 1) {
    hands[cost(found[0], 0) <= cost(found[0], 1) ? 0 : 1] = found[0];
  } else if (found.length === 2) {
    const straight = cost(found[0], 0) + cost(found[1], 1);
    const swapped = cost(found[0], 1) + cost(found[1], 0);
    [hands[0], hands[1]] = straight <= swapped ? found : [found[1], found[0]];
  }
  return { t, body, hands };
}

export const isActive = (f) => !!f && f.hands.some((h) => h && h[0][1] < REST_Y);

/** Skær hvile væk i enderne, og fyld korte huller hvor sporingen tabte en hånd. */
export function cleanSegment(frames) {
  let a = 0, b = frames.length - 1;
  while (a <= b && !isActive(frames[a])) a++;
  while (b >= a && !isActive(frames[b])) b--;
  const out = frames.slice(a, b + 1).filter(Boolean)
    .map((f) => ({ ...f, hands: f.hands.map((h) => (h && h[0][1] < REST_Y ? h : null)) }));
  // Ses der næsten kun én hånd ad gangen, er det den samme hånd hele vejen,
  // også når den krydser kroppen og ligner den anden.
  const seen = [0, 1].map((s) => out.filter((f) => f.hands[s]).length);
  const both = out.filter((f) => f.hands[0] && f.hands[1]).length;
  if (both < out.length * 0.25) {
    const main = seen[0] > seen[1] ? 0 : 1;
    for (const f of out) {
      const h = f.hands[main] || f.hands[1 - main];
      f.hands = main ? [null, h] : [h, null];
    }
  }
  for (const side of [0, 1]) {
    let last = -1;
    for (let i = 0; i < out.length; i++) {
      if (!out[i].hands[side]) continue;
      if (last >= 0 && i - last > 1 && out[i].t - out[last].t <= 350) {
        for (let k = last + 1; k < i; k++) out[k].hands[side] = out[last].hands[side];
      }
      last = i;
    }
  }
  return out;
}

export function resample(frames, n = SAMPLES) {
  const t0 = frames[0].t, span = frames[frames.length - 1].t - t0;
  let j = 0;
  return Array.from({ length: n }, (_, i) => {
    const t = t0 + (span * i) / (n - 1);
    while (j < frames.length - 1 && Math.abs(frames[j + 1].t - t) <= Math.abs(frames[j].t - t)) j++;
    return frames[j];
  });
}

/** Spejlvend: gør at venstrehåndede og spejlvendte selfie-videoer også passer. */
export function mirror(frames) {
  const flip = (pts) => pts && pts.map(([x, y, z]) => [-x, y, z]);
  return frames.map((f) => {
    const b = flip(f.body);
    return { t: f.t, body: [b[0], b[2], b[1], b[4], b[3]], hands: [flip(f.hands[1]), flip(f.hands[0])] };
  });
}

function shapeOf(hand) {
  const w = hand[0], m = hand[9];
  const size = Math.hypot(m[0] - w[0], m[1] - w[1], m[2] - w[2]) || 1e-6;
  return hand.map((p) => [(p[0] - w[0]) / size, (p[1] - w[1]) / size, ((p[2] - w[2]) / size) * Z_WEIGHT]);
}

function prepare(frames) {
  // Med kun én hånd er det placeringen, der tæller, ikke om sporingen kaldte den højre.
  const single = !frames.some((f) => f.hands[0] && f.hands[1]);
  return resample(frames).map((f) => (single ? [null, f.hands[0] || f.hands[1]] : f.hands)
    .map((h) => h && { shape: shapeOf(h), pos: h[0] }));
}

function frameCost(a, b) {
  let shape = 0, pos = 0, missing = 0, n = 0;
  for (const s of [0, 1]) {
    const x = a[s], y = b[s];
    if (!x && !y) continue;
    n++;
    if (!x || !y) { missing += MISSING_HAND; continue; }
    let sum = 0;
    for (let i = 1; i < 21; i++) {
      sum += Math.hypot(x.shape[i][0] - y.shape[i][0], x.shape[i][1] - y.shape[i][1], x.shape[i][2] - y.shape[i][2]);
    }
    shape += sum / 20;
    pos += dist2(x.pos, y.pos) * POS_WEIGHT;
  }
  n = n || 1;
  shape /= n; pos /= n; missing /= n;
  return { total: shape + pos + missing, shape, pos, missing };
}

/** Dynamic time warping: tegnene må gerne udføres i forskelligt tempo. */
function dtw(A, B) {
  const n = A.length, band = 6;
  const D = Array.from({ length: n + 1 }, () => new Array(n + 1).fill(null));
  D[0][0] = { total: 0, shape: 0, pos: 0, missing: 0, len: 0 };
  for (let i = 1; i <= n; i++) {
    for (let j = Math.max(1, i - band); j <= Math.min(n, i + band); j++) {
      let p = null;
      for (const q of [D[i - 1][j - 1], D[i - 1][j], D[i][j - 1]]) if (q && (!p || q.total < p.total)) p = q;
      if (!p) continue;
      const c = frameCost(A[i - 1], B[j - 1]);
      D[i][j] = {
        total: p.total + c.total, shape: p.shape + c.shape, pos: p.pos + c.pos,
        missing: p.missing + c.missing, len: p.len + 1,
      };
    }
  }
  const e = D[n][n];
  return { distance: e.total / e.len, shape: e.shape / e.len, pos: e.pos / e.len, missing: e.missing / e.len };
}

export function compare(a, b) {
  const pb = prepare(b);
  const x = dtw(prepare(a), pb), y = dtw(prepare(mirror(a)), pb);
  return x.distance <= y.distance ? x : y;
}

/** Hvor meget må et forsøg afvige? Lært af variationen mellem tegnets egne eksempler. */
export function limitFor(samples) {
  let worst = 0;
  for (let i = 0; i < samples.length; i++) {
    for (let j = i + 1; j < samples.length; j++) worst = Math.max(worst, compare(samples[i], samples[j]).distance);
  }
  return worst ? Math.min(0.55, Math.max(0.32, worst * 1.6)) : DEFAULT_LIMIT;
}

/** signs: [{id, samples, limit}]. Returnerer alle tegn, bedste først. */
export function rank(segment, signs) {
  return signs.filter((s) => s.samples.length).map((sign) => {
    if (sign.check) return { sign, ...sign.check(segment) };
    const best = sign.samples.map((s) => compare(segment, s)).reduce((a, b) => (a.distance <= b.distance ? a : b));
    return { sign, ...best };
  }).sort((a, b) => a.distance - b.distance);
}

/** Frit genkendelse: null når intet passer, eller to tegn ligger for tæt. */
export function recognize(segment, signs, tolerance = 1) {
  const [first, second] = rank(segment, signs);
  if (!first || first.distance > first.sign.limit * tolerance) return null;
  if (second && first.distance > second.distance * 0.92) return null;
  return first;
}

/** Øvelse: var forsøget det ønskede tegn, og hvad skal rettes hvis ikke? */
export function judge(segment, target, signs, tolerance = 1) {
  const ranked = rank(segment, signs);
  const mine = ranked.find((r) => r.sign.id === target.id);
  if (mine.distance <= target.limit * tolerance && (target.builtin ? mine.distance <= ranked[0].distance : ranked[0] === mine)) return { ok: true };
  const other = ranked[0] !== mine && ranked[0].distance <= ranked[0].sign.limit * tolerance ? ranked[0].sign : null;
  const hint = mine.hint || (mine.missing > 0.25 ? 'hands' : mine.pos > mine.shape ? 'position' : 'shape');
  return { ok: false, hint, other, text: mine.text };
}

/** Er hånden flyttet væk fra det sted, hvor sidste tegn blev holdt? */
function movedFrom(held, frame) {
  return frame.hands.some((h) => h && held.hands.every((o) => !o || [0, 8, 20].some((p) => dist2(h[p], o[p]) > 0.18)));
}

/** Finder automatisk hvor et tegn starter og slutter i en strøm af frames. */
export class Segmenter {
  constructor({ needRest = false, stillMs = 650, lostMs = 350, minMs = 350, maxMs = 5000 } = {}) {
    Object.assign(this, { needRest, stillMs, lostMs, minMs, maxMs });
    this.reset();
  }

  reset() { this.state = 'idle'; this.frames = []; this.recent = []; this.lastActive = 0; }

  /** Returnerer et færdigt segment, eller null. t er i millisekunder. */
  push(t, frame) {
    const active = isActive(frame);
    if (active) {
      this.lastActive = t;
      this.recent.push(frame);
      while (this.recent.length && t - this.recent[0].t > this.stillMs) this.recent.shift();
    }
    const lost = !active && t - this.lastActive > this.lostMs;

    if (this.state === 'wait') {           // vent på hvile (eller ny bevægelse i fri tale)
      if (lost) this.reset();
      else if (!this.needRest && active && movedFrom(this.held, frame)) this.begin(frame);
      return null;
    }
    if (this.state === 'idle') {
      if (active) this.begin(frame);
      return null;
    }
    if (active) this.frames.push(frame);
    if (lost) return this.finish(0, true);
    if (active && this.frames.length >= 6 && t - this.frames[0].t > this.stillMs && this.isStill(t)) return this.finish(this.stillMs - 400, false);
    if (t - this.frames[0].t > this.maxMs) return this.finish(0, false);
    return null;
  }

  begin(frame) { this.state = 'sign'; this.frames = [frame]; this.recent = [frame]; }

  isStill(t) {
    const r = this.recent;
    if (r.length < 4 || t - r[0].t < this.stillMs * 0.8) return false;
    // En enlig hånd følges, selv om den skifter mellem at tælle som højre og venstre.
    const single = !r.some((f) => f.hands[0] && f.hands[1]);
    const track = (f, s) => (single ? f.hands[0] || f.hands[1] : f.hands[s]);
    for (const s of single ? [0] : [0, 1]) for (const p of [0, 4, 8, 12, 20]) {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const f of r) {
        const q = track(f, s)?.[p];
        if (!q) continue;
        x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]);
        y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]);
      }
      if (x1 - x0 > 0.13 || y1 - y0 > 0.13) return false;
    }
    return true;
  }

  finish(trimMs, rested) {
    // Klip stilstanden af, men behold nok til at et stillestående tegn tæller med.
    const last = this.frames[this.frames.length - 1].t;
    const end = Math.max(last - trimMs, Math.min(last, this.frames[0].t + this.minMs + 150));
    const seg = cleanSegment(this.frames.filter((f) => f.t <= end));
    const held = this.frames[this.frames.length - 1];
    this.reset();
    if (!rested) { this.state = 'wait'; this.held = held; this.lastActive = held.t; }
    return usable(seg, this.minMs) ? seg : null;
  }
}

export const usable = (seg, minMs = 350) => seg.length >= 4 && seg[seg.length - 1].t - seg[0].t >= minMs;

/** Gør et segment småt nok til at gemme: 20 frames, 3 decimaler, tid fra 0. */
export function pack(segment) {
  const t0 = segment[0].t, span = segment[segment.length - 1].t - t0;
  const round = (pts) => pts && pts.map((p) => p.map((v) => Math.round(v * 1000) / 1000));
  return resample(segment).map((f, i) => ({
    t: Math.round((span * i) / (SAMPLES - 1)), body: round(f.body), hands: f.hands.map(round),
  }));
}

/** Tjek en importeret fil, før den lukkes ind i samlingen. */
export function validSamples(samples) {
  const pts = (a, n) => Array.isArray(a) && a.length === n &&
    a.every((p) => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite));
  return Array.isArray(samples) && samples.length > 0 && samples.length <= 50 && samples.every((s) =>
    Array.isArray(s) && s.length === SAMPLES && s.every((f) => f && Number.isFinite(f.t) && pts(f.body, 5) &&
      Array.isArray(f.hands) && f.hands.length === 2 && f.hands.every((h) => h === null || pts(h, 21))) &&
    s.some((f) => f.hands[0] || f.hands[1]));
}
