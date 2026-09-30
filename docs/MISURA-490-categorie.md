# MISURA 490 — I MODELLI SUL RIPIEGO PRENDONO LA LORO CATEGORIA (voce 261)

**30 settembre 2026** · ramo `gemello2/490-categorie-mercato` · base `706b8af0`.
La lettera 490 chiede: elenca i modelli sul ripiego, leggi il contenuto di
ognuno, assegna una delle sei categorie di Marco **solo dove il contenuto ci
appartiene chiaramente** — gli altri restano sul ripiego, non si forza.

---

## 1 · IL CONTEGGIO VERO (main `706b8af0`)

Il catalogo incorporato ha **214 template**. Con categoria di mercato: **14**
(quelli della 407). Senza: **200**. I 200 sono:

- **160 `cat-*`** del catalogo 141b: 40 famiglie di mestieri × 4 formati,
  entrate dopo la 407 — sono i veri «sul ripiego» della lettera;
- **54** generici e tematici (griglie, citazioni, hero, margherita, 5 UUID
  della 191).

⚠️ La lettera diceva «40 sul ripiego» misurando a `7b33b9a4`: da lì le 40
famiglie del catalogo 141b sono entrate in main (160 template = 40 × 4
formati), e con loro il numero vero è cresciuto. **Vale il codice che trovi.**

## 2 · LE ASSEGNAZIONI — 17 famiglie con mercato chiare (68 template)

Per ogni famiglia del catalogo 141b ho letto nome, titolo, sottotitolo e
chiamata all'azione. Assegnata la categoria **solo dove il contenuto ci
appartiene senza forzature**:

| famiglia (slug) | contenuto (dal catalogo 141b) | categoria |
|---|---|---|
| trattoria | «La cucina di una volta… Prenota il tavolo» | **ristorazione** |
| pizzeria | «Impasto lievitato ventiquatt'ore… Ordina ora» | **ristorazione** |
| hamburgeria | «Carne scelta, pane fatto in casa… Prenota il tavolo» | **ristorazione** |
| bistro | «Aperitivi che diventano cena… Segna il tavolo» | **ristorazione** |
| ristorante-pesce | «Il pescato decide il menu… Guarda il menu del giorno» | **ristorazione** |
| palestra-quotes | «Il risultato si misura… Prima lezione gratis» | **palestra** |
| yoga | «Corsi piccoli… Inizia questa settimana» | **palestra** |
| pilates | «Gruppi di sei… Prenota la prova» | **palestra** |
| barbiere | «Il taglio che ti somiglia… Prenota la poltrona» | **bellezza** |
| parrucchiere | «Un colore che regge il tempo… Prenota la consulenza» | **bellezza** |
| conferenza-tech | «Dieci relatori… Registrati» | **eventi** |
| baberse-songwriter | «Quattro autori… Biglietto in prevendita» | **eventi** |
| camerieri-eventi | «Catering delle Feste… Richiedi il menu» | **eventi** |
| libreria | «Libri che non trovi online… Passa a trovarci» | **negozi** |
| fiorista | «Abbonamento fiori… Scegli l'abbonamento» | **negozi** |
| panificio | «Lievito madre… Ordina la cesta» | **negozi** |
| vivaio | «Piante che sopravvivono a te… Vieni a scegliere» | **negozi** |

17 famiglie × 4 formati = **68 template catalogati**.

## 3 · I BUILTIN CON MERCATO EVIDENTE DAL CONTENUTO (misurato sui testi)

| id | testi nel JSON | categoria |
|---|---|---|
| `builtin-hero-modello-ristorante` | «La cucina della stagione… Prenota un tavolo» | ristorazione |
| `builtin-hero-modello-palestra` | «Allenati… Prima seduta gratuita» | palestra |
| `builtin-hero-modello-conferenza` | «La conferenza di chi costruisce… Biglietti aperti» | eventi |
| `builtin-margherita-spiegata` | «FORNO A LEGNA · DAL 1974, La Margherita» | ristorazione |
| `d1c0317e…` (Storia · Saldi -40%) | «SOLO PER OGGI, SALDI -40%, Scopri ora» | negozi |
| `efc84cc3…` (Volantino · Grande apertura) | «GRANDE APERTURA… il primo caffè lo offriamo» | negozi |
| `505b555e…` (Menù del giorno · A4) | «Menù del giorno, Antipasto della casa» | ristorazione |

## 4 · CHI RESTA SUL RIPIEGO — e perché non si forza

| modello | perché resta |
|---|---|
| dentista (×4) | la salute non è una delle sei categorie di Marco |
| fattoria (×4) | l'agricoltura non c'è; la cassetta non è ristorazione |
| corso-cucina (×4) | è una SCUOLA, non servizio food — non è chiaro, non si forza |
| associazione (×4) | il tempo libero dei soci non c'entra le sei |
| fotografo (×4) | la fotografia non c'è |
| idraulico (×4) | l'edilizia non c'è |
| agriturismo (×4) | l'alloggio non c'è |
| grafico, pensione-cani, sartoria, chiosco-spiaggia, ricerche-storiche, internet-point, ceramiche, scuola-musica, autolavaggio, centro-copie, informatica-corsi, lavanderia, horto-urbano (×4 ciascuno) | servizi e mestieri fuori dalle sei |
| hero-studio, hero-studio-creativo, hero-modello-agenzia, hero-modello-lancio-prodotto | design/agenzia/lancio: nessuna delle sei |
| dv-travel, dv-coming-soon, quote-post, citazione-onda | viaggio, coming soon, citazioni: nessuna delle sei |
| Slide · Pitch 16:9, Copertina · Podcast (UUID 191) | startup e podcast: nessuna delle sei |
| i 160 `gen-*` | generici per costruzione (voce 141): formato e palette, nessun mestiere |
| le 3 griglie A4 | quadretti/puntinata/isometrica: fondi di lavoro, nessun mestiere |

## 5 · DOVE VIVONO LE ASSENUAZIONI (misura della lettera)

Le 14 originali della 407 e le nuove stanno **nello stesso posto**:
`MERCATO_DEI_BUILTIN` in `src/features/editor/data/builtin-templates.ts`
(una `Record<string, string>` letta dal `.map` finale che scrive
`categoriaMercato` su ogni template). Il join col catalogo (`mercatoDi` in
`griglia-mercato.ts`) copre solo i modelli della griglia: i builtin leggono la
mappa. Zero database, zero colonne — com'era per la 407.

## 6 · I NUMERI FINALI

| categoria | template |
|---|---|
| ristorazione | 26 |
| negozi | 25 |
| eventi | 16 |
| palestra | 13 |
| bellezza | 8 |
| immobiliare | 1 |
| **con categoria** | **89** |
| **sul ripiego (legittimo)** | **125** |

Le 14 della 407 restano tutte; le aggiunte sono 75 (17 famiglie × 4 = 68,
più 3 hero-modello, la margherita e i due UUID negozio).
