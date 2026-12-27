import { Segmenter, cleanSegment, isActive, judge, limitFor, pack, recognize, usable, validSamples } from './core.js';
import { deleteSign, loadSigns, saveSign } from './store.js';
import { BUILTIN } from './builtin.js';
import { LETTERS } from './alphabet.js';
import { figurePlayer } from './figure.js';
import { LESSONS, QUESTION } from './lesson.js';
import { detect, loadModels, readClip } from './tracker.js';

const $ = (id) => document.getElementById(id);
const IDEAS = ['mere', 'færdig', 'spise', 'drikke', 'hjælp', 'ja', 'nej', 'tak', 'mor', 'far', 'sove', 'lege',
  'toilet', 'ondt', 'glad', 'ked af det', 'vent', 'stop', 'hjem', 'bil', 'bog', 'bold', 'hund', 'kat', 'vand', 'mælk'];
const EXAMPLES = 3;
const LINKS = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];

let own = [];               // tegn brugeren selv har optaget
let signs = BUILTIN;        // alle tegn; egne optagelser erstatter de indbyggede
function refresh() {
  signs = [...BUILTIN.filter((b) => !own.some((s) => s.word.toLowerCase() === b.word)), ...own];
}
let view = 'speak';
let tolerance = Number(localStorage.getItem('tolerance')) || 1;
const say = (text, el) => { el.textContent = text; };
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

// ---------- tale ----------
let voice = null;
function pickVoice() {
  const all = speechSynthesis.getVoices();
  voice = all.find((v) => /^da/i.test(v.lang)) || null;
  say(voice ? `Stemme: ${voice.name}` : 'Enheden har ingen dansk stemme installeret. Tilføj dansk oplæsning i telefonens eller computerens indstillinger for den rigtige udtale.', $('voice'));
}
function speak(text) {
  if (!('speechSynthesis' in window) || !text) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'da-DK';
  if (voice) u.voice = voice;
  u.rate = 0.9;
  speechSynthesis.speak(u);
}
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.addEventListener?.('voiceschanged', pickVoice); }
else say('Denne browser kan ikke tale.', $('voice'));

// ---------- kamera ----------
let stream = null, onFrame = null, camRun = 0;
const segmenter = { current: new Segmenter() };

function drawOverlay(hands) {
  const c = $('overlay'), v = $('video');
  if (c.width !== v.videoWidth) { c.width = v.videoWidth; c.height = v.videoHeight; }
  const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  g.lineWidth = Math.max(2, c.width / 160);
  g.strokeStyle = '#7ee787';
  for (const h of hands) {
    g.beginPath();
    for (const [a, b] of LINKS) { g.moveTo(h[a].x * c.width, h[a].y * c.height); g.lineTo(h[b].x * c.width, h[b].y * c.height); }
    g.stroke();
  }
}

async function startCamera(slot, handler) {
  stopCamera();
  const run = ++camRun, status = $('cam-status');
  slot.append($('cam'));
  mark('');
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Kameraet kræver HTTPS eller localhost. Se README under "På telefonen".');
    say('Starter kameraet …', status);
    const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
    if (run !== camRun) { s.getTracks().forEach((t) => t.stop()); return false; }
    stream = s;
    $('video').srcObject = s;
    await $('video').play();
    say('Henter håndsporing …', status);
    const models = await loadModels();
    if (run !== camRun) return false;
    onFrame = handler;
    let seen = -1;
    const loop = () => {
      if (run !== camRun) return;
      const v = $('video');
      if (v.readyState >= 2 && v.currentTime !== seen) {
        seen = v.currentTime;
        const t = performance.now();
        const { hands, frame } = detect(models, v, t);
        drawOverlay(hands);
        say(frame ? '' : 'Gå lidt tilbage, så begge skuldre er med i billedet', status);
        const seg = segmenter.current.push(t, frame);
        $('cam').classList.toggle('signing', segmenter.current.state === 'sign' && isActive(frame));
        onFrame?.(seg);
      }
      requestAnimationFrame(loop);
    };
    loop();
    return true;
  } catch (e) {
    if (run !== camRun) return false;
    stopCamera();
    say(e.name === 'NotAllowedError' ? 'Giv siden lov til at bruge kameraet, og prøv igen.'
      : e.name === 'NotFoundError' ? 'Der blev ikke fundet noget kamera.' : `Kameraet kunne ikke starte: ${e.message}`, status);
    return false;
  }
}
function stopCamera() {
  camRun++;
  onFrame = null;
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  $('video').srcObject = null;
}
function mark(state) { $('cam').classList.remove('ok', 'bad'); if (state) $('cam').classList.add(state); }

