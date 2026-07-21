# Come aggiungere i Template su Immaginia

> Guida pratica (21/7). Risponde a due domande di Marco:
> 1. **Come aggiungo i template?**
> 2. **Quelli su immaginia.com/#template sono veri e dinamici?**

---

## 1. La verità su `immaginia.com/#template`

**No, NON sono veri e NON sono dinamici.** Sono un **finto campionario**
decorativo dentro la landing statica (`src/app/(marketing)/_landing.html`,
sezione `id="template"`): 8 riquadri con **sfondi a gradiente CSS** e scritte
scritte a mano ("Post Instagram / Nuovo arrivo", "Storia / Solo oggi -30%",
"Menù del giorno"…). Non si aprono, non caricano nulla: l'unico bottone è
"Sfoglia la galleria" che porta a `/sign-up`. Anche il numero **"4.000+
template"** è copy di marketing, non un conteggio reale.

I template **veri e dinamici** vivono **dentro l'app**, in due punti, e quelli
funzionano davvero:

- **Dashboard → sezione "Template"** (`templates-section.tsx`): legge dal
  database via `GET /api/projects/templates` (righe `projects` con
  `isTemplate = true`). Dinamico. Oggi ne mostra 4.
- **Editor → pannello "Template"** (`template-sidebar.tsx`): mostra i
  **10 built-in** (sempre disponibili, anche offline/demo) **+** quelli dal DB,
  uniti senza doppioni. Cliccandoli si applicano al foglio.

> **Opportunità (da decidere con Marco):** far diventare la sezione
> `#template` della landing **vera** — cioè far uscire dalla galleria le
> anteprime reali (le stesse di `/gallery`) invece dei gradienti finti, e
> rendere onesto il claim "4.000+". È un lavoretto: la landing è HTML statico
> iniettato lato server, quindi o si inietta in `page.tsx` una manciata di
> thumbnail reali presi dal DB, o si trasforma quella sezione in un piccolo
> componente React. Registrato come possibile task; dimmi se lo vuoi.

---

## 2. Come si aggiungono i template — oggi

Ci sono **due strade**. La #1 funziona già ed è quella con cui esistono i 10
template attuali. La #2 è dinamica ma oggi manca il bottone per attivarla:
la spiego e **propongo di costruirlo** (mezza giornata, cambia tutto per te).

### Strada 1 — Template BUILT-IN (versionato nel repo) ✅ funziona già

Vantaggi: sempre disponibili (anche in demo/offline), versionati con il codice,
zero database. È così che sono fatti Mega Sale, Coffee Menu, i 4 Davronov, ecc.

**Passi:**

1. **Disegna** il template nell'editor vero (come un progetto normale).
2. **Esporta il JSON Fabric** del foglio. È un `canvas.toJSON(...)` →
   oggetto `{ version, objects, clipPath }` (formato Fabric 5.3.0; gli
   `objects` sono gli elementi: `rect`, `textbox`, `image`…). Salvalo in
   `src/features/editor/data/templates/<nome>.json`.
3. **Esporta una miniatura PNG** del foglio e mettila in
   `public/templates/<nome>.png`.
4. **Registra** il template in `src/features/editor/data/builtin-templates.ts`
   aggiungendo un elemento all'array `BUILTIN_TEMPLATES`:
   ```ts
   import nuovoTpl from "./templates/nuovo.json";
   // …
   {
     id: "builtin-nuovo",
     name: "Nome mostrato — categoria",
     json: asJson(nuovoTpl),
     width: 1080,
     height: 1080,
     isPro: false,            // true = solo Pro (mostra il lucchetto)
     thumbnailUrl: "/templates/nuovo.png",
   },
   ```
5. **Commit + push.** Compare subito nel pannello Template dell'editor.
   Per farlo uscire anche nella **galleria pubblica** `/gallery`, lancia una
   volta l'endpoint admin `GET /api/admin/seed-gallery` (protetto da chiave):
   semina i built-in nel `public_design` sotto l'account ufficiale `@immaginia`
   (idempotente, rilanciabile senza duplicati).

> **Nota licenze:** i 4 template "davronov-*" derivano da
> Davronov-Alimardon/canva-clone (Apache-2.0) — vedi `THIRD-PARTY-NOTICES.md`.
> Qualsiasi template importato da fuori deve essere MIT/Apache/BSD o roba tua.

### Strada 2 — Template dal DATABASE (dinamici) — manca il bottone

Il motore c'è **già e funziona**: l'API `GET /api/projects/templates` legge
tutte le righe `projects` con `isTemplate = true`, e sia la dashboard sia
l'editor le mostrano. Il thumbnail è **quello che l'editor genera da solo a
ogni salvataggio** (nessun lavoro extra).

Il pezzo mancante: **oggi non esiste NESSUN modo dall'interfaccia per mettere
`isTemplate = true`** (l'ho verificato: il campo viene solo letto, mai
scritto). Per farlo ora servirebbe una `UPDATE` a mano sul database Neon:
```sql
UPDATE projects SET "isTemplate" = true WHERE id = '<id-del-progetto>';
```
Scomodo e da tecnico.

**➡️ Quello che consiglio (e posso costruire): il bottone "Rendi Template".**
Un'azione admin (endpoint `POST /api/projects/:id/make-template`, protetto dal
ruolo admin) + una voce nel menu della card di progetto: **"Rendi Template" /
"Togli da Template"**. Da quel momento **tu, Marco, aggiungi un template così:**
1. lo disegni nell'editor,
2. clic destro sulla card → **"Rendi Template"**,
3. compare all'istante in dashboard, nell'editor e (se vuoi) in galleria —
   **dinamico, senza codice, senza deploy, con la miniatura già pronta.**

È la stessa logica con cui Canva fa gestire i template ai suoi admin. Dimmi
"fai il bottone" e lo aggiungo (con test Playwright).

---

## 3. Riassunto in tre righe

- `immaginia.com/#template` = **vetrina finta** (gradienti CSS), da rendere
  vera quando vuoi.
- I template **reali** sono i **10 built-in** (nel repo) + quelli **dal DB**
  (dinamici) — visibili in dashboard ed editor.
- Per aggiungerne uno **oggi**: Strada 1 (repo). Per aggiungerli **comodo e
  dinamico domani**: fammi costruire il bottone **"Rendi Template"**.
