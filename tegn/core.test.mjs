// Kør: node --test tegn/core.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Segmenter, cleanSegment, compare, judge, limitFor, makeFrame, mirror, pack, recognize, validSamples } from './core.js';
import { LETTERS } from './alphabet.js';
import { BUILTIN, demo } from './builtin.js';

let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2;

// Kunstig hånd: curl 0 = strakte fingre, 1 = knyttet.
function hand(x, y, curl, noise) {
  const pts = [[x, y, 0]];
  for (let f = 0; f < 5; f++) for (let j = 1; j <= 4; j++) {
    const len = j === 1 ? 0.2 : 0.2 + 0.07 * (j - 1) * (1 - 1.6 * curl);
    const a = -Math.PI / 2 + (f - 2) * 0.25;
    pts.push([x + Math.cos(a) * len, y + Math.sin(a) * len, 0]);
  }
  return pts.map((p) => p.map((v) => v + rnd() * noise));
}
const body = [[0, -0.7, 0], [0.5, 0, 0], [-0.5, 0, 0], [0.6, 0.7, 0], [-0.6, 0.7, 0]];
const shapes = {
  vink: (p) => [null, hand(-0.6 + 0.3 * Math.sin(p * 12), -0.3, 0, 0.012)],
  mund: (p) => [null, hand(-0.4 + 0.35 * p, 0.6 - 1 * p, 1, 0.012)],
  mundAaben: (p) => [null, hand(-0.4 + 0.35 * p, 0.6 - 1 * p, 0, 0.012)],
  begge: (p) => [hand(0.6 - 0.5 * p, 0.4, 0.5, 0.012), hand(-0.6 + 0.5 * p, 0.4, 0.5, 0.012)],
};
const make = (name, ms = 1000) => Array.from({ length: ms / 40 }, (_, i, n = ms / 40) =>
  ({ t: i * 40, body, hands: shapes[name](i / (n - 1)) }));
const signs = Object.keys(shapes).map((id) => {
  const samples = [make(id), make(id, 1200), make(id, 880)].map(pack);
  return { id, samples, limit: limitFor(samples) };
});

test('genkender hvert tegn, også i andet tempo og spejlvendt', () => {
  for (const id of Object.keys(shapes)) {
    assert.equal(recognize(make(id, 1600), signs)?.sign.id, id);
    assert.equal(recognize(mirror(make(id)), signs)?.sign.id, id);
  }
});

test('afviser et ukendt tegn', () => {
  const unknown = make('vink').map((f, i) => ({ ...f, hands: [hand(1.2, 0.9 - i * 0.05, 1, 0.01), null] }));
  assert.equal(recognize(unknown, signs), null);
});

test('forklarer hvad der er galt', () => {
  const mund = signs.find((s) => s.id === 'mund');
  assert.equal(judge(make('mund'), mund, signs).ok, true);
  const wrongShape = judge(make('mundAaben'), mund, signs);
  assert.equal(wrongShape.hint, 'shape');
  assert.equal(wrongShape.other.id, 'mundAaben');
  const low = make('mund').map((f) => ({ ...f, hands: [null, f.hands[1].map(([x, y, z]) => [x - 0.9, y + 0.5, z])] }));
  assert.equal(judge(low, mund, signs).hint, 'position');
  assert.equal(judge(make('mund'), signs.find((s) => s.id === 'begge'), signs).hint, 'hands');
});

function run(seg, frames) {
  const out = [];
  for (const [t, f] of frames) { const s = seg.push(t, f); if (s) out.push(s); }
  return out;
}
const stream = (...parts) => {
  let t = 1000; const out = [];
  for (const part of parts) for (const f of part) { out.push([t, f && { ...f, t }]); t += 40; }
  return out;
};
const rest = Array(20).fill({ body, hands: [null, null] });

test('finder to tegn adskilt af hvile', () => {
  const got = run(new Segmenter(), stream(rest, make('mund'), rest, make('vink'), rest));
  assert.deepEqual(got.map((s) => recognize(s, signs)?.sign.id), ['mund', 'vink']);
});

test('afslutter når hånden holdes stille, og giver ikke tegnet to gange', () => {
  const hold = Array(50).fill(0).map(() => ({ body, hands: shapes.mund(1) }));
  const got = run(new Segmenter({ needRest: true }), stream(rest, make('mund'), hold, rest));
  assert.equal(got.length, 1);
  assert.equal(recognize(got[0], signs)?.sign.id, 'mund');
});

test('et tegn der bare holdes stille bliver ikke kasseret', () => {
  const hold = Array(50).fill(0).map(() => ({ body, hands: shapes.mund(1) }));
  assert.equal(run(new Segmenter({ needRest: true }), stream(rest, hold, rest)).length, 1);
});

test('fri oversættelse siger et holdt tegn én gang, og tager det næste uden hvile', () => {
  const hold = Array(80).fill(0).map(() => ({ body, hands: shapes.mund(1) }));
  assert.equal(run(new Segmenter(), stream(rest, make('mund'), hold, rest)).length, 1);
  const got = run(new Segmenter(), stream(rest, make('mund'), hold, make('vink'), rest));
  assert.deepEqual(got.map((s) => recognize(s, signs)?.sign.id), ['mund', 'vink']);
});

test('én hånd der skifter side undervejs er stadig samme hånd', () => {
  const flip = make('mund').map((f, i) => (i > 14 ? { ...f, hands: [f.hands[1], null] } : f));
  assert.equal(recognize(cleanSegment(flip), signs)?.sign.id, 'mund');
});