// ---------- vis et tegn (video eller tegnet figur) ----------
function player(sign) {
  if (sign.clip) {
    const { blob, from, to } = sign.clip;
    const v = el('video', { muted: true, playsInline: true, loop: true });
    const url = URL.createObjectURL(blob);
    v.src = url;
    const toStart = () => { v.currentTime = from; };
    v.addEventListener('loadedmetadata', toStart);
    v.addEventListener('timeupdate', () => { if (to && (v.currentTime >= to || v.currentTime < from - 0.3)) toStart(); });
    return { node: v, play: () => v.play().catch(() => {}), pause: () => v.pause(), free: () => { v.pause(); URL.revokeObjectURL(url); } };
  }
  return figurePlayer(sign);
}

// ---------- Lektion ----------
const byWord = (word) => BUILTIN.find((s) => s.word === word);
const explain = (sign) => speak(`${sign.word}. ${sign.how} ${sign.face}`);
let lessonPlayers = [], quizPlayer = null, openLesson = 0, letter = LETTERS[0], queue = [];
function clearLesson() { lessonPlayers.forEach((p) => p.free()); lessonPlayers = []; quizPlayer?.free(); quizPlayer = null; }
const practise = (sign, list = []) => { target = sign; queue = list; show('practice'); };
function stage(p) { lessonPlayers.push(p); p.play(); return el('div', { className: 'figure' }, p.node); }
const card = (sign) => el('article', { className: 'box' },
  el('h2', { textContent: `${sign.right ? '✅ ' : ''}${sign.word}` }), stage(figurePlayer(sign)),
  el('div', { className: 'row' },
    el('button', { textContent: '🔊 Forklar', onclick: () => explain(sign) }),
    el('button', { className: 'primary', textContent: '🎯 Prøv selv', onclick: () => practise(sign) })));

function questionBox() {
  return el('article', { className: 'box' }, el('h2', { textContent: 'Fortæller eller spørger? Se på ansigtet' }),
    ...QUESTION.map((q) => el('div', {}, el('b', { textContent: `Du: ${q.title}` }),
      stage(figurePlayer({ ...byWord('du'), captions: [], face: q.text }, { mood: q.mood })))),
    el('div', { className: 'row' },
      el('button', { textContent: '🔊 Forklar', onclick: () => speak(QUESTION.map((q) => q.text).join(' ')) }),
      el('button', { className: 'primary', textContent: '🎯 Prøv selv', onclick: () => practise(byWord('du')) })));
}
function alphabetBox() {
  const name = el('input', { maxLength: 30, autocomplete: 'off', placeholder: 'Skriv dit navn', ariaLabel: 'Navn du vil stave' });
  return [el('div', { className: 'letters' }, ...LETTERS.map((l) => el('button', {
    textContent: l.word, className: `${l === letter ? 'chosen' : ''} ${l.right ? 'right' : ''}`, onclick: () => { letter = l; renderLesson(); } }))),
  card(letter),
  el('form', {
    className: 'box', onsubmit: (e) => {
      e.preventDefault();
      const list = [...name.value.toUpperCase()].map((c) => LETTERS.find((l) => l.word === c)).filter(Boolean);
      if (list.length) practise(list[0], list);
    } }, el('h2', { textContent: 'Stav dit navn' }), name, el('div', { className: 'row' }, el('button', { className: 'primary', textContent: '🎯 Stav det med hånden' })))];
}
function renderLesson() {
  clearLesson();
  const parts = [...LESSONS.map((l) => ({ title: l.title, signs: l.signs.map((x) => byWord(x.word)), body: (list) => [...list.map(card), ...(l.question ? [questionBox()] : [])] })),
    { title: 'Håndalfabetet', signs: LETTERS, body: alphabetBox }];
  $('lesson').replaceChildren(...parts.map((l, i) => {
    const head = el('button', {
      className: 'lesson-head', textContent: `${i === openLesson ? '▾' : '▸'} ${l.title}  (${l.signs.filter((s) => s.right).length}/${l.signs.length})`,
      onclick: () => { openLesson = openLesson === i ? -1 : i; renderLesson(); },
    });
    head.setAttribute('aria-expanded', i === openLesson);
    return el('section', {}, head, ...(i === openLesson ? l.body(l.signs) : []));
  }));
  renderQuiz();
}

