# REVISIONE SICUREZZA — le fusioni del 29–30/8

> Incarico ZCode (`docs/PROMPT-CLAUDE-CODE-234-SICUREZZA.md`, PROMPT B).
> Revisione difensiva. Ramo `claude/revisione-sicurezza-30-8`.
> **La fusione in main e la pubblicazione le fa ZCode.**

---

## IL RISULTATO, IN UNA RIGA

# 🔴 **0 CRITICI** · 🟠 **3 MEDII** · ✅ **6 punti su 6 verificati**

**Niente da curare adesso.** Nessuna falla sfruttabile oggi in produzione.
Le tre voci MEDIE sono **tutte preesistenti**: nessuna è stata introdotta dalle
fusioni del 29–30/8. Le propongo, non le tocco (come da incarico).

---

## IL PERIMETRO VERO — più largo di quello scritto

Il perimetro dell'incarico (`src/app/api`, `src/features`, `src/app/dev`)
tocca **6 file**. Ma le fusioni hanno toccato codice di sicurezza **fuori**
da quei tre percorsi. Il perimetro che ho davvero passato al setaccio:

| Percorso | Nel perimetro scritto? | File |
|---|---|---|
| `src/app/api/[[...route]]/` | sì | **2** (`social.ts`, `templates.ts`) |
| `src/features/` | sì | **4** |
| `src/app/dev/` | sì | **0** — mai toccato |
| `src/app/admin/` | **NO** | **1** (`admin-text-styles-section.tsx`, voce 264) |
| `src/lib/server/` | **NO** | **1** (`templates-semina.ts`) |
| `src/lib/ambiente.ts` | **NO** | **1** |
| `src/lib/i18n/` | **NO** | **36** |

Totale file nel diff `4c4c703d..b1cf4b76`: **82**.

---

## LA TABELLA DEI SEI PUNTI

