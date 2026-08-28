# PROMPT MASTER — Immaginia / Empty State delle cornici immagine

## Ruolo
Agisci come **Senior Product Designer + Senior Front-end Engineer specializzato in editor visuali tipo Canva**, con particolare attenzione a UI minimaliste, accessibilità, drag & drop, feedback visivi, micro-interazioni e fedeltà pixel-level a una reference grafica.

## Obiettivo
Parti **dalla schermata allegata di Immaginia come source of truth**. Non devi reinventare l’applicazione: devi rifinire e implementare in modo professionale **lo stato vuoto delle cornici immagine**, preservando struttura, branding, sidebar, pannello forme, artboard, proporzioni e gerarchia generale già presenti.

Il risultato deve comunicare in meno di un secondo che ogni area tratteggiata è una **cornice pronta a ricevere una fotografia**, con tre azioni intuitive e coerenti:
1. trascinare una foto dentro la cornice;
2. cliccare la cornice per aprire il selettore file;
3. con la cornice selezionata, cliccare una foto nella sidebar per inserirla automaticamente.

L’interfaccia deve essere più raffinata della reference, ma **non più rumorosa**. Il feeling desiderato è: leggero, elegante, rassicurante, creativo, moderno, “editor premium”, con un azzurro chiarissimo come codice visivo dell’area immagine.

---

# 1. Vincoli assoluti

- Mantieni l’impostazione generale della schermata allegata.
- Non cambiare logo, navigazione, disposizione del pannello laterale, proporzioni dell’artboard o logica delle forme.
- Non introdurre gradienti saturi, glassmorphism marcato, neon, ombre pesanti, illustrazioni 3D o elementi cartoon.
- Non usare placeholder fotografici realistici nello stato vuoto: l’utente deve capire che deve ancora inserire una propria immagine.
- Non utilizzare un’icona generica da libreria senza personalizzazione: l’illustrazione “foto + plus” deve sembrare parte del linguaggio visivo di Immaginia.
- Non sovraccaricare le cornici piccole con troppo testo.
- Evita il blu corporate aggressivo: usa azzurri polverosi, freddi e molto chiari.
- Mantieni un contrasto sufficiente per testi e focus keyboard.
- Il layout deve funzionare anche quando una cornice cambia forma: rettangolo, verticale, cerchio, cuore, stella, esagono, arco, pillola.

---

# 2. Struttura di riferimento della schermata

Reference visuale: 1448 × 1086 px, rapporto 4:3.

Usa queste proporzioni come guida, non come vincolo rigido assoluto:

- toolbar verticale sinistra: ~68 px;
- pannello strumenti/formati: ~380 px;
- area workspace a destra: tutto lo spazio restante;
- pagina/artboard bianca centrata con ampio margine esterno;
- composizione della pagina: una grande cornice verticale a sinistra + due cornici più piccole impilate a destra;
- gutter tra cornici: circa 14–18 px;
- raggio visivo delle cornici: circa 20–24 px nella reference desktop;
- bordo tratteggiato interno, non troppo scuro, chiaramente leggibile ma non dominante.

Non spostare arbitrariamente le cornici. L’obiettivo è rifinire il linguaggio visivo, non riprogettare la pagina.

---

# 3. Aspetto delle aree immagine vuote

## Fondo
Ogni cornice vuota deve avere un fondo azzurrino quasi bianco.

Base consigliata:
- `#F6FAFF` nella parte più chiara;
- `#EEF5FF` nella parte leggermente più fredda;
- eventuale sfumatura verticale/radiale impercettibile, massimo 4–6% di differenza luminosa.

Esempio CSS:

```css
background:
  radial-gradient(circle at 50% 38%, rgba(255,255,255,.72) 0%, rgba(255,255,255,0) 46%),
  linear-gradient(180deg, #F7FBFF 0%, #EEF5FF 100%);
```

