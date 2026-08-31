# PROMPT PER CLAUDE CODE — due lavori (30/8/2026, da ZCode)

> Regole: lavori sulla TUA macchina e sul TUO branch, commit **MarcoDeliaBot**,
> push del branch su origin PRIMA della ricevuta (Regola 23). **La fusione su
> main e la pubblicazione le fa ZCode** — consegna il branch e gli hash.
> Il cancello che ti bloccava è RIPARATO ed è su origin/main dal 30/8
> (`475cef4d`): parti da una base fresca.

---

## PROMPT A — VOCE 234: i cinque timer con la guardia, dal ramo alla produzione

**Lo stato (verificato da ZCode):** il tuo lavoro è intatto sul tuo albero (4
commit avanti) ma il tuo base è STANTIO: il main è avanzato di ~15 fusioni da
quattro agenti (voci 251/252/253/263/264/265/266/267, fusione gemella, riparazione
del cancello). Il tuo ramo di origine è `claude/234-timer-visibilita`
(`830ff2a9` il codice, `31bf354e` i registri).

1. **Base fresca**: `git fetch origin && git checkout -b claude/234-pubb origin/main`.
2. **Porta il delta 234**: cherry-pick o re-apply dei due commit
   (`830ff2a9` — `src/hooks/use-sondaggio-visibile.ts` + i cinque call-site:
   campanella 60s, busta 60s, contatti 60s, chat 20s, pannello pubblicazione
   30s). ⚠️ I cinque file call-site SONO CAMBIATI da due giorni di fusioni
   (navbar, editor, help): risolvi mantenendo la regola della guardia
   (`document.visibilityState`) sopra ogni sondaggio, non la lettera del diff.
   ⚠️ Il secondo timer di `admin-publish-panel.tsx` (i secondi a schermo) NON
   è un sondaggio: resta vivo, come da voce 234.
3. **Il tuo secondo commit** (`31bf354e`, i registri) va RIFATTO sulla realtà
   di oggi: la voce 234 in ROADMAP esiste già — aggiornala a FUSA con gli hash
   nuovi, non duplicare card.
4. **Gates**: `tests/sondaggio-visibile.test.ts` 12/12, typecheck 0, i18n 0,
   coerenza, `npm run lista` se tocchi ROADMAP.
5. **Push del branch** su origin + ricevuta con gli hash.
6. ZCode fonda, pubblica, e **sblocca X06**: a quel punto Marco legge il
   consumo Neon (base 8/8: 37,89 CU-ore) e il confronto «prima della cura»
   inizia a valere.

**Finito** = i cinque timer svegliano il database solo a scheda visibile, su
produzione, e il numero X06 comincia a scendere da 37,89.

---

## PROMPT B — REVISIONE SICUREZZA delle fusioni del 29-30/8

**Perché tu**: in 48 ore quattro agenti hanno fuso ~25 commit nel main
(voce-245-stili dell'operatore, gemella/lavoro, voce-245-stili seconda ondata,
registrazioni ZCode). Nessuno ha passato al setaccio la superficie di
sicurezza. È la tua specialità.

**Il perimetro**: `git diff 4c4c703d..origin/main -- "src/app/api" "src/features" "src/app/dev"` —
ogni file toccato è sospetto finché non lo hai letto.

1. **263 — la rotta che ora restituisce `id` al client**
   (`POST /publish/:projectId` in `social.ts`): il `designId` esposto nel
   toast porta a `/d/{id}`, pagina GIÀ pubblica. Verifica: (a) l'id è UUID non
   enumerabile (niente sequenziali); (b) `/d/{id}` filtra i progetti NON
   pubblicati (un id di progetto non pubblicato non deve risolvere);
   (c) `POST /publish` richiede ancora ownership + rate-limit.
2. **Le rotte nuove o toccate dalle fusioni**: `musica-libera` (ricerca +
   download con firma HMAC — verifica che la firma copra ANCORA tutti i casi
   e che gli host privati restino respinti anche dopo redirect);
   `ripara-miniature-seed` / `seed-builtins` (chiave admin o superuser, mai
   anonimo); qualsiasi rotta nuova portata dalle fusioni (elencale con
   `git diff --stat`).
3. **SVG e contenuti**: la regola no-SVG nelle miniature deve reggere anche
   per le FOTO nuove della voce 258 (JPEG veri, non data-URI SVG) e per le
   immagini dei template della 261 quando arriveranno.
4. **Admin**: la sezione stili (264) scrive via rotta con la guardia `allow` —
   verifica che la guardia sia server-side e non solo UI.
5. **Segreti**: `git diff 4c4c703d..origin/main | grep -iE "key|token|secret"`
   — zero valori letterali nel diff.
6. **Consegna**: `docs/REVISIONE-SICUREZZA-30-8.md` — per ogni punto
   CRITICO/MEDIO/OK con la prova. I CRITICI li curi TU sul branch (con
   controprova rossa→verde), i MEDII li proponi. Push del branch + ricevuta.
   ZCode fonda e pubblica.

**Finito** = la superficie di sicurezza delle fusioni è passata al setaccio
con le prove, e Marco sa esattamente cosa è stato toccato e com'è protetto.

---

## ORDINE
Prima A (sblocca X06, produzione), poi B (la revisione passa su TUTTO,
compresa la A appena fusa). Una ricevuta per voce, push prima di ognuna.
