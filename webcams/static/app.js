'use strict';
const $ = id => document.getElementById(id);
const LABEL = { online: 'Sender nu', offline: 'Offline', ukendt: 'Status ukendt', venter: 'Tjekker …' };
const AREAS = { helsingor: 'I Helsingør Kommune', naerhed: 'Tæt på' };

const map = L.map('map');
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
}).addTo(map);

let cams = [], status = {}, openId = null;
const markers = new Map();
const stateOf = c => status[c.id] || 'venter';

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

function render() {
  const only = $('only-online').checked;
  const visible = cams.filter(c => !only || stateOf(c) === 'online');
  for (const c of cams) {
    const m = markers.get(c.id), show = visible.includes(c);
    m.setIcon(L.divIcon({ className: 'pin ' + stateOf(c), iconSize: [24, 24] }));
    if (show) m.addTo(map); else m.remove();
  }
  $('list').replaceChildren(...Object.entries(AREAS).flatMap(([key, title]) => {
    const group = visible.filter(c => c.omraade === key);
    const rows = group.map(c => {
      const b = el('button', 'cam ' + stateOf(c)), t = el('span', '', c.navn);
      b.type = 'button';
      t.append(el('small', '', `${LABEL[stateOf(c)]} · ${c.sted}`));
      b.append(el('span', 'dot'), t);
      b.onclick = () => openCam(c);
      return b;
    });
    if (!rows.length) rows.push(el('p', 'cam', 'Ingen sender lige nu.'));
    return [el('h2', '', title), ...rows];
  }));
  if (Object.keys(status).length) {
    $('summary').textContent = `${cams.filter(c => stateOf(c) === 'online').length} af ${cams.length} kameraer sender nu.`;
  }
}

function openCam(c) {
  const s = stateOf(c);
  openId = c.id;
  $('v-title').textContent = c.navn;
  $('v-text').textContent = [c.beskrivelse, c.note].filter(Boolean).join(' ');
  $('v-meta').textContent = [
    c.opdatering === 'video' ? 'Livevideo' : 'Stillbillede, der opdateres løbende',
    'Ejer: ' + c.ejer,
    c.kilde === 'windy' ? 'Afspiller: Windy.com' : '',
    c.pos_ca ? 'Placeringen på kortet er omtrentlig' : ''
  ].filter(Boolean).join(' · ');
  $('v-link').href = c.side_url;
  let media;
  if (c.embed_url && s !== 'offline') {
    media = el('iframe');
    media.src = c.embed_url;
    media.title = c.navn;
    media.allow = 'autoplay; fullscreen';
    media.referrerPolicy = 'strict-origin-when-cross-origin';
  } else {
    media = el('div', 'notice', s === 'offline'
      ? 'Kameraet sender ikke lige nu.'
      : 'Kameraet kan kun ses på ejerens egen side.');
  }
  $('v-media').replaceChildren(media);
  if (!$('viewer').open) $('viewer').showModal();
}

$('v-close').onclick = () => $('viewer').close();
$('viewer').onclick = e => { if (e.target === $('viewer')) $('viewer').close(); };
$('viewer').onclose = () => { openId = null; $('v-media').replaceChildren(); }; // stopper streamen
$('only-online').onchange = render;

async function getJson(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.json();
}

async function refresh() {
  try {
    const before = openId && status[openId];
    status = await getJson('api/status');
    render();
    // Genindlæs kun en åben visning, hvis dens status faktisk har ændret sig
    if (openId && before !== status[openId] && (before === 'offline' || status[openId] === 'offline')) {
      openCam(cams.find(c => c.id === openId));
    }
  } catch {
    $('summary').textContent = 'Kunne ikke tjekke, hvilke kameraer der sender.';
  }
}

(async () => {
  try {
    cams = await getJson('api/webcams');
  } catch {
    map.setView([56.036, 12.6], 12);
    $('summary').textContent = 'Kunne ikke hente kameraerne. Kører server.py?';
    return;
  }
  for (const c of cams) {
    markers.set(c.id, L.marker([c.lat, c.lon], { title: c.navn, alt: c.navn }).on('click', () => openCam(c)));
  }
  map.fitBounds(cams.map(c => [c.lat, c.lon]), { padding: [30, 30] });
  render();
  await refresh();
  setInterval(refresh, 150000);
})();
