# LETTERA 372 — cm/DPI Fase 1: il documento sa chi è (voce 288/184, decisione «come Canva» di Marco del 13/9)

**A:** l'esecutore in sessione fresca · **Da:** ZCode, 13/9 · **Base:** origin/main
fresca. **Contesto**: Marco ha deciso il modello definitivo — *il documento sa
di essere per lo schermo o per la carta, tutto il resto deriva da lì*. L'utente
semplice vede solo «A4 – 21 × 29,7 cm»; la parola DPI esiste solo nei
settaggi per tecnici. Questa è la Fase 1 di 3 (la 2 è il pannello
Ridimensiona, la 3 è l'esportatore — si scrive dopo la fusione del 275).

## Passo 0 (obbligatorio)

1. `git fetch origin`; nessun ramo 372 esistente; la catena drizzle su main
   arriva a **0016** (0015 generazione_opzioni, 0016 licenza_template) — la
   tua migrazione prende **segnaposto 0017**, «al ribase alla fusione»
   (regola 6 del Giro).
2. Misura dove vivono i preset del dialog «Nuovo» (cercare 2480, 3508, 1748,
   2000, 2828 nei sorgenti): quei numeri sono A4/A5/poster a 300 DPI.
3. Il progetto vive nella tabella `project` (width/height integer NOT NULL,
   schema.ts ~righe 108-120); le versioni in `project_version` salvano
   width/height anch'esse. NON toccare `project_version` in questa fase (le
   versioni ereditano l'intenzione del progetto).
4. `src/lib/unita-misura.ts` resta INTATTO (le sue funzioni a tavola 96 sono
   la verità dello SCHERMO e hanno chiamanti). Le conversioni fisiche nuove
   vivono in un modulo nuovo.

## La cura

1. **Migrazione (segnaposto 0017)**: `ALTER TABLE "project" ADD COLUMN
   "unitaMisura" text NOT NULL DEFAULT 'px';` e `ALTER TABLE "project" ADD
   COLUMN "dpi" integer NOT NULL DEFAULT 96;` (idioma 0009/0015: IF NOT
   EXISTS, no-op di fatto sui progetti esistenti — oggi non ci sono utenti).
   Snapshot: **assorbi le due colonne** (contratto G2: «generate deve tacere»
   — come fatto dalla 288 con generazione_ai). Journal: idx al ribase, when
   crescente. Conti di `migra-db-194` aggiornati e misurati (da 17/188/17/504
   → +2 colonne, +2 istruzioni: misurare, non stimare).
2. **`src/lib/server/misura-fisica.ts` (puro, nuovo)**: conversioni con DPI
   parametro — `pixelDaFisico({larghezza, altezza, unita}, dpi)` e
   `fisicoDaPixel({larghezza, altezza}, dpi, unita)` (px|mm|cm|in; mm = in/25,4;
   arrotondamenti dichiarati). `unita-misura.ts` resta com'è: risponde alla
   domanda dello schermo, questo modulo a quella della carta.
3. **I preset di stampa diventano onesti**: nel dialog «Nuovo», i preset
   A4/A5/poster (quelli a 2480×3508 ecc.) creano il progetto con
   `dpi: 300, unitaMisura: "cm"` e mostrano l'etichetta fisica vera:
   «A4 · 21 × 29,7 cm». I preset schermo (post per social ecc.) restano come
   sono (px, default 96) con le loro etichette px.
4. **Il dialog «Nuovo» accetta cm/mm/in** per i formati personalizzati: un
   menu a tendina unità (px|mm|cm|in), l'eco in px calcolata dal modulo nuovo,
   il progetto creato con `unitaMisura` scelta e dpi 96 (schermo) o 300 (se
   parte da un preset di stampa).

## Prove (uscite reali)

- Unitarie del modulo: A4 a 300 DPI = 2480×3508 px = 21 × 29,7 cm (entrambe le
  direzioni); 1080×1080 a 96 = 28,575 × 28,575 cm; mm/in coerenti; input non
  mutato.
- Migrazione: idempotente (seconda applicazione = zero); i conti del
  `migra-db-194` verdi coi numeri MISURATI; il test «generate deve tacere» verde.
- Browser: «Nuovo» con cm → il foglio nasce con i px giusti; preset A4
  etichettato in cm; uno schermo-px che resta in px.
- Cancelli: typecheck 0, lint 0, suite 0 rosse, i18n 0 difetti (se emergono
  chiavi per il menu unità: ×36), coerenza 1036+ (o di più).

## Condizioni di arresto

- La tabella `project` o i preset non sono come descritto: misura e riporta.
- `db:generate` rifiuta la catena (gli snapshot sono stati guariti il 13/9:
  se è di nuovo malato, arresto — non aggirare).
- La coerenza scende sotto 1047 per cause non tue.

## Fuori territorio

`src/lib/unita-misura.ts` (intoccato), il pannello Ridimensiona (Fase 2),
l'esportatore e il pannello Scarica (Fase 3, dopo il 275), `project_version`,
i registri, `ROADMAP.md`.
