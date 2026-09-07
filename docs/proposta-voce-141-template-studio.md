# PROPOSTA VOCE 141 — Template Studio: il conteggio esatto e come si chiude il divario

*Gemello 1, 6/9/2026 — misura numerica e proposta. Zero codice costruito in questo giro (scelta dichiarata al §5). Unico contenuto del ramo `claude/311-template-studio`.*

## 1. IL CONTEGGIO ESATTO

| Che cosa | Oggi | Target voce | Divario |
|---|---|---|---|
| **Template modificabili** (il catalogo apribile: registro `BUILTIN_TEMPLATES` in `data/builtin-templates.ts`) | **28** | 200 | **−172** |
| **Layout riutilizzabili** (vedi §2) | **10** stretti / **18–38** larghi | 60 | **−50** stretti, −22/−42 larghi |

Dettaglio dei 28: 10 originari (#79, parità LidoJS, di cui 4 derivati da canva-clone Apache-2.0), 4 della voce 33, 3 hero (voce 15), 3 ristorazione (voce 227), 5 nati nel database (voce 233, con UUID di produzione), 3 griglia/hero (voce 246/261). Fonte: 28 voci con `json: asJson(...)` nel registro; i file JSON in `data/templates/` sono 48, ma 20 sono le **griglie stampabili** della voce 246 (serve da `scripts/griglia-246-specifiche.json`, fuori dal catalogo apribile).

## 2. «LAYOUT» vs «TEMPLATE» — la mia definizione, dichiarata

Il confine non è scritto da nessuna parte; la dichiaro:

- **Template** = un progetto completo e apribile (payload fabric + nome + miniatura): si modificano i contenuti, non la struttura. È ciò che conta il 200.
- **Layout** = una **struttura riutilizzabile indipendente dal contenuto**: conta quante forme diverse l'app sa comporre. Lettura STRETTA (quella del criterio: «i tipi di slide e gli stili del deck»): **7 tipi di slide** (`title, content, section, closing, two-col, quote, stats`) + **3 stili** deck (`corporate, vibrant, editorial`, ×4 palette) = **10**.
- Lettura LARGA: aggiungi **8 layout collage** (`2x1, 1x2, 2x2, 3x3, big-left, big-top, strip3, story` in `collage.ts`) e si arriva a 18; con le 20 griglie stampabili generate dalla 246 a 38. Le tre letture sono dichiarate perché il confine lo decide chi governa la voce, non il codice.

**Divario reale**: la metà «presentazioni» (deck) ha 7 strutture per 3 vestiti; la metà «catalogo» ha 28 template contro 200.

## 3. COME SI CHIUDE: solo un generatore — a mano è aritmeticamente fuori

172 template a mano, con la regola di casa («mai coordinate che nessuno ha visto rendere»: costruzione nell'editor vero + miniatura dal render vero) costano 30–60 min l'uno: **3–6 settimane**. Il precedente diretto esiste ed è recente: **`scripts/genera-griglie.mjs`** ha generato le 20 griglie della voce 246, e `scripts/renders-griglia-mercato.mjs` ha reso 60 miniature vere nell'editor (`/demo` + `loadJson` → JPEG 506px in `public/templates/`). La voce 261 ha già fissato il pattern del render: *«miniature non disegnate: ritagli del render vero»*.

### Il generatore (logica in dettaglio)

**Fonte delle variazioni — tre assi combinatori, tutti dati:**
1. **Formato** (dalla categoria, che `categorySlugOf` deriva già dalle misure): post 1080×1080, storia 1080×1920, poster A4 1240×1748, slide 1920×1080, copertina 1080×1080, volantino 1240×1754.
2. **Argomento** (il contenuto segnaposto): saldi/retail, ristorazione, eventi, immobili, bellezza, servizi-professionali — per ognuno un **quaderno di testi verosimili** (titoli, sottotitoli, prezzi, periodi, indirizzi) scritto a mano una volta: è l'unica parte che non si inventa, perché «Lorem ipsum» si vede e l'audit del PhotoBook lo direbbe subito.
3. **Vestito**: 4–5 palette coerenti col marchio + 2–3 modi di comporre la gerarchia (banda piena / cornice / bianco dominante), in lista chiusa.

**Il giro**: per ogni combinazione scelta, il generatore compone il JSON fabric con geometria **calcolata** (margini e scala derivano dal formato, mai numeri a mano — la stessa lezione dei testi dei builtin: `styles: {}` sui textbox, font bundled, foto del repo sotto `public/templates/foto/` mai host di terzi, `id` stabili), poi **il render fa da cancelllo**: batch di miniature nell'editor vero e verifica che nulla esca dal foglio. Deterministico con seed fisso e modalità `--check` sul calco di `build-n8n-workflow.mjs`: il catalogo si rigenera e il gate dice se è disallineato.

**Per i 60 layout (deck)**: aggiungere 5 tipi di slide (`image-left`, `comparison`, `timeline`, `agenda`, `kpi`) e 2 stili (`notte`, `caldo`) a `deck.ts` — **solo aggiunta** — porta le combinazioni a 12 tipi × 5 stili; con collage e griglie la lettura larga supera 60, quella stretta arriva a 17×… e comunque il conteggio largo è quello che un utente «vede» come varietà.

## 4. STIME

| Pezzo | Giorni |
|---|---|
| Generatore template (assi + quaderni + geometria + `--check`) | 2–3 |
| Rendering batch miniature + verifica catalogo (200 voci) | 1–1,5 |
| Deck: 5 tipi slide + 2 stili, con prove | 2–2,5 |
| **Chiusura completa del divario** | **5,5–7** |

## 5. LA PRIMA TRANCHE CONCRETA — proposta, NON costruita (scelta dichiarata)

**I primi 20 template = 4 argomenti (saldi, ristorazione, eventi, immobili) × 5 formati (post, storia, poster, slide, volantino)**, col generatore del §3. Ho scelto di NON costruirla in questa lettera, e lo dico perché è una scelta: il pezzo vero non è il JSON, è il **cancello di render** (miniature vere nell'editor, budget bundle che il payload dei 48 JSON esistenti già spinge, e2e del catalogo) — lo stesso impianto che la 261 ha impiegato una lettera intera a far bene. Farlo di fretta qui produrrebbe catalogo «verde ma non visto», esattamente ciò che le regole della casa vietano. Cosa resta per il giro successivo: il generatore (§3) + la tranche (questa §5) + i tipi slide del deck; dopo di quella il divario resta −152 template e −50/−22 layout fino alla corsa completa.

*Ricevuta dei conteggi: 28 voci nel registro (grep `json: asJson(`), 7 `SLIDE_TYPES`, 3 `STYLES`, 4 `PALETTES`, 8 `COLLAGE_LAYOUTS`, 48 file JSON di cui 20 griglie 246 fuori catalogo. Zero codice costruito in questo giro.*