// Quizzen viser figuren, og man svarer på, hvad den siger.
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
let lastQuiz = null;
function renderQuiz() {
  quizPlayer?.free();
  const kind = Math.random(), reply = el('p', { role: 'status', className: 'feedback' });
  let ask, answer, options, sign, mood;
  if (kind < 0.15) {
    const q = QUESTION[Math.random() < 0.5 ? 0 : 1];
    ask = 'Se på ansigtet. Fortæller eller spørger figuren?';
    [answer, options, sign, mood] = [q.title, QUESTION.map((x) => x.title), byWord('du'), q.mood];
  } else {
    const pool = kind < 0.7 ? BUILTIN : LETTERS;
    const list = shuffle(pool.filter((s) => s !== lastQuiz)).slice(0, 3);
    [sign] = list;
    ask = pool === BUILTIN ? 'Hvad siger figuren?' : 'Hvilket bogstav viser figuren?';
    [answer, options] = [sign.word, shuffle(list.map((s) => s.word))];
  }
  lastQuiz = sign;
  quizPlayer = figurePlayer(sign, { quiet: true, mood });
  quizPlayer.play();
  const buttons = options.map((text) => el('button', {
    textContent: text,
    onclick: (e) => {
      e.currentTarget.className = text === answer ? 'right' : 'wrong';
      say(text === answer ? '✅ Rigtigt!' : 'Ikke helt. Se figuren igen, og prøv et andet svar.', reply);
      if (text === answer) { buttons.forEach((b) => { b.disabled = true; }); speak(answer); }
    },
  }));
  $('quiz').replaceChildren(el('article', { className: 'box' }, el('b', { textContent: ask }), el('div', { className: 'figure' }, quizPlayer.node),
    el('div', { className: 'row' }, ...buttons), reply, el('div', { className: 'row' }, el('button', { className: 'primary', textContent: 'Næste spørgsmål →', onclick: renderQuiz }))));
}

// ---------- Se tegn ----------
let players = [], watcher = null;
function renderLearn() {
  clearLearn();
  const feed = $('feed');
  if (!signs.length) {
    feed.append(el('div', { className: 'card empty' },
      el('h1', { textContent: 'Ingen tegn endnu' }),
      el('p', { textContent: 'Lær appen dit første tegn. Få en, der kan tegnet, til at vise det for kameraet, eller brug en video.' }),
      el('button', { className: 'primary', textContent: '➕ Tilføj et tegn', onclick: () => show('signs') })));
    return;
  }
  watcher = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const p = players.find((q) => q.card === e.target);
      if (e.isIntersecting) p.play(); else p.pause();
    }
  }, { root: feed, threshold: 0.6 });
  for (const sign of [...signs, ...LETTERS]) {
    const p = player(sign);
    const card = el('article', { className: 'card' }, p.node, el('div', { className: 'caption' }, el('div', {},
      el('h1', { textContent: sign.word }),
      el('div', { className: 'row' },
        el('button', { textContent: '🔊 Hør ordet', onclick: () => speak(sign.word) }),
        el('button', { className: 'primary', textContent: '🎯 Prøv selv', onclick: () => practise(sign) })))));
    players.push({ ...p, card });
    feed.append(card);
    watcher.observe(card);
  }
}
function clearLearn() {
  watcher?.disconnect();
  players.forEach((p) => p.free());
  players = [];
  $('feed').replaceChildren();
}

