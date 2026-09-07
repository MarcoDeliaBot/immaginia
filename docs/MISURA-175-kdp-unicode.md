# MISURA 175 — Font Unicode e preflight KDP sul runtime finale (voce 121)

**Misurata**: 5/9/2026, base `origin/main`@`1f3daf37` (include il Lotto 1: 166, 170, 174; sul ponte il fetch era fermo ad `a3efc7af` e l'integrità è stata provata su ENTRAMBI i checkout — 7/7 verdi in ambos), esecutore Gemello 2 (glm 5.3).

**Verdetto in una riga**: l'inventario dei sette Noto è integro e adesso anche
CUSTODITO — `tests/font-manifest-disco-175.test.ts` lega per la prima volta il
manifest ai file veri su disco (byte esatti e SHA-256); sul preflight KDP non
c'è nessun passaggio separato da costruire: KDP nel codice È un profilo con due
formati dedicati, e i controlli vivono già in tre punti del flusso.

## L'inventario (misurato, non dichiarato)

Manifest incorporato: `src/features/planner/planner-font-manifest.ts` — sette
asset congelati, provenienza `Google Fonts / Noto`, commit sorgente
`038b637da7b3fd956a4ed93ffc607c3d5e4ce172`, licenza `OFL-1.1` pubblicata
insieme ai file (`public/planner-fonts/OFL-1.1.txt`).

| id | file | byte | script coperti |
| --- | --- | ---: | --- |
| noto-sans | NotoSans-Variable.ttf | 2.049.096 | latino, greco, cirillico |
| noto-serif | NotoSerif-Variable.ttf | 1.887.192 | latino, greco, cirillico |
| noto-sans-arabic | NotoSansArabic-Variable.ttf | 844.676 | arabo |
| noto-sans-sc | NotoSansSC-Variable.ttf | 17.772.300 | cinese semplificato |
| noto-sans-tc | NotoSansTC-Variable.ttf | 11.941.968 | cinese tradizionale |
| noto-sans-jp | NotoSansJP-Variable.ttf | 9.589.900 | giapponese |
| noto-sans-kr | NotoSansKR-Variable.ttf | 10.414.588 | coreano |

Totale 54.499.720 byte ≈ 51,98 MiB — il «circa 52 MiB» già dichiarato alla
voce 121 torna al byte. SHA-256 di ciascun file coincidente con quello
dichiarato dal manifest: 7/7 (prova `python3` su `/home/immaginia/workspace/175-kdp-unicode`,
poi riprovata nel worktree locale dalla prova nuova — vedi sotto).

## Il buco preciso (misurato, poi colmato)

**Nessuna prova legava il manifest ai file su disco.** Due consumatori leggono
i TTF e nessuno confronta:

- `src/lib/server/planner-font-loader.ts` riverifica bytes+SHA-256 — ma SOLO
  al momento dell'export server (`verifyPlannerFontBinary`); un file sostituito
  o troncato nel repository esplode alla PRIMA generazione reale, sul server;
- `tests/planner-font-pdf.test.ts` carica tutti e sette i font da `public/`
  (otto campioni Unicode estratti con pdfjs) ma dà i byte a jsPDF senza mai
  guardarli contro il manifest;
- `tests/planner-fonts.test.ts` verifica la FORMA del manifest (7 chiavi,
  hash di 64 esadecimali, licenza) senza toccare il disco.

La prova che colma il buco: `tests/font-manifest-disco-175.test.ts` (2 prove,
verdi) — per ogni asset del manifest il file esiste in `public/planner-fonts/`,
pesa ESATTAMENTE `asset.bytes` e ha lo SHA-256 dichiarato; l'URL di ogni asset
punta al suo file e la licenza OFL-1.1 è pubblicata al percorso dichiarato.
Da qui in poi sostituire un font senza aggiornare il manifest è ROSSO in CI,
non un errore a runtime.

## KDP: cosa è davvero nel codice (misurato riga per riga)

**KDP è un profilo, non un passaggio.** `PlannerProfile = "digital" | "print" | "kdp"`
con due formati dedicati (`kdp-6x9` 432×648 pt, `kdp-8.5x11` 612×792 pt) e
bleed governato dal profilo (`planner-spec.ts`). Nessun «strumento di
preflight» separato esiste o serve: i controlli KDP sono già fusi nel flusso
in tre punti:

1. **Prima della generazione** — `validatePlannerSpec` (`planner-spec.ts:476`)
   blocca il pulsante: niente link KDP (errore `kdp-links`), avviso sul
   orizzontale (`kdp-landscape`), tetto 500 pagine.
2. **Dopo la generazione, prima del download** — `inspectPlannerPdfBinary`
   (`planner-preflight.ts:109`), chiamata dallo Studio su ogni PDF prodotto
   (`planner-studio-dialog.tsx:969`): header/EOF, conteggio pagine reale,
   NESSUNA annotazione `/Link` nel profilo KDP, font TrueType incorporato
   (`/FontFile2`) sempre per KDP e per ogni testo non-ASCII. Le regole
   statiche (`preflightPlanner`, riga 37: page-box trim+bleed, linee ≥ 0,75 pt,
   festività fuori range) non hanno chiamanti propri: raggiungono l'utente
   solo attraverso l'ispettore binario — verdetto onesto, non un difetto nuovo.
3. **All'export server** — `renderPlannerPdfOnServer` (`planner-export.ts:117`)
   passa `plannerServerFontLoader`: percorso ricostruito sotto `public/`
   (traversata impossibile), bytes+SHA-256 riverificati prima che jsPDF riceva
   un byte.

## Cosa NON copre (dichiarato, non curato qui)

- Benchmark sull'anteprima Vercel e prova di stampa fisica: restano il confine
  della voce 121, come già scritto in `DOVE-SIAMO.md` §61.
- PDF/X, CMYK/ICC, crocini di taglio: futuri e non promessi.
- Il worktree preparato sul ponte (`/home/immaginia/workspace/175-kdp-unicode`)
  ha directory non scrivibili da `marco` (ACL mancati su `tests/` e `docs/`) e
  l'admin git del worktree è di sola lettura per me: il lavoro è avvenuto nel
  clone locale, dove i gate girano davvero.
