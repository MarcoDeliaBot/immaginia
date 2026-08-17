#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# IL BANCO DELLA VOCE 125: PostgreSQL 16 effimero + wsproxy, tutto in locale.
#
# ⚠️ Solo immagini GIA' PRESENTI: `--pull=never`. Se un'immagine manca, questo
#    script si ferma e lo dice — non scarica niente.
# ⚠️ Nessuna porta pubblica: si pubblica solo su 127.0.0.1.
# ⚠️ Nessun volume: i dati vivono in una tmpfs e muoiono col contenitore.
#
# Uso:  bash scripts/banco-community-125.sh su | giu | stato
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

POD=pg125
PG=docker.io/library/postgres:16-alpine
WS=ghcr.io/neondatabase/wsproxy:latest
PORTA_DB=${PG125_PORTA:-55432}
PORTA_WS=${PG125_PORTA_WS:-55433}

pm() { podman "$@"; }

case "${1:-stato}" in
  su)
    for immagine in "$PG" "$WS"; do
      pm image exists "$immagine" || {
        echo "Immagine assente in locale: $immagine — questo banco non scarica niente." >&2
        exit 1
      }
    done
    pm pod exists "$POD" || pm pod create --name "$POD" \
      --publish "127.0.0.1:${PORTA_DB}:5432" --publish "127.0.0.1:${PORTA_WS}:80" >/dev/null
    pm container exists "${POD}-db" || pm run -d --pull=never --pod "$POD" --name "${POD}-db" \
      --tmpfs /var/lib/postgresql/data:rw,size=512m \
      -e POSTGRES_PASSWORD=prova125 -e POSTGRES_USER=prova125 -e POSTGRES_DB=immaginia125 \
      -e PGDATA=/var/lib/postgresql/data/pgdata "$PG" >/dev/null
    pm container exists "${POD}-ws" || pm run -d --pull=never --pod "$POD" --name "${POD}-ws" \
      -e APPEND_PORT=localhost:5432 -e ALLOW_ADDR_REGEX='.*' -e LOG_TRAFFIC=false "$WS" >/dev/null
    for _ in $(seq 1 30); do
      pm exec "${POD}-db" pg_isready -U prova125 -d immaginia125 >/dev/null 2>&1 && break
      sleep 1
    done
    pm exec "${POD}-db" pg_isready -U prova125 -d immaginia125
    ;;
  giu)
    pm pod exists "$POD" && pm pod rm -f "$POD" >/dev/null || true
    echo "banco spento"
    ;;
  stato)
    pm pod exists "$POD" && pm ps --pod --filter "pod=$POD" --format "{{.Names}} {{.Status}}" || echo "banco assente"
    ;;
  *)
    echo "Uso: bash scripts/banco-community-125.sh su | giu | stato" >&2
    exit 1
    ;;
esac
