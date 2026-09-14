# MISURA 190 — Far crescere il catalogo Planner senza perdere provenienza (voce 127)

**Misurata**: 5/9/2026, base `origin/main`@`b6e46311` (i file misurati sono
identici fra `1f3daf37` e `b6e46311` — verificato con diff), esecutore Gemello 2 (glm 5.3). **Zero file toccati.**

## Verdetto: **(b)** — il meccanismo di provenienza esiste ed è solido, ma copre
## solo un pezzo. La «crescita» della voce 127 NON è risolta: oggi il catalogo
## cresce a COMMIT, come misurato dall'assegno 186.

L'indicatore «mai iniziata» è falso — ma non nel senso che suggeriva la
lettera: la voce è AVANZATA (il catalogo esiste, è cresciuto il 17/8 con
provenienza intatta, e un test lo sorveglia con un cancello permanente),
mentre il suo residuo (crescita senza commit, revisioni pubblicate, licenze
verificate) è ancora tutto da costruire. DOVE-SIAMO §66 la segna già
correttamente 🟡 PARZIALE con questo confine: è il marcatore «mai iniziata»
della tavola a essere stantio.

## ⚠️ La premessa della lettera era su una riga sbagliata

Il commento a `src/db/schema.ts:766` — «`codeId` tiene la provenienza: serve
esattamente al caso del riuso» — NON parla del catalogo Planner: è il commento
della tabella **`oauth_token`**, e la provenienza lì è quella del token rispetto
al codice d'autorizzazione, per spegnere tutto ciò che è nato da un codice
riusato. Un concetto di OAuth, zero a che fare con licenze e catalogo.
La provenienza VERA del Planner sta altrove, ed è in due strati — descritti
sotto, entrambi misurati.

## Lo strato 1: il catalogo incorporato (il soggetto vero della voce 127)

`src/features/planner/planner-catalog.ts` — `PLANNER_CATALOG`, **23 voci**:

| kind | quante | quali |
| --- | ---: | --- |
| planner | 7 | focus, wellness, study, creator (storici) + review, seasonal, goals (**voci 127, 17/8**) |
| tracker | 4 | finance, meals, mood, routine |
| paper | 5 | blank, lines, dots, grid, cornell |
| pattern | 3 | soft-grid (gratis), botanical-frame e editorial-lines (pro) |
| theme | 4 | editorial-noir-pro, botanical-luxe-pro, publisher-grid-ultra, neon-studio-ultra |

Ogni voce porta `license: { code: "Immaginia-Core-1.0" | "Immaginia-Pro-1.0" |
"Immaginia-Ultra-1.0", sourceName: "Immaginia", original: true }` — la
provenienza è DICHIARATA NEL TIPO (`planner-catalog.ts:31-35`: `original` è
`true` letterale, il tipo non permette nemmeno di dichiarare una voce non
originale) — più `version`, `minimumPlan`, tags, profili e formati compatibili.

**Il test che la copre**: `tests/planner-catalogo-cresce.test.ts` — «ogni voce
del catalogo porta la sua provenienza — **cancello permanente**» (riga 11):
licenza con prefisso Immaginia-*, fonte Immaginia, `original === true`,
versione ≥ 1, almeno un tag; più il ratchet di crescita (le tre voci del 17/8
devono esserci, quelle storiche non devono sparire) e la ricerca per tipo.
Lo stesso commento nel codice (riga 123) registra la decisione: «il catalogo
cresce RIUSANDO i sistemi che il PDF sa già disegnare… Licenza originale,
provenienza intatta».

## Lo strato 2: la Community (tre tabelle, lette per intero)

- **`plannerStyles`** (`schema.ts:857`): lo stile privato dell'utente, con
  **`sourcePublicationId`** (riga 869) — se uno stile nasce dalla COPIA di una
  pubblicazione, porta con sé l'ID della fonte: la provenienza segue la copia
  nell'account di chi l'ha presa. Scritto dalle rotte copia
  (`planner-styles.ts:144,164-167,254`).
