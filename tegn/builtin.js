// Tegn, appen kan fra start. Hvert tegn er beskrevet i trin (håndform, sted og
// retning). Trinene bruges både til figuren og til at tjekke brugeren.
// Alt er skrevet i hånden ud fra kilderne; der er ingen video eller måledata med.
import { LESSONS } from './lesson.js';
import { mirror } from './core.js';

const sub = (a, b) => a.map((v, i) => v - b[i]);
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
const len = (v) => Math.hypot(...v);
const unit = (v) => v.map((x) => x / (len(v) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

// ---------- figurens hænder ----------
// Håndform: hvor bøjet hver finger er (0 = strakt, 1 = foldet) og tommelen (0 = inde, 1 = ude).
const SHAPES = {
  flat: { curl: [0, 0, 0, 0], thumb: 0.35 }, spread: { curl: [0, 0, 0, 0], thumb: 1, spread: 2.2 },
  point: { curl: [0, 1, 1, 1], thumb: 0 }, L: { curl: [0, 1, 1, 1], thumb: 1 }, hook: { curl: [0.45, 1, 1, 1], thumb: 0.3 },
  pinky: { curl: [1, 1, 1, 0], thumb: 0 }, pinch: { curl: [0.5, 0.85, 1, 1], thumb: 0.3 }, C: { curl: Array(4).fill([0.5, 0.65, 0.5]), fan: [-0.1, 0, 0.1, 0.15], tip: [0.75, 0.3, 0.95] },
};
const SIDE = [0.28, 0.02, -0.2, -0.4];                     // knoernes plads på tværs af hånden
const fingerPath = (i, bend, fan) => {
  let p = [i === 3 ? 0.88 : 0.97, SIDE[i], 0], angle = 0;
  return [p, ...[0.45, 0.28, 0.22].map((l, j) => {
    angle += bend[j];
    p = add(p, [Math.cos(angle), fan, Math.sin(angle)], l * [1, 1.08, 1, 0.8][i]);
    return p;
  })];
};
/** Gør en håndform klar: bøjning af hvert led, spredning og tommelens spids (frem, side, ind). */
function solve(shape) {
  if (shape.bend) return shape;
  const { curl, thumb, spread = 1, fan, tip } = typeof shape === 'string' ? SHAPES[shape] : shape;
  const bend = curl.map((c) => (Array.isArray(c) ? c : [1.45 * c, 1.75 * c, 1.1 * c]));
  const fans = fan || curl.map((c, i) => SIDE[i] * 0.35 * spread * (1 - (Array.isArray(c) ? 0 : c)));
  // tip kan være et tal: tommelen rører så spidsen af den finger.
  const at = typeof tip === 'number' ? add(fingerPath(tip, bend[tip], fans[tip])[3], [-0.08, 0.04, 0.02])
    : tip || [0.9, 0.2 + 0.7 * thumb, 0.15];
  return { bend, fan: fans, tip: at };
}
/** tip = pegefingerens spids (eller wrist = håndleddet), f = håndens retning, n = hvor håndfladen vender hen. */
export function hand({ tip, wrist, f, n, shape }, left = false) {
  const h = solve(shape);
  const F = unit(f), S = unit(left ? cross(n, F) : cross(F, n)), N = unit(left ? cross(F, S) : cross(S, F));
  const root = [0.3, 0.3, 0.05], local = [[0, 0, 0], root];
  local.push(add(mix(root, h.tip, 0.42), [0, 0.06, 0]), add(mix(root, h.tip, 0.75), [0, 0.05, 0]), h.tip);
  h.bend.forEach((b, i) => local.push(...fingerPath(i, b, h.fan[i])));
  const size = 0.27, pts = local.map(([a, b, c]) => add(add(add([0, 0, 0], F, a * size), S, b * size), N, c * size));
  const origin = wrist || sub(tip, pts[8]);
  return pts.map((p) => add(origin, p));
}

// ---------- måling af brugerens hånd ----------
/** Alt måles på den løftede hånd og i forhold til næsen. */
function measure(frame) {
  const all = frame.hands.filter(Boolean).map((h) => {
    const size = len(sub(h[9], h[0])) || 1, tip = h[8], nose = frame.body[0];
    const reach = [8, 12, 16, 20].map((i) => len(sub(h[i], h[0])) / size);
    const straight = [5, 9, 13, 17].map((i) => len(sub(h[i + 3], h[i])) / (len(sub(h[i + 1], h[i])) + len(sub(h[i + 2], h[i + 1])) + len(sub(h[i + 3], h[i + 2])) || 1));
    const a = sub(h[5], h[0]), b = sub(h[17], h[0]);
    const others = Math.max(reach[1], reach[2], reach[3]);
    return {
      x: (h[0][0] + h[5][0] + h[17][0]) / 3, y: (h[0][1] + h[5][1] + h[17][1]) / 3, tip,
      nx: tip[0] - nose[0], ny: tip[1] - nose[1],
      d: sub(h[8], h[5]).map((v) => v / size), up: (h[0][1] - h[9][1]) / size,
      palm: (a[0] * b[1] - a[1] * b[0]) / size / size,          // < 0: håndfladen mod kameraet
      roll: (h[17][1] - h[5][1]) / size,                          // hvilken side af hånden er øverst
      curve: straight.reduce((p, q) => p + q) / 4,
      gap: len(sub(h[4], h[8])) / size,
      point: straight[0] > 0.8 && reach[0] > others + 0.35,
      flat: reach.every((r) => r > 1.25) && straight.every((s) => s > 0.75),
      pinky: straight[3] > 0.85 && straight[1] < 0.87 && straight[2] < 0.87 && reach[3] > reach[2] + 0.3,
      bent: straight[1] < 0.75 && straight[2] < 0.75,
    };
  }).sort((p, q) => p.y - q.y);
  const [main, other] = all;
  // Sporingen kan finde samme hånd to gange; så er der kun én.
  if (main) main.other = other && Math.hypot(main.x - other.x, main.y - other.y) > 0.15 ? other : null;
  return main;
}

// ---------- tegnene ----------
// steps: hvert trin er [test, hjælp hvis det mangler]. De skal komme i rækkefølge.
// pose: figurens stillinger; right/left = hænderne, move = ms om at nå derhen.
const UP = [0, -1, 0], OUT = [0, 0, -1], IN = [0, 0, 1];
const apart = (h) => (h.other ? Math.hypot(h.x - h.other.x, h.y - h.other.y) : 0);
const near = (h) => h.other && apart(h) < 0.85;
const SIGNS = {
  jeg: {
    form: (h) => h.point, formHint: 'finger',
    steps: [[(h) => Math.abs(h.tip[0]) < 0.4 && h.tip[1] > -0.15 && h.tip[1] < 0.7 && h.d[0] > 0.35, 'Peg ind på midten af dit bryst.']],
    pose: [{ right: { tip: [-0.05, 0.3, -0.15], f: [0.9, -0.2, 0.35], n: [0.35, 0, -0.9].map((v) => -v), shape: 'point' } }],
  },
  du: {
    form: (h) => h.point, formHint: 'finger',
    steps: [[(h) => h.d[2] < -0.3 && h.d[1] > -0.35 && -h.d[2] > 0.5 * Math.abs(h.d[0]) && h.d[0] < 0.4 && h.ny > 0.45, 'Peg lige frem mod kameraet.']],
    pose: [{ right: { tip: [-0.55, 0.3, -1], f: [-0.1, 0.05, -1], n: [0, 1, 0], shape: 'point' } }],
  },
  'han eller hun': {
    form: (h) => h.point, formHint: 'finger',
    steps: [[(h) => h.tip[0] < -0.5 && h.d[0] < -0.4 && Math.abs(h.d[1]) < 0.7 && -h.d[2] < 0.5 * -h.d[0], 'Peg ud til siden.']],
    pose: [{ right: { tip: [-1.35, 0.25, -0.2], f: [-1, -0.05, -0.1], n: [0, 1, 0], shape: 'point' } }],
  },
  allerede: {
    never: [(h) => h.d[0] < -0.5 || h.d[0] > 0.55, 'Hold pegefingeren opad hele tiden, ikke ud til siden.'],
    form: (h) => h.point, formHint: 'finger',
    steps: [[(h) => h.d[1] < -0.5 && h.ny > 0.1, 'Start med pegefingeren opad foran skulderen.'],
      [(h, p) => h.y > p.y + 0.1 && h.ny > 0.35 && h.d[0] < 0.35, 'Slut med et kort ryk nedad og fremad.']],
    pose: [{ right: { tip: [-0.5, -0.2, -0.3], f: UP, n: [1, 0, 0], shape: 'point' } },
      { right: { tip: [-0.65, 0.15, -0.6], f: [-0.25, -0.8, -0.5], n: [1, 0, 0], shape: 'point' }, move: 200 }],
  },
  nem: {
    form: (h) => h.flat, formHint: 'flat',
    steps: [[(h) => Math.abs(h.nx) < 0.35 && Math.abs(h.ny) < 0.35, 'Start med at røre næsen med pegefingeren.'],
      [(h) => near(h) && h.y > 0.15, 'Slut med at lægge hånden ned i den anden hånds åbne håndflade.']],
    pose: [{ right: { tip: [0, -0.7, -0.35], f: [0.5, -0.85, 0], n: [0.3, 0.2, 0.9], shape: 'spread' }, left: { tip: [-0.1, 0.65, -0.4], f: [-0.95, 0, -0.2], n: UP, shape: 'flat' } },
      { right: { tip: [0.2, 0.5, -0.45], f: [0.95, 0.1, -0.2], n: UP, shape: 'spread' }, left: { tip: [-0.1, 0.65, -0.4], f: [-0.95, 0, -0.2], n: UP, shape: 'flat' }, move: 450 }],
  },
  nogenlunde: {
    hold: 0, share: 0.4,
    form: (h) => h.flat && !h.other && h.y > -0.15 && h.up < 0.9 && h.x < -0.6, formHint: 'flat',
    steps: [[() => true, 'Hold hånden åben foran kroppen med håndfladen nedad.'],
      [(h, p) => Math.abs(h.roll - p.roll) > 0.35, 'Vip hånden fra side til side.'],
      [(h, p) => Math.abs(h.roll - p.roll) > 0.35, 'Vip hånden et par gange fra side til side.']],
    pose: [0.75, -0.75, 0.75, -0.75].map((x) => (
      { right: { tip: [-0.75, 0.25, -0.6], f: [-0.45, -0.2, -0.85], n: [x, 0.7, -0.3], shape: 'spread' }, move: 320, hold: 60 })),
  },
  'endnu ikke': {
    form: (h) => h.gap < 0.75 && !h.flat && !h.pinky && h.up > 0.6, formHint: 'pinch',
    steps: [[(h) => h.y < 0.4 && h.ny > 0.3, 'Start med hånden oppe foran skulderen.'],
      [(h, p) => h.y > p.y + 0.15 && h.x < p.x - 0.1, 'Før hånden skråt nedad og udad.']],
    pose: [{ right: { tip: [-0.3, -0.05, -0.35], f: UP, n: [0.4, 0, 0.9], shape: 'pinch' } },
      { right: { tip: [-0.8, 0.45, -0.45], f: UP, n: [0.4, 0, 0.9], shape: 'pinch' }, move: 350 }],
  },
  hej: {
    form: (h) => h.flat, formHint: 'flat',
    steps: [[(h) => h.nx > -0.75 && h.ny < 0.2, 'Start med hånden ved panden.'],
      [(h, p) => h.nx < p.nx - 0.2 && h.nx < -0.6 && h.ny < 0.3 && h.palm < -0.1, 'Før hånden ud til siden fra panden.']],
    pose: [{ right: { tip: [-0.35, -0.95, -0.2], f: [0.45, -0.9, 0], n: OUT, shape: 'flat' } },
      { right: { tip: [-1.0, -0.8, -0.35], f: UP, n: OUT, shape: 'flat' }, move: 350 }],
  },
  tak: {
    form: (h) => h.point || h.flat || h.gap > 0.8, formHint: 'L',
    steps: [[(h) => h.d[0] > 0.1 && h.ny > 0.4, 'Start med pegefingeren pegende ind foran kroppen.'],
      [(h) => h.d[0] < -0.35 && h.d[2] > -0.75 && h.ny > 0.4 && h.x < -0.45 && !h.other, 'Drej hånden, så pegefingeren svinger udad.']],
    pose: [{ right: { tip: [-0.2, 0.15, -0.3], f: [0.75, -0.6, 0], n: IN, shape: 'L' } },
      { right: { tip: [-0.8, 0.2, -0.4], f: [-0.7, -0.65, -0.2], n: OUT, shape: 'L' }, move: 350 }],
  },
  ja: {
    form: (h) => h.pinky, formHint: 'pinky',
    steps: [[(h) => h.palm < -0.1, 'Start med håndfladen ud mod kameraet.'],
      [(h) => h.palm > 0.1, 'Drej hånden, så håndfladen vender ind mod dig selv.']],
    pose: [{ right: { tip: [-0.55, 0.3, -0.3], f: UP, n: OUT, shape: 'pinky' } },
      { right: { tip: [-0.6, 0.3, -0.3], f: UP, n: IN, shape: 'pinky' }, move: 350 }],
  },
  nej: {
    hold: 0.1,
    form: (h) => h.point || h.bent, formHint: 'L',
    steps: [[(h) => h.point && h.d[0] > 0.4 && h.d[1] > -0.25 && h.ny > 0.5, 'Start med pegefingeren pegende ind foran kroppen, lidt nedad.'],
      [(h, p) => h.y < p.y - 0.08 && h.up > 0.6 && h.gap < 0.75 && h.palm > 0.2 && h.ny > 0.2, 'Sving hånden op, og bøj pegefingeren ind mod dig selv.']],
    pose: [{ right: { tip: [-0.1, 0.55, -0.3], f: [0.85, 0.5, 0], n: IN, shape: 'L' } },
      { right: { tip: [-0.65, -0.1, -0.3], f: UP, n: IN, shape: 'hook' }, move: 300 }],
  },
  undskyld: {
    never: [(h) => h.ny < 0.35, 'Hold hænderne foran brystet, ikke oppe ved ansigtet.'],
    form: (h) => h.flat, formHint: 'flat',
    steps: [[(h) => Math.abs(h.x) < 0.45 && h.up > 0.6 && h.ny > 0.35 && h.ny < 1.15 && apart(h) < 0.35, 'Hold håndfladerne mod hinanden midt foran brystet.']],
    pose: [0, 0.14, 0, 0.14].map((d, i) => ({
      right: { tip: [-0.06, 0.05 + d, -0.35], f: [0.25, -0.95, 0], n: [1, 0.2, 0], shape: 'flat' },
      left: { tip: [0.02, 0.05 + d, -0.35], f: [-0.25, -0.95, 0], n: [-1, 0.2, 0], shape: 'flat' }, move: i ? 220 : 500, hold: 40 })),
  },
  hjælpe: {
    form: (h) => h.flat, formHint: 'flat',
    steps: [[(h) => h.y > 0.3 && (!h.other || near(h)), 'Start med begge hænder flade og samlet ved maven.'],
      [(h, p) => near(h) && apart(h) > 0.22 && Math.min(h.up, h.other.up) < 0.8 && h.y < p.y - 0.12, 'Løft begge hænder sammen op foran brystet.']],
    pose: [{ right: { tip: [-0.35, 0.85, -0.45], f: [0.7, -0.35, -0.3], n: [0.2, -0.9, -0.3], shape: 'flat' }, left: { tip: [-0.4, 0.75, -0.5], f: [-0.95, -0.2, 0], n: [0, -0.5, 0.85], shape: 'flat' } },
      { right: { tip: [-0.35, 0.0, -0.45], f: [0.6, -0.75, 0], n: [0.4, 0.3, 0.85], shape: 'flat' }, left: { tip: [-0.4, 0.05, -0.5], f: [-0.85, -0.5, 0], n: [0, 0, 1], shape: 'flat' }, move: 500 }],
  },
  mere: {
    never: [(h) => h.ny < 0.1, 'Løft kun hånden til skulderen, ikke op til ansigtet.'],
    hold: 0.04,
    form: (h) => h.flat, formHint: 'flat',
    steps: [[(h) => h.y > 0.25, 'Start med hånden nede ved maven.'],
      [(h, p) => h.y < p.y - 0.2 && h.up > 0.6 && h.palm < -0.15 && h.x < -0.4 && h.ny > 0.25, 'Løft hånden op ved skulderen med håndfladen frem.']],
    pose: [{ right: { tip: [-0.2, 0.75, -0.35], f: [0.8, 0.3, -0.3], n: [0, 0.4, 0.9], shape: 'flat' } },
      { right: { tip: [-0.6, -0.3, -0.4], f: UP, n: OUT, shape: 'flat' }, move: 400 }],
  },
  spise: {
    form: (h) => h.gap < 0.7 && !h.flat, formHint: 'pinch',
    steps: [[(h) => Math.abs(h.nx) < 0.3 && h.ny > -0.1 && h.ny < 0.45, 'Før fingerspidserne hen til munden.']],
    pose: [0, 0.16, 0, 0.16].map((d, i) => ({ right: { tip: [-0.08 - d, -0.5 + d, -0.35], f: [0.15, -0.95, 0], n: [0.3, 0, 0.9], shape: 'pinch' }, move: i ? 220 : 500, hold: 60 })),
  },
  drikke: {
    form: (h) => !h.point && !h.bent && h.gap > 0.65 && !h.pinky, formHint: 'C',
    steps: [[(h) => h.y > -0.2, 'Start med hånden lidt under munden, som om du holder et glas.'],
      [(h, p) => h.y < p.y - 0.1 && h.x > -0.6 && Math.abs(h.nx) < 0.3 && h.ny < 0.2 && h.y < -0.2 && h.curve < 0.965, 'Før glasset op til munden, og vip det.']],
    pose: [{ right: { tip: [-0.15, -0.3, -0.5], f: [0.85, -0.35, 0], n: [0.35, 0.85, 0.2], shape: 'C' } },
      { right: { tip: [-0.12, -0.72, -0.45], f: [0.3, -0.95, 0], n: [0.95, 0.3, 0.1], shape: 'C' }, move: 450 }],
  },
  mor: {
    form: (h) => h.point, formHint: 'finger',
    steps: [[(h) => h.nx > -0.15 && Math.abs(h.ny) < 0.45, 'Start med pegefingeren på tværs foran panden.'],
      [(h, p) => h.nx < p.nx - 0.25 && h.ny < 0.15, 'Stryg fingeren ud til siden af panden.']],
    pose: [{ right: { tip: [0.2, -0.92, -0.35], f: [0.9, -0.4, 0], n: IN, shape: 'point' } },
      { right: { tip: [-0.4, -0.95, -0.3], f: [0.25, -0.95, 0], n: IN, shape: 'point' }, move: 400 }],
  },
  far: {
    form: (h) => h.point, formHint: 'finger',
    steps: [[(h) => h.ny < 0.05 && Math.abs(h.nx) < 0.5, 'Start med pegefingeren ved siden af panden.'],
      [(h, p) => h.ny > p.ny + 0.2 && h.ny < 0.6 && Math.abs(h.nx) < 0.45, 'Stryg fingeren ned langs kinden til hagen.']],
    pose: [{ right: { tip: [-0.32, -0.95, -0.25], f: [0.3, -0.95, 0], n: [0.6, 0, -0.8], shape: 'point' } },
      { right: { tip: [-0.14, -0.38, -0.3], f: [0.3, -0.95, 0], n: [0.6, 0, -0.8], shape: 'point' }, move: 450 }],
  },
};
const FORMS = {
  finger: 'Stræk pegefingeren, og fold de andre fingre.', flat: 'Hold hånden flad med alle fingre strakt.',
  pinky: 'Stræk kun lillefingeren, og fold resten.', L: 'Stræk pegefinger og tommelfinger, så hånden ligner et L.',
  pinch: 'Saml fingerspidserne mod tommelfingeren.', C: 'Form hånden, som om du holder om et glas.',
};

export function test(def, segment) {
  const seen = segment.map(def.measure || measure).filter((h) => h && def.form(h));
  if (seen.length < Math.max(2, segment.length * (def.share || 0))) return { distance: 1, text: FORMS[def.formHint] || def.formHint };
  // Find trinene i rækkefølge; et trin må afhænge af det forrige. Det sidste skal
  // holdes et øjeblik, så hånden ikke bare passerer stedet på vej op eller ned.
  const { steps, hold = 0.2 } = def, needed = Math.max(2, segment.length * hold);
  const from = (step, start, prev) => {
    const ok = steps[step][0];
    if (step === steps.length - 1) {
      return seen.slice(start).filter((h) => ok(h, prev)).length >= (hold ? needed : 1) ? steps.length : step;
    }
    let best = step;
    for (let i = start; i < seen.length && best < steps.length; i++) {
      if (ok(seen[i], prev)) best = Math.max(best, from(step + 1, i + 1, seen[i]));
    }
    return best;
  };
  const reached = from(0, 0, null);
  if (reached < steps.length) return { distance: 1, text: steps[reached][1] };
  if (def.path && !def.path(seen)) return { distance: 1, text: def.pathHint };
  if (def.never && seen.filter((h) => def.never[0](h)).length > 1) return { distance: 1, text: def.never[1] };
  return { distance: 0.28 - 0.04 * def.steps.length };           // flere trin = mere sikkert
}
export function check(word, segment) {
  const a = test(SIGNS[word], segment);
  if (a.distance < 1) return a;
  const b = test(SIGNS[word], mirror(segment));                   // venstrehåndede
  return b.distance < 1 ? b : a;
}

/** Figurens film: fra hvile, gennem stillingerne, og hold til sidst.
 *  step = hvilket trin figuren er på vej til, stop = sidste billede i en stilling. */
export function film(poses, steps = 1) {
  const keys = [], down = (p, side) => ({ ...p, ...(p.wrist ? { wrist: [side * 0.7, 1.3, -0.2] } : { tip: [side * 0.62, 1.2, -0.2] }) });
  let t = 0;
  poses.forEach((p, i) => {
    t += i ? p.move || 350 : 500;
    keys.push({ ...p, t });
    t += p.hold ?? (i === poses.length - 1 ? 700 : 250);
    keys.push({ ...p, t });
  });
  const first = poses[0];
  keys.unshift({ t: 0, right: down(first.right, -1), left: first.left && down(first.left, 1) });
  const blend = (a, b, k) => {
    if (!a || !b) return null;
    const [p, q] = [solve(a.shape), solve(b.shape)];
    return {
      ...(a.wrist ? { wrist: mix(a.wrist, b.wrist, k) } : { tip: mix(a.tip, b.tip, k) }),
      f: mix(a.f, b.f, k), n: mix(a.n, b.n, k).map((v, i) => v + (i === 0 ? 0.001 : 0)),
      shape: { bend: p.bend.map((v, i) => mix(v, q.bend[i], k)), fan: mix(p.fan, q.fan, k), tip: mix(p.tip, q.tip, k) },
    };
  };
  const elbow = (h, side) => (h ? [side * 0.78 + h[0][0] * 0.12, Math.min(0.85, 0.72 + h[0][1] * 0.12), 0] : [side * 0.62, 0.8, 0]);
  const count = Math.ceil(t / 50) + 1, at = (i) => Math.min(t, i * 50);
  const keyAt = (now) => Math.max(1, keys.findIndex((k) => k.t >= now));
  return Array.from({ length: count }, (_, i) => {
    const now = at(i), j = keyAt(now), a = keys[j - 1], b = keys[j];
    const k = (now - a.t) / (b.t - a.t || 1), s = k * k * (3 - 2 * k), pose = Math.floor((j - 1) / 2);
    const r = blend(a.right, b.right, s), l = blend(a.left, b.left, s);
    const hands = [l && hand(l, true), r && hand(r)];
    return {
      t: now, body: [[0, -0.7, 0], [0.5, 0, 0], [-0.5, 0, 0], elbow(hands[0], 1), elbow(hands[1], -1)], hands,
      step: Math.min(pose, steps - 1), stop: i === count - 1 || Math.floor((keyAt(at(i + 1)) - 1) / 2) > pose,
    };
  });
}
export const demo = (word) => film(SIGNS[word].pose, SIGNS[word].steps.length);

export const BUILTIN = LESSONS.flatMap((l) => l.signs).map(({ word, hand: how, face, mimic }) => ({
  id: `std-${word}`, word, builtin: true, how, face, mimic, captions: SIGNS[word].steps.map(([, text]) => text), trail: 8,
  samples: [demo(word)], check: (segment) => check(word, segment), limit: 0.42, clip: null, right: 0, wrong: 0,
}));
