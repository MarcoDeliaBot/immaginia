# PROMPT PER LA GEMELLA — VOCE 251: il catalogo Iconify si apre a OFL-1.1

> Scritto da ZCode il 29/8/2026. Marco ha DECISO («confermo B»): il catalogo
> di rete del pannello Elementi accetta anche le collezioni OFL-1.1. ZCode è
> il cervello di questo task, tu sei le mani: esegui nel TUO worktree
> (`worktrees/gemella`, branch `gemella/lavoro`, Regola 20), poi ZCode verifica
> e pubblica. Qui dentro trovi tutto già deciso e misurato: dati, testi,
> forme del codice. Non serve rifare analisi né ricerche — serve eseguire con
> precisione e provare.
>
> ⚠️ Prima di iniziare: `git status` nel tuo worktree deve essere pulito e
> `npm install` fatto (il `package.json` del main dichiara `ical.js: 2.2.1`
> che su questa macchina non era mai installato). Node su questa macchina è
> **v24.12.0** — cambia comportamento rispetto a giugno, vedi Parte 0.
> Commit come **MarcoDeliaBot** `<185636011+MarcoDeliaBot@users.noreply.github.com>`.

---

## LA DECISIONE (già presa, non si ridiscute)

Il catalogo di rete (`src/features/editor/utils/icone-iconify.ts`, 87
collezioni permissive, 218.964 icone) si apre alle collezioni con licenza
**OFL-1.1**. La fotografia API di `https://api.iconify.design/collections`
letta il 29/8/2026 dice: le OFL-1.1 sono **7 collezioni per 2.634 icone** —
NON le ~70k stimate nell'analisi e quindi il salto a 300k non arriva da qui
(la crescita vera, se Marco vorrà, sta nelle 52 collezioni CC-BY-4.0, che
chiedono attribuzione: analisi a parte, NON in questa voce).

Perché è sicuro (la motivazione legale da citare nei commenti): l'OFL è
copy-left solo per il FILE DEL FONT. La sezione 1 della licenza esclude
esplicitamente «i documenti creati usando il Font Software» — un PNG/PDF
esportato da Immaginia è un documento. Nessun obbligo nuovo per gli utenti.
Restano ESCLUSI: copy-left (CC-BY-SA, GPL), non commerciali (CC-BY-NC),
licenze non dichiarate.

---

## PARTE 0 — Quattro difetti di ambiente scoperti il 29/8 (misurati, tutti veri)

Questi NON sono difetti del prodotto e NON riguardano solo te: bloccano
qualsiasi `npm run check` su questa macchina Windows. Riparali PRIMA, in
commit separati, perché i loro controlli sono nella batteria.

### 0.1 — `scripts/prove-unita.mjs`: la riga di comando esplode (cmd.exe, 8.191 caratteri)

Con 380 file di prova, l'elenco esplicito dei percorsi assoluti arriva a
**16.852 caratteri** (misurato; anche relativi: 11.912) e lo spawn con
`shell: true` muore con «La riga di comando è troppo lunga» PRIMA di lanciare
una sola prova. Cura: alla prima corsa passa il **modello** e a espanderlo
pensa `node --test`:

```js
// le barre in avanti sempre: node le accetta anche su Windows
const globProve = () => {
  const percorso = isAbsolute(CARTELLA)
    ? join(CARTELLA, "*.test.ts").split(sep).join("/")
    : `${CARTELLA}/*.test.ts`;
  // le virgolette servono: con shell:true node concatena senza quotare, e su
  // Linux /bin/sh espanderebbe il modello lui invece di node
  return `"${percorso}"`;
};
// ...
const primo = await esegui([globProve()], CONCORRENZA);
```

La lista esplicita resta SOLO alla ripetizione dei processi uccisi (voce 194),
dove i file sono una manciata. `elencaProve()` resta per la guardia «nessun
file» e per il conteggio nei messaggi. Aggiungi `sep` all'import di `node:path`.
Prova che funziona: `npx tsx --test "tests/i*.test.ts"` espande e gira (129
test verdi).

### 0.2 — `scripts/prove-unita.mjs`: TAP esplicito (Node 24 scrive SPEC anche su pipe)

Il lettore `leggiCadute` riconosce le cadute dalle righe `not ok N - <file>`
del TAP. Con Node 24 la corsa su pipe esce in formato SPEC (le ✖): la guardia
voce 194 non distingue più «processo ucciso» da «prova rossa» e la ripetizione
non parte mai. Il formato si decide nel comando, non dall'ambiente:

```js
spawn(
  tsx,
  [
    "--test",
    "--test-reporter=tap",
    "--test-reporter-destination=stdout",
    `--test-concurrency=${concorrenza}`,
    ...elenco,
  ],
  { /* resto invariato */ },
);
```

### 0.3 — I mock di modulo hanno chiavi inutilizzabili su Windows

**Misurato con sonde vere** (le prove sono in fondo, se vuoi rileggerle).
`node:test` `mock.module(specifier, …)` risolve il specificatore PARTENDO DAL
FILE CHE CHIAMA. Su questa macchina:

- una chiave **percorso Windows nudo** (`C:\immaginia\…`) viene letta come
  «protocollo C» → registrazione silenziosamente inerte → il modulo VERO si
  carica → 500 al posto del 403;
- una chiave **URL `file:///C:/…`** viene storcia dal risolutore di tsx in
  `file:\C:\…` → ERR_MODULE_NOT_FOUND alla registrazione;
