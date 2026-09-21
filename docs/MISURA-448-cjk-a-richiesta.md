# MISURA 448 — VOCE 121: i tre alfabeti senza quadratini, SENZA font nel repository

**21 settembre 2026** · voce **121** del registro, lettera 448 · misurata su
`origin/main`@`09b20a3e`, ramo `gemello2/448-cjk-a-richiesta`.

---

## ⚠️ ARRESTO SCATTATO — e la misura che lo giustifica

La condizione della lettera: «se non esiste un font CJK fra i pacchetti già
installati e serve una dipendenza nuova → fermati». **Misurato: non esiste.**
Le 294 famiglie installate contengono Noto naskh-arabic (arabo), Noto
Sans/Serif/Mono/Display (latino, cirillico, greco), zen-dots (latino) —
**nessuna famiglia giapponese, coreana o cinese** (niente noto-sans-jp/kr/sc/tc,
niente m-plus, sawarabi, kosugi). È esattamente ciò che la prova della 419
dice: `SCOPERTI_ATTESI = ['ja','ko','zh']`. Chiudere i quadratini richiede
quindi **una dipendenza nuova** → `package.json` intoccato, questo documento
è la consegna, il test 419 resta com'è (costante non modificata).

## 1 · I BYTE PER LINGUA (misurati sui pacchetti reali, scaricati in /tmp — fuori dal repository)

Candidato: la famiglia Noto del rispettivo alfabeto, peso 400, fette
woff2 con unicode-range (l'architettura che il repertorio usa già).
Fontsource 5.3.0. «Dizionario intero» = tutti i codepoint del file
`src/lib/i18n/<lingua>.ts` (valori, chiavi e commenti: misura prudente,
per eccesso); «frase del test» = la frase più lunga non latina che il test
419 verifica davvero; «famiglia intera» = tutte le fette 400+700 che lo
script odierno copierebbe.

| lingua | pacchetto | frase del test | dizionario intero | famiglia intera (400+700) |
|---|---|---|---|---|
| **ja** | @fontsource/noto-sans-jp | 12 fette = **137 KB** | 51 fette = **562 KB** | 7,3 MB |
| **ko** | @fontsource/noto-sans-kr | 8 fette = **69 KB** | 28 fette = **307 KB** | 4,6 MB |
| **zh** (semplificato, verificato sul testo) | @fontsource/noto-sans-sc | 8 fette = **242 KB** | 27 fette = **732 KB** | 6,9 MB |
| **totale** | | **448 KB** | **1,6 MB** | **18,8 MB** |

Confronto utile: `public/fonts` oggi pesa **22 MB** per 294 famiglie — la
variante «famiglia intera» quasi raddoppierebbe il repertorio, la variante
«solo fette del dizionario» lo accresce del 7%.

Il costo di installazione delle tre devDependencies (il vero motivo
dell'arresto, insieme al divieto): tarball **79+50+73 MB**, spacchettate
**~197 MB** in node_modules a ogni `npm install` (CI e Vercel compresi).

## 2 · LA STRADA A RICHIEDESI ESISTE GIÀ — il font non tocca mai il pacchetto iniziale

Non serve inventare niente: la voce 37 ha già la pipeline, e il caricamento
è già a richiesta per costruzione.

1. **Il catalogo** (`src/features/editor/catalogs/fonts.ts`) dichiara la
   famiglia; **`scripts/prepara-font-public.mjs`** copia da node_modules solo
   i pesi 400/700 e i file referenziati in `public/fonts/<slug>/`, e genera
   `font-pesi.ts`.
2. **Il caricatore on-demand** (`src/features/editor/utils/carica-font.ts`)
   inietta il `<link>` della famiglia SOLO quando viene usata — i woff2 «non
   stanno nel bundle dell'editor: sono file statici che il browser chiede
   solo se il font viene usato» (testa dello script, voce 37).
3. **unicode-range taglia ancora**: col font CJK a fette, il browser scarica
   solo le fette che contengono glifi davvero resi — una interfaccia giapponese
   non scarica 562 KB al primo colpo, ma le fette che le servono.

**Pacchetto iniziale prima/dopo: +0 byte, per costruzione.** I font non
stanno nel JavaScript: sono asset statici + un `<link>` condizionale. L'unica
voce che cresce nel bundle è `font-pesi.ts` (+3 righe, ~cento byte).

## 3 · LA PROPOSTA (per quando Marco decide) — zero file di font scritti a mano

La stessa cura di sempre, in tre gesti del repertorio:

1. `package.json`: **+3 devDependencies** `@fontsource/noto-sans-{jp,kr,sc}`
   (il gesto VIETATO alla lettera, quindi oggi non fatto);
2. `catalogs/fonts.ts`: le tre famiglie nel catalogo; lo script
   `prepara-font-public.mjs` guadagna una regola per loro — o copia le
   famiglie intere (+18,8 MB di repository), o **(consigliata)** copia solo
   le fette che il dizionario usa (+1,6 MB): la regola è la stessa logica di
   `SUBSET_FAMIGLIA` (voce 37, tranche 2) già scritta per arabo e devanagari;
3. `tests/font-unicode-419.test.ts`: **solo** `SCOPERTI_ATTESI` da
   `['ja','ko','zh']` a `[]` — la logica della prova non cambia di una riga,
   e la misura dice che i glifi delle frasi del test sono coperti TUTTI dalle
   fette misurate (zero rimasti indietro, verificato).

Varianti di peso per il repository: minima 1,6 MB (fette del dizionario,
scaricate a richiesta dal browser), completa 18,8 MB. Il costo node_modules
(~197 MB) si paga in entrambe.

## 4 · IL LIMITE ONESTO CHE NESSUN FONT DI TESTO CHIUDE

I dizionari contengono anche **emoji e simboli** (✨ U+2728, 🪄 U+1FA84,
⚠ U+26A0, ⌘ U+2318, ✓ U+2713, U+FE0F): nessun font di testo li copre —
sono dei font emoji (colorati), e restano a carico del sistema come oggi.
Il test 419 non li guarda (la frase più lunga non latina non li contiene),
quindi non bloccano lo zero; ma una interfaccia che mostra ✨ su un sistema
senza font emoji mostrerà comunque un trattino. È il confine della voce,
dichiarato: **chiudiamo gli ALFABETI, non le faccine**.

## 5 · STATO DEL TEST 419 (invariato per l'arresto)

`tests/font-unicode-419.test.ts` non è toccato: `SCOPERTI_ATTESI =
['ja','ko','zh']` e la prova resta verde-per-ora — i tre alfabeti dichiarati
scoperti, giustamente. La costante si svuota solo nel punto 3 della proposta,
dopo che i tre pacchetti saranno entrati.

---

*Ricevuta — byte per lingua: §1 · pacchetto iniziale prima/dopo: +0 (§2) ·
esito del test 419: invariato, 3 scoperti (§5). Zero file di font nel
repository, zero righe di codice: questo documento è l'unico file. I pacchetti
misurati stanno in /tmp, fuori dal repository.*