| # | Punto | Livello | La prova |
|---|---|---|---|
| **1a** | L'`id` della 263 è un UUID non enumerabile | ✅ **OK** | `src/db/schema.ts:384-387` — `id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID())`. La rotta passa `crypto.randomUUID()` esplicito (`social.ts:339`). **Nessuna sequenza, nessun serial.** |
| **1b** | `/d/{id}` non risolve i progetti NON pubblicati | ✅ **OK** | Tre letture, tutte da `public_design`: pagina `src/app/d/[id]/page.tsx:22-30`, API `social.ts:638-660`, og-image `route.ts:21-22`. In `public_design` una riga **esiste solo da pubblicati**: la INSERT sta nella POST /publish, la `DELETE FROM "public_design"` sta nella DELETE (`social.ts:388-391`). Niente riga → **404**. In più: `nienteDemo()`, `eProgettoDemo()`, `isBlocked()`, e `ownerId` tolto dalla risposta. |
| **1c** | `POST /publish` ha ancora ownership e rate-limit | ✅ **ownership** · 🟠 **rate-limit** | **Nulla è stato perso nella fusione**: `git diff 4c4c703d..origin/main -- social.ts` restituisce **2 soli blocchi**, **entrambi** sul `designId` — il resto del corpo è byte-identico alla base. Ownership viva: `.where(and(eq(projects.id, projectId), eq(projects.userId, id)))` → 404 (`social.ts:312-316`), preceduta da `verifyAuth()` e da `statoModerazione()` → 403. **Rate-limit: non c'è, e non c'era.** Vedi MEDIO **M1**. |
| **2** | Rotte nuove portate dalle fusioni | ✅ **OK** | **ZERO rotte nuove.** Comando: `git diff 4c4c703d..origin/main -- "src/app/api" \| grep -E "^\+" \| grep -E "\.(get\|post\|put\|patch\|delete)\("` → **output vuoto**. Il router `route.ts` **non compare nel diff**. La superficie API non è cresciuta: sono cambiati solo i corpi di due handler già esistenti. |
| **2** | `musica-libera` — firma HMAC e host privati dopo il redirect | 🟠 **M2** | **La firma c'è ed è solida**: `verifyImageSig` è la **prima** cosa della rotta (`musica-libera.ts:124`), confronto a tempo costante (`timingSafeEqual`, `providers.ts:41`), segreto = `AUTH_SECRET` che **in produzione è obbligatorio** — `providers.ts:27-28` lancia `throw` se manca. **Non si può forgiare una firma in produzione.** **Il redirect è ricontrollato**: `hostRispettabile(new URL(upstream.url))` sulla URL finale (`musica-libera.ts:145-147`) — la cosa che l'incarico temeva mancasse **c'è**. Ma la lista è testuale e ha due buchi, misurati. Vedi **M2**. |
| **2** | `ripara-miniature-seed` / `seed-builtins` — mai anonimo | ✅ **OK** | Tutte e due aprono con `if (!hasSetupKey(c) && !(await isSuperuser(c))) return c.json({ error: "Unauthorized" }, 401)` — `templates.ts:186-189` e `197-200`. La guardia è **prima** del codice nuovo. `hasSetupKey` (`templates.ts:23-27`) è scritto giusto: `Boolean(expected && provided && provided === expected)` — **niente scambio «undefined === undefined»**, che è il modo classico in cui queste guardie si aprono da sole. `isSuperuser` esige utente autenticato con `role === "superuser"`. |
| **2** | Il parametro `ids=` nuovo della `ripara-miniature-seed` | ✅ **OK** | Doppia guardia. In rotta (`templates.ts:201-215`): dedup, **1–50 elementi**, regex UUID su ognuno, altrimenti **422**. In libreria (`templates-semina.ts`, commit `65ff3c3a`): si accettano **solo id presenti in `BUILTIN_TEMPLATES`** (elenco versionato, non arbitrario), si scrive **solo `thumbnailUrl`**, **solo finché è SVG**, e **il json della tela non entra mai nell'UPDATE**. Un id inventato non trasforma la rotta in un editor. |
| **3** | La regola no-SVG regge — miniature e foto della 258 | ✅ **OK** | La regola è **una sola** (`src/lib/miniatura.ts:57`): `FORMATI = /^data:image\/(png\|jpeg\|webp);base64,([A-Za-z0-9+/=]+)$/` — **SVG escluso per costruzione**. Applicata anche **in scrittura**: `/ingest` chiama `miniaturaAccettabile` → **422 `invalid-thumbnail`** (`templates.ts:80-92`). `//` respinto, `http://` respinto. **Le foto della 258 sono JPEG veri**, non data-URI travestiti: verificato sui byte, non sul nome — le **8** immagini nel diff cominciano tutte con `ffd8ff` (marcatore SOI JPEG). `storia-saldi-40.json` referenzia **una** immagine, `/templates/foto/storia-saldi-40-a.jpg`, che è fra quelle verificate. **Zero** occorrenze di `data:image/svg` o `<svg` in tutto il diff. |
| **4** | Admin sezione stili (264) — guardia server-side, non solo UI | ✅ **OK** | **La guardia è server-side, su OGNI verbo.** `src/app/api/[[...route]]/admin-text-styles.ts` — `allow(c)` alle righe **30 (GET), 54 (POST), 79 (PATCH), 117 (DELETE), 132 (POST)**: ognuna risponde **401** da sola. `allow` è `allowAdminRead` (`src/lib/server/admin-auth.ts:195-198`): chiave di setup **oppure** ruolo admin. Una `curl` senza chiave prende 401 **dalla rotta**, non dall'interfaccia. E la fusione della 264 ha toccato **solo il componente client** (`admin-text-styles-section.tsx`: collasso + anteprima dal vivo): **la rotta e la sua guardia non sono nel diff**. |
| **5** | Segreti — zero valori letterali | ✅ **OK** | `git diff 4c4c703d..origin/main \| grep -iE "key\|token\|secret"` → **34 righe aggiunte, zero valori**. Sono: nomi di variabile (`OPENVERSE_API_KEY`, `REPLICATE_API_TOKEN`, `HF_TOKEN`), segnaposto vuoti in `.env.example`, prosa di ROADMAP, e identificatori di codice (`JSON_KEYS`, la prop React `key={...}`). L'unico letterale è `ADMIN_SETUP_KEY=prova258` in **due righe di commento** di `scripts/prova-258-semina.mjs:15-16`: è la ricetta del **banco locale** (`localhost:3220` con `DB_LOCALE_FINTO`), non una chiave di produzione. `NEXT_PUBLIC_BANCO_SAM_ENDPOINT` porta il prefisso pubblico **di proposito** ed è una URL, non un segreto. |
| **extra** | I 36 file i18n del diff | ✅ **OK** | **81 righe aggiunte in 36 file**, e sono le traduzioni di **due sole chiavi** (`social.publish.open`, `social.publish.view`). Cercati `<script`, `javascript:`, `onerror`, `onload`, `http://` fra le righe aggiunte: **zero riscontri**. |
| **extra** | I due util editor toccati | ✅ **OK** | `slide-editabile.ts` e `gruppo-cornici-geometria.ts`: cercati `eval(`, `new Function`, `innerHTML`, `dangerouslySetInnerHTML`, `document.write`, `fetch(`, `require(` → **0 riscontri in entrambi**. Geometria pura. |