- la forma che passa sotto entrambi i caricatori è il **percorso RELATIVO**
  dal file di prova: `../node_modules/…`.

Nei quattro test-mock le chiavi sono percorsi assoluti (`f("src/db/drizzle.ts")`).
Cura in ognuno dei quattro file:

```ts
// tests/chiavi-ambiti-ruolo.mock-test.ts, health-senza-database.mock-test.ts,
// catalogo-semina.mock-test.ts, miniature-cache.mock-test.ts
M.module(path.relative(QUI, f("src/db/drizzle.ts")).split(path.sep).join("/"),
  { namedExports: { db } });
```

Nel `chiavi-ambiti-ruolo.mock-test.ts` c'è anche il mock di `@hono/auth-js`,
che va registrato su ENTRAMBE le porte di risoluzione (il `.cjs` per il
require, il `.js` per l'import ESM — la rotta vera ne usa una o l'altra a
seconda del caricatore):

```ts
const AUTH_JS_CJS = path.relative(QUI, require.resolve("@hono/auth-js"))
  .split(path.sep).join("/");                       // ../node_modules/@hono/auth-js/dist/index.cjs
const AUTH_JS_ESM = AUTH_JS_CJS.replace(/\.cjs$/, ".js"); // …/dist/index.js
M.module(AUTH_JS_CJS, FINTA_AUTH_JS);
M.module(AUTH_JS_ESM, FINTA_AUTH_JS);
```

Verifica: `npm run test:chiavi-ambiti` 17/17 (prima: 4–13 rosse con 500),
`test:health-senza-db` 6/6, `test:catalogo-semina` 5/5, `test:miniature-cache`
6/6.

### 0.4 — Piccole portabilità (ognuna è un difetto visto in corsa)