La sfumatura deve essere percepita più come “aria/luminosità” che come un vero gradiente. Se guardandola si pensa subito “c’è un gradient”, è troppo forte.

## Bordo
Usa un bordo tratteggiato morbido:
- spessore: 1.5 px desktop;
- colore default: `#8CB8F5` / `#91BCF7`;
- dash: 7–8 px;
- gap: 5–6 px;
- raggio: 22 px circa.

Il bordo deve risultare più leggibile del background ma più leggero dell’icona centrale.

## Profondità
Evita una shadow classica. Se serve separazione dal foglio bianco usa soltanto una micro-ombra interna o un alone:

```css
box-shadow:
  inset 0 0 0 1px rgba(255,255,255,.45),
  0 1px 2px rgba(53, 92, 150, .03);
```

---

# 4. Illustrazione centrale “foto + plus”

Crea un piccolo pittogramma proprietario composto da:

1. **due card-foto sovrapposte**;
2. icona paesaggio minimale dentro la card frontale;
3. piccolo pulsante circolare con simbolo `+` sovrapposto in basso a destra;
4. 2–4 micro-sparkle molto discreti attorno al gruppo.

## Card posteriore
- ruotata circa `-6deg`;
- leggermente più chiara e più trasparente;
- stroke azzurro tenue;
- blur/shadow quasi impercettibile;
- non deve sembrare un foglio separato realistico: è un semplice segno grafico.

## Card frontale
- rotazione circa `+1deg` o perfettamente dritta;
- raggio 12–14 px;
- fill bianco con opacità 72–90%;
- stroke `#7EA9EF`;
- spessore 1.5–2 px;
- piccola ombra blu/grigia diffusa.

## Icona paesaggio interna
Usa geometrie morbide:
- sole/circolo piccolo in alto;
- due montagne/poligoni smussati;
- gradiente azzurro-lilla molto tenue, non saturo;
- nessun dettaglio fine.

## Pulsante `+`
- diametro desktop grande cornice: ~56–60 px;
- diametro nelle cornici piccole: ~48–52 px;
- fondo `#F7FBFF` / bianco azzurrato;
- stroke `#B7D2FA`;
- simbolo `+` colore `#3269BE` / `#3972CB`;
- shadow morbida, diffusa, con blur 14–18 px e opacità bassa;
- il `+` deve essere otticamente centrato, con estremità arrotondate.

Non usare un bottone viola: il viola è già il colore di selezione/brand e deve restare separato dalla funzione “aggiungi immagine”.

## Sparkle
- 2–4 elementi totali;
- colore `#A9C9FA` / `#B9D4FC`;
- opacità 55–80%;
- dimensioni variabili 6–18 px;
- distribuzione asimmetrica, mai perfettamente speculare.

Devono aggiungere un accento “creativo” senza diventare decorazione dominante.

---

# 5. Gerarchia per cornice grande

Nella cornice principale usa una gerarchia a tre livelli:

### Livello 1 — illustrazione
Centrata orizzontalmente, posizionata leggermente sopra il centro ottico della cornice.

### Livello 2 — CTA primaria
Testo:

**“Trascina la tua foto qui”**

Stile:
- font: Inter / system sans-serif;
- peso: 650–700;
- dimensione: 20–22 px alla scala della reference;
- colore: `#173A78` o equivalente navy-blu profondo;
- line-height: 1.2–1.28;
- niente uppercase.

### Livello 3 — CTA secondaria
Testo:

“o clicca per inserire\nun’immagine”

Stile:
- 16–18 px;
- peso 450–500;
- colore `#68759B`;
- line-height 1.35–1.45;
- 8–12 px sotto la CTA primaria.

Non aggiungere un pulsante rettangolare: tutta la cornice è già una dropzone cliccabile.

---

# 6. Gerarchia per cornici piccole

Le cornici più piccole devono essere più sintetiche.

Usa:
- la stessa illustrazione, scalata all’80–85%;
- niente headline “Trascina…”;
- solo testo:

**“Clicca per inserire\nun’immagine”**

Stile:
- 16–18 px;
- peso 500–550;
- colore `#657399`;
- line-height 1.35;
- allineamento centrato.

Se la cornice diventa molto piccola, usa solo il pittogramma `foto + plus` e nascondi il testo sotto una soglia responsiva.

---

# 7. Posizionamento ottico

Non centrare tutto matematicamente in modo cieco.

Per una cornice verticale molto alta:
- centro del gruppo illustrazione + testo circa al 47–49% dell’altezza;
- l’illustrazione è leggermente sopra il centro del gruppo;
- il testo deve sembrare “appoggiato” sotto l’icona, non disperso.

Per cornici piccole quasi quadrate:
- gruppo complessivo centrato circa al 50%;
- distanza icona-testo più compatta.

Usa `clamp()` o logica basata sulla dimensione della cornice per scalare automaticamente pittogramma e typography.

---

# 8. Interazioni e stati

## Default
- fondo azzurrino chiaro;
- bordo dashed tenue;
- pittogramma al 100%;
- cursor pointer sull’intera area.

## Hover mouse
Durata 140–180 ms, easing `cubic-bezier(.2,.7,.2,1)`.

Effetti:
- background leggermente più freddo: +2–3% saturazione;
- bordo più presente: `#6FA4F2`;
- illustrazione `transform: translateY(-2px) scale(1.015)`;
- plus con shadow appena più visibile;
- nessuna animazione rimbalzante.

## Active / mouse down
- scale generale icona 0.985;
- durata 70–100 ms;
- niente effetto “button press” pesante sull’intera cornice.

## Drag enter / drag over
È lo stato più evidente.

- bordo passa a 2 px, preferibilmente dashed corto o solid;
- colore `#5F91F0`;
- background `#EAF3FF`;
- leggero inner glow azzurro;
- icona +4–6%;
- CTA primaria può diventare: **“Rilascia la foto qui”**;
- CTA secondaria si nasconde temporaneamente;
- durata 120–160 ms.

Non cambiare il layout mentre l’utente trascina: varia solo stile/copy.

## Drop success
Al rilascio:
- carica l’immagine;
- sostituisci immediatamente lo stato vuoto con preview;
- transizione fade 140–180 ms;
- non lasciare l’icona sopra la foto.

## Upload/loading
Se l’immagine richiede tempo:
- mostra la preview locale se disponibile;
- in alternativa usa skeleton/fill neutro;
- piccolo progress indicator discreto al centro;
- non mostrare spinner enorme.

## Error
- mantieni la cornice;
- bordo `#D96A74` tenue;
- messaggio conciso: “Immagine non caricata. Riprova.”;
- non usare rosso acceso su tutta la superficie.

## Keyboard focus
- `tabindex=0`;
- `Enter` e `Space` aprono il file picker;
- focus ring esterno 2–3 px, colore brand viola `#6E55D8` con offset bianco 2 px;
- focus sempre visibile, non rimuoverlo.

## Disabled
- opacità 55–60%;
- niente hover;
- `cursor: not-allowed` solo se veramente necessario.

---

# 9. Comportamento quando la cornice viene riempita

Una volta inserita una foto:

- `object-fit: cover` come comportamento predefinito;
- clipping esatto alla geometria della cornice;
- nessun bordo dashed;
- niente illustrazione o microcopy;
- se la cornice è selezionata, usa il normale outline di selezione dell’editor, distinto dallo stato dropzone;
- se il prodotto supporta crop/position, doppio click apre modifica ritaglio oppure attiva la modalità crop prevista dall’app;
- su hover, mostra eventuali controlli dell’editor solo se già coerenti con il resto di Immaginia.

Non alterare automaticamente il rapporto della foto.

---

# 10. Sidebar e cornice selezionata