---

## L'ELENCO DELLE ROTTE — e com'è protetta ognuna

**Nessuna rotta nuova.** Le due rotte i cui corpi sono cambiati:

| Rotta | Cos'è cambiato | Com'è protetta |
|---|---|---|
| `POST /api/social/publish/:projectId` | ora ritorna `id` (il `designId`) | `verifyAuth()` → `statoModerazione()` 403 → **ownership** su `projects.userId` 404. **Nessun rate-limit** (M1) |
| `POST /api/templates/ripara-miniature-seed` | nuovo parametro `ids=` | `hasSetupKey` **o** `isSuperuser` → 401 · UUID 1–50 → 422 · solo id in `BUILTIN_TEMPLATES` · scrive solo `thumbnailUrl` SVG |

Le rotte **nominate dall'incarico ma NON toccate** dalle fusioni — verificate lo stesso, leggendole:

| Rotta | Toccata? | Esito |
|---|---|---|
| `GET /api/musica-libera/ricerca` | **no** (0 commit) | ✅ rate-limit 20/5min per IP, query validata, cache 10 min |
| `GET /api/musica-libera/scarica` | **no** (0 commit) | ✅ firma HMAC prima di tutto · rate-limit 12/5min · content-type audio · tetto 30 MB · ricontrollo dopo redirect — 🟠 due buchi nella lista host (**M2**) |
| `POST /api/templates/seed-builtins` | **no** | ✅ chiave di setup o superuser → 401 |
| `*/api/admin/text-styles` (GET/POST/PATCH/DELETE) | **no** | ✅ `allow` server-side su tutti e cinque gli handler |

---

## I CRITICI CURATI

**Nessuno: non ce ne sono.**

Non ho curato nulla perché non ho trovato nulla di sfruttabile adesso. Non ho
inventato un CRITICO per avere una controprova rossa→verde da mostrare: un ✅
con la prova vale più di una cura finta. Il ramo contiene **solo questo
documento** — zero righe di codice di prodotto cambiate.

---

## I MEDII PROPOSTI — cosa e perché non l'ho toccato

### 🟠 M1 — `POST /publish/:projectId` non ha rate-limit

| | |
|---|---|
| **Dove** | `src/app/api/[[...route]]/social.ts:293-378` |
| **Cos'è** | Le altre mutazioni social hanno il freno — `like` (:408), `follow` (:492), `remix` (:709), `comment` (:806), `report` (:913) chiamano tutte `socialMutationLimit`. **`publish` no.** |
| **Sfruttabile?** | Solo da **utente autenticato e non moderato**, e **solo sui progetti propri**. Non espone dati, non scala privilegi. L'upsert è su `projectId` UNICO: **non crea righe senza fine**, ne riscrive una. |
| **Il danno vero** | **Costo.** Ogni chiamata = 1 SELECT + 1 upsert + evento prodotto + attività. È esattamente la voce che Marco sta misurando su Neon (**X06**, base 8/8: **37,89 CU-ore**). Un ciclo stretto la fa salire. |
| **Preesistente?** | **Sì.** Il diff sulla rotta è di 2 blocchi, entrambi sul `designId`: il freno non c'era nemmeno a `4c4c703d`. **Non è una regressione della fusione.** |
| **La proposta** | Una riga, sullo stampo delle altre cinque: `const rateLimit = socialMutationLimit("publish", id); if (rateLimit) return c.json(rateLimit, 429);` subito dopo il controllo di moderazione. |
| **Perché non l'ho curato** | Non è un CRITICO, e l'incarico dice di non riscrivere il lavoro appena fuso da altri quattro agenti. |

