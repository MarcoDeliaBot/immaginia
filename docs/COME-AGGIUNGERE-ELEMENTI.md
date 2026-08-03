# Come si aggiunge un elemento o un'icona all'editor

> Scritto il 3 agosto 2026, su domanda di Marco. Fino a quel giorno esisteva
> `COME-AGGIUNGERE-TEMPLATE.md` e non l'equivalente per gli elementi: la
> procedura viveva nei commenti di un file da milletrecento righe, cioè era
> nota solo a chi l'aveva scritta.

## Prima di tutto: probabilmente non devi aggiungere niente

La macchina c'è già e il caso più frequente **non è** aggiungere un'icona.

Il pannello **Elementi** ha nove categorie, ognuna col suo catalogo. Sopra le
**48 icone in vista fissa** c'è una libreria dinamica di **circa diecimila**
icone, caricata a richiesta. Quindi:

- **l'icona esiste già nella libreria dinamica?** → non c'è niente da fare, si
  cerca e si usa;
- **la vuoi fra quelle che si vedono senza cercare?** → allora sì, è una
  **promozione** fra le 48, ed è il caso descritto qui sotto;
- **è un elemento nuovo di un altro tipo** (adesivo, cornice, forma) → vedi
  «Gli altri cataloghi», in fondo.

Promuovere un'icona è una decisione di prodotto, non tecnica: le 48 sono lo
spazio più prezioso del pannello. Se ne entra una, di solito ne esce un'altra.

## Promuovere un'icona fra le 48 — i tre posti da toccare

⚠️ **Sono tre, e devono restare allineati.** Toccarne uno solo non produce
nessun errore: produce un prodotto che si comporta in due modi diversi a
seconda di chi lo usa.

### 1 · `src/features/editor/components/shape-sidebar.tsx` → `ICONS`

L'elenco dei componenti `react-icons` che il pannello disegna. L'ordine è
quello in cui compaiono, ed è raggruppato per tema (social, commercio, premi,
comunicazione, natura, cibo, viaggi, casa).

### 2 · lo stesso file → `ICON_LABELS`

Le etichette ricercabili, **nello stesso ordine di `ICONS`**, con le parole in
inglese *e* in italiano: `"gift regalo present"`. È ciò che rende l'icona
trovabile. Un'icona senza etichetta esiste ma non si cerca — e chi non la trova
conclude che non c'è.

> ⚠️ I due array sono accoppiati per **posizione**. Inserirne uno in mezzo
> senza inserire l'altro sposta tutte le etichette successive di una: nessun
> errore, nessun test rosso, e ogni icona da lì in poi risponde al nome di
> quella prima. È il difetto più silenzioso di questa procedura.

### 3 · `src/features/mcp/icone-mcp.ts` → `CATALOGO`

Il catalogo che può usare un assistente collegato via MCP. La chiave è **in
italiano e minuscola** (`fulmine`, `carrello`, `pizza`): la legge un modello
linguistico, non un programma. Il valore è lo stesso componente del punto 1.

Questo file non disegna con `renderToStaticMarkup` — il build di Next lo
rifiuta — ma chiama il componente come funzione e ne estrae il tracciato. Il
disegno è quindi **identico** a quello del pannello, per costruzione.

### Il controllo che ti protegge

`npm run test:roadmap-consistency` confronta i due cataloghi e diventa **rosso**
se un'icona sta in uno e non nell'altro:

```bash
npm run test:roadmap-consistency
```

Non confronta i *nomi* — sarebbe impossibile, le chiavi MCP sono italiane —
ma i **componenti**, cioè quale disegno i due elenchi offrono. Prima del 3/8
questo controllo non esisteva e i due elenchi potevano divergere in silenzio.

Il controllo **non** verifica l'accoppiamento fra `ICONS` e `ICON_LABELS`:
quello è un allineamento per posizione, e va guardato a occhio quando si
inserisce in mezzo. Aggiungere **in fondo** evita del tutto il problema.

## Gli altri cataloghi

| Che cosa | Dove |
|---|---|
| Adesivi | `src/features/editor/data/stickers.ts` |
| Cornici (lettere) | `src/features/editor/data/frame-letters.json`, generato da `scripts/gen-frame-letters.mjs` |
| Forme | costruite in codice: `features/editor/utils/editor-shape-factories.ts` |
| Modelli | `docs/COME-AGGIUNGERE-TEMPLATE.md` |

## La prova, prima di dire fatto

Vale la regola generale del progetto: **una funzione senza prova in browser non
è consegnata.** Per un'icona promossa, la prova è che si veda e che finisca sul
foglio — non che esista nell'array.

```bash
npm run test:e2e:smoke
```

`e2e/smoke-elem-menu.mjs` guarda il pannello Elementi. Se aggiungi una
categoria nuova, aggiungi lì una riga: un catalogo che nessuno apre è un
catalogo che può rompersi senza che nessuno lo sappia.