test('virker på en langsom enhed (7 billeder i sekundet)', () => {
  const slow = (frames) => frames.filter((_, i) => i % 4 === 0);
  const hold = Array(50).fill(0).map(() => ({ body, hands: shapes.mund(1) }));
  const crossing = make('mund', 1600).map((f, i) => (i > 20 ? { ...f, hands: [f.hands[1], null] } : f));
  for (const sign of [hold, crossing, make('vink', 1600)]) {
    assert.equal(run(new Segmenter({ needRest: true }), slow(stream(rest, sign, rest))).length, 1);
  }
  const [seg] = run(new Segmenter(), slow(stream(rest, crossing, rest)));
  assert.equal(recognize(seg, signs)?.sign.id, 'mund');
});

test('afstand til kameraet er ligegyldig', () => {
  const shot = (scale) => {
    const p = (x, y) => ({ x: (0.5 + x * scale), y: 0.5 + y * scale, z: 0 });
    const pose = Array(33).fill(0).map(() => p(0, 0));
    pose[11] = p(0.5, 0); pose[12] = p(-0.5, 0); pose[15] = p(0.6, 1); pose[16] = p(-0.4, 0.1);
    return makeFrame(0, [hand(-0.4, 0, 0, 0).map(([x, y]) => p(x, y))], pose, 1);
  };
  const near = shot(0.4), far = shot(0.15);
  assert.ok(near.hands[1] && !near.hands[0]);
  assert.ok(Math.abs(near.hands[1][8][1] - far.hands[1][8][1]) < 1e-9);
  assert.equal(makeFrame(0, [], null, 1), null);
});

test('import-tjek afviser ødelagte data', () => {
  assert.ok(validSamples([pack(make('vink'))]));
  assert.ok(!validSamples([]));
  assert.ok(!validSamples([[{ t: 0 }]]));
  const bad = pack(make('vink')); bad[3].hands[1][0][0] = 'x';
  assert.ok(!validSamples([bad]));
});

test('pakkede tegn ligner originalen', () => {
  assert.ok(compare(make('vink'), pack(make('vink'))).distance < 0.15);
});

const live = (word, flip) => {                       // figuren set gennem et kamera med lidt støj
  const seg = demo(word).map((f) => ({ ...f, hands: f.hands.map((h) => h && h.map((p) => p.map((v) => v + rnd() * 0.012))) }));
  return cleanSegment(flip ? mirror(seg) : seg);
};
test('alle indbyggede tegn kendes fra hinanden, også med støj og spejlvendt', () => {
  assert.equal(BUILTIN.length, 18);
  for (const { word } of BUILTIN) for (const flip of [false, true]) {
    assert.equal(recognize(live(word, flip), BUILTIN)?.sign.word, word, `${word} ${flip}`);
  }
});

test('de indbyggede tegn kan findes i en kamerastrøm, også ved 8 billeder i sekundet', () => {
  for (const { word } of BUILTIN) for (const every of [1, 2, 3]) {
    const frames = stream(rest, demo(word), rest).filter((_, i) => i % every === 0);
    const got = run(new Segmenter({ needRest: true }), frames);
    assert.equal(got.length, 1, `${word} ${every}`);
    assert.equal(recognize(got[0], BUILTIN)?.sign.word, word, `${word} ${every}`);
  }
});

test('forkert forsøg får en konkret rettelse', () => {
  const by = (w) => BUILTIN.find((b) => b.word === w);
  assert.match(judge(make('vink'), by('jeg'), BUILTIN).text, /pegefingeren/);
  const r = judge(live('du'), by('jeg'), BUILTIN);
  assert.match(r.text, /bryst/);
  assert.equal(r.other.word, 'du');
  assert.match(judge(live('jeg'), by('mor'), BUILTIN).text, /panden/);
});

const MOVES = { J: 'I', Z: 'X', Ø: 'O', Å: 'A' };          // samme håndform, men med bevægelse
test('hvert bogstav kendes fra de andre, også med støj, spejlvendt og ved få billeder', () => {
  assert.equal(LETTERS.map((l) => l.word).join(''), 'ABCDEFGHIJKLMNOPQRSTUVWXYZÆØÅ');
  for (const l of LETTERS) for (const flip of [false, true]) for (const every of [1, 3]) {
    const noisy = l.samples[0].map((f) => ({ ...f, hands: f.hands.map((h) => h && h.map((p) => p.map((v) => v + rnd() * 0.006))) }));
    const got = run(new Segmenter({ needRest: true }), stream(rest, flip ? mirror(noisy) : noisy, rest).filter((_, i) => i % every === 0));
    assert.equal(got.length, 1, `${l.word} ${every}`);
    const hits = LETTERS.filter((x) => x.check(got[0]).distance < 1).map((x) => x.word);
    assert.deepEqual(hits.sort(), [l.word, MOVES[l.word]].filter(Boolean).sort(), `${l.word} ${flip} ${every}`);
  }
});

test('bogstaver med bevægelse kræver bevægelsen', () => {
  for (const [moving, still] of Object.entries(MOVES)) {
    const target = LETTERS.find((l) => l.word === moving), seg = cleanSegment(LETTERS.find((l) => l.word === still).samples[0]);
    const result = judge(seg, target, LETTERS);
    assert.equal(result.ok, false, moving);
    assert.ok(result.text.length > 10, moving);
  }
});
