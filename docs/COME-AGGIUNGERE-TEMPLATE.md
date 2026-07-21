# Come aggiungere i Template su Immaginia

> Guida pratica (21/7). Risponde a due domande di Marco:
> 1. **Come aggiungo i template?**
> 2. **Quelli su immaginia.com/#template sono veri e dinamici?**

---

## 1. La verità su `immaginia.com/#template`

**Ora sono veri e dinamici (21/7).** La landing mostra otto miniature reali:
prima i progetti pubblicati dagli admin con “Rendi template”, poi i template
built-in come fallback. Il titolo usa il conteggio effettivo (built-in + DB) e
il vecchio claim inventato “4.000+” è stato rimosso anche da hero e prezzi.

L'implementazione vive in `src/app/(marketing)/page.tsx`: query server cacheata
60 secondi, fallback automatico ai built-in se Neon non risponde, escape dei
nomi inseriti dagli admin. Le data URL prodotte dall'autosave non vengono
incorporate nell'HTML: `/api/projects/template-previews/:id` serve soltanto le
miniature dei progetti marcati template, con MIME ristretto e cache pubblica.
Da sloggato una card porta alla registrazione; da loggato alla dashboard.

Gli stessi template reali vivono anche dentro l'app:

- **Dashboard → sezione "Template"** (`templates-section.tsx`): legge dal
  database via `GET /api/projects/templates` (righe `projects` con
  `isTemplate = true`). Dinamico. Oggi ne mostra 4.
- **Editor → pannello "Template"** (`template-sidebar.tsx`): mostra i
  **10 built-in** (sempre disponibili, anche offline/demo) **+** quelli dal DB,
  uniti senza doppioni. Cliccandoli si applicano al foglio.

Test permanente: `e2e/test-landing-templates.mjs` controlla conteggio, otto
immagini leggibili, dimensioni, destinazione e assenza di base64 nell'HTML.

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

### Strada 2 — Template dal DATABASE (dinamici) ✅

Il motore c'è **già e funziona**: l'API `GET /api/projects/templates` legge
tutte le righe `projects` con `isTemplate = true`, e sia la dashboard sia
l'editor le mostrano. Il thumbnail è **quello che l'editor genera da solo a
ogni salvataggio** (nessun lavoro extra).

Il bottone **"Rendi template" è ora disponibile** agli account `admin` e
`superuser` nel menu ⋯ di ogni progetto. Usa gli endpoint protetti
`POST /api/admin/templates/:projectId` e
`DELETE /api/admin/templates/:projectId`; un utente normale riceve sempre 401.

**Come aggiungi un template dinamico:**

1. lo disegni nell'editor,
2. lo salvi almeno una volta, così esiste la miniatura,
3. dalla dashboard apri ⋯ sulla card → **"Rendi template"**,
4. compare all'istante nella sezione template della dashboard e nell'editor —
   **dinamico, senza codice, senza deploy, con la miniatura già pronta.** Per
   inserirlo anche nella galleria social usa separatamente “Pubblica”.

La voce diventa **"Togli dai template"** per ritirarlo. Il progetto deve
appartenere all'admin che esegue l'azione; la chiave operativa
`ADMIN_SETUP_KEY` può agire su qualunque progetto. Se manca la miniatura l'API
risponde 422 e la UI invita a salvare prima. In questa beta tutti i template
sono gratuiti (`isPro=false`).

---

## 3. Riassunto in tre righe

- `immaginia.com/#template` = **vetrina vera** (DB + built-in, conteggio reale).
- I template **reali** sono i **10 built-in** (nel repo) + quelli **dal DB**
  (dinamici) — visibili in dashboard ed editor.
- Per aggiungerne uno **oggi**: usa il menu ⋯ → **"Rendi template"** (dinamico,
  senza deploy), oppure la Strada 1 se deve essere built-in/offline.