// ---------- Øv ----------
let target = null, howPlayer = null;
const score = (s) => (s.right + 1) / (s.right + s.wrong + 2);
// Øvelser bruger altid figurens tegn; egne optagelser bruges kun for ord, figuren ikke kan.
const practiceSigns = () => [...BUILTIN, ...own.filter((s) => !byWord(s.word.toLowerCase()))];
const poolFor = (sign) => (sign?.letter ? LETTERS : practiceSigns());
function nextTarget() {
  const pool = poolFor(target).filter((s) => s !== target);
  const weights = pool.map((s) => 1.15 - score(s));       // de svære kommer oftest
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  target = pool.find((_, i) => (r -= weights[i]) <= 0) || pool[pool.length - 1];
}
function showTarget() {
  say(`${target.letter ? 'Bogstavet ' : ''}${target.word}`, $('target'));
  say(queue.length ? `Stav: ${queue.map((l) => (l === queue[0] ? `[${l.word}]` : l.word)).join(' ')}` : 'Gør som figuren', $('task'));
  howPlayer?.free();
  howPlayer = target.how ? player(target) : null;
  $('how').hidden = !howPlayer;
  $('how-figure').replaceChildren(...(howPlayer ? [howPlayer.node] : []));
  howPlayer?.play();
  $('peek').hidden = !!howPlayer;
  say('Lav tegnet roligt, hold slutstillingen et øjeblik, og sænk så hænderne.', $('feedback'));
  mark('');
  segmenter.current = new Segmenter({ needRest: true });
}
const HINTS = {

  hands: 'Tjek hvor mange hænder tegnet bruger.',
  position: 'Kig på, hvor hånden er, og hvordan den bevæger sig.',
  shape: 'Kig på fingrene: håndformen passer ikke helt.',
};
function startPractice() {
  if (!poolFor(target).includes(target)) { target = null; queue = []; nextTarget(); }
  showTarget();
  startCamera(document.querySelector('#view-practice .cam-slot'), (seg) => {
    if (!seg || $('peeker').open) return;
    const result = judge(seg, target, poolFor(target), tolerance);
    mark(result.ok ? 'ok' : 'bad');
    if (result.ok) {
      target.right++;
      say(`✅ Flot! Det er "${target.word}".`, $('feedback'));
      speak(target.word);
    } else {
      target.wrong++;
      say(`${result.other ? `Det ligner mere "${result.other.word}".` : 'Ikke helt.'} ${result.text || HINTS[result.hint]}`, $('feedback'));
    }
    save(target);
  });
}
$('next').onclick = () => {
  // Følg navnet eller lektionen til ende; derefter blandes tegnene.
  const lesson = target.letter ? LETTERS : LESSONS.find((l) => l.signs.some((x) => x.word === target.word))?.signs.map((x) => byWord(x.word));
  const left = (lesson || []).filter((s) => s !== target && !s.right);
  const spelling = queue.length;
  queue = queue.slice(1);
  if (queue.length) [target] = queue; else if (left.length && !spelling) [target] = left; else nextTarget();
  showTarget();
};
let peekPlayer = null;
$('peek').onclick = () => {
  say(target.word, $('peek-title'));
  peekPlayer = player(target);
  $('peek-body').replaceChildren(peekPlayer.node);
  $('peeker').showModal();
  peekPlayer.play();
};
$('peek-close').onclick = () => $('peeker').close();
$('peeker').addEventListener('close', () => { peekPlayer?.free(); peekPlayer = null; $('peek-body').replaceChildren(); segmenter.current.reset(); });

// ---------- Oversæt ----------
let sentence = [];
function renderSentence() {
  $('sentence').replaceChildren(...sentence.map((w) => el('span', { textContent: w })));
  $('undo').disabled = $('clear').disabled = $('say').disabled = !sentence.length;
}
function startSpeak() {
  renderSentence();
  say(`Lav et tegn, fx "${signs[0].word}". Hold en kort pause mellem hvert.`, $('heard'));
  segmenter.current = new Segmenter();
  startCamera(document.querySelector('#view-speak .cam-slot'), (seg) => {
    if (!seg) return;
    const hit = recognize(seg, signs, tolerance);
    mark(hit ? 'ok' : '');
    if (!hit) return say('Det tegn kender jeg ikke.', $('heard'));
    say(hit.sign.word, $('heard'));
    sentence.push(hit.sign.word);
    renderSentence();
    speak(hit.sign.word);
  });
}
$('undo').onclick = () => { sentence.pop(); renderSentence(); };
$('clear').onclick = () => { sentence = []; renderSentence(); };
$('say').onclick = () => speak(sentence.join(' '));

// ---------- Mine tegn ----------
const save = async (sign) => (sign.builtin ? saveProgress() : saveSign(sign).catch((e) => alert(`Tegnet kunne ikke gemmes: ${e?.message || 'lageret er fuldt'}`)));
function saveProgress() {
  const done = [...BUILTIN, ...LETTERS].filter((s) => s.right + s.wrong).map((s) => [s.id, [s.right, s.wrong]]);
  try { localStorage.setItem('progress', JSON.stringify(Object.fromEntries(done))); } catch { /* fremgangen er kun til pynt */ }
}
try {
  const done = JSON.parse(localStorage.getItem('progress')) || {};
  for (const s of [...BUILTIN, ...LETTERS]) if (Array.isArray(done[s.id])) [s.right, s.wrong] = done[s.id].map((n) => Number(n) || 0);
} catch { /* start forfra */ }
const cleanWord = () => $('word').value.trim().replace(/\s+/g, ' ');

