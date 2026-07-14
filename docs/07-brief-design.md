# Brief di design IMMAGINIA — Direttive ufficiali per la gara a tre

*Documento 7 · 14/07/2026 · Da consegnare identico a: Google Stitch, Open Design/altro tool, Claude. Vince chi lo interpreta meglio.*

## 1. Chi siamo (da far capire al tool)

**Immaginia** (immaginia.com) è un editor grafico web italiano: la semplicità di Canva, la potenza del fotoritocco professionale, un'AI integrata. Il nome viene da IMMAGINE + MAGIA. Il posizionamento: *"Tutto quello che Canva ti fa pagare. Gratis."* Generoso, onesto, potente, con orgoglio artigianale italiano ma ambizione globale.

**Personalità del brand (5 aggettivi):** magico ma concreto · generoso · caldo · preciso · veloce.
**Anti-personalità (cosa NON siamo):** freddo/corporate, giocattoloso/infantile, cluttered/pieno di banner, clone sbiadito di Canva.

## 2. Direzione visiva

- **Palette proposta** (i tool possono variarla, ma questo è il punto di partenza):
  - Inchiostro `#1A1533` — testi e superfici scure (quasi-nero violaceo, non nero puro)
  - Magia `#7C3AED` — primario (violetto)
  - Scintilla `#FFB13D` — accento caldo (ambra: il tocco italiano, il calore)
  - Carta `#FAF8F5` — sfondi chiari (bianco caldo, non clinico)
  - Gradiente firma: Magia → `#C026D3` (fucsia) usato SOLO per momenti "magici" (azioni AI, CTA primarie)
- **Vietato**: il gradiente ciano→blu→viola di Canva (saremmo "il clone"), il viola pieno di Adobe Express come dominante piatta.
- **Tipografia**: titoli con un grotesque moderno con carattere (es. Space Grotesk, Sora o Clash Display); testi in Inter o simile. Ammesso un dettaglio serif elegante (es. Fraunces) per il wordmark o citazioni — richiamo all'editoria italiana.
- **Forme**: angoli arrotondati 10–14px, ombre morbide e basse, niente glassmorphism pesante né neumorfismo.
- **Micro-magia**: le azioni AI hanno una firma visiva coerente (scintilla/particella breve, mai invadente). Il resto dell'interfaccia è calmo: la magia risalta perché è rara.
- **Luce**: landing e sito in tema chiaro; editor con tema chiaro E scuro (default chiaro).

## 3. Le 4 schermate richieste (in quest'ordine di priorità)

1. **Landing page (desktop + mobile)**: hero con claim, mockup del prodotto, sezione "3 cose gratis che altrove paghi" (rimozione sfondo, PNG trasparente, resize multiformato), griglia template, pricing Free/Pro (9,90€ o 79€/anno), footer. CTA: "Crea gratis — senza carta di credito".
2. **Editor (desktop)**: barra superiore sottile (logo, nome progetto, undo/redo, Esporta), sidebar sinistra a icone (Template, Testo, Foto, Forme, Livelli, AI ✨, Carica), canvas centrale dominante con pagina, pannello proprietà contestuale a destra, zoom in basso. L'area canvas deve respirare: è il palcoscenico, tutto il resto è quinte.
3. **Quick action page** (es. immaginia.com/rimuovi-sfondo): pagina singola azione — titolo, zona drag&drop enorme, risultato affiancato prima/dopo, CTA "Continua a modificare in Immaginia". Pensata per chi arriva da Google e risolve in 10 secondi.
4. **Editor mobile (PWA)**: canvas a schermo pieno, strumenti in bottom bar, pannelli a foglio (bottom sheet).

## 4. Blocco prompt in INGLESE — incollare così com'è nei tool

```
Design a modern web app UI for "Immaginia" (immaginia.com), an Italian
web-based graphic design editor: Canva's ease + Photoshop-grade photo
tools + built-in AI. Brand = IMMAGINE (image) + MAGIA (magic).
Positioning: "Everything Canva makes you pay for. Free."

Brand personality: magical yet practical, generous, warm, precise, fast.
NOT: cold corporate, childish, cluttered, or a washed-out Canva clone.

Visual direction:
- Colors: ink #1A1533 (dark surfaces/text), primary violet #7C3AED,
  warm amber accent #FFB13D, warm paper background #FAF8F5.
  Signature gradient violet #7C3AED → fuchsia #C026D3 used ONLY for
  AI/magic moments and primary CTAs. Do NOT use Canva's cyan-blue-purple
  gradient.
- Type: modern grotesque for headings (Space Grotesk / Sora style),
  Inter-like for body. Optional elegant serif detail (Fraunces style)
  for the wordmark, as an Italian editorial touch.
- Shapes: 10–14px rounded corners, soft low shadows, calm interface;
  AI actions get a small consistent "sparkle" visual signature.
- Light theme for marketing pages; editor in light + dark.

Deliver 4 screens:
1) Landing page (desktop + mobile): hero with claim, product mockup,
   "3 things free that others charge for" section (background removal,
   transparent PNG, multi-format resize), template gallery, Free vs Pro
   pricing (€9.90/mo or €79/yr), footer. CTA: "Create free — no credit card".
2) Editor (desktop): slim top bar (logo, project name, undo/redo, Export),
   left icon sidebar (Templates, Text, Photos, Shapes, Layers, AI ✨,
   Uploads), dominant central canvas, contextual right properties panel,
   zoom control bottom. The canvas is the stage; everything else recedes.
3) Quick-action page (immaginia.com/remove-background): single-purpose
   page — title, huge drag&drop zone, before/after result side by side,
   CTA "Keep editing in Immaginia". Built for Google search traffic.
4) Mobile editor (PWA): full-screen canvas, bottom toolbar, bottom-sheet
   panels.

Style keywords: warm minimalism, Italian editorial elegance, magic used
sparingly, generous whitespace, production-ready SaaS quality.
```

## 5. Scheda di valutazione (per giudicare le 3 bozze ad armi pari)

Vota ogni bozza 1–5 su ciascun criterio; vince il totale, ma i primi due criteri pesano doppio:

1. **×2 — Identità**: si distingue al primo sguardo da Canva/Adobe Express? Ha un'anima riconoscibile?
2. **×2 — Editor credibile**: la schermata editor sembra un software vero e usabile, o un poster decorativo? (gerarchia, densità, canvas dominante)
3. **Coerenza**: le 4 schermate sembrano lo stesso prodotto?
4. **Calore**: comunica generosità e calore italiano, o è il solito SaaS freddo?
5. **Magia dosata**: l'AI risalta senza trasformare tutto in una discoteca?
6. **Mobile**: la versione mobile è pensata, o è il desktop schiacciato?
7. **Realizzabilità**: si può costruire con Tailwind/CSS reale senza effetti impossibili?

**Regola pratica:** consegna a tutti e tre lo STESSO blocco inglese del §4, senza aggiunte, così il confronto è pulito. Poi si può fare un secondo round dando al vincitore i feedback.

## 6. Nota sui tre concorrenti

- **Google Stitch** (stitch.withgoogle.com): genera UI da prompt — dagli il blocco §4; lavora meglio una schermata alla volta (fai 4 generazioni).
- **Open Design / altri tool AI**: stesso blocco, stessa regola.
- **Claude**: la mia bozza è consegnata insieme a questo brief (file `immaginia-mockup-claude.html`) — landing + editor navigabili in HTML reale: ciò che vedi è già codice costruibile, non un'immagine.
