// Det danske håndalfabet: figur og kameratjek for hvert bogstav. Håndformerne er
// skrevet i hånden efter Ordbog over Dansk Tegnsprog; ingen billeder eller måledata er med.
import { film, test } from './builtin.js';
import { mirror } from './core.js';

const len = (v) => Math.hypot(...v), gap = (h, a, b) => len(h[a].map((v, i) => v - h[b][i]));

/** Mål den øverste hånd. Længder er i forhold til håndens egen størrelse. */
const measure = (flip) => (frame) => {
  const h = frame.hands.filter(Boolean).sort((a, b) => a[9][1] - b[9][1])[0];
  if (!h || h[9][1] > 0.75) return null;
  const s = gap(h, 9, 0) || 1, d = (a, b) => gap(h, a, b) / s, x = flip ? -1 : 1;
  const reach = [8, 12, 16, 20].map((i) => d(i, 0));
  const straight = [5, 9, 13, 17].map((i) => gap(h, i, i + 3) / (gap(h, i, i + 1) + gap(h, i + 1, i + 2) + gap(h, i + 2, i + 3) || 1));
  const out = reach.map((r, i) => r > (i === 3 ? 1.25 : 1.5) && straight[i] > 0.92);
  return {
    d, reach, straight, out, in: reach.map((r) => r < 1.28),
    dir: [0, 1].map((k) => (h[8][k] - h[5][k]) / s), up: h[9][1] < h[0][1] - 0.6 * s,
    cross: (h[8][0] - h[12][0]) / ((h[5][0] - h[9][0]) || 0.001),
    wx: h[9][0] * x, y: h[9][1], pinkyX: h[20][0], pinkyY: h[20][1],
  };
};
const only = (h, ...fingers) => [0, 1, 2, 3].every((i) => (fingers.includes(i) ? h.out[i] : h.in[i]));
const down = (h) => h.dir[1] > 0.6 && h.dir[1] > Math.abs(h.dir[0]);
const fist = (h) => h.in.every(Boolean) && h.up;
const ring = (h) => h.d(4, 8) < 0.45 && h.d(4, 12) < 0.5 && !h.out[1] && h.reach[1] > 1 && h.up;
const hook = (h) => h.up && h.reach[0] > 1.15 && h.straight[0] < 0.94 && h.dir[1] < -0.2 && h.in[1] && h.in[2] && h.in[3] && h.reach[0] > h.reach[1] + 0.3;
const thumbUp = (h) => fist(h) && h.d(4, 17) > 0.95 && h.d(4, 0) > 1.15;
const pinky = (h) => h.up && h.in[0] && h.in[1] && h.in[2] && h.straight[3] > 0.92 && h.reach[3] > h.reach[2] + 0.4;

/** Er hånden kørt rundt i en cirkel? Regnes kun, mens hånden er oppe. */
function circled(seen) {
  const top = Math.min(...seen.map((h) => h.y)), p = seen.filter((h) => h.y < top + 0.32);
  const cx = p.reduce((a, h) => a + h.wx, 0) / p.length, cy = p.reduce((a, h) => a + h.y, 0) / p.length;
  let turn = 0, size = 0;
  p.forEach((h, i) => {
    size += Math.hypot(h.wx - cx, h.y - cy) / p.length;
    if (!i) return;
    const a = Math.atan2(h.y - cy, h.wx - cx) - Math.atan2(p[i - 1].y - cy, p[i - 1].wx - cx);
    turn += Math.atan2(Math.sin(a), Math.cos(a));
  });
  return size > 0.04 && Math.abs(turn) > 4;
}

// ---------- figurens håndformer ----------
const I = 0, O = [0.8, 0.95, 0.7], UP = [0.08, -1, 0], OUT = [0, 0, -1], IN = [0, 0, 1], TURN = [0.7, 0, -0.7], DOWN = [0.45, 0.85, 0];
const HIGH = [-0.58, 0.45, -0.3], LOW = [-0.72, 0.05, -0.3];
const pose = (shape, f = UP, n = OUT, wrist = f === DOWN ? LOW : HIGH) => ({ right: { wrist, f, n, shape } });
const moved = (p, list) => list.map(([x, y, more = {}], i) => ({
  right: { ...p.right, ...more, wrist: [p.right.wrist[0] + x, p.right.wrist[1] + y, p.right.wrist[2]] }, move: i ? 240 : 500, hold: i ? 20 : 250 }));