async function addSamples(word, samples, clip) {
  let sign = own.find((s) => s.word.toLowerCase() === word.toLowerCase());
  if (!sign) {
    sign = { id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, word, samples: [], clip: null, right: 0, wrong: 0 };
    own.push(sign);
    refresh();
  }
  sign.samples.push(...samples);
  sign.limit = limitFor(sign.samples);
  sign.clip ||= clip;
  await save(sign);
  $('word').value = '';
  renderSigns();
  if (view === 'lesson') renderLesson();
}
function renderSigns() {
  $('list').replaceChildren(...own.map((s) => el('div', { className: 'item' },
    el('div', {}, el('b', { textContent: s.word }), el('br'),
      el('span', { className: 'dim', textContent: `${s.samples.length} eksempler${s.right + s.wrong ? ` · ${s.right} af ${s.right + s.wrong} rigtige` : ''}` })),
    el('button', { textContent: '🎥 Flere', onclick: () => record(s.word) }),
    el('button', {
      textContent: '🗑️', ariaLabel: `Slet ${s.word}`,
      onclick: async () => {
        if (!confirm(`Slet tegnet "${s.word}"?`)) return;
        await deleteSign(s.id);
        own = own.filter((x) => x !== s);
        refresh();
        renderSigns();
      },
    }))));
  $('export').disabled = !own.length;
}

let recording = null;
async function record(word) {
  const job = { word, samples: [], clip: null };
  recording = job;
  const text = (s) => say(s, $('rec-text'));
  say(`Optag "${word}"`, $('rec-title'));
  text('');
  $('recorder').showModal();
  segmenter.current = new Segmenter({ needRest: true });
  let armed = false, media = null, clipStart = 0;
  const ready = await startCamera(document.querySelector('#recorder .cam-slot'), async (seg) => {
    if (!armed || !seg || recording !== job) return;
    job.samples.push(pack(seg));
    mark('ok');
    if (media?.state === 'recording') {
      job.from = Math.max(0, (seg[0].t - clipStart) / 1000 - 0.15);
      job.to = (seg[seg.length - 1].t - clipStart) / 1000 + 0.15;
      media.stop();
    }
    const left = EXAMPLES - job.samples.length;
    if (left > 0) return text(`Godt! Sænk hænderne, og vis tegnet igen (${job.samples.length} af ${EXAMPLES}).`);
    armed = false;
    await job.clipDone;
    if (recording !== job) return;
    recording = null;
    await addSamples(word, job.samples, job.clip);
    speak(word);
    $('recorder').close();
  });
  if (!ready || recording !== job) return;
  for (let n = 3; n > 0; n--) {
    text(`Hænderne ned. Klar om ${n} …`);
    await new Promise((r) => setTimeout(r, 1000));
    if (recording !== job) return;
  }
  segmenter.current.reset();
  if (window.MediaRecorder) {
    try {
      const parts = [];
      media = new MediaRecorder(stream);
      job.clipDone = new Promise((done) => {
        media.ondataavailable = (e) => parts.push(e.data);
        media.onerror = done;
        media.onstop = () => {
          if (job.to) job.clip = { blob: new Blob(parts, { type: media.mimeType }), from: job.from, to: job.to };
          done();
        };
      });
      media.start();
      clipStart = performance.now();
    } catch { media = null; job.clipDone = null; }        // så vises figuren i stedet
  }
  armed = true;
  text(`Vis tegnet nu, og sænk hænderne bagefter (0 af ${EXAMPLES}).`);
}
$('recorder').addEventListener('close', () => { recording = null; stopCamera(); });
$('rec-close').onclick = () => $('recorder').close();
$('add').onsubmit = (e) => { e.preventDefault(); if (cleanWord()) record(cleanWord()); };

