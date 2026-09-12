# LETTERA 359 — voce 183 tranche 2: le pagine-strumento entrano nella sitemap (l'ultimo criterio rosso del rito)

**A:** l'esecutore in sessione fresca · **Da:** ZCode (Cantiere), 12/9/2026, misurata
su origin/main `8be48852` · **Base:** origin/main corrente.
**Rinumerata da 273 a 359 il 12/9 sera**: il numero 273 era stato assegnato
dalla scheda alle 17:27 (PROMPT-GEMELLO2-273-segmenta-col-punto.md, commit
6b1020520), un'ora prima della mia spedizione — e 359 è il numero che la
CODA-344-371 aveva riservato proprio a questo lavoro (voce 183, quarto
criterio), ritirato poi come «coperto dalla 266» che però ha consegnato la
tranche 3, non questa. Il numero torna al suo lavoro.

## Il perché, misurato

La coerenza della roadmap è a **1035/1036**: nel progetto resta UN solo controllo
rosso ed è questo criterio. Il controllo (checker, righe ~426-434) è un AND di
otto condizioni. **Misurate oggi, sette su otto sono già vere**: il file
`e2e/test-tool-pages.mjs` esiste ed è citato in `package.json` (riga
`test:e2e:tool-pages`), il gruppo è registrato in `e2e/suite-groups.mjs:91`, la
frase «apre l'editor con lo strumento GIA' APERTO» sta in
`src/app/(marketing)/roadmap/page.tsx:345`, «RELEASE 2026.07.27-25» è in
ROADMAP, «gli strumenti hanno una porta d'ingresso» è in CONTINUA, «Tre pagine,
un pulsante che entra» è in STATO.html.

**Cade solo l'undicesima ora** (condizione 4): `src/app/sitemap.ts` NON contiene
`/collage`, né `/diagrammi`, né `/sottotitoli` — le tre pagine-strumento del
27/7 esistono (`src/app/(marketing)/collage|diagrammi|sottotitoli/page.tsx`) ma
non sono state mai annunciate ai motori. Gli altri tool-page sì (`/rimuovi-sfondo`,
`/genera-immagini`, `/video`, `/converti-video-audio` sono in sitemap a 0,6/mensile).

## La cura (due mosse, zero prodotto)

1. **Le tre voci in sitemap.** In `src/app/sitemap.ts`, accanto alle altre
   pagine-strumento, aggiungi:
   `{ url: \`${SITE}/collage\`, lastModified: now, changeFrequency: "monthly", priority: 0.6 }`
   e le stesse per `/diagrammi` e `/sottotitoli`. Niente PAGINE_LOCALIZZATE: i
   loro testi sono italiani — un hreflang verso una pagina italiana mente
   (stessa regola di /prezzi alla 266). Zero chiavi i18n, zero peso client.
2. **La prova viva.** Il criterio pretende «la prova che entra nell'editor»:
   lancia `node e2e/test-tool-pages.mjs` contro un **server di sviluppo**
   (`npm run dev` — su questo box `next start` serve corpi vuoti, difetto
   preesistente dichiarato già dalla 266). La ricevuta della 266 segnalava due
   attese che fallivano (il CTA del collage verso `/demo?strumento=frames`).
   **Misura prima di toccare**: `frames` È ancora uno strumento collegabile
   (sta in `LINKABLE_TOOLS` del manifesto: panel sì, requiresSelection no) e il
   link viene costruito da `toolLink()` in
   `src/features/editor/plugins/editor-tool-link.ts`, quindi l'attesa può
   essere giusta e il fallimento ambientale. Se l'attesa è davvero stantia,
   correggila sulla forma vera misurata; se è ambientale, dichiaralo con
   l'output. NON indebolire attese per farle passare.

## Passo 0 (obbligatorio, con arresto)

- `git ls-remote --heads origin | grep -iE "273|sitemap"`: se esiste un ramo
  273 o un lavoro sulla sitemap, fermati e misura prima di scrivere una riga.
- Verifica su origin/main che il criterio sia ancora l'unico rosso:
  `node scripts/check-roadmap-consistency.mjs` deve dire 1035/1036 con il solo
  «le pagine-strumento…». Se il rosso è un altro o ce ne sono altri, fermati e
  riporta.
- Il checkout DEVE essere **LF**: se crei un worktree nuovo,
  `git -c core.autocrlf=false worktree add …` (la suite ha rifiuti CRLF).

## Prove (il criterio di fine lavoro è la coerenza stessa)

- `node scripts/check-roadmap-consistency.mjs` → **1036/1036, ZERO rossi**.
  È la prima volta dall'8/9: se non arriva a 1036 la lettera NON è finita.
- `node e2e/test-tool-pages.mjs` verde (o ambientale dichiarata con output).
- `npm run typecheck` 0 · `npm run lint` 0 · `node scripts/prove-unita.mjs` 0
  rosse (attese ~6332 prove).
- `git grep -c "/collage" src/app/sitemap.ts` ≥ 1 (e le due sorelle).

## Condizioni di arresto

- Il criterio rosso non è più quello descritto qui (il checker è cambiato).
- Le tre pagine non esistono più in `src/app/(marketing)/`.
- Il server di sviluppo non parte sul tuo box: consegnami la misura e la cura
  non provata, dichiarato — non spingere prove non corse.

## Fuori territorio

`PAGINE_LOCALIZZATE` (i testi delle tre pagine non sono pronti — tranche futura
con Marco), `PRIORITA`, `next.config`, i contenuti delle pagine, ROADMAP (il
controllo legge, tu non scrivi), registri, `package.json`.

## Nota per la ricevuta

Se la coerenza dice 1036/1036, scrivilo in testa alla ricevuta: è il giorno in
cui il progetto torna senza rossi e il rito può timbrare.