- **`plannerStylePublications`** (`schema.ts:884`): la COPIA pubblica del tema,
  non la riga privata («continuare a lavorare sul proprio stile non cambia ciò
  che altre persone vedono»); **`sourceStyleId` con indice unico
  `sourceUnique`** — una sola pubblicazione viva per stile sorgente; licenza
  DICHIARATA dall'autore con default onesto **«non-dichiarata»** («il patto
  legale vero è materia delle voci 129/130 e non si inventa qui» — commento
  nello schema); `snapshotRevision` + `revision`; `withdrawnAt` per il ritiro
  che non cancella; contatori `copyCount`/`favoriteCount`.
- **`plannerStylePublicationCopies`** (`schema.ts:925`): registro IDEMPOTENTE
  delle coppie pubblicazione/account — «la copia privata può essere cancellata
  e ricreata, ma il contatore pubblico aumenta una sola volta per coppia».

**I test che li coprono**: `tests/planner-style-account-community.test.ts`
(publcazione con snapshot versionato, copia con ID nuovo e senza legami live,
snapshot immutabile, ownership/IDOR, revisioni stantie), più le rotte community
con moderazione (`planner-community.ts`, voce 125).

## L'esatto pezzo mancante (perché il verdetto è (b) e non (a))

1. **Crescita senza commit: NON esiste.** Il catalogo è un array nel codice;
   aggiungere una voce = un commit (misura 186: 6-7 raffiche manuali). Non c'è
   NESSUNA rotta admin per il catalogo Planner: `planner-catalog` è importato
   dalle rotte solo per `plannerStylePayloadAccessDecision` (decisione di
   accesso ai payload), non per la gestione. La «crescita» della voce 127 oggi
   è il lavoro del 17/8 e basta.
2. **Revisioni pubblicate: NON esistono.** Ogni voce ha `version: 1` scritto a
   mano e fermo; non c'è un flusso che pubblichi una versione nuova di una voce
   del catalogo tracciandone provenienza e data. (Le `revision` delle
   pubblicazioni Community sono un altro meccanismo, per gli stili degli
   utenti.)
3. **Collezioni con licenza VERIFICATA: NON esistono.** L'unica licenza che un
   contributo esterno può avere oggi è auto-dichiarata («non-dichiarata» se
   tace) sul lato Community; il canale per importare collezioni nuove con
   licenza verificata non c'è, e lo schema stesso rimanda alle voci 129/130
   per il patto legale.

## Cosa mettere a verbale

- Il marcatore «mai iniziata» della voce 127 va corretto in 🟡 PARZIALE (già
  così in DOVE-SIAMO §66): consegnato catalogo 23 voci con provenienza nel
  tipo + cancello permanente di test + crescita del 17/8.
- Il residuo è esattamente il confine già scritto in §66, ora misurato:
  catalogo dinamico/Admin, revisioni pubblicate, collezioni con licenza
  verificata (più ricerca più ricca e traduzioni editoriali, fuori dal
  perimetro di questa misura).
- La correzione della premessa (`codeId` = OAuth, non catalogo) va tracciata:
  chi legge lo schema cercando «provenienza» può fare lo stesso sbaglio.

## Aggiornamento 14/9 (lettera 393): il pezzo «revisioni pubblicate» del residuo è CHIUSO

Le revisioni pubblicate di uno stile ora EREDITANO la provenienza:
`planner_style_publication` porta `sourcePublicationId` (migrazione 0018 al
ribase), la rotta publish lo scrive alla creazione e lo ri-eredita a ogni
revisione dallo stile corrente, e la risposta pubblica lo espone. Il criterio
voce-190 (criteri/voce-190.mjs) copre la catena. Restano nel residuo:
crescita dinamica del catalogo, licenze verificate.