const clip = { file: null, word: '', from: 0, to: 0, busy: false };
$('from-file').onclick = () => { if ($('add').reportValidity() && cleanWord()) $('file').click(); };
$('file').onchange = () => {
  const file = $('file').files[0];
  $('file').value = '';
  if (!file) return;
  Object.assign(clip, { file, word: cleanWord(), from: 0, to: 0, busy: false });
  say(`Lær "${clip.word}" fra video`, $('clip-title'));
  say('', $('clip-text'));
  $('clip').src = URL.createObjectURL(file);
  $('clipper').showModal();
};
function clipTimes() {
  $('clip-from').querySelector('b').textContent = `${clip.from.toFixed(1)} s`;
  $('clip-to').querySelector('b').textContent = `${clip.to.toFixed(1)} s`;
  $('clip-learn').disabled = clip.busy || clip.to - clip.from < 0.35;
}
$('clip').onloadedmetadata = () => { clip.to = Number.isFinite($('clip').duration) ? Math.min($('clip').duration, 10) : 0; clipTimes(); };
$('clip').onerror = () => { if ($('clip').getAttribute('src')) say('Browseren kan ikke afspille den videofil. Prøv en MP4.', $('clip-text')); };
$('clip-from').onclick = () => { clip.from = $('clip').currentTime; clipTimes(); };
$('clip-to').onclick = () => { clip.to = $('clip').currentTime; clipTimes(); };
$('clip-close').onclick = () => $('clipper').close();
$('clipper').addEventListener('close', () => { clip.file = null; URL.revokeObjectURL($('clip').src); $('clip').removeAttribute('src'); $('clip').load(); });
$('clip-learn').onclick = async () => {
  const { file, word, from, to } = clip;
  if (to - from > 10) return say('Vælg højst 10 sekunder med kun ét tegn.', $('clip-text'));
  clip.busy = true; clipTimes();
  try {
    const frames = await readClip($('clip'), from, to, (p) => say(`Kigger på hænderne … ${Math.round(p * 100)} %`, $('clip-text')));
    if (clip.file !== file) return;
    const seg = cleanSegment(frames);
    if (!usable(seg)) return say('Jeg kan ikke se både skuldre og hænder tydeligt nok i det udsnit. Prøv et andet udsnit eller en anden video.', $('clip-text'));
    await addSamples(word, [pack(seg)], { blob: file, from, to });
    $('clipper').close();
  } catch (e) {
    if (clip.file === file) say(`Det gik galt: ${e.message}`, $('clip-text'));
  } finally { if (clip.file === file) { clip.busy = false; clipTimes(); } }
};

$('export').onclick = () => {
  const data = { app: 'tegnsprog-til-tale', version: 1, signs: own.map(({ word, samples }) => ({ word, samples })) };
  const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
  el('a', { href: url, download: 'mine-tegn.json' }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
};
$('import').onclick = () => $('import-file').click();
$('import-file').onchange = async () => {
  const file = $('import-file').files[0];
  $('import-file').value = '';
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    const ok = data.app === 'tegnsprog-til-tale' && Array.isArray(data.signs) &&
      data.signs.every((s) => typeof s?.word === 'string' && s.word.trim() && s.word.length <= 40 && validSamples(s.samples));
    if (!ok) throw new Error();
    const fresh = data.signs.filter((s) => !own.some((x) => x.word.toLowerCase() === s.word.trim().toLowerCase()));
    for (const s of fresh) await addSamples(s.word.trim(), s.samples, null);
    alert(`${fresh.length} nye tegn hentet. ${data.signs.length - fresh.length} fandtes i forvejen.`);
  } catch { alert('Filen er ikke en gyldig kopi fra denne app.'); }
};

const toleranceText = () => say(tolerance < 0.9 ? 'meget præcist' : tolerance < 1.15 ? 'normalt' : 'bare nogenlunde', $('tolerance-text'));
$('tolerance').value = tolerance;
$('tolerance').oninput = () => { tolerance = Number($('tolerance').value); localStorage.setItem('tolerance', tolerance); toleranceText(); };
toleranceText();

// ---------- navigation ----------
function show(name) {
  view = name;
  stopCamera();
  clearLearn();
  clearLesson();
  howPlayer?.free();
  howPlayer = null;
  document.querySelectorAll('.view').forEach((v) => { v.hidden = v.id !== `view-${name}`; });
  document.querySelectorAll('nav button').forEach((b) => (b.dataset.view === name ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  ({ lesson: renderLesson, learn: renderLearn, practice: startPractice, speak: startSpeak, signs: renderSigns })[name]();
}
document.querySelectorAll('nav button').forEach((b) => { b.onclick = () => show(b.dataset.view); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if ($('recorder').open) $('recorder').close(); else stopCamera(); }
  else if (view === 'practice' || view === 'speak') show(view);
});

$('ideas').append(...IDEAS.map((w) => el('option', { value: w })));
try { own = await loadSigns(); refresh(); } catch { alert('Browseren tillader ikke lagring her, så dine tegn bliver ikke gemt. Prøv uden privat vindue.'); }
navigator.storage?.persist?.();
show('lesson');
