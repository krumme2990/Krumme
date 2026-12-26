#!/usr/bin/env bash
# Opsætning af sikkerheds-skills-biblioteket på en Raspberry Pi.
# Kør fra dette repo:  bash setup.sh
# Henter skills-repoet, lægger web-visningen oveni, og starter en lille
# lokal webserver som en systemd-service (starter automatisk ved reboot).
set -euo pipefail

APP_DIR="${APP_DIR:-$HOME/sec-skills}"          # hvor data lægges
PORT="${PORT:-8787}"                             # port siden serveres på
BIND="${BIND:-0.0.0.0}"                          # 0.0.0.0 = også på Tailscale-IP
UPSTREAM="https://github.com/mukul975/anthropic-cybersecurity-skills"
SELF="$(cd "$(dirname "$0")" && pwd)"            # dette repo (web/ ligger her)

echo "==> Tjekker værktøjer"
command -v git >/dev/null    || { echo "Installerer git…";    sudo apt-get update -qq && sudo apt-get install -y git; }
command -v python3 >/dev/null|| { echo "Installerer python3…";sudo apt-get update -qq && sudo apt-get install -y python3; }

echo "==> Henter skills-repoet (kan tage et par minutter første gang)"
mkdir -p "$APP_DIR"
if [ -d "$APP_DIR/.git" ]; then
  git -C "$APP_DIR" pull --ff-only || true
else
  GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 "$UPSTREAM" "$APP_DIR"
fi

echo "==> Lægger web-visningen oveni skills-dataen"
cp -f "$SELF/web/index.html"        "$APP_DIR/index.html"
cp -f "$SELF/web/skills-index.json" "$APP_DIR/skills-index.json"
mkdir -p "$APP_DIR/vendor"
cp -f "$SELF/web/vendor/marked.min.js" "$APP_DIR/vendor/marked.min.js"

echo "==> Opretter systemd-service 'sec-skills'"
SERVICE=/etc/systemd/system/sec-skills.service
sudo tee "$SERVICE" >/dev/null <<EOF
[Unit]
Description=Sikkerheds-skills laeringsbibliotek
After=network-online.target
Wants=network-online.target

[Service]
ExecStart=/usr/bin/python3 -m http.server $PORT --bind $BIND --directory $APP_DIR
Restart=always
User=$USER

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable --now sec-skills
sleep 1

TS_IP="$(tailscale ip -4 2>/dev/null | head -1 || true)"
LAN_IP="$(hostname -I 2>/dev/null | awk '{print $1}')"

echo
echo "======================================================"
echo "  Færdig. Siden kører nu og starter af sig selv ved reboot."
echo "------------------------------------------------------"
[ -n "$TS_IP" ]  && echo "  Via Tailscale (ude):   http://$TS_IP:$PORT"
[ -n "$LAN_IP" ] && echo "  På hjemmenettet:       http://$LAN_IP:$PORT"
echo "  På Pi'en selv:         http://localhost:$PORT"
echo "------------------------------------------------------"
echo "  Status:   systemctl status sec-skills"
echo "  Opdatér:  cd $SELF && git pull && bash setup.sh"
echo "======================================================"