### 🟠 M2 — La lista host di `musica-libera` ha due buchi (misurati)

| | |
|---|---|
| **Dove** | `src/app/api/[[...route]]/musica-libera.ts:53-57` (`hostRispettabile`) |
| **Cos'è** | Il filtro è una **lista di rifiuto testuale**, non una risoluzione DNS. Ho eseguito la funzione com'è, su 13 indirizzi. |
| **La prova (eseguita)** | `respinto` per `localhost`, `127.0.0.1`, `10.0.0.5`, `192.168.1.1`, **`169.254.169.254`** (metadati cloud: bloccato, bene), `2130706433` (decimale), `0177.0.0.1` (ottale), `http://`. **`PASSA`** per: **`172.16.0.1`**, **`172.17.0.1`**, **`172.31.255.1`** — cioè **tutto il privato `172.16.0.0/12`, che manca dalla lista** (e `172.17.x.x` è la rete predefinita di Docker) — e **`[::ffff:127.0.0.1]`**, il loopback in forma IPv6-mappata. |
| **Sfruttabile?** | **Non adesso.** Davanti c'è il cancello vero: per arrivare a `/scarica` serve una **firma HMAC valida** su quella URL esatta, e il segreto è `AUTH_SECRET`, **obbligatorio in produzione** (`providers.ts:27-28` lancia `throw` se manca). Le firme nascono **solo** da URL che Openverse ha restituito. Un aggressore dovrebbe prima far indicizzare a Openverse una URL che controlla, poi farla rimbalzare in `172.16/12`, **e** far rispondere a quel bersaglio un content-type audio. Tre condizioni insieme. |
| **Il dettaglio onesto** | Il ricontrollo dopo il redirect **c'è**, ma gira **dopo** il `fetch`: con `redirect: "follow"` la richiesta all'host interno **viene comunque emessa**, e solo la risposta viene scartata. Verso `172.16/12` non viene scartata nemmeno quella. |
| **La proposta** | Due mosse piccole: (a) aggiungere `172\.(1[6-9]\|2[0-9]\|3[01])\.` e `\[::ffff:` alla lista; (b) passare a `redirect: "manual"` e validare **ogni** salto prima di seguirlo. In prospettiva: adottare la **lista di permesso** già usata dal proxy immagini (`PROXY_ALLOWED_HOSTS`, `providers.ts:49-57`) — è la forma giusta, e in casa c'è già. |
| **Perché non l'ho curato** | È un MEDIO e la rotta **non è stata toccata da queste fusioni** (0 commit): riscriverla sarebbe uscire dall'incarico. |

### 🟠 M3 — Il ritiro dalla pubblicazione non svuota le cache di anteprima

| | |
|---|---|
| **Dove** | `src/app/d/[id]/page.tsx:22` (`TTL_PUBBLICO = 300`) e `src/app/d/[id]/og-image/route.ts:26,48` |
| **Cos'è** | Quando l'autore **ritira** un design, la riga sparisce subito e pagina e API rispondono **404**. Ma le anteprime già in cache **restano**: il titolo e il nome dell'autore in `design-meta` per **5 minuti**; e soprattutto **l'immagine** di anteprima, che esce con `s-maxage=2592000` — **fino a 30 giorni sulla CDN**, più `stale-while-revalidate=604800`. |
| **Perché conta adesso** | Non è nuovo, ma la **voce 263 lo rende più facile da incontrare**: prima l'id dello snapshot non usciva mai verso il client, adesso il toast lo mette in mano a chi pubblica e finisce negli storici, nei link condivisi, nelle chat. Chi ha quell'id ha una chiave che **sopravvive al ritiro**. |
| **Sfruttabile?** | Serve **conoscere l'id** (UUID, non indovinabile) e riguarda contenuto che l'utente **aveva deliberatamente reso pubblico**. Non espone niente che non sia mai stato pubblico. Per questo è MEDIO, non CRITICO. |
| **La proposta** | Sulla DELETE, invalidare le due cache per quell'id (la strada esiste già: la 191 invalida la cache delle miniature dopo la riparazione), oppure abbassare `s-maxage` su `og-image` e appoggiarsi a `stale-while-revalidate`. |
| **Perché non l'ho curato** | MEDIO, preesistente, e `src/app/d/` **non compare nel diff** delle fusioni. |

