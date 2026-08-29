# LA CODA 2 — 10 prompt nuovi, tutti senza l'intervento di Marco

> Secondo giro, preparato da ZCode il 30/8/2026 dopo che il primo giro
> (`docs/PROMPT-GEMELLA-CODA.md`) è stato consumato: 253 ✓, 252 ✓, igiene
> registro ✓, GIF 262 ✓, palette 259/260 ✓, 219 ✓, 191 ✓ (resta il curl di
> produzione di Marco). Regole fisse per OGNI prompt: worktree tuo e branch
> tuo (Regola 20), commit **MarcoDeliaBot**, push del branch PRIMA della
> ricevuta (Regola 23), MAI fondere o pushare su main — verifica e
> pubblicazione sono di ZCode. UI nuova = 36 dizionari con traduzioni vere,
> `data-testid` su tutto, solo token del tema, zero dipendenze nuove senza
> motivo scritto, budget peso invariato. Se serve una decisione, una chiave o
> una spesa di Marco: fermati e segnala. Una voce per volta, ricevuta per
> ricevuta, in quest'ordine.

---

## 1 · VOCE 264 — Admin stili: anteprima in tempo reale + sezione collassabile
**IMPORTANTISSIMO.** Il prompt dedicato è `docs/PROMPT-GEMELLA-264-ADMIN-STILI.md`:
anteprima live (titolo e corpo resi coi veri font self-hosted, campi
strutturati, JSON come vista avanzata) + «Stili di testo» collassabile come le
altre sezioni di Admin. Finito = modifichi il font e l'anteprima segue; la
sezione si collassa come le sorelle.

## 2 · VOCE 265 — Il Blog si scrive con l'AI
**IMPORTANTISSIMO.** Il prompt dedicato è `docs/PROMPT-GEMELLA-265-BLOG-AI.md`:
argomento + titolo + tags → l'AI fa le domande (parole, lingua) → articolo SEO
piramidale (H1/H2/H3, meta, slug) con immagini generate etichettate (alt,
didascalia, tags) → BOZZA nell'editor; pubblicazione sempre umana. Nessuna
chiave nuova: il motore dell'assistente esistente.

## 3 · VOCE 263 — Nel toast di pubblicazione, il link veloce
Il toast «Pubblicato!» (`use-publish-design.ts`, chiave `social.publish.done`)
oggi porta solo l'@handle. Aggiungi l'azione **«Apri il progetto»** verso
`/d/{id}` (l'id dello snapshot torna dalla rotta di pubblicazione): un tocco e
apri quello che hai appena pubblicato, senza passare dal profilo. Da telefono e
da tastiera. Prova e2e: pubblica → il toast contiene il link all'URL esatto.
Piccola: mezza giornata.

## 4 · VOCE 144 — i tre difetti di navigazione residui (A, B, D)
I difetti C (cursore), E (correttore) e F (vista Tutti formati) sono fatti e
fusi. Restano A, B e D come descritti nella voce: leggi il capitolato nella
riga, consegna ognuno con la sua prova. Stessi cancelli del resto: token,
testid, i18n, budget.

## 5 · VOCE 188 — La libreria delle forme: da 8 a oltre 40
L'ordinata è nella voce. Espandi il catalogo forme (SVG con licenza aperta,
provenienza dichiarata come per le icone), ricerca e categorie coerenti col
pannello Elementi. Prove: conteggio reale, inserimento modificabile, nessun
aumento del peso iniziale (caricamento pigro come le icone).

## 6 · VOCE 170 — Notifiche sulle note nei progetti condivisi
Chi collabora a un progetto condiviso riceve la notifica quando qualcuno
scrive in una nota. Notifica interna (campanella esistente, voce 170), nessun
email nuovo senza decisione di Marco. Prove: due sessioni, la nota di uno
genera la notifica per l'altro.

## 7 · VOCE 169 — Una foto sotto un gruppo di cornici
Dopo la voce 61: quando un GRUPPO contiene più cornici, il riempimento foto
segue la regola della voce (una foto, più cornici — la foto si riparte). Geometria
pura provata + e2e col trascinamento vero.

## 8 · VOCE 115 — Una diapositiva-immagine torna modificabile
La diapositiva importata come immagine deve tornare un oggetto modificabile
(testo e forme). Leggi il confine nella riga, consegna con la prova che
riproduce il caso.

## 9 · VOCE 60 — VTracer: benchmark sui loghi veri
Il motore candidato per il salto qualità della vettorializzazione è VTracer
(MIT — annotato in voce il 29/8). Costruisci il banco: 10 loghi veri a
densità diverse, imagetracerjs contro VTracer (WASM nel browser), metriche di
fedeltà e peso SVG. Consegna il documento dei numeri e la raccomandazione —
lo SCAMBIO del motore lo decide Marco con i numeri in mano.

## 10 · VOCE 258 — Le foto dei template col nostro generatore
(Se non presa da un altro agente.) Tetto autorizzato: 50 generazioni. Genera
le ~20 foto (Fotografia, proporzioni dello slot, niente testo/volti/loghi),
agganciale ai template piatti della 233, rigenera le miniature con
`riparaMiniatureSeed`. Al cinquantesimo tentativo STOP e report.

---

## FUORI CODA (non sono prompt: sono decisioni o gesti di Marco)
- 250 Livelli Magici: aspetta il **tetto di spesa GPU**.
- 254 Espandi immagine: aspetta le **tre risposte** (già redatte).
- 246 Censimento: aspetta **quale app** attuare per prima.
- 238: resta solo l'**export sentito** (orecchio di Marco).
- Produzione 191: il **curl con la chiave admin** (comando pronto).
- Neon staging: **cancellare** (consiglio già dato).
