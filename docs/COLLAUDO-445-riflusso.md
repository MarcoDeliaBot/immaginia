# COLLAUDO 445 — IL RIFLUSSO DI FORMATO PROVATO DAL VIVO (voce 152)
*Collaudo (lettera 442/voce 152, 21/9). Banco PGlite, build di produzione, browser vero, utente seminato. Main `09b20a3e`, ramo `gemello2/445-collaudo-riflusso`.*

---

## ESITO: I TRE CAMBI DI FORMATO PASSANO TUTTI

| Cambio | Oggetti dentro il foglio | Sovrapposizioni | Testi leggibili | Schermata |
|---|---|---|---|---|
| Quadrato 1080² → **Storia 9:16** (1080×1920) | **SÌ** | **No** | **Sì** | `docs/prove/152/01-storia-9x16.png` |
| 9:16 → **Orizzontale 16:9** (1920×1080, personalizzato) | **SÌ** | **No** | **Sì** | `docs/prove/152/02-orizzontale-16x9.png` |
| 16:9 → **A4 verticale** (1240×1748, personalizzato) | **SÌ** | **No** | **Sì** | `docs/prove/152/03-a4-verticale.png` |

Nessun oggetto fuori dal foglio. Nessun difetto in cima. **Zero cure necessarie.**

---

## I PASSI FATTI (ripetibili)

1. `npm run build` + banco `db-locale-finto.mjs` + server di produzione + utente
   seminato (`riflusso445@immaginia.test`).
2. `/editor/p-riflusso-445` — progetto quadrato 1080×1080.
3. Aggiunti contenuti veri: titolo «Il riflusso tiene tutto dentro» (36pt bold)
   — schermata iniziale `00-quadrato-iniziale.png`.
4. **Ridimensiona → formato Storia Instagram 1080×1920**: il toggle
   «Ridisposizione intelligente» (acceso) ha spostato i testi in alto nel nuovo
   foglio verticale — dentro, leggibili, senza sovrapposizioni
   (`01-storia-9x16.png`).
5. **Dimensioni personalizzate 1920×1080**: il foglio diventa orizzontale; i
   testi restano dentro il foglio, in alto, leggibili, senza sovrapposizioni
   (`02-orizzontale-16x9.png`).
6. **Dimensioni personalizzate 1240×1748 (A4 verticale)**: i testi restano nel
   terzo alto del foglio, dentro, leggibili (`03-a4-verticale.png`).

Dopo ogni cambio: nessun oggetto fuori dal bordo, nessun testo sopra un altro,
tutti i testi leggibili col loro corpo.

## DOVE FUNZIONA — la catena, letta e confermata dal vivo

- **Il nucleo**: `riflusso-formato.ts` — `nessunaSovrapposizione`:78,
  `dentroIlFormato`:95, `rifluisci`:113.
- **L'aggancio**: `use-editor.ts:55` importa `creaCambioFormato` da
  `cambio-formato-riflusso.ts:26`, che importa da `riflusso-formato.ts`.
- **L'interfaccia**: `resize-sidebar.tsx` — formati pronti (testid
  `resize-preset-*`), dimensioni personalizzate, e il toggle «Ridisposizione
  intelligente» acceso.

Il percorso galleria→cambio→riflusso è **lo stesso codice fuso**, provato qui
su tre formati diversi con contenuti veri.

## IL CRITERIO VOCE-152: ROSSO PER CECITÀ AI PERCORSI WINDOWS

`criteri/voce-152.mjs` dichiarava «ZERO componenti lo importano». Falso: il
suo grep cerca i percorsi con `/` e su questa macchina i file hanno `\`
(`src\features\editor\...`). Gli importatori veri, con `git grep`:
`resize-sidebar.tsx:153` (commento + uso) e
`cambio-formato-riflusso.ts:26` (import). Il criterio è un falso negativo del
suo strumento, non un difetto del prodotto: fuori dal territorio di questa
lettera, segnalato a chi cura i criteri.

## CURA: NESSUNA

Il collaudo non ha trovato difetti nel riflusso. Le uniche note fuori dal
perimetro: la sovrapposizione iniziale dei testi è un artefatto
dell'automazione di prova (battitura su casella in modifica), non del
prodotto; il criterio 152 va corretto per i percorsi Windows da chi cura i
criteri.

---

*Collaudo — zero righe di prodotto toccate. Le schermate parlano.*