1. `scripts/check-classi-fantasma.mjs` riga 60: `await import(join(RADICE,
   'tailwind.config.ts'))` → ERR_UNSUPPORTED_ESM_URL_SCHEME (protocollo «c:»).
   Cura: `await import(pathToFileURL(join(RADICE,'tailwind.config.ts')).href)`
   (aggiungi `pathToFileURL` all'import di `node:url`).
2. `tests/demo-vetrine-pubbliche.test.ts`: il checkout Windows ha
   `core.autocrlf=true`, i sorgenti su disco hanno `\r\n` e i frammenti attesi
   usano `\n` → 5 test rossi SOLO qui, verdi su Linux. Cura: `.replace(/\r\n/g,
   "\n")` in coda a `leggi()`.
3. `tests/grafici-ui-validazione.test.ts`: `join(i18nDir.pathname, file)` con
   `new URL(...)` su Windows produce `C:\C:\immaginia\…` (doppia lettera) →
   ENOENT. Cura: `const i18nDir = fileURLToPath(new URL("../src/lib/i18n/",
   import.meta.url))` e `join(i18nDir, file)` (serve `fileURLToPath`).
4. Prove che ESISTONO solo dove esistono i segnali: su Windows SIGKILL si vede
   come `exitCode: 1, signal: ~` (indistinguibile da un rosso) e `/proc` non
   c'è. Skip dichiarato con motivo, non silenzio:
   - `tests/guardia-crolli.test.ts` casi B e C:
     `{ skip: process.platform === "win32" && "motivo…" }` (A resta viva);
   - `tests/crollo-build.test.ts`: tutti e tre (bash + `kill -SEGV` + uscita 139);
   - `tests/preflight-pubblicazione.test.ts`: solo il test «la memoria si
     legge davvero dal /proc».

### 0.5 — Le 10 rosse pre-esistenti nel main (veri difetti, gemiti del 29/8)

a. `tests/demo-inventario-sink.test.ts` — sink nuovo non classificato:
   aggiungi a `PREFERENZE`:
   `"features/editor/utils/sticker-preferiti.ts": "voce 140: adesivi recenti,
   preferiti e velocità ricordati — lo stesso schema imm-* di font-sidebar,
   chiavi per superficie"`.
b. stesso file — la prova del log psd: il cancello accettava solo la forma
   `if (!downloadFile(...)) return`, ma `savePsd` (voce 240) protegge con
   `const scaricato = downloadFile(...); if (scaricato) { log }`. Allarga a
   DUE forme oneste (con backreference, il log deve stare sotto la condizione
   nominata dal RISULTATO di downloadFile):

```ts
const protetto = (prima: string) =>
  /if \(!downloadFile\([\s\S]*?\)\)\s*\n?\s*return/.test(prima) ||
  /\b(const|let)\s+(\w+)\s*=\s*downloadFile\([\s\S]*?\);[\s\S]{0,160}?if\s*\(\2\)/.test(prima);
```

c. `src/lib/ambiente.ts` + `.env.example` — la TUA voce 238 legge
   `OPENVERSE_API_KEY` (`musica-libera.ts:88`) senza dichiararla → il gate
   ambiente 6/7. Dichiara: `{ nome: "OPENVERSE_API_KEY", classe: "funzione",
   area: "musica libera", senza: "la ricerca musiche resta sui limiti
   dell'anonimo Openverse", schema: testo }` e in `.env.example` il blocco
   commentato (la ricerca funziona senza chiave: 20 req/min, 200/giorno;
   la chiave alza i tetti senza toccare il codice).
d. `src/app/(marketing)/roadmap/lavori-testi.json` — le voci 239 e 240 sono
   CHIUSE in ROADMAP (card ✅ del 29/8) ma la riga raggruppata
   `"voci": ["239","240"]` sta ancora in `prossimi` → il generatore dei lavori
   pubblici è rosso. Togli la riga da `prossimi` (nessuna delle due è
   pubblicabile: le card dicono «NON fusa»), poi `npm run lavori:pubblici` e
   il gate torna 7/7.

---

## PARTE 1 — LA VOCE 251 (il lavoro vero)

### 1.1 — `src/features/editor/utils/icone-iconify.ts`

a. `LICENZE_PERMESSE` aggiunge `"OFL-1.1"`.

b. In fondo alla tabella (dopo `vadivam`), l'allegato OFL — dati ESATTI dalla
   fotografia API del 29/8/2026 (nome e token come li scrive l'API, NON
   abbreviare la licenza in "OFL"):

```ts
// ── Allegato OFL-1.1 (voce 251, decisione di Marco del 29/8/2026) ──
// Sette collezioni, 2.634 icone: la fotografia API del 29/8/2026. Sotto la
// soglia da 500 di proposito — vedi l'intestazione. Licenza OFL-1.1 ESATTA
// come la scrive l'API (non "OFL"): il pannello mostra il token.
{ prefisso: "picon", nome: "Pico-icon", licenza: "OFL-1.1", icone: 824 },
{ prefisso: "fa", nome: "Font Awesome 4", licenza: "OFL-1.1", icone: 678 },
{ prefisso: "el", nome: "Elusive Icons", licenza: "OFL-1.1", icone: 304 },
{ prefisso: "mdi-light", nome: "Material Design Light", licenza: "OFL-1.1", icone: 284 },
{ prefisso: "wi", nome: "Weather Icons", licenza: "OFL-1.1", icone: 219 },
{ prefisso: "map", nome: "Map Icons", licenza: "OFL-1.1", icone: 167 },
{ prefisso: "academicons", nome: "Academicons", licenza: "OFL-1.1", icone: 158 },
```

c. Intestazione del file: i numeri diventano **221.598 icone da 94
   collezioni** (bucket 1 del 28/8 + allegato OFL del 29/8); il paragrafo
   licenze elenca `Apache-2.0 · CC0-1.0 · ISC · MIT · Unlicense` più
   l'allegato OFL-1.1, e scarta esplicitamente CC-BY-SA/GPL (copy-left),
   CC-BY-NC (non commerciali) e licenze non dichiarate; aggiungi il
   paragrafo «PERCHÉ ANCHE OFL-1.1 (decisione di Marco, 29/8/2026 — voce
   250)» con la motivazione legale scritta sopra (sezione 1 dell'OFL, i
   documenti creati col font sono esclusi); nella parte «DA DOVE VENGONO I
   VALORI» annota che l'OFL è fotografia del 29/8/2026 e che l'allegato è
   esente dalla soglia di 500 di proposito (set piccoli per natura, valore =
   nicchia: meteo, accademico, mappe).

### 1.2 — `tests/icone-iconify.test.ts`

1. Il test «non contiene collezioni minuscole» si spezza: soglia ≥500 per le
   licenze permissive; per `licenza === "OFL-1.1"` soglia ≥100 (non polvere).
2. Test NUOVO — l'allegato vincolato per iscritto (niente rete):

```ts
it("l'allegato OFL porta le sette collezioni della fotografia del 29/8", () => {
  const ofl = COLLEZIONI_ICONIFY.filter((c) => c.licenza === "OFL-1.1");
  assert.deepEqual(
    ofl.map((c) => c.prefisso).sort(),
    ["academicons", "el", "fa", "map", "mdi-light", "picon", "wi"].sort(),
  );
  assert.equal(ofl.reduce((s, c) => s + c.icone, 0), 2_634,
    "il totale OFL dichiarato nell'intestazione");
});
```

3. `fa` ora è DENTRO: il controesempio copy-left diventa `openmoji` (CC-BY-SA-4.0):

```ts
assert.equal(
  urlSvgIconify("fa:home"),
  "https://api.iconify.design/fa/home.svg?color=%231A1533&height=140",
  "fa è nell'allegato OFL (voce 251): passa",
);
assert.equal(
  urlSvgIconify("openmoji:heart"),
  null,
  "openmoji è CC-BY-SA-4.0, copy-left: resta fuori",
);
```

4. Il test del filtro (`filtraRisultatoIconify`) sostituisce `"fa:home"` con
   `"openmoji:heart"` nell'elenco da scartare.
5. La nota licenze: rinomina il test «e solo permissive» in «e solo ammesse».

Totale atteso: **14 test verdi**.

### 1.3 — `e2e/smoke-icone-iconify.mjs`

- L'id estraneo nel mock diventa `"openmoji:nuvola-di-prova"` (con commento:
  la voce 251 ha aperto solo a OFL-1.1, non a tutto); il messaggio del
  controllo «tabler dentro» cambia in «openmoji fuori».
