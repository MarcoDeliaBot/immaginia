# DIFETTO APERTO (lettera 295) — l'editor non si inizializza nel runtime `next start` su questo box

**Data**: 13/9 · **Box**: Windows 11, Node 24.12.0, Chromium 1228 di Playwright
**Perimetro**: collaudo delle tre smoke (grafici 247, magic-start 205, limiti 269) contro
`next start` VERO come chiede il blocco 295 del GIRO. Il difetto «corpi vuoti» previsto
dalla clausola d'arresto **non è** quello trovato: il server serve corpi pieni — è il
bootstrap dell'editor a non completare mai nel runtime di produzione su questa macchina.

## Le misure

| prova | `next start` (build vera, 161 pagine) | `next dev` (stesso box, stesso clone) |
|---|---|---|
| `smoke-limiti-269.mjs` (7) | ✅ 7/7 | ✅ 7/7 |
| `smoke-magic-start-205.mjs` (28) | ⛔ TimeoutError a `window.__ed` (60 s) | ✅ 28/28 |
| `smoke-modifica-grafici.mjs` (84) | ⛔ TimeoutError in `editor-reale.mjs:137` a `window.__ed` (45 s) | ✅ TUTTO OK (a server caldo; il primo colpo a dev freddo era caduto per ricompilazione, ritirato) |

## Cosa è stato escluso, una cosa per volta

1. **Il flag di prova c'è nel build.** Ricostruito con `NEXT_PUBLIC_E2E=true`: il guard
   dell'esposizione (`editor.tsx`:1620-1626) compila a `eR&&(__ed=eR,…)` — il confronto con
   `NODE_ENV`/flag è stato valutato TRUE a build time (ispezione del chunk
   `static/chunks/11184.*.js`). Nel build senza flag il ramo viene eliminato di netto.
2. **La pagina vive.** `/demo?strumento=ai` risponde 200 con il chrome dell'editor
   completo (File/Esporta/Template/Media…) e **zero pageerror** in 30 s.
3. **Non è lentezza.** Sonda con polling: `window.__ed` e `window.__fabric` restano
   `false` a 5/10/20/30/45/60 s (in dev compaiono in pochi secondi).
4. **Non è il flag a runtime.** Con il guard inline TRUE, l'assegnazione parte quando lo
   stato `editor` diventa vero: non diventa mai — cioè **l'init dell'editor (fabric) non
   arriva a fondo** nel runtime production di questo box, pur senza un solo errore di
   pagina. Il bottleneck è prima della tele: nessun `__ed`, nessun `__fabric`, nessun
   canvas.
5. **Il confine del difetto**: `smoke-limiti-269` (rotte `/api/admin/**` + database) è
   7/7 sullo STESSO `next start` — il server, le rotte e il database funzionano; a non
   partire è solo l'init client dell'editor.

## Cosa resta da fare (quando il difetto è curato)

Rilanciare le due smoke rimaste contro `next start`:
`BASE_URL=… node e2e/smoke-magic-start-205.mjs && node e2e/smoke-modifica-grafici.mjs`.
Su staging Linux il sintomo non è mai stato osservato: è l'ambiente dove il collaudo
può completare senza aspettare la cura.
