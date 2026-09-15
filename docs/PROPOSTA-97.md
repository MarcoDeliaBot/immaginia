# PROPOSTA — VOCE 97: «I POSTER CHE DICONO QUALCOSA»
*Tranche 0 (incarico 11, 15/9): misura e proposta. Zero codice di prodotto.*

---

## 0. La premessa della lettera, corretta dalla misura

La lettera chiama la voce «un titolo senza descrizione». **Non è esatto**: la voce
ha una descrizione, ed è di Marco (`ROADMAP.md:1083`, idea del 29/7):

> Le sue idee creative (**la foca con la pelliccia**, **il post del cieco**)
> diventano **modelli veri** dentro Immaginia, in una **collezione
> riconoscibile**; e ogni **articolo del blog** finisce con il **modello
> scaricabile** di cui parla. Si intreccia con la voce 33 e con la issue #6:
> i modelli incorporati erano dieci e fermi al 17 luglio — un modo di far
> nascere quelli che la pagina di confronto promette.

Quindi il significato non è del tutto aperto: è una **collezione di modelli con
un messaggio**, nata da due concept specifici di Marco, con un ponte dal blog.
Quello che resta da scegliere è l'ORDINE e la LARGHEZZA del lavoro.

---

## 1. Le tre letture possibili (per scegliere in dieci secondi)

**A — «Una collezione editoriale di poster con una tesi».**
Poster il cui contenuto è un messaggio (una causa, un manifesto, una frase che
sparisce addosso), riconoscibili come serie — non altri layout vuoti. Le idee
di Marco sono i primi due numeri della collezione.

**B — «I due concept di Marco diventano modelli», e basta.**
Solo la foca con la pelliccia e il post del cieco, come due modelli finiti.
Lavoro di content design puntuale, senza l'ambizione della serie.

**C — «Il ponte blog → modello scaricabile».**
Ogni articolo del blog termina con il modello scaricabile di cui parla: il blog
diventa la vetrina dei modelli.

---

## 2. Cosa esiste già, per ogni lettura (a `file:riga`, su main `f76ee005`)

### Copre la A in parte
- **Il catalogo modelli c'è ed è il posto naturale**: `builtin-templates.ts:96`
  — 23 modelli (`builtin-*`), ciascuno `{id, name, json (fabric), width,
  height, isPro, thumbnailUrl}`, consumato dal pannello Template
  (`template-sidebar.tsx:302`, con ripiego onesto per miniature mancanti:
  `:372-384`).
- **Un poster con un messaggio esiste già, uno solo**: `builtin-quote-post`
  (`builtin-templates.ts:174`, testo «Creativity is intelligence having fun» —
  Einstein). È il precedente della collezione: dimostra che un poster-tesi è
  un template come gli altri.
- **Il generatore con cancello di resa**: `generatore-layout.ts` (`generaLayout`
  :193, `verificaLayout`:124 — contrasto ≥ 4,5 sul fondo effettivo,
  sovrapposizioni, bordi) e le `PALETTE_VERIFICATE`:70. Un poster che «dice»
  una frase deve potersi leggere: il cancello è già lo strumento.
- **La tipografia**: `font-pairings.ts` (coppie titolo/testo, catalogo governato
  dall'Admin, voce 264).
- **Non esiste**: nessun marchio di «collezione» nel catalogo (le categorie
  derivano solo dalle misure, `categorySlugOf`, `builtin-templates.ts:40`) e
  nessun contenuto editoriale scritto da Marco.

### Copre la B in parte
- **Il formato modelli è pronto**: fabric JSON `version 5.3.0` (i tre hero
  statici, `templates/hero-*.json`) e lo schema dei poster (
  `builtin-quote-post`).
- **Le PALETTE e i font verificati** (sopra) permettono di costruire i due
  poster senza toccare nulla di nuovo.
- **Non esiste**: il TESTO dei due poster. La foca con la pelliccia e il post
  del cieco sono di Marco: la tesi, il copy, il tono non sono mai stati
  scritti nel repo. Questo è il vero vuoto della lettura B — ed è una
  decisione creativa di Marco, non codice.

### Copre la C in parte
- **Il blog esiste**: `src/app/(marketing)/blog/` con articoli per slug
  (`[slug]/page.tsx`) e un sistema di blocchi (`blog-blocks.tsx`) — il posto
  naturale per un blocco «modello scaricabile».
- **Il download di un file dal browser esiste**: `downloadFile` (
  `features/editor/utils`, usato dal dialogo stile-remix e da Brand Kit).
- **Non esiste**: il blocco blog→catalogo (presa l'id di un modello, offre il
  file o apre l'editor) e il campo «modello collegato» negli articoli.

---

## 3. La lettura più probabile e più utile

**A, con B come primo contenuto.** Il motivo, in tre righe del registro stesso:
la voce dice «collezione riconoscibile» (A) e usa i due concept come SEME
(B), non come tutto; e si giustifica strategicamente con la issue #6 — la
pagina di confronto promette modelli, il catalogo va nutrito con modelli che
hanno una voce, non con altri layout.

C (il ponte blog) è reale ma è il SECONDO pezzo: prima devono esistere i
poster della collezione, poi il blocco che li collega agli articoli.

**Ciò che resta ambiguo anche dopo la misura (e va detto): il CONTENUTO dei due
poster.** «La foca con la pelliccia» e «il post del cieco» sono i concept, non
il copy. La tesi, la frase, il tono (ironico? doloroso? dato alla mano?) sono
creatività di Marco. La proposta qui sotto porta una BOZZA di copy per far
vedere la forma — la parola finale è sua.

---

## 4. Il primo pezzo costruibile in una sessione

**I primi due poster della collezione, col marchio di collezione.**

1. **La foca con la pelliccia** — poster 1240×1748 (A4 verticale), palette
   `scuro-e-bianco` o `panna-e-rosso` del generatore, copy bozza da approvare:
   titolo «La pelliccia ha un prezzo. Lo paga la foca.» + una riga di dato +
   CTA «Non comprarla.». Costruito con `generaLayout`
   (pattern tre-righe o hero-testo) e passato dal `verificaLayout`.
2. **Il post del cieco** — poster 1080×1080, palette `carta-e-inchiostro`,
   copy bozza: titolo «L'ho letta con le dita.» + sottotitolo sul
   testo/contrasto/alt, CTA «Progetta leggibile.». Stesso percorso, stesso
   cancello.
3. **Il marchio di collezione**: un campo `collezione: "dicono-qualcosa"` nelle
   voci del catalogo + il badge nel pannello Template — un'estensione piccola,
   come fu per `isPro`.

Controprova della sessione: ogni poster passa `verificaLayout` (già esistente),
il catalogo li elenca con la collezione, le miniature esistono.

**Cosa serve da Marco**: l'OK (o la riscrittura) dei due copy, e il nome della
collezione («Poster che dicono qualcosa» va bene così?).

**Cosa NON è in questa sessione**: gli altri numeri della collezione, il ponte
blog (C), l'import di temi esterni come modelli.

---

*Documento di tranche 0 — nessuna riga di prodotto toccata.*
