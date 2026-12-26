"use strict";
// Sikkerheds-skills viewer. Ren klient-side; henter kun fra samme origin.
// SKILL.md renderes gennem marked og RENSES derefter med DOMPurify, så en
// skill-fil aldrig kan køre script eller injicere HTML (defense-in-depth
// sammen med Content-Security-Policy i index.html).

const CATNAME = {red:"Offensiv / Red", blue:"Defensiv / Blue", osint:"OSINT",
                 recon:"Recon", cloud:"Cloud", forensics:"Forensics"};
const GH = "https://github.com/mukul975/anthropic-cybersecurity-skills/tree/main/";

let DATA = [], cat = "all", term = "";
const $ = s => document.querySelector(s);
const list = $("#list"), detail = $("#detail");

// DOMPurify: tillad kun ufarlig formaterings-HTML, ingen scripts/handlers.
const CLEAN = {
  USE_PROFILES: {html: true},
  FORBID_TAGS: ["style","form","input","button","iframe","object","embed","script"],
  FORBID_ATTR: ["style","srcset","onerror","onload","onclick"],
  ADD_ATTR: ["target","rel"],
};

fetch("skills-index.json").then(r => r.json()).then(j => {
  DATA = j.skills;
  $("#subline").textContent = `${j.total} skills · 6 kategorier · kilde: ${j.source}`;
  render();
}).catch(e => { list.innerHTML = `<div class="msg">Kunne ikke indlæse skills-index.json.<br>${e}</div>`; });

function matches(s){
  if (cat !== "all" && !s.c.includes(cat)) return false;
  if (!term) return true;
  const h = (s.n + " " + s.d + " " + s.t.join(" ")).toLowerCase();
  return term.split(/\s+/).every(w => h.includes(w));
}
function esc(x){ return String(x).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }

function render(){
  const r = DATA.filter(matches);
  $("#count").textContent = `${r.length} skills${cat!=="all" ? " i "+CATNAME[cat] : ""}${term ? ` · søgning "${term}"` : ""}`;
  if (!r.length){ list.innerHTML = '<div class="msg">Ingen skills matcher. Prøv et andet ord.</div>'; return; }
  list.innerHTML = r.slice(0,400).map(s => {
    const idx = DATA.indexOf(s);
    const cats = s.c.map(c => `<span class="t cat ${c}">${CATNAME[c]}</span>`).join("");
    const tags = s.t.slice(0,6).map(t => `<span class="t">${esc(t)}</span>`).join("");
    return `<div class="card" data-idx="${idx}">
      <h3>${esc(s.n.replace(/-/g,' '))}</h3>
      <p>${esc(s.d)}</p>
      <div class="tags">${cats}${tags}</div></div>`;
  }).join("") + (r.length > 400 ? `<div class="msg">+ ${r.length-400} flere — indsnævr med søgning.</div>` : "");
}

function openSkill(i){
  const s = DATA[i];
  if (!s) return;
  window.scrollTo(0,0);
  list.style.display = "none"; $("header").style.display = "none"; detail.style.display = "block";
  const cats = s.c.map(c => `<span class="t cat ${c}">${CATNAME[c]}</span>`).join("");
  detail.innerHTML = `<div class="back" id="back">← Tilbage til listen</div>
    <div class="meta">${cats}</div>
    <div class="md" id="mdbox"><p style="color:var(--dim)">Henter indhold…</p></div>
    <p class="ghlink">📎 Mappe med scripts & referencer:
       <a href="${esc(GH + s.p)}" target="_blank" rel="noopener noreferrer">${esc(s.p)} på GitHub</a></p>`;
  history.pushState({skill:i}, "", "#" + encodeURIComponent(s.n));
  fetch(s.p + "/SKILL.md").then(r => { if (!r.ok) throw 0; return r.text(); }).then(t => {
    t = t.replace(/^---\n[\s\S]*?\n---\n/, "");                 // fjern frontmatter
    const dirty = marked.parse(t, {mangle:false, headerIds:false});
    $("#mdbox").innerHTML = DOMPurify.sanitize(dirty, CLEAN);   // <- rensning
  }).catch(() => {
    $("#mdbox").innerHTML = `<p>SKILL.md kunne ikke hentes lokalt (kun muligt når siden serveres fra skills-repoet).</p>
      <p><a href="${esc(GH + s.p)}" target="_blank" rel="noopener noreferrer">Åbn på GitHub i stedet →</a></p>`;
  });
}
function closeSkill(){
  detail.style.display = "none"; list.style.display = "block"; $("header").style.display = "block";
}

// Event-delegation (ingen inline onclick — så CSP kan være streng)
list.addEventListener("click", e => {
  const card = e.target.closest(".card");
  if (card) openSkill(Number(card.dataset.idx));
});
detail.addEventListener("click", e => { if (e.target.closest("#back")) closeSkill(); });
$("#q").addEventListener("input", e => { term = e.target.value.trim().toLowerCase(); render(); });
$("#chips").addEventListener("click", e => {
  const c = e.target.dataset.c; if (!c) return;
  cat = c;
  document.querySelectorAll(".chip").forEach(x => x.classList.toggle("on", x.dataset.c === c));
  render();
});
window.addEventListener("popstate", () => { if (detail.style.display === "block") closeSkill(); });
