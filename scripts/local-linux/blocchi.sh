#!/bin/bash
# ─────────────────────────────────────────────────────────────────────────────
# AVVIATORE A BLOCCHI — un lavoro lungo, tante sessioni corte.
#
# PERCHE' ESISTE (misurato il 25/8 sui registri di 14 sessioni):
#   output totale      1.357.003 token
#   cache_read       212.786.783 token   ← il 99,4% del volume
# Il costo non e' quello che l'agente SCRIVE, e' quanto RILEGGE: una sessione
# da 370 turni rilegge ~161.000 token di contesto a OGNI turno. E il contesto
# cresce, quindi il conto cresce piu' che proporzionalmente ai turni.
#
# La cura: ogni blocco e' una sessione NUOVA che parte da zero e legge lo stato
# da un file. Niente --continue, niente --resume: quelli rimettono dentro il
# contesto ed e' esattamente cio' che si vuole evitare.
#
#   uso:  blocchi.sh <nome> <file-incarico> <file-stato> [max-blocchi]
# ─────────────────────────────────────────────────────────────────────────────
set -u
umask 002

NOME="${1:?serve un nome}"
INCARICO="${2:?serve il file dell incarico}"
STATO="${3:?serve il file di stato}"
MAX="${4:-40}"

REG="/tmp/blocchi-$NOME.log"
CLAUDE="/home/marco/.local/bin/claude"

echo "=== $NOME — avviato $(date +%H:%M:%S) · al massimo $MAX blocchi ===" >> "$REG"
[ -f "$STATO" ] || { echo "BLOCCO 0 — nessuno stato, si comincia da capo" > "$STATO"; }

for ((i=1; i<=MAX; i++)); do
  # ── la guardia: se lo stato non cambia, il blocco non ha fatto niente ──
  # E' la lezione del 23/8: un avviatore che rilancia senza guardare il
  # risultato ha fatto girare due agenti sullo stesso lavoro.
  IMPRONTA_PRIMA=$(md5sum "$STATO" | cut -d' ' -f1)

  echo "--- blocco $i/$MAX  $(date +%H:%M:%S)" >> "$REG"
  {
    cat "$INCARICO"
    echo
    echo "## LO STATO A CUI SEI ARRIVATO (scritto dal blocco precedente)"
    echo
    cat "$STATO"
    echo
    # ── la regola fissa del 26/8: tre agenti spenti in un giorno perche'
    # aspettavano un processo in silenzio. Il guardiano vede solo lo stato:
    # un blocco che non lo cambia viene fermato, anche se stava lavorando.
    echo "## REGOLA FISSA DEL GUARDIANO"
    echo "Se stai aspettando un processo, scrivi comunque nel file di stato una riga con l'ora e l'ultima riga del log di quel processo, poi chiudi il blocco: altrimenti il guardiano ti spegne, perche' un blocco che non cambia lo stato e' indistinguibile da uno fermo."
  } > "/tmp/blocchi-$NOME.prompt"

  "$CLAUDE" -p "$(cat /tmp/blocchi-$NOME.prompt)" \
      --dangerously-skip-permissions \
      --output-format stream-json --verbose \
      > "/tmp/blocchi-$NOME-$i.jsonl" 2>> "$REG"
  USCITA=$?
  echo "    uscita=$USCITA" >> "$REG"

  # 139 = segmentation fault da carico: non e' una prova rossa, si riprova
  if [ "$USCITA" -eq 139 ]; then
    echo "    139 (carico macchina): riprovo lo stesso blocco fra 60s" >> "$REG"
    sleep 60; i=$((i-1)); continue
  fi

  if grep -q "^FINITO" "$STATO"; then
    echo "=== $NOME — FINITO al blocco $i, $(date +%H:%M:%S) ===" >> "$REG"
    exit 0
  fi

  IMPRONTA_DOPO=$(md5sum "$STATO" | cut -d' ' -f1)
  if [ "$IMPRONTA_PRIMA" = "$IMPRONTA_DOPO" ]; then
    echo "=== $NOME — FERMATO: il blocco $i non ha cambiato lo stato." >> "$REG"
    echo "    Rilanciare all'infinito su un blocco che non avanza brucia" >> "$REG"
    echo "    token senza produrre niente. Guardare $REG e lo stato." >> "$REG"
    exit 2
  fi

  sleep 5
done
echo "=== $NOME — raggiunto il tetto di $MAX blocchi, mi fermo ===" >> "$REG"
