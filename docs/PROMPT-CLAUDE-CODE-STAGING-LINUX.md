# INCARICO — Riparare la batteria di staging sulla macchina di pubblicazione (Claude Code, 1/9)

> La pubblicazione ufficiale da Linux si ferma alla fase 2/3 (staging) con
> decine di fallimenti. Tu sei SULLA macchina: diagnostica e ripara. Ramo
> nuovo da `origin/main`: `claude/staging-linux`. Regola 23: commit pushati.
> MAI fondere su main. Niente toccate a ROADMAP/STATO/DOVE-SIAMO/lavori-testi/
> check-roadmap: i registri li scrive ZCode.

## I FATTI MISURATI (dalla corsa di pubblicazione di oggi)

Corsa: `immaginia-publish emergency` del 1/9, log completo in
`/home/immaginia/publish-emergency7.log` (89 mila righe — leggilo con grep,
mai in blocco). Report: `~/.local/state/immaginia/runs/20260902T115404+0200-5bcea92e-emergency.log.json`
(`ok: false`, passo `staging:ko`).

### A — IL BUG D'INVOCAZIONE (una riga, la prima cura)
`package.json`, script `test:e2e:smoke`, comincia con:
`node e2e/run.mjs e2e/run.mjs e2e/smoke-admin-roadmap.mjs …`
— il runner è passato DUE volte: il primo argomento è se stesso, che esce con
«uso: node e2e/run.mjs <test1.mjs>», e tutta la catena dopo corre senza
l'orchestrazione del server. CurA: togli il duplicato. Questo difetto spiega
la cascata di timeout dei smoke nel log (righe ~86210-86350).

### B — I FALLIMENTI VERI DA DIAGNOSTICARE (dal report della corsa)
1. «l'immagine arriva» — individua il test dal log (riga del FAIL + il
   `▶ e2e/...` che lo precede).
2. «la seconda chiamata dura 42,2 s, sotto la scadenza di 42,0 s» — margine
   di 0,2 s su una scadenza: o la soglia del test è troppo stretta per la
   macchina (allargala motivandolo) o c'è una vera lentezza da misurare.
3. «/dev/spazio-preview [desktop · notte]: il tema notte non è sulla pagina» —
   la pagina di anteprima non applica il tema notte: guarda come le altre
   pagine-anteprima leggono il tema (c'è un pattern in casa).
4. «ogni esportazione del modulo è misurata da questa prova (scoperte:
   savePsd, saveGif)» — DEBITO VERO delle fusioni di ieri: le esportazioni
   nuove (voce 240 PSD, voce 260 GIF) non hanno il loro numero di copertura.
   Aggiungi le due voci alla prova che misura le esportazioni, con i valori
   presi dalle prove esistenti dei due formati.
5. I timeout a cascata (40/30/20 s) spariscono con la cura A; se qualcuno
   resta, diagnosi singola.

### C — I DUE NOTI E NON TUOI (nonli toccare, solo citali nel rapporto)
- `test-foto-template-258`: rosso perché la voce 258 è bloccata sulla quota
  ZeroGPU (deciso, in coda).
- `test-analisi-link-270`: verde sulla macchina di ZCode oggi — se è rosso qui
  solo per ambiente, dichiaralo con le misure.

### D — DOPO LE CURE
```
npm run test:e2e:smoke     # catena intera VERDE (era la rossa)
npm run test:suite-groups  # 6/6
npm run typecheck && npm run lint && npm run test:i18n && npm run test:unit
```
E infine la prova di pubblicazione a secco:
`IMMAGINIA_PUBLISH_TEST_MODE=1` come documentano i binari in
`/home/immaginia/bin/` (mai una corsa vera senza ordine di Marco).

## RICEVUTA (a Marco, verbatim)
Hash del ramo · per ogni punto A/B: difetto, cura, prova · i numeri dei
cancelli. La fusione la fa ZCode; il via libera alla pubblicazione è di Marco
dal pannello (PRONTO sul commit nuovo).