const OVER = [0.8, -0.1, 0.5];
const FIST = pose({ curl: [1, 1, 1, 1], tip: [1.25, 0.55, 0.1] });
const PINKY = pose({ curl: [1, 1, 1, I], tip: [0.85, 0.15, 0.5] });
const HOOK = { curl: [[0.3, 0.9, 0.6], 1, 1, 1], tip: [0.95, 0.05, 0.5] };
const last = (list) => { list[list.length - 1].hold = 600; return list; };

// Bogstav: [forklaring, tjek af håndformen, figur, evt. bevægelse]
const LETTERS_DEF = {
  A: ['Knyt hånden, og hold tommelfingeren strakt op langs siden.', thumbUp, FIST],
  B: ['Hold alle fingre strakt og samlet opad, og læg tommelfingeren ind foran håndfladen.', (h) => h.up && h.out.every(Boolean) && h.d(8, 12) < 0.33 && h.d(4, 17) < 0.85, pose({ curl: [I, I, I, I], fan: [-0.06, 0, 0.03, 0.08], tip: [0.75, 0, 0.25] })],
  C: ['Bøj fingrene og tommelfingeren som et C.', (h) => h.up && h.reach.every((r) => r > 1.2) && h.d(8, 12) < 0.28 && h.d(4, 8) > 0.5 && h.d(4, 17) > 0.85 && h.straight[0] + h.straight[1] < 1.88, pose({ curl: Array(4).fill([0.5, 0.65, 0.5]), fan: [-0.1, 0, 0.1, 0.15], tip: [0.75, 0.3, 0.95] }, UP, TURN)],
  D: ['Stræk pegefingeren opad, og saml de andre fingerspidser mod tommelfingeren.', (h) => h.up && h.out[0] && h.dir[1] < -0.5 && !h.out[1] && !h.out[2] && h.d(4, 12) < 0.5 && h.reach[2] > 0.75 && h.straight[1] < 0.87, pose({ curl: [I, O, O, O], tip: 1 }, UP, [0.4, 0, -0.9])],
  E: ['Bøj alle fingre ned mod håndfladen, og læg tommelfingeren ind under dem.', (h) => fist(h) && h.d(4, 17) < 0.75 && h.reach[1] > 0.95 && h.d(4, 14) > 0.35, pose({ curl: Array(4).fill([0.35, 2, 1.1]), tip: [0.6, -0.05, 0.45] })],
  F: ['Saml pegefinger og tommelfinger, og stræk de tre andre fingre opad.', (h) => h.up && h.d(4, 8) < 0.5 && h.out[1] && h.out[2] && h.out[3], pose({ curl: [[0.6, 0.8, 0.6], I, I, I], fan: [0.55, 0.1, -0.05, -0.2], tip: 0 })],
  G: ['Peg vandret ind foran kroppen med pegefingeren, og hold tommelfingeren lige under den.', (h) => h.up && h.reach[0] > 1.1 && h.straight[0] > 0.92 && h.in[1] && h.in[2] && h.in[3] && h.dir[0] > 0.4 && Math.abs(h.dir[1]) < 0.45 && h.d(4, 8) < 0.7, pose({ curl: [[1.5, 0, 0], 1, 1, 1], tip: [0.62, 0.3, 0.9] }, UP, [1, 0, -0.35])],
  H: ['Stræk pegefinger og langfinger samlet, og peg ind foran kroppen med håndryggen fremad.', (h) => only(h, 0, 1) && h.dir[0] > 0.6 && Math.abs(h.dir[1]) < h.dir[0] && h.d(8, 12) < 0.4, pose({ curl: [I, I, 1, 1], fan: [-0.05, 0.05, 0, 0], tip: [0.8, 0.1, 0.4] }, [0.95, -0.35, 0], IN)],
  I: ['Stræk kun lillefingeren opad.', (h) => pinky(h) && h.d(4, 10) < 0.62, PINKY],
  J: ['Stræk lillefingeren, og tegn et J i luften: ned og ind i en krog.', pinky, last(moved(PINKY, [[0, -0.12], [0, 0.12], [0.1, 0.2, { f: [0.35, -0.95, 0] }], [0.22, 0.12, { f: [0.6, -0.8, 0] }]])),
    { steps: [[() => true, ''], [(h, p) => h.pinkyY > p.pinkyY + 0.1, 'Tegn J: før lillefingeren nedad.'], [(h, p) => h.pinkyX > p.pinkyX + 0.06, 'Slut J med en krog ind foran kroppen.']] }],
  K: ['Stræk pegefingeren opad, peg skråt frem med langfingeren, og sæt tommelfingeren på langfingeren.', (h) => h.up && h.out[0] && h.dir[1] < -0.5 && h.straight[1] > 0.87 && h.reach[1] > 1.15 && h.d(4, 12) < 0.55 && h.d(8, 12) > 0.45 && h.in[2] && h.in[3], pose({ curl: [I, [0.9, 0, 0], 1, 1], tip: [1.35, 0.1, 0.5] }, UP, TURN)],
  L: ['Stræk pegefingeren opad og tommelfingeren ud til siden, så de danner et L.', (h) => h.up && only(h, 0) && h.dir[1] < -0.5 && h.d(4, 17) > 1.05 && h.d(4, 12) > 0.55, pose({ curl: [I, 1, 1, 1], tip: [0.6, 1.15, 0.1] })],
  M: ['Peg nedad med fire samlede fingre, og stik tommelfingeren ud til siden.', (h) => down(h) && h.out.every(Boolean) && h.d(4, 8) > 0.75 && h.d(8, 12) < 0.4, pose({ curl: [I, I, I, I], fan: [-0.05, 0, 0.03, 0.06], tip: [0.75, 1, 0.1] }, DOWN, IN)],
  N: ['Peg nedad med pegefinger og langfinger samlet, og stik tommelfingeren ud til siden.', (h) => down(h) && only(h, 0, 1) && h.d(4, 8) > 0.75, pose({ curl: [I, I, 1, 1], fan: [-0.05, 0.05, 0, 0], tip: [0.75, 1, 0.1] }, DOWN, IN)],
  O: ['Saml alle fingerspidser mod tommelfingeren, så hånden danner et O.', ring, pose({ curl: [O, O, O, O], fan: [-0.1, 0, 0.1, 0.2], tip: 0 }, UP, TURN)],
  P: ['Peg nedad med de tre yderste fingre, og saml pegefinger og tommelfinger ude til siden.', (h) => !h.up && h.out[1] && h.out[2] && h.straight[3] > 0.9 && h.d(4, 8) < 0.7 && h.d(8, 12) > 0.6, pose({ curl: [[0.5, 0.5, 0.3], I, I, I], fan: [0.95, 0, 0, 0.03], tip: 0 }, DOWN, IN)],
  Q: ['Peg nedad med pegefinger og tommelfinger tæt ved hinanden, og fold resten.', (h) => down(h) && h.out[0] && h.in[1] && h.in[2] && h.d(4, 8) < 0.75, pose({ curl: [I, 1, 1, 1], tip: [1.5, 0.55, 0.3] }, DOWN, IN)],
  R: ['Stræk pegefinger og langfinger opad, og kryds dem.', (h) => h.up && only(h, 0, 1) && h.dir[1] < -0.5 && h.cross < 0.32 && h.d(8, 12) < 0.5, pose({ curl: [I, I, 1, 1], fan: [-0.3, 0.3, 0, 0], tip: OVER })],
  S: ['Knyt hånden, og læg tommelfingeren hen over fingrene.', (h) => fist(h) && h.d(4, 17) < 0.85 && h.d(4, 14) < 0.42, pose({ curl: [1, 1, 1, 1], tip: [0.72, -0.12, 0.62] })],
  T: ['Peg vandret ind foran kroppen med pegefingeren, og stræk tommelfingeren opad.', (h) => h.out[0] && h.in[1] && h.in[2] && h.in[3] && h.dir[0] > 0.6 && Math.abs(h.dir[1]) < h.dir[0] && h.d(4, 8) > 0.9, pose({ curl: [I, 1, 1, 1], tip: [0.9, 1.1, 0] }, [1, -0.1, -0.2], IN)],
  U: ['Stræk pegefinger og langfinger samlet opad.', (h) => h.up && only(h, 0, 1) && h.dir[1] < -0.5 && h.d(8, 12) < 0.32 && h.cross > 0.28, pose({ curl: [I, I, 1, 1], fan: [-0.08, 0.02, 0, 0], tip: OVER })],
  V: ['Stræk pegefinger og langfinger opad, og spred dem.', (h) => h.up && only(h, 0, 1) && h.dir[1] < -0.5 && h.d(8, 12) > 0.3 && h.cross > 1, pose({ curl: [I, I, 1, 1], fan: [0.22, -0.12, 0, 0], tip: OVER })],
  W: ['Stræk pegefinger, langfinger og ringfinger opad, og spred dem.', (h) => h.up && only(h, 0, 1, 2), pose({ curl: [I, I, I, 1], fan: [0.25, 0, -0.2, 0], tip: [0.75, -0.25, 0.5] })],
  X: ['Bøj pegefingeren som en krog, og fold resten.', hook, pose(HOOK, UP, [0.6, 0, -0.8])],
  Y: ['Stræk tommelfinger og lillefinger, og fold resten.', (h) => pinky(h) && h.d(4, 10) > 0.52, pose({ curl: [1, 1, 1, I], fan: [0, 0, 0, -0.25], tip: [0.75, 1.1, 0] })],
  Z: ['Bøj pegefingeren som en krog, og tegn et Z i luften.', hook, last(moved(pose(HOOK, UP, [0.6, 0, -0.8]), [[0.15, -0.15], [-0.17, -0.15], [0.15, 0.17], [-0.17, 0.17]])),
    { steps: [[() => true, ''], [(h, p) => h.wx < p.wx - 0.1, 'Tegn Z: start med en streg ud til siden.'], [(h, p) => h.wx > p.wx + 0.08 && h.y > p.y + 0.06, 'Tegn Z: før så hånden skråt ned og ind.'], [(h, p) => h.wx < p.wx - 0.08, 'Slut Z med en streg ud til siden.']] }],
  Æ: ['Spred alle fem fingre, og bøj dem let.', (h) => h.up && h.reach.every((r) => r > 1.3) && h.straight.every((v) => v > 0.8) && h.d(4, 17) > 0.9 && h.d(4, 8) > 0.5 && h.d(8, 12) > 0.28, pose({ curl: Array(4).fill([0.25, 0.4, 0.3]), fan: [0.3, 0.08, -0.12, -0.3], tip: [0.75, 1.05, 0.3] })],
  Ø: ['Form hånden som et O, og før den skråt opad og ud til siden.', ring, last(moved(pose({ curl: [O, O, O, O], fan: [-0.1, 0, 0.1, 0.2], tip: 0 }, UP, [1, 0, -0.25]), [[0.18, 0.1], [-0.22, -0.32]])),
    { steps: [[(h) => h.y < 0.5, ''], [(h, p) => h.wx < p.wx - 0.14 && h.y < p.y - 0.1, 'Før O-hånden skråt opad og ud til siden.']] }],
  Å: ['Knyt hånden med tommelfingeren op som A, og tegn en lille cirkel.', thumbUp, last(moved(FIST, Array.from({ length: 10 }, (_, i) => [0.13 * Math.sin((-i * 2 * Math.PI) / 8), 0.13 * Math.cos((i * 2 * Math.PI) / 8) - 0.05]))),
    { path: circled, pathHint: 'Tegn en lille cirkel med hånden.' }],
};

export function checkLetter(letter, segment) {
  const [how, form,, move] = LETTERS_DEF[letter];
  const run = (seg, flip) => test({ form, formHint: how, steps: [[() => true, how]], hold: move ? 0 : 0.3, ...move, measure: measure(flip) }, seg);
  const a = run(segment, false);
  if (a.distance < 1) return a;
  const b = [false, true].map((flip) => run(mirror(segment), flip)).find((r) => r.distance < 1);   // venstrehåndede
  return b || a;
}
export const LETTERS = Object.entries(LETTERS_DEF).map(([word, [how,, figure, move]]) => ({
  id: `abc-${word}`, word, letter: true, builtin: true, how, face: `Munden siger "${word}". Hold hånden roligt foran skulderen.`, mimic: 'neutral',
  captions: [how], trail: move && { J: 20, Z: 8, Ø: 8, Å: 4 }[word], samples: [film([figure].flat())],
  check: (segment) => checkLetter(word, segment), limit: 0.42, clip: null, right: 0, wrong: 0,
}));
