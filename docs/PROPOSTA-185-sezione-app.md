# PROPOSTA 185 — La sezione App nel registro: cosa dice il progetto

> Incarico 185 · voce **255** del registro («La sezione App entra nel
> registro») · misurato su `origin/main`@`1f3daf37` del 5/9. **Zero codice**,
> nessun file sotto `src/` toccato. Ricerca in `ROADMAP.md`, `CONTINUA.md` e
> `docs/`, con citazioni esatte.

## 1 · MISURA — le citazioni, una per una

### 1.1 La voce 255 stessa (`ROADMAP.md` riga 1125)
> «**La sezione App entra nel registro** — *verificato da ZCode il 29/8:
> pannello esistente ma non registrato*» — «**Stato: 🟡 PARZIALE — il codice
> c'è e è provato, la voce ora formalizza e governa il seguito.** … Il
> pannello App (`apps-sidebar.tsx`, prova `e2e/smoke-apps.mjs`) esiste:
> card-strumento che aprono i pannelli veri, card-rotta verso le pagine. La
> voce tiene il registro del seguito: le funzioni nuove entrano come card di
> App invece di allargare la barra, e nessuna card può restare "in arrivo"
> senza una voce che la sviluppi. Prove: la smoke resta verde a ogni card
> nuova.»

### 1.2 Il pannello, dal suo sorgente (`apps-sidebar.tsx`, righe 28–30, 102)
> «Una card per funzione, e per ognuna l'**AZIONE VERA**: aprire lo strumento
> … o un'altra stanza (Studio Video, analisi). Niente segnaposto: ogni card
> porta…» — pannello a colonna, `w-[360px]`.

### 1.3 La voce 269 — «Le app dell'Hub: nucleo condiviso e roadmap successive»
(`ROADMAP.md` riga 1138 — *dalla ricerca app dell'operatore, 30/8*; «Hub»
come parola vive solo qui e nel titolo: le altre 108 occorrenze erano
«GitHub»)
> «Stato: 🔴 NON INIZIATA — contiene le **decisioni di architettura di
> Marco**.» Boards/Moodboard (Excalidraw vs template nostro), Brief creativo
> (Yjs+Y-Sweet vs Hocuspocus — WebSocket persistente, non Vercel), Content
> Planner (estendere il Planner esistente), Diagrammi da testo (Mermaid),
> Web Optimizer (jSquash), Media Inbox (Uppy→…), Vector Lab (voce 60), Bulk
> Studio (voce 266), Landing/Newsletter (GrapesJS), FreeFrame pilot
> separato. «Escluse per licenza: tldraw, BlockNote XL, Univer Pro,
> Theatre.js Studio (AGPL), MockyMax (CC BY-NC).»

### 1.4 La voce 273 — «Il secondo pacchetto di app: 10 idee vagliate»
(`ROADMAP.md` riga 1134 — *dall'operatore, 30/8*)
> «Stato: 🔴 NON INIZIATA (**pacchetto-voce: le 4 valide diventano voci
> proprie quando programmate**).» (a) archivio intelligente (Meilisearch +
> Uppy + tus, MIT); (b) mockup 3D e AR (model-viewer + glTF); (c) lavoro
> offline con passaggio a squadra (Automerge/TinyBase…); (d) automazioni
> visuali a blocchi collegabili a n8n (XYFlow + Rete.js). «GIÀ NOSTRE: sala
> approvazioni (268), bulk (266), foto→logo (60), grafici (139), documenti
> (269/265). Da monitorare: Lottie. Criteri: nessuna idea persa, nessun
> doppione.»

### 1.5 In `CONTINUA.md`
Nessuna citazione di «sezione App» o «Hub delle app»: i «pacchetti» lì
presenti sono altri (pacchetto Etsy, pacchetto template). La ricerca
dell'operatore vive nelle voci 269/273, non nel diario.

## 2 · VERDETTO — il concetto è definito, e non è ciò che la lettera ipotizzava

La lettera chiedeva se la sezione fosse «un elenco pubblico di mini-funzioni
dell'app, tipo plugin». **La misura dice di no**: la «sezione App» è il
**pannello dentro l'editor** (`apps-sidebar.tsx`, colonna da 360 px) le cui
card sono azioni vere — aprono uno strumento esistente o portano a una
stanza — con una prova e2e che resta verde a ogni card. La voce 255 non
annuncia una funzione: **è un atto di governance** — dà un indirizzo
ufficiale al pannello e una regola per il seguito («le funzioni nuove
entrano come card di App invece di allargare la barra», «nessuna card in
arrivo senza voce»). **Non è prematura**: il registro esiste e la regola è
già operativa (le card del catalogo App, le griglie, la musica, il video
sono arrivate per quella porta).

## 3 · Cosa resta (e a chi appartiene)

- La **voce 255** non chiede costruzione: il suo «seguito» si governa come
  scritto — ogni nuova funzione (incluso ciò che verrà dai pacchetti
  269/273) entra come card con una voce propria, e la smoke-apps resta
  verde.
- Le **voci 269 e 273** sono i due pacchetti futuri e sono NON INIZIATE con
  decisioni di architettura aperte che la lettera 185 non può prendere:
  Excalidraw vs template nostro, Yjs+Y-Sweet vs Hocuspocus, Meilisearch,
  Automerge — sono scelte tecniche con costi, già assegnate alla decisione
  di Marco dalle voci stesse.
- **Nessuna lettera di costruzione sulla «sezione App» è necessaria ad
 esso**: il meccanismo card è vivo. Una eventuale lettera futura riguarderebbe
  le singole app dei pacchetti, quando programmate — e avrà il numero che la
  voce 273 promette («le 4 valide diventano voci proprie»).

---
*Misura consegnata da Gemello 1 (incarico 185). Nessun file sotto `src/`
toccato; citazioni copiate letteralmente da `ROADMAP.md`@`1f3daf37`,
`CONTINUA.md` e `apps-sidebar.tsx`.*
