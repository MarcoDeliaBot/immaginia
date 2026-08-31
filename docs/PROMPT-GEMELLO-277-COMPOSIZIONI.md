# PROMPT — VOCE 277: Composizioni di testo a più livelli (Gemello, alla prima liberazione)

> Le «composizioni» volute da Marco: mini-loghi e titoli composti — più righe di
> testo insieme, ognuna con il suo font, colore, effetto e rotazione — costruite
> dall'Admin e applicabili nell'editor con un clic. Registrata all'ordine,
> posizione 114. Ramo nuovo da `origin/main`: `gemello/277-composizioni`.
> Commit pushati a ogni tranche (Regola 23). MAI fondere su main.

## Il modello dati (decisione chiusa da ZCode)

Una **composizione** è una lista ordinata di **righe** (1..N, N senza tetto
rigido — il caso di Marco è «anche 4 righe»):

```ts
interface RigaComposizione {
  testo: string;          // esemplificativo: «IL TUO NOME»
  stile: TextPreset;      // la STESSA forma dei preset esistenti (font, peso,
                          // colore, ombra, bordo — vedi text-presets.ts)
  rotazione: number;      // gradi, anche negativi
  offset: { x: number; y: number };  // posizione RELATIVA alla prima riga
}
interface Composizione { id: string; nome: string; righe: RigaComposizione[]; }
```

Viaggia sugli stessi binari degli stili di testo: **niente formati nuovi**.
Il json è unico e validato; sul json rotto l'Admin mostra «JSON non valido» e
la pagina non si rompe (la legge già della 264).

## Gli ancoraggi (verificali, poi decidi i dettagli minimi)

- **Costruzione Admin**: `src/app/admin/admin-text-styles-section.tsx` —
  accanto agli stili esistenti (che distinguono già `forma.tipo === "coppia"`
  e preset con `previewCss`). Aggiungi la forma `composizione` con un
  costruttore di righe: aggiungi/togli riga, per ognuna stile + rotazione +
  offset (i numeri si scrivono, l'anteprima vera fa il resto — vedi sotto).
- **Rotte**: `src/app/api/[[...route]]/admin-text-styles.ts` (scrittura Admin)
  e `text-styles.ts` (lettura editor) — la composizione passa di qui con gli
  stili, non serve una rotta nuova.
- **Applicazione editor**: `src/features/editor/components/text-sidebar.tsx` —
  il pannello Testo già unisce catalogo locale e del database con
  `unisciCataloghi` (`src/features/editor/utils/stili-editor.ts`) partendo da
  `TEXT_PRESETS` (`src/features/editor/utils/text-presets.ts`). Le
  composizioni arrivano nella stessa fusione, in una SEZIONE PROPRIO del
  pannello («Composti»), con un'anteprima visiva: le righe disposte secondo
  offset e rotazione reali (piccola tela o transform CSS: tu scegli, ma
  l'anteprima deve dir la verità sulla geometria).
- **Sulla tela**: applicare una composizione crea **un gruppo fabric** di
  caselle di testo posizionate per offset e ruotate al grado; ogni casella
  resta subito modificabile singolarmente — la legge di casa «niente oggetti
  morti» (voce 223: il valore identico non si riapplica, un pattern nuovo si
  rivivifica). Il gruppo in un solo gesto di annulla (un solo save, come le
  cure precedenti).

## Le tranches (una consegnata e provata per volta)

1. **Il modello + l'Admin**: forma `composizione` valida, costruttore di righe,
   salvataggio e riapertura, json rotto senza incidenti. Unitarie sulla
   validazione (righe vuote, rotazioni fuori scala, id duplicati).
2. **L'editor**: sezione «Composti» nel pannello Testo con anteprima vera,
   applicazione sulla tela (gruppo, offset, rotazioni), annulla unico, ogni
   riga ristilizzabile dopo. Unitarie sul generatore di gruppo da composizione
   (funzione pura: composizione → geometria fabric) con controprove.
3. **Il giro completo**: e2e — si costruisce una composizione a 3 righe
   dall'Admin (una ruotata di -8°), si applica nell'editor, si modifica il
   testo di una riga, si salva e si riapre: tutto c'è.

## Cosa NON toccare

- Gli stili e le coppie esistenti (voce 264) e la loro anteprima: la
  composizione è UNA forma in più, non un rifacimento.
- `ROADMAP.md`, STATO, DOVE-SIAMO, lo script di coerenza: la voce è
  registrata; la ricevuta la scrive ZCode alla fusione.
- Gli 8 test rossi pre-esistenti (debito di un altro incarico), nessun gate
  indebolito, nessun tetto alzato senza misurare (il pannello Testo è nel
  bundle: `npm run test:budgets` prima e dopo, numeri nel commit — se salta,
  FERMATI e segnala).

## Cancelli finali

```
npm run typecheck && npm run lint
npm run test:i18n            # etichette nuove ×37, traduzioni vere
npm run test:unit && npm run test:budgets
node e2e/run.mjs <la tua prova nuova>
```
Ricevuta a Marco: hash dei commit, gate verbatim, e uno screenshot-testo
dell'anteprima della composizione a 3 righe.
