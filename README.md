# 🛡️ Sikkerheds-skills — læringsbibliotek til Raspberry Pi

En let, søgbar webside der viser **818 cybersikkerheds-skills** (fra det åbne
[mukul975/anthropic-cybersecurity-skills](https://github.com/mukul975/anthropic-cybersecurity-skills)-repo,
Apache-2.0) opdelt i **6 tekniske faner**. Kører på din Raspberry Pi og kan
tilgås fra mobil og laptop når du er ude — via Tailscale, uden at åbne porte
mod internettet.

> 📚 **Kun til læring og forståelse.** Teknikkerne er dual-use og må kun bruges
> på systemer du selv ejer eller har **skriftlig tilladelse** til at teste.
> Dette er et community-projekt — ikke tilknyttet Anthropic.

## Faner

| Fane | Hvad |
|------|------|
| **Offensiv / Red** | Red-team, exploitation, credential access, persistence, evasion. (De klassiske "hat"-begreber white/grey/black handler om *lovlighed*, ikke teknik — samme skill er lovlig eller ulovlig alt efter om du har tilladelse. Derfor samlet her.) |
| **Defensiv / Blue** | Detection, threat hunting, incident response, hardening, SOC |
| **OSINT** | Open-source intel, threat intel, actor-profiling, dark-web-monitorering |
| **Recon** | Scanning, enumeration, discovery, asset-mapping |
| **Cloud** | AWS / Azure / GCP / Kubernetes / containere |
| **Forensics** | Memory/disk-forensics, DFIR, malware-analyse, reversing |

En skill kan stå i flere faner på én gang.

---

## Opsætning (3 trin på Pi'en)

Antager Raspberry Pi OS (Debian). Python3 er forudinstalleret.

### 1. Installér Tailscale (hvis du ikke har det)
```bash
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up
```
Log ind med samme konto på din mobil/laptop (Tailscale-appen). Nu er alle dine
enheder på samme private, krypterede net — ingen åbne porte, intet eksponeret
mod internettet.

### 2. Klon dette repo og kør opsætningen
```bash
git clone https://github.com/krumme2990/Krumme.git
cd Krumme
bash setup.sh
```
Scriptet henter skills-dataen, lægger websiden oveni, og starter en lille
webserver som en service der kører videre efter reboot. Første kørsel henter
~60 MB, så giv den et par minutter.

### 3. Åbn fra mobil/laptop
Scriptet printer adressen til sidst, fx:
```
Via Tailscale (ude):   http://100.x.y.z:8787
```
Gem den som bogmærke på mobilen. Virker overalt hvor begge enheder er på
Tailscale.

---

## Pænere adresse + HTTPS (valgfrit)
I stedet for en IP med port kan du få `https://<pi-navn>.<dit-tailnet>.ts.net`:
```bash
sudo tailscale serve --bg 8787
```
Så får du gyldig HTTPS på dit tailnet, og serveren behøver kun lytte lokalt.

## Nyttige kommandoer
```bash
systemctl status sec-skills      # kører den?
sudo systemctl restart sec-skills
journalctl -u sec-skills -e      # logs

# opdatér både viewer og skills-data:
cd ~/Krumme && git pull && bash setup.sh
```

## Afinstallér
```bash
sudo systemctl disable --now sec-skills
sudo rm /etc/systemd/system/sec-skills.service && sudo systemctl daemon-reload
rm -rf ~/sec-skills
```

---

## Sikkerhed
Siden er statisk og skrivebeskyttet og ligger kun på dit eget private Tailscale-net
— men den er alligevel hærdet:

- **Security-headers** på hvert svar fra `server.py`: streng `Content-Security-Policy`
  (`script-src 'self'` — kun lokale scripts), `X-Content-Type-Options: nosniff`,
  `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy`.
- **`SKILL.md` renses** gennem DOMPurify før visning, så en skill-fil aldrig kan
  køre indlejret `<script>`, `onerror`-handlers eller `javascript:`-links.
- **Ingen inline-scripts** og ingen tredjeparts-domæner — alt hentes fra samme origin.
- **Procces-hærdning** af servicen (`NoNewPrivileges`, `ProtectSystem=strict`,
  skrivebeskyttet datamappe m.m.).
- **HTTPS** fås oveni med `sudo tailscale serve --bg 8787` (Tailscale krypterer
  i forvejen al trafik via WireGuard).

Afhængigheder (vendored, så siden virker offline — ingen `npm install` på Pi'en):

| Fil | Bibliotek | Version | Licens |
|-----|-----------|---------|--------|
| `web/vendor/marked.min.js` | marked (markdown→HTML) | 12.0.2 | MIT |
| `web/vendor/purify.min.js` | DOMPurify (HTML-rensning) | 3.5.2 | Apache-2.0 |

## Hvordan det hænger sammen
- `web/index.html` — selve siden (markup + CSP). Ingen build, ingen internet-afhængighed i brug.
- `web/app.js` — al logik: søgning, faner, henter og renser `SKILL.md`.
- `web/server.py` — lille hærdet statisk server der sætter security-headers (kun python3, intet at installere).
- `web/skills-index.json` — genereret indeks over alle 818 skills med kategorier og tags.
- `web/vendor/` — `marked.min.js` + `purify.min.js`, vendored.
- `setup.sh` — henter skills-repoet, kobler websiden på, opretter servicen.

Siden læser hver skills `SKILL.md` lokalt fra Pi'en, så du kan læse det fulde
indhold offline.
