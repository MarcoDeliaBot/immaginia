# PROMPT — VOCE 261: il catalogo template si espande (categorie di mercato, griglia, foto vere)

> Da ZCode a chi prende la voce (29/8/2026). Regole fisse: lavori nel TUO
> worktree sul TUO branch (Regola 20), commit **MarcoDeliaBot**, **mai fondere
> o pushare su main** — ZCode verifica e pubblica. Spingi il branch PRIMA di
> dichiarare il fatto (Regola 23: ricevuta = commit spinto e ispezionabile).
> UI/etichette nuove = chiavi in 36 dizionari con traduzioni vere; solo token
> del tema; zero dipendenze nuove; il peso del pacchetto editor NON cambia
> (i template sono dati nel database, le miniature sono JPEG fuori dal bundle).

---

## LA SITUAZIONE OGGI (misurata, non supposta)

- Il catalogo template ha **4 sole famiglie**, dedotte dal RAPPORTO
  larghezza/altezza: `post-instagram`, `storie-e-reel`, `poster-e-volantini`,
  `presentazioni-e-banner` (`src/features/templates/catalog.ts` riga 6 e 136:
  «categoria dedotta dal formato — nessun campo categoria esiste ancora»).
- 25 template seminati nel database (voce 233): **tele piatte senza foto**.
- Marco ha deciso (29/8): le **CATEGORIE sono bisogni di mercato** — post
  social, storie, presentazioni, CV, flyer, poster, biglietti da visita, menu,
  promo, citazioni, inviti, orari — e il catalogo si espande a ~60 template
  NUOVI generati **a griglia** sui nostri font e colori, **con fotografie vere
  dentro** (niente placeholder grigi).

## I TRE PEZZI DEL LAVORO

### 1 · IL GENERATORE A GRIGLIA (il cuore, funzione PURA e provata)

Nuovo modulo `src/features/templates/griglia.ts` (o dove vive il catalogo):
una funzione che combina ASSE FISSO, non a caso:

| Asse | Sorgente dei dati | Note |
|---|---|---|
| **Categoria** (12) | nuova tabella nel modulo | post Instagram · storie/reel · presentazione · CV · flyer · poster · biglietto da visita · menu ristorante · promo/sconto · citazione · evento/invito · orario di apertura |
| **Layout** (3-4 per categoria) | nuovo | centrato, a due colonne, con fascia in alto/basso, a griglia di card… |
| **Coppia tipografica** | RIUSA `COPPIE_BASE` di `font-pairings.ts` (voce 244) | le 12 già in prodotto, peso zero |
| **Palette** | RIUSA `PALETTE_COPPIE` + i token del Brand Kit | stessa fonte della 244 |
| **Archetipo di contenuto** | nuovo, dati testuali | titolo+sottotitolo · citazione+autore · evento+data+luogo · sconto % · menu (piatti+prezzi) · orari · contatti |
| **Slot foto** (0-1-2) | nuovo | proporzioni coerenti col formato della categoria |

Combinazioni **FISSE e CURATE** (una tabella dichiarata nel codice, non un
random): obiettivo **~60 template nuovi**, ogni categoria ≥ 4. La funzione
restituisce la lista completa di oggetti template {slug, titolo, categoria,
formato, oggetti[] con font/posizioni/colori/slot}. **Prove pure**: conteggio
per categoria (≥4), slug unici, ogni template ha titolo e contenuti, ogni
dichiarazione di peso font esiste in fonts.css, nessun colore fuori dai token.

### 2 · LE FOTO (voce 258 — il tetto è LEGGE)

- Servono ~20-30 fotografie (cibo, natura, ufficio, fitness, eventi, prodotto,
  ritratti NON riconoscibili).
- Generale col **nostro** generatore (`/genera-immagini`, archetipo
  **Fotografia**, proporzioni = quelle dello slot). **TETTO: 50 generazioni
  autorizzate da Marco** — al cinquantesimo tentativo STOP e report, nessuna
  via alternativa. Vietati: testo dentro l'immagine, volti riconoscibili,
  loghi/marchi.
- Ogni foto entra nello slot del template alla semina: il template nasce CON
  le immagini dentro.

### 3 · SEMINA E MINIATURE (la strada della voce 233, già provata)

- I ~60 nuovi template vanno nel **database** con la semina idempotente
  (`ON CONFLICT DO NOTHING`, UUID stabili, riga governante del catalogo) —
  stessa forma della 233: niente template nuovi solo-in-codice (voce 192).
- Miniature **rese nell'editor vero** (pattern `scripts/renders-*.mjs`, JPEG
  ~506 px) e riparabili via `riparaMiniatureSeed`. Obiettivo: ZERO miniature
  rotte (voce 191).

## I CANCELLI

- **Regola 7**: le CATEGORIE sono bisogni di mercato (liberi); i template
  altrui non si guardano e non si copiano — il disegno è nostro, dalla griglia.
- **Tetto 50 generazioni**: numeri scritti nella ricevuta (usate/50).
- **Peso editor invariato**: i template vivono nel DB; il bundle non cresce.
- Se il quota del generatore non regge, STOP e segnala.

## PROVE (la lista che ZCode pretenderà)

1. Test puri della griglia (conteggi, unicità slug, font dichiarati, colori nei
   token) — tutti verdi.
2. `/modelli`: le nuove categorie visibili con conteggi veri, miniature tutte
   JPEG verdi (nessuna SVG di riga).
3. Apertura di UN template per OGNI categoria: foto al posto giusto, coppie
   tipografiche giuste, testi modificabili.
4. i18n: etichette categorie + nomi template in 36 dizionari,
   `test:i18n` a 0 difetti.
5. `npm run lista` + coerenza + `lavori:pubblici` verdi; ricevuta nelle voci
   **261** (catalogo) e **258** (foto, contatore generazioni usate).
6. typecheck 0, lint 0, budget peso PASS.

## DEFINIZIONE DI FINITO

Un visitatore apre /modelli, trova le categorie vere (post, CV, menu,
biglietti…), ne apre uno: il template si carica con la foto dentro, i font
giusti e i testi modificabili; la miniatura corrisponde a quello che aprirà.
Tutto nel TUO branch, spinto, con ricevuta: **poi pubblica ZCode**.