Nella sidebar “FORME”:
- mantieni le miniature chiare;
- la forma selezionata usa outline viola 1.5–2 px;
- check badge viola in alto a destra, piccolo e nitido;
- la mini-icona foto dentro la forma deve usare lo stesso linguaggio grafico della dropzone ma semplificato;
- non inserire il grande pittogramma con plus dentro le miniature: sarebbe troppo rumoroso.

Quando una cornice sul foglio è selezionata e l’utente clicca una foto dalla sidebar Immagini, la foto deve essere inserita nella cornice selezionata.

Mantieni il suggerimento vicino alla parte alta del pannello:

“Seleziona una cornice sul foglio per riempirla”

Sotto, microcopy:

“Suggerimento: con una cornice selezionata, anche un clic su una foto della sidebar Immagini la inserisce nella sagoma.”

Correggi eventuali refusi della reference e mantieni una lunghezza leggibile.

---

# 11. Palette consigliata

```text
Brand purple:          #6546C7
Brand purple hover:    #5B3DBA
Text strong:           #173A78
Text neutral:          #667399
Text muted:            #7C86A6
Dropzone bg top:       #F7FBFF
Dropzone bg bottom:    #EEF5FF
Dropzone border:       #8CB8F5
Dropzone hover border: #6FA4F2
Dropzone drag border:  #5F91F0
Icon stroke:           #7DA8EE
Icon pale fill:        #DCEAFE
Plus blue:             #3972CB
Sparkle:               #A9C9FA
Focus ring:            #6E55D8
Error:                 #D96A74
Page border:           #E9E9F1
Workspace tint:        #F8F4FC
```

Usa questi valori come baseline e armonizzali con i token reali già presenti nel progetto. Se il progetto ha già design token simili, preferisci riutilizzarli invece di duplicarli.

---

# 12. Typography

Preferenza:

```css
font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
```

Regole:
- niente font decorativi nella UI;
- headline della dropzone semibold/bold ma non extra-bold;
- testi secondari regolari;
- tracking normale o leggermente negativo sulle headline grandi (`-0.01em`);
- contrasto testo >= WCAG AA per elementi necessari alla comprensione.

---

# 13. Responsività interna della dropzone

Implementa almeno tre density mode basati sulle dimensioni della cornice, non sul viewport globale.

### `large`
Quando larghezza >= 320 px e altezza >= 300 px:
- illustrazione completa;
- headline + sottotitolo;
- sparkle completi.

### `medium`
Quando larghezza 180–319 px o altezza 160–299 px:
- illustrazione ridotta;
- una sola microcopy “Clicca per inserire un’immagine”;
- 1–2 sparkle.

### `compact`
Quando larghezza < 180 px o altezza < 160 px:
- solo icona foto + plus;
- no testo;
- sparkle facoltativi o nascosti.

Se possibile usa CSS Container Queries.

---

# 14. Accessibilità

Ogni dropzone deve avere:
- `role="button"` se semanticamente necessario;
- `aria-label="Inserisci un’immagine in questa cornice"`;
- focus keyboard;
- `Enter` e `Space` equivalenti al click;
- stato drag non basato soltanto sul colore: cambia anche bordo/copy;
- errori annunciabili con `aria-live="polite"`;
- input file associato e nascosto in modo accessibile, non `display:none` se il framework/accessibility layer richiede focus programmatico.

Supporta immagini comuni: JPG/JPEG, PNG, WEBP, HEIC se il backend/client lo consente.

---

# 15. Indicazioni implementative

Prima di scrivere codice:
1. ispeziona il progetto esistente;
2. identifica il componente che rende le cornici/frames;
3. individua i design token e le utility già usate;
4. evita di cambiare stack o introdurre dipendenze solo per questa UI;
5. riusa il sistema drag&drop esistente se presente.

Se il progetto è React/Next:
- crea un componente riusabile tipo `ImageFrameEmptyState`;
- passagli almeno `sizeMode`, `isDragging`, `isFocused`, `disabled`, `onPickFile`;
- separa illustrazione SVG e copy;
- non duplicare markup per cornice grande e piccola: usa varianti.

