// Tegn, appen kan fra start. De er alle pegninger, så de kan tjekkes med regler
// (hvor er hånden, og hvor peger fingeren?) i stedet for optagelser.
import { SIGNS } from './lesson.js';

const sub = (a, b) => a.map((v, i) => v - b[i]);
const len = (v) => Math.hypot(...v);
const unit = (v) => v.map((x) => x / (len(v) || 1));

/** Kunstig pegende hånd i krops-enheder. dir = hvor pegefingeren peger hen. */
export function pointingHand(tip, dir) {
  const f = unit(dir);
  const s = Math.abs(f[1]) > 0.9 ? [1, 0, 0] : unit([-f[0] * f[1], 1 - f[1] * f[1], -f[2] * f[1]]);
  const flat = [[0, 0], [0.3, -0.35], [0.6, -0.45], [0.8, -0.25], [0.85, 0], [0.95, -0.25], [1.4, -0.28], [1.65, -0.29], [1.9, -0.3]];
  for (const y of [0, 0.22, 0.42]) flat.push([1, y], [1.25, y], [1, y + 0.03], [0.8, y + 0.02]);
  const size = 0.3, at = ([a, b]) => f.map((v, i) => (v * a + s[i] * b) * size);
  const origin = sub(tip, at(flat[8]));
  return flat.map((p) => at(p).map((v, i) => v + origin[i]));
}

function pointing(h) {
  const wrist = h[0], reach = (i) => len(sub(h[i], wrist));
  const size = reach(9) || 1;
  const folded = [[12, 10], [16, 14], [20, 18]].filter(([t, p]) => reach(t) < reach(p) * 1.1).length;
  const d = sub(h[8], h[5]).map((v) => v / size);
  return { finger: folded >= 2 && len(d) > 0.45, d, tip: h[8] };
}
const inFront = (p) => Math.abs(p[0]) < 0.6 && p[1] > -0.35 && p[1] < 1.1;
const RULES = {
  jeg: ({ d, tip }) => Math.abs(tip[0]) < 0.35 && tip[1] > -0.1 && tip[1] < 0.85 && d[2] > -0.35 && Math.abs(d[1]) < 0.8,
  du: ({ d, tip }) => inFront(tip) && d[2] < -0.45 && Math.hypot(d[0], d[1]) < 0.75,
  'han eller hun': ({ d, tip }) => Math.abs(tip[0]) > 0.5 && d[0] * Math.sign(tip[0]) > 0.4 && Math.abs(d[1]) < 0.7,
};

function check(word, segment) {
  const seen = segment.flatMap((f) => f.hands.filter(Boolean)).map(pointing);
  const share = (fn) => seen.filter(fn).length / (seen.length || 1);
  if (share((p) => p.finger) < 0.35) return { distance: 1, hint: 'finger' };
  return share((p) => p.finger && RULES[word](p)) >= 0.35 ? { distance: 0.25 } : { distance: 1, hint: 'direction' };
}

const POSES = {
  jeg: { tip: [-0.05, 0.4, -0.2], dir: [0.85, -0.1, 0.5], elbow: [-0.85, 0.8, 0] },
  du: { tip: [-0.25, 0.3, -1], dir: [0.1, 0.05, -1], elbow: [-0.65, 0.75, 0] },
  'han eller hun': { tip: [-1.35, 0.25, -0.2], dir: [-1, -0.05, -0.15], elbow: [-0.75, 0.7, 0] },
};
/** Tegnet udført som frames: hånden løftes fra hvile og holdes. */
export function demo(word) {
  const { tip, dir, elbow } = POSES[word];
  return Array.from({ length: 20 }, (_, i) => {
    const up = Math.min(1, i / 7), k = up * up * (3 - 2 * up);
    const mix = (from, to) => to.map((v, j) => from[j] + (v - from[j]) * k);
    return {
      t: i * 80,
      body: [[0, -0.75, 0], [0.5, 0, 0], [-0.5, 0, 0], [0.62, 0.8, 0], mix([-0.62, 0.8, 0], elbow)],
      hands: [null, pointingHand(mix([-0.6, 1.25, -0.2], tip), dir)],
    };
  });
}

export const BUILTIN = SIGNS.map(({ word, hand, face }) => ({
  id: `std-${word}`, word, builtin: true, how: `✋ ${hand} 🙂 ${face}`,
  samples: [demo(word)], check: (segment) => check(word, segment), limit: 0.42, clip: null, right: 0, wrong: 0,
}));
