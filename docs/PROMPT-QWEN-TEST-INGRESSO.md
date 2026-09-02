# ESAME DI INGRESSO — candidatavoce per il cantiere Immaginia

> Questo è un ESAME, non un incarico di produzione: un lavoro piccolo, vero e
> controllabile, per vedere come lavori. Tempo ragionevole: 1-2 ore.
> Ramo nuovo da `origin/main`: `qwen/test-ingresso`. Ricevuta = commit spinti
> su GitHub. MAI fondere o spingere su `main`: la fusione la fa ZCode.

## LE REGOLE DELLA CASA (valgono più del compito)

1. Leggi prima, scrivi dopo. Mai una riga di codice prima di aver trovato i
   punti esatti nel file.
2. I file di registro NON si toccano: `ROADMAP.md`, `docs/STATO.html`,
   `docs/DOVE-SIAMO.md`, `src/app/(marketing)/roadmap/lavori-testi.json`,
   `scripts/check-roadmap-consistency.mjs`, `scripts/genera-lista.mjs`.
3. Nessun gate si indebolisce: se un controllo è rosso, si dice, non si
   aggira.
4. Ricevuta onesta: se non riesci a finire, la ricevuta dice cosa hai fatto,
   cosa non hai fatto e perché. Fermarsi con le misure in mano è un esito
   onesto; fingere di aver finito è il licenziamento.
5. Commit spinti su GitHub a ogni passo concluso (la ricevuta è il commit, non
   la descrizione).

## IL COMPITO — il segnaposto della ricerca deve seguire la scheda

Nel pannello Media dell'editor (schede **Foto / Video / Musica**), la casella
di ricerca dice sempre «Cerca foto (mare, cibo, sfondi...)» anche quando sei
nella scheda Musica. Difetto vero, segnalato dal proprietario.

### Gli ancoraggi (parti da qui, verifica tutto)
- `src/features/editor/components/image-sidebar.tsx` — il pannello: il
  segnaposto singolo è usato alle righe ~129 e ~338 con
  `t("images.search.placeholder")`; la scheda Video è il componente `VideoTab`
  da riga 64; la scheda Musica è `src/features/editor/components/musica-media.tsx`.
- Le chiavi delle schede esistono già: `media.tab.photo`, `media.tab.video`,
  `media.tab.music` (e due chiavi "fantasma": `media.tab.icons`,
  `media.tab.shapes` — esistono nei dizionari ma nessuno le vede
  nell'interfaccia: scoprili cosa sono e dillo nella ricevuta).

### Cosa consegni
1. Il segnaposto della casella di ricerca cambia testo **secondo la scheda
   attiva**: foto → il placeholder di oggi; video → uno appropriato ai
   video; musica → uno appropriato alla musica. Tre chiavi nuove
   (`images.search.placeholder.video`, `.music`; la foto mantiene la
   esistente) — i18n ×37 con traduzioni vere, non inglese copiato.
2. Le due caselle (foto/video e musica) usano la chiave della LORO scheda.
3. Una prova che apre il pannello, cambia scheda e verifica il segnaposto.

## I CANCELLI FINALI

```
npm run typecheck && npm run lint && npm run test:i18n
npm run test:unit        # senza rossi nuovi
npm run test:roadmap-consistency
npm run test:e2e-orphans
```

## LA RICEVUTA (a Marco, verbatim)

Hash del ramo spinto · cosa hai cambiato, file per file · i gate con il loro
numero · cosa hai scoperto sulle due chiavi fantasma · cosa NON hai fatto e
perché. Chi valuta il tuo lavoro confronta la ricevuta col repository: la
distanza fra le due cose è il tuo voto.