Struttura indicativa:

```tsx
<ImageFrameEmptyState
  variant={sizeMode}
  isDragging={isDragging}
  onClick={openFilePicker}
  onDrop={handleDrop}
  ariaLabel="Inserisci un’immagine in questa cornice"
/>
```

L’illustrazione deve preferibilmente essere SVG inline o componente SVG, per mantenere nitidezza a qualsiasi scala.

---

# 16. Dettagli SVG dell’illustrazione

Costruisci l’asset su viewBox `0 0 160 140` circa.

Layer consigliati:
1. sparkle posteriori;
2. card posteriore;
3. shadow card frontale;
4. card frontale;
5. paesaggio;
6. plus button;
7. plus glyph;
8. eventuale sparkle foreground.

Linee:
- `stroke-linecap="round"`;
- `stroke-linejoin="round"`;
- stroke 1.5–2.25 relativo alla viewBox;
- non usare stroke nero.

Shadow SVG:
- `feDropShadow` con dy 4–6, stdDeviation 5–7, flood-opacity 0.10–0.16;
- niente blur eccessivo.

---

# 17. Micro-interazioni

Mantieni tutte le animazioni sotto 220 ms.

Easing preferito:

```css
--ease-ui: cubic-bezier(.2,.7,.2,1);
```

Animazioni permesse:
- icona su hover: translateY -2 px;
- plus: scale 1.02;
- drag-over: scale illustrazione 1.04;
- fade del testo in drag-over;
- crossfade empty-state → immagine.

Animazioni da evitare:
- bounce;
- pulse continuo;
- sparkle animati senza interazione;
- rotazioni ampie;
- confetti.

Rispetta `prefers-reduced-motion: reduce`.

---

# 18. Qualità visiva attesa

Il risultato deve sembrare un prodotto già pronto per produzione, non una demo.

Controlla in particolare:
- allineamenti ottici;
- uniformità dei raggi;
- spessore del dashed border;
- distanza tra icona e copy;
- peso del testo;
- saturazione dell’azzurro;
- coerenza del plus tra cornici grandi/piccole;
- assenza di rumore decorativo;
- leggibilità sulle cornici più piccole.

Il fondo azzurrino deve far capire “qui va una foto” anche prima di leggere il testo.

---

# 19. Acceptance criteria

Il lavoro è considerato corretto solo se:

- [ ] la schermata rimane riconoscibilmente Immaginia;
- [ ] il layout generale non viene stravolto;
- [ ] le cornici vuote usano un azzurro molto chiaro;
- [ ] il placeholder “foto + plus” è coerente e proprietario;
- [ ] la cornice grande comunica drag + click;
- [ ] le cornici piccole usano una microcopy più sintetica;
- [ ] hover, drag-over, focus, loading, success, error e disabled sono definiti;
- [ ] la dropzone è accessibile da tastiera;
- [ ] il componente scala bene su forme/dimensioni diverse;
- [ ] l’illustrazione è SVG e resta nitida;
- [ ] le immagini inserite usano cover + clipping della forma;
- [ ] non sono state introdotte dipendenze superflue;
- [ ] il risultato è minimalista, premium e più rifinito della reference.

---

# 20. Output che devi produrre

Consegna:

1. implementazione del componente empty-state;
2. asset SVG dell’illustrazione `foto + plus`;
3. stili/tokens necessari;
4. stati interattivi completi;
5. eventuali test del componente;
6. nota sintetica dei file modificati;
7. screenshot finale del risultato a 1448×1086 o equivalente 4:3;
8. nessuna modifica non richiesta al resto dell’interfaccia.

Prima di concludere confronta il risultato fianco a fianco con la reference e correggi qualsiasi elemento che risulti troppo scuro, saturo, grande, pesante o decorativo.
