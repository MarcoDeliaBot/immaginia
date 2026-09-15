# ARRESTO 73 — Le pagine modello prendono il prefisso di lingua: i numeri

**Data:** 14 settembre 2026 · **Ramo:** `claude/modelli-prefisso-lingua` (base `12c48a1b` = origin/main)
**Esito:** **ARRESTO alla condizione scritta nella lettera** — «se le pagine
modello sono più di quante il generatore regge in un build ragionevole, dirlo
col numero e fermarsi.»

## I numeri misurati (PASSO 0)

### Come sono generate oggi

Tre strati, tutti sotto `/modelli` senza prefisso di lingua:

| Strato | Rotta | Generazione | Quante |
|---|---|---|---|
| Indice | `/modelli` | statica, revalidate 300 | **1** |
| Categorie | `/modelli/[slug]` | `generateStaticParams` da `CATEGORIES`, revalidate 300 | **4** (post-instagram, storie-e-reel, poster-e-volantini, presentazioni-e-banner) |
| Template | `/modelli/[slug]/[template]` | **dinamiche dal catalogo**: `generateStaticParams` a build = solo i 28 builtin; il resto via ISR dal deposito | **28** a build, **il catalogo cresce ogni giorno** (voce 33), query con tetto 500 |

### Quante URL cambierebbero

Misurato SUL VIVO (sitemap.xml reale di questa macchina, senza banco: la
query del catalogo è caduta nel suo catch e ha restituito i soli builtin):

- URL totali in sitemap oggi: **310**
- URL del modello-albero: **33** (1 + 4 + 28)
- In produzione col banco: **~82** (il cricchetto del 7/8 dentro `sitemap.ts`
  contava «settantasette indirizzi», e la voce 33 li fa crescere ogni giorno;
  la query ha tetto 500)

**Con il prefisso ×36 lingue:**

| | Oggi (misurato) | In produzione | A catalogo pieno (tetto 500) |
|---|---|---|---|
| URL modello | **1.188** | **~2.952** | **18.000+** |
| URL sitemap totali | 310 × 36 = **11.160** | ~2.952 + resto | oltre i limiti del formato |

La sitemap di oggi è **991 KB per 310 URL** senza hreflang. Con prefisso E
hreflang coerenti (36 `xhtml:link` alternates per URL, come chiede la
lettera), l'XML passa le decine di megabyte e supera i limiti del formato
(50.000 URL / 50 MB per file): serve **sitemap-index a fette**, che oggi non
esiste.

### Il build

`generateStaticParams` per `[template]` produce oggi 28 pagine; ×36 lingue
sono **1.008 pagine statiche in build** solo per i builtin, più 144 di
categorie e 36 indici — e ogni ISR miss d'ora in poi genera una pagina PER
LOCALE. Il catalogo è vivo: ogni modello nuovo aggiunge 36 URL per sempre.

## Perché si fermia qui (le due ragioni, non una)

1. **Il numero**: ×36 su un albero dinamico e crescente non è «piccolo
   lavoro», è la migrazione di indicizzazione che la lettera stessa
   prevedeva — con sitemap-index da costruire e un build che moltiplica.
2. **I testi non esistono**: le pagine modello parlano italiano
   (`categorie.ts`: meta, FAQ — «Posso usarli per la mia attività? Certo.
   Puoi usarli per uso personale e commerciale» — stessa classe di
   condizioni che ha fermato l'incarico 1 su `/prezzi`). Gli hreflang
   odierni verso 36 copie inglesi-constarono, e le bozze del generatore
   richiederebbero l'approvazione di Marco come per `/prezzi`.

## Cosa serve per ripartire (la migrazione, in ordine)

1. **Decidere il perimetro dei contenuti**: quali testi delle pagine modello
   si traducono (meta, FAQ) e con quale approvazione (come `/prezzi`).
2. **Sitemap-index a fette** (nuovo lavoro, con prove sul formato).
3. **I redirect 301**: `/modelli/…` → `/{lingua}/modelli/…` sono meccanici
   (il middleware `decisionePercorso` negozia la lingua e il percorso
   conserva i segmenti) e si provano per campione — ma il campione deve
   includere modelli DEL BANCO (che cambiano ogni giorno), non solo builtin.
4. **Il build ragionevole**: decidere se le 36 localizzazioni sono statiche
   (build ×36), ISR lazy (prima visita lenta per locale), o solo per le
   lingue con traffico — è una decisione di Marco, non un dettaglio.