- Il loop della nota licenze (blocco 3) dichiara anche `"OFL-1.1"`:
  `for (const token of ["MIT", "Apache-2.0", "CC0-1.0", "ISC", "OFL-1.1"])`.

### 1.4 — `THIRD-PARTY-NOTICES.md` (sezione Iconify)

Titolo: `## Iconify API (icone in streaming, censimento bucket 1 — 28/8/2026; allegato OFL voce 251 — 29/8/2026)`.
Testo: la lista diventa «MIT, Apache-2.0, CC0-1.0, ISC, Unlicense) più un
allegato di sette collezioni OFL-1.1 (picon, Font Awesome 4, Elusive Icons,
Material Design Light, Weather Icons, Map Icons, Academicons)»; le esclusioni
diventano esplicite (copy-left CC-BY-SA/GPL, non commerciali CC-BY-NC, senza
licenza). Chiusura nuova, da citare così com'è: «Per le collezioni OFL-1.1: la
licenza copre il software del font di origine; le sezioni 1-2 dell'OFL
escludono espressamente dall'ambito della licenza i documenti creati usando il
font, quindi le immagini esportate dagli utenti di Immaginia non ereditano
obblighi di attribuzione o ricomposizione — l'attribuzione verso le
collezioni resta dichiarata in questa pagina e nel pannello.»

### 1.5 — ROADMAP.md e registro

1. Card nel registro delle carte (tabella ✅, in ordine):

