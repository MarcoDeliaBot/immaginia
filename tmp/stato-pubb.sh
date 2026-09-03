#!/bin/bash
LOG=/home/immaginia/publish-finale2.log
echo "=== fasi:"
grep -E "PROGRESSO (fine|inizio) [123]" "$LOG" | tail -4
echo "=== esito/vercel/deploy:"
grep -E "ok=true|ok=false|VERCEL|vercel|deploy|backup" "$LOG" | tail -6
echo "=== ultime righe:"
tail -3 "$LOG" | cut -c1-90
echo "=== processi pubblicazione attivi:"
pgrep -fc "immaginia-publish" || echo 0
