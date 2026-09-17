# MISURA 414 — LE FOTO DEI TEMPLATE: QUANTE SONO DAVVERO ESTERNE
*Tranche 0 (lettera 414, 16/9). Zero codice, zero immagini generate. Ramo `gemello2/414-misura-foto-template`, main `2deb813c`.*

---

## ⚠️ ARRESTO — IN CIMA, COME CHIEDONO LE CONDIZIONI

**Le foto esterne nei template incorporati sono UNA (1), meno di dieci.**
Il lavoro non vale la pena: la voce 258 nella sua lettura «sostituire le foto di
repertorio dei template col nostro generatore» va **chiusa**. E c'è un secondo
rottura della premessa: l'unica foto esterna non è di Pexels — è di
**Unsplash** (`images.unsplash.com`, `builtin-dv-travel`). Pexels nei template
non compare nemmeno una volta: `PEXELS_API_KEY` (`ambiente.ts:344`) serve alla
**ricerca foto del pannello Media** scelta in runtime dall'utente
(`images.ts` — Openverse/Unsplash/Pexels), che è un'altra funzione e un'altra
misura, non il contenuto dei template.

---

## 1. IL CONTO ESATTO — e il comando che l'ha prodotto

Sui **54 template** del catalogo incorporato (`builtin-templates.ts`, incluso
il catalogo per combinazione della 141-B e i cinque nati nel DB):

```
node --import tsx -e "
import { BUILTIN_TEMPLATES } from './src/features/editor/data/builtin-templates';
let immagini=0, conSrc=0, esterne=0, locali=0, datauri=0;
for (const t of BUILTIN_TEMPLATES) {
  const doc = JSON.parse(t.json);
  for (const o of (doc.objects ?? [])) {
    if (o.type === 'image') immagini++;
    if (typeof o.src === 'string' && o.src) {
      conSrc++;
      if (o.src.startsWith('data:')) datauri++;
      else if (o.src.startsWith('http')) esterne++;
      else if (o.src.startsWith('/')) locali++;
    }
  }
}
console.log({ immagini, conSrc, datauri, locali, esterne });
"
```

Esito: `{ immagini: 9, conSrc: 9, datauri: 0, locali: 8, esterni: 1 }`.

## 2. DOVE SONO USATE — file e riga di verità (le voci del catalogo)

| Template | Cosa carica | Nostra / Esterna |
|---|---|---|
| `builtin-dv-travel` | `https://images.unsplash.com/photo-1518950957614-…` | **ESTERNA (l'unica)** |
| `builtin-margherita-spiegata` | `/templates/foto/pizza-margherita.jpg` | nostra |
| `builtin-offerta-martedi` | `/templates/foto/pizza-margherita.jpg` | nostra |
| `builtin-spaghetti-pomodoro` | `/templates/foto/spaghetti-pomodoro.jpg` | nostra |
| i cinque nati nel DB (`d1c0317e…`, `efc84cc3…`, `18cf1245…`, `9bb1bc82…`, `505b555e…`) | `/templates/foto/…` (storia saldi ×2, pitch 16:9, copertina podcast, spaghetti) | nostre |

Il sorgente di tutti gli altri 45 template è **solo rect e textbox** — non
hanno nessuna foto da sostituire.

## 3. QUANTO COSTEREBBE RIGENERARLE — e quando

**1 immagine × 0,015 € = 0,015 €, una volta sola.** La foto è un asset statico
incastonato nel JSON del template (caricato da `public/` o dall'URL del
fornitore): si rigenera una volta, si salva il file, il template non la
richiede mai più. Non è un costo a ogni caricamento né a ogni utente.

## 4. COSA SI GUADAGNA E COSA SI PERDE — onesto in tutte e due le direzioni

**Si guadagna** sostituendo l'unica foto esterna: una dipendenza esterna in
meno a ogni apertura del template `dv-travel` (oggi il browser chiede
`images.unsplash.com`: se il CDN è lento, bloccato o la foto viene rimossa,
l'utente vede il rettangolo rotto); la richiesta verso un fornitore esterno
smette di esistere; l'immagine diventa nostra, riusabile senza pensieri.

**Si perde**: la foto attuale è stata scelta da una persona per il tema
«viaggio» — la nostra generazione la sostituisce con un'altra immagine che
dovrà essere ricontrollata a vista; 0,015 € e qualche secondo di generazione;
e il piccolo valore documentale di una licenza nota (Unsplash) al posto di un
file nostro.

## 5. IL VINCOLO LEGALE — con la fonte

Fonte: `unsplash.com/license`, letta il 16/9. Le condizioni permettono l'uso
commerciale **senza attribuzione obbligatoria** e senza autorizzazione;
vietano **vendere le immagini senza modifiche significative** e usarle per
«compilare» un servizio concorrente (una banca immagini). Le foto già
distribuite nei template restano coperte: incorporarle in un template
commercializzato è uso consentito; l'unica attenzione è non **rivenderle da
solo** come foto (non è il nostro caso: sono dentro un progetto di design
modificabile). Per la foto generata da noi il vincolo sparisce del tutto: è
nostra.

## 6. RACCOMANDAZIONE IN UNA RIGA

Sostituisci l'UNICA foto esterna (quella di `dv-travel`) come manutenzione
quando capita — 0,015 €, un file — e chiudi la voce 258 nella lettura «foto
dei template»: il problema che la voce immagina non esiste in quelle
proporzioni; il vero residuo della voce sono le attribuzioni Pexels/Unsplash
della **ricerca** del pannello Media, che è un'altra misura.

---

*Tranche 0 — zero righe di prodotto, zero immagini generate, zero chiamate a
modelli. Il ramo porta solo questo documento.*