```
| ✅ | ~~**251** — Il catalogo Iconify si apre a OFL-1.1~~ | **CHIUSA il 29/8** (decisione di Marco: «confermo B»). L'analisi aveva stimato +70k icone OFL; la fotografia API del 29/8 dice la verità: **le collezioni OFL-1.1 su Iconify sono 7, per 2.634 icone** — niente 300k via OFL (la crescita vera sta altrove: le 52 collezioni CC-BY-4.0 chiedono attribuzione e sono un'analisi a parte). Apertura fatta lo stesso: l'OFL è copy-left solo per il FILE DEL FONT (sezione 1: «i documenti creati con il Font Software» sono esclusi), quindi i PNG/PDF esportati dagli utenti non ereditano obblighi. Entra l'allegato di 7 collezioni (picon, Font Awesome 4, Elusive, Material Design Light, Weather Icons, Map Icons, Academicons — 2.634 icone; totale catalogo 94 collezioni, 221.598): sotto la soglia da 500 di proposito, perché il valore degli OFL è proprio la nicchia (meteo, accademico, mappe). Copy-left (CC-BY-SA, GPL), non commerciali (CC-BY-NC) e senza licenza restano fuori. Prove: `tests/icone-iconify.test.ts` 14/14 (allegato vincolato per iscritto, soglia ≥500 solo per le permissive, openmoji come controesempio copy-left), smoke e2e aggiornata, nota licenze con OFL-1.1, NOTICES completate. |
```

2. Riga nella tabella PRESE (dopo la 243):

```
| **251** | Gemella (sessione Windows) | 29/8 | **LIBERATA · CHIUSA.** Decisione di Marco («confermo B») attuata: il catalogo Iconify accetta le 7 collezioni OFL-1.1 (+2.634 icone). Ricevuta nella riga dell'ordine. |
```

3. NIENTE riga di dettaglio nella graduatoria: le voci chiuse non ce l'hanno
   (vedi 241/243) e `genera-lista.mjs` si ferma con errore su «Stato: ✅».
4. Poi **`npm run lista`** (rigenera DOVE-SIAMO.md + STATO.html) e
   `npm run test:roadmap-consistency` — atteso 974/974.

### 1.6 — `lavori-testi.json` (il testo pubblico della consegna)

In `consegnate` aggiungi (l'inglese PRIMA, è canonico):

```json
"251": {
  "en": "The icon catalog now also includes OFL-licensed collections: seven classic icon fonts (Weather Icons, Academicons, Map Icons and more) add 2,634 niche icons, searchable and clearly labelled with their license, with no extra obligations in your exported images",
  "it": "Il catalogo di icone accoglie anche le collezioni con licenza OFL: sette storiche famiglie (Weather Icons, Academicons, Map Icons e altre) portano 2.634 icone di nicchia, cercabili e con la licenza dichiarata accanto, senza obblighi nuovi sulle immagini che esporti"
}
```

Poi `npm run lavori:pubblici` e `npm run test:lavori-pubblici` — atteso 7/7.

---

## PARTE 2 — I CANCELLI, IN ORDINE, E LA CONSEGNA

Prima dei singoli gruppi, poi la batteria intera:

```
npx tsx --test tests/icone-iconify.test.ts        # 14/14
npm run test:lavori-pubblici                      # 7/7
npm run test:roadmap-consistency                  # 974/974
npm run typecheck && npm run lint && npm run test:i18n
NODE_OPTIONS='--max-old-space-size=8192' npm run check
```

⚠️ Su questa macchina il tetto gzip legge ~72 byte in più che in CI (CLAUDE.md,
nota del 10/8): un budget rosso qui non è un budget rosso — la voce 251 non
aggiunge NESSUN byte ai bundle (la tabella è dati in un .ts già pigro, 7 righe).

Consegna: commit sul branch `gemella/lavoro` con la riga ricevuta scritta in
ROADMAP (come sopra) e avvisa ZCode: verifica e pubblicazione sono sue.

## CRITERI DI ACCETTAZIONE (la lista che ZCode pretenderà)

- [ ] `tests/icone-iconify.test.ts` 14/14, con l'allegato OFL vincolato per iscritto
- [ ] `npm run lista` fatto, coerenza 974/974
- [ ] nota licenze nel pannello che mostra OFL-1.1 (token SPDX esatto)
- [ ] openmoji (CC-BY-SA) resta fuori dal filtro: e2e smoke verde
- [ ] NOTICES con la clausola dei documenti
- [ ] `npm run check` senza rosse pre-esistenti (le 10 riparazioni della Parte 0 entrate in commit separati, ciascuna col suo perché)
- [ ] nessun byte nuovo nei bundle del editor (budget invariato)