---

## COSA **NON** HO VERIFICATO — e perché

Questa riga vale quanto le altre.

| Non verificato | Perché | Cosa servirebbe |
|---|---|---|
| **Il comportamento in produzione** | Da questa macchina non si arriva né al sito vivo né al database di produzione | Un giro di `curl` dal browser di Marco, o la console Vercel |
| **La catena SSRF di M2 dal vivo** | Provarla vorrebbe dire emettere richieste vere verso indirizzi interni: non lo faccio su un prodotto vivo | Un banco isolato con un bersaglio finto |
| **Il valore vero di `AUTH_SECRET` e `ADMIN_SETUP_KEY`** | Non li ho letti e non vanno letti | Niente: la verifica è **strutturale** (il codice lancia `throw` senza `AUTH_SECRET` in produzione) ed è sufficiente |
| **La suite `npm run check`** | Il ponte verso questa macchina muore a ~60 secondi per chiamata; la suite è di ~40 passi. E questo ramo **non cambia codice di prodotto**: aggiunge un file `.md` | ZCode la fa girare al momento della fusione |
| **I 5 template nati solo nel database** (191) | Il loro contenuto da qui non si vede | Un giro sulla rotta con la chiave, dal vivo |
| **Le immagini dei template della 261** | **Non sono ancora arrivate**: non c'è codice da leggere | Rifare il punto **3** quando la 261 atterra |
| **Il ramo `claude/234-pubb`** | È l'altra consegna in corso, l'incarico dice di non toccarla. **Non l'ho toccata** | — |

---

## STATO DELLA MACCHINA, TROVATO ALL'ARRIVO

- Albero canonico `/home/immaginia/workspace/immaginia`: **pulito** (`git status` senza file modificati), ma **in checkout sul ramo `claude/234-pubb`** — l'altra consegna.
- Per non sfiorarla ho lavorato in un **worktree separato**: `/home/immaginia/worktrees/revisione-sicurezza-30-8`. Il ramo `claude/234-pubb` e il suo checkout sono **rimasti dove stavano**.
- `git fetch` come utente `marco` fallisce (`Host key verification failed`): le operazioni di rete girano come **`immaginia`**.

---

## LA CONSEGNA

| | |
|---|---|
| **Ramo** | `claude/revisione-sicurezza-30-8` |
| **Base** | `b1cf4b76` (origin/main del 30/8) |
| **Confronto** | `4c4c703d..b1cf4b76` — **24 commit**, **82 file** |
| **Firma** | `MarcoDeliaBot` — l'identità del clone, **non toccata** |
| **Codice di prodotto cambiato** | **nessuno**: il ramo aggiunge solo questo documento |
| **Prossimo passo** | **ZCode** fonde e pubblica |

---

## NOTA FINALE — il main si e mosso durante la revisione

Alla consegna `origin/main` e **`1d142642`**, non piu `b1cf4b76`: due commit
sono atterrati mentre lavoravo. **Ho verificato che non toccano il perimetro.**

`git diff --stat b1cf4b76..1d142642` → **5 file**: `ROADMAP.md`,
`docs/DOVE-SIAMO.md`, `docs/PROMPT-CLAUDE-CODE-271-FREEFRAME.md`,
`docs/STATO.html`, `scripts/check-roadmap-consistency.mjs`.

**Zero file** sotto `src/app/api`, `src/features`, `src/app/admin`,
`src/lib/server`. La revisione resta **valida e attuale** sulla superficie
di sicurezza.
