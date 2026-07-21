# Analisi approfondita di Canva (luglio 2026) e percorso di lavoro

> Richiesta di Marco (17/7): "prima di scrivere una riga di codice, studia in
> maniera approfondita Canva — esperienza utente, grafica, funzionalità — poi
> stila un percorso di lavoro e miglioralo. Solo dopo inizia a lavorare."
> Fonti: screenshot della home Canva di Marco (usato come specifica), ricerca
> web luglio 2026 (newsroom Canva, guide Magic Studio 2026, guide
> all'organizzazione progetti), esperienza diretta col prodotto.

---

## 1. Anatomia della HOME di Canva (quello che l'utente vede per primo)

La home di Canva è costruita attorno a UNA domanda: **"Che cosa vuoi creare
oggi?"** Tutto il resto è al servizio di quella domanda.

**Struttura, dall'alto in basso:**
1. **Hero con gradiente** (turchese→viola, morbido) + titolo grande e
   amichevole + **barra di ricerca centrale** (cerca template, progetti,
   contenuti). Due tab-pillola: Homepage / Modelli.
2. **Riga di scorciatoie di creazione** (icone colorate tonde): Modelli,
   Livelli magici, Presentazioni, Social, Video, Stampa, Docs, Lavagne,
   Fogli, Coding, Siti web, E-mail, Editor di foto, **Personalizza
   dimensioni**, Carica, Altro. Un clic = un nuovo progetto già del formato
   giusto. Badge "Novità" sulle funzioni nuove.
3. **"Recenti"**: griglia di card progetto. Ogni card ha:
   - **ANTEPRIMA VERA del progetto** (il contenuto, non un'icona!)
   - badge di stato (Privato / Solo visualizzazione)
   - tipo con icona (Post Instagram, Video, …) + dimensioni
   - "Modificato X giorni fa" + cartella di appartenenza
   - avatar dei proprietari, menu ⋯, indicatore multi-pagina ("1 di 9")
4. **Filtri e controlli** sulla griglia: Proprietario/a · Qualsiasi tipo ·
   ordinamento · **toggle griglia/lista**.
5. **Sidebar sinistra**: bottone "+ Crea" ben visibile, Homepage, Progetti,
   Modelli, Brand, Canva AI, Stampa, Approvazioni, Altro, campanella
   notifiche, avatar account.

**Pagina "Progetti" (organizzazione):**
- **Cartelle** (anche annidate) con drag & drop; "Aggiungi nuovo" per
  crearle; **Star** per i preferiti (vista "Starred" dedicata)
- Rinomina inline (matita al passaggio del mouse)
- "Sposta nella cartella" dal menu ⋯
- **5 ordinamenti**: più pertinente, modificato più di recente, modificato
  meno di recente, A-Z, Z-A
- **Griglia/Lista**, **Cestino** con ripristino o eliminazione definitiva

## 2. La suite Canva 2026 (dove sono arrivati)

Dal Canva Create 2025 ("Visual Suite 2.0") e dalle guide 2026:
- **One Design**: un solo file che contiene doc + slide + foglio + video
- **Canva Sheets** (fogli di calcolo) con **Magic Charts** e **Magic
  Insights** (dati → grafici e sintesi AI)
- **Canva Docs, Lavagne, Siti web, E-mail design, Canva Code** (widget/app
  da prompt), **Video 2.0** (caption AI, highlights)
- **Magic Studio**: Dream Lab (immagini, modello Phoenix di Leonardo),
  Magic Write, Magic Design, Magic Edit, **Magic Eraser**, **Magic Grab**,
  Magic Expand, Magic Morph, Magic Animate, **Magic Switch** (cambio
  formato + traduzione), **Canva AI conversazionale** (testo/voce → design)
- **Brand Kit**, **Content Planner** (pubblicazione programmata),
  **Bulk Create** (varianti da CSV), 250.000+ template
- Prezzi: Free limitato (25 prompt Magic Write/mese) · Pro ~15$/mese —
  **la nostra leva resta: tutto gratis**

## 3. I princìpi grafici di Canva (perché "sembra bella")

1. **Domanda, non elenco**: la home parla all'utente ("Che cosa vuoi
   creare?"), non gli mostra una tabella.
2. **Il contenuto È l'interfaccia**: ovunque ci sia un progetto, si vede il
   progetto (anteprima), mai un'icona generica.
3. **Gradienti firmati** (turchese→viola) usati con parsimonia: hero e CTA.
4. **Card bianche su fondo chiaro**, raggio 8-16px, ombre morbide SOLO al
   hover, transizioni 150-200ms.
5. **Gerarchia tipografica netta**: un titolo grande amichevole, label
   piccole grigie, niente rumore.
6. **Micro-feedback ovunque**: hover = ombra+zoom leggero dell'anteprima,
   menu ⋯ che appare solo al hover, skeleton loader al caricamento.
7. **Empty state disegnati**: mai una pagina vuota senza una spinta a creare.

## 4. Dove siamo NOI oggi (onestà brutale)

**Editor**: forte. 80+ funzioni, multi-pagina, presentazioni AI con export
PPTX vero, cornici, decori, QR, effetti, i18n EN/IT. Su diverse cose
(gratis vs pagamento) siamo AVANTI.

**Dashboard**: da rifare. Oggi è: banner blu generico + LISTA piatta di
righe con icona-foglio anonima, nome, dimensioni, data. Cioè:
- ❌ **niente anteprime** ("900×1200 fatto 8 ore fa, non so che cos'è" — Marco)
- ❌ niente ordinamento, niente ricerca, niente filtri
- ❌ niente cartelle, niente archivio, niente cestino con ripristino
- ❌ niente scorciatoie di creazione per formato
- ❌ rinomina solo dentro l'editor
- ❌ graficamente povera: nessuna gerarchia, nessun hover, nessuna emozione

## 5. PERCORSO DI LAVORO (migliorando Canva, non solo copiandola)

### Fase 1 — Dashboard V2 "il progetto si vede" *(PARTE ORA)*
1. **Anteprime vere** su ogni progetto: generate automaticamente al
   salvataggio (prima pagina del progetto), salvate nel DB (colonna
   `thumbnailUrl` già esistente). Retro-compatibilità: i progetti vecchi
   ottengono l'anteprima al primo salvataggio successivo; nel frattempo
   segnaposto elegante con nome e formato.
2. **Hero nuovo**: gradiente Immaginia, "Che cosa vuoi creare oggi?",
   **ricerca** sui tuoi progetti, **scorciatoie formato** (Post 1080²,
   Story 1080×1920, Presentazione 16:9, A4, Locandina, Dimensioni
   personalizzate) — un clic e sei nell'editor col formato giusto.
3. **Griglia di card** con anteprima, hover con ombra, menu ⋯ (Apri,
   Duplica, Rinomina, **Archivia**, Elimina), badge formato, "modificato X
   fa" in linguaggio umano, **toggle griglia/lista**.
4. **Ordinamento** (recenti / A-Z / più vecchi) e **tab Attivi/Archiviati**.
5. *Meglio di Canva*: rinomina inline direttamente dalla card anche in
   griglia; l'archivio è a un clic senza passare dal cestino.

### Fase 2 — Organizzazione completa
Cartelle (tabella `folder` già creata in Fase 1), sposta-in-cartella,
star/preferiti, cestino con ripristino (soft-delete), selezione multipla
con azioni in blocco. *Meglio di Canva*: filtro per formato automatico
(Post/Story/Presentazioni/Stampa) senza doverli taggare a mano.

### Fase 3 — Polish UX dell'editor
Skeleton loader, empty state disegnati, tooltip con scorciatoie tastiera,
onboarding di 30 secondi al primo accesso, coach mark sulle "magie".

### Fase 4 — Le magie che ci mancano (parità Magic Studio)
- **#23 Gomma Magica vera** (≈ Magic Eraser) — MI-GAN MIT in-browser
- **#76-V2 Livelli Magici** (≈ Magic Grab) — SlimSAM
- **Magic Switch nostrano**: resize magico + traduzione in un gesto (i
  pezzi esistono già: #47 + #29)
- **Animate semplice**: export GIF/MP4 di transizioni tra pagine
- **Grafici da CSV** (≈ Magic Charts base, i grafici #62 esistono già)

### Fase 5 — Piattaforma (dalla ROADMAP esistente)
**Area Business / Team + Scuola** — ora consolidata in un'unica sezione della
ROADMAP («🏢 AREA BUSINESS / TEAM + SCUOLA»): team/gruppi con ruoli,
condivisione `PRO`, **pipeline stile Trello** (kanban Bozza→…→Approvato) `PRO`,
cronologia versioni (#53), realtime; e il lato **educativo/aziendale** —
Pagina Scuola + Classi (cuneo studenti), Badge professore, **Pagina Brand**
per le aziende che assumono (lato domanda del marketplace gig). Più tema scuro
(#36), Content-Planner-lite, Bulk Create da CSV.
**Video professionale** (Tappa 3): fondazione **WebCodecs + WebAV (MIT) +
Mediabunny**, non OpenCut come motore (vedi `STUDIO-VIDEO-PRO.md`).
**Fuori focus deliberato** (per ora): Docs, Sheets, Whiteboard, Siti, Code —
inseguirli oggi diluirebbe il prodotto; l'editor visivo deve restare il re.

---

## 6. Aggiornamento 21/7 — consolidamento e video pro

**Consolidamento roadmap.** Le parti Business/Team/**Trello-kanban** e
Scuola/Professori/**Aziende** erano sparse (l'HTML della roadmap e i due studi
social/curriculum). Ora sono in **un'unica sezione** della ROADMAP, con una
tabella "dove stava prima" per non perdere niente. In particolare la **"parte
aziendale"** che sembrava mancante c'era già, nascosta come *"Società → Pagina
Brand"* nello studio curriculum: ora è esplicita.

**Video — analisi critica (anti-hype).** Confronto vero, da fonti community non
pilotate (Hacker News, GitHub, dati hardware reali), in `STUDIO-VIDEO-PRO.md`.
Sintesi: **OpenCut** è virale (52k⭐) ma **immaturo** — lo stanno riscrivendo da
zero (issue #811). **ffmpeg.wasm** è ~67× più lento di **WebCodecs**, che è la
vera base pro (la usa anche Clipchamp di Microsoft) ma è di prima classe solo su
Chrome/Edge. Scelta: motore **WebCodecs + WebAV (MIT) + Mediabunny (MPL-2.0)**,
ffmpeg.wasm solo fallback, e da OpenCut si ruba **l'interfaccia**, non il motore.

### Princìpi grafici adottati da subito (Fase 1)
Gradiente firma viola Immaginia nel hero · card bianche radius 12px ·
ombra solo al hover (150ms) · anteprima sempre visibile · menu al hover ·
skeleton al caricamento · empty state con CTA · linguaggio umano nelle
date ("8 ore fa", non timestamp).

---

*Aggiornare questo documento a ogni fase completata.*
