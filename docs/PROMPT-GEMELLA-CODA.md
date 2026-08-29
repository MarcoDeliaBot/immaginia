# LA CODA — 10 prompt che si completano SENZA l'intervento di Marco

> Preparati da ZCode il 29/8/2026. Ogni prompt è autonomo: niente chiavi di
> Marco, niente decisioni economiche, niente collaudi che pretenda un account
> suo. Se a metà serve una sua decisione, una sua chiave o una spesa nuova:
> **fermati e segnala**, non aggirare. Regole fisse per TUTTI i prompt: lavori
> nel TUO worktree (`worktrees/gemella`, branch `gemella/lavoro`, Regola 20);
> commit come **MarcoDeliaBot**; **mai fondere su main, mai pushare su main** —
> verifica e pubblicazione sono di ZCode; UI nuova = chiavi in 36 dizionari
> (traduzioni vere), `data-testid` su tutto, solo token del tema, zero
> dipendenze nuove senza motivo scritto, budget peso invariato. Alla fine di
> OGNI prompt: tsc 0, lint 0, i18n 0 difetti, test verdi, ricevuta in ROADMAP
> (card + riga aggiornata), `npm run lista`, gate coerenza verde.

---

## PROMPT 1 — voce 253 · Tooltip su Presenta e Condividi (la più piccola: parti da qui)

I due bottoni della barra dell'editor hanno solo `aria-label` (lo leggono i
lettori di schermo, il mouse niente). Ordine di Marco: «passando col mouse sul
titolo lo devo poter leggere tutto col classico tooltip».

1. In `src/features/editor/components/navbar.tsx` trova i due bottoni
   (Presenta: cerca `navbar.present`; Condividi: la dropdown `navbar.share`).
2. Aggiungi `title={t(...)}` con la STESSA chiave dell'aria-label: zero chiavi
   nuove, zero traduzioni nuove. Se il tema ha già un componente tooltip,
   usalo; altrimenti `title` nativo va bene (è il «classico» che Marco chiede).
3. Prova e2e nuova `e2e/smoke-tooltip-bottoni.mjs`: hover sul bottone → il
   tooltip è visibile e contiene il testo completo; focus da tastiera → idem.
   Aggiungila a `e2e/suite-groups.mjs` nel gruppo smoke.
4. Ricevuta in ROADMAP (voce 253 → ✅ CHIUSA, card nel registro, niente riga di
   dettaglio), `npm run lista`, coerenza verde.

Fatto = hover mostra il testo pieno su entrambi i bottoni, prova e2e verde.

## PROMPT 2 — voce 252 · Media: solo Foto, Video, Musica

Ordine di Marco: «lascia sotto Media solo immagini, video e musica, togli
quello che non serve». Oggi il pannello Media (voce 237) ha
Foto/Video/Icone/Forme.

1. Nel pannello Media (`media-sidebar.tsx` o dove vivono le schede) togli le
   schede **Icone** e **Forme** (la voce 237 le aveva messe come seconda porta
   verso Elementi: restano SOLO in Elementi, che le ha già).
2. Aggiungi la scheda **Musica**: riusa il lavoro della voce 238 che c'è sul
   TUO branch (`features/musica/musica-libera.ts` + rotte Hono + pannello
   dello Studio Video) — stessa ricerca, stesso ascolto, e il pulsante Usa
   inserisce nel foglio (per l'editor si tratta di un File, come la voce 160).
3. Le chiavi i18n esistono già per entrambe le metà; se serve una chiave nuova
   per la scheda («Musica»), 36 dizionari.
4. Prova e2e: il pannello Media mostra ESATTAMENTE tre schede; cercare una
   musica e inserirla crea l'oggetto giusto; Elementi continua a offrire icone
   e forme (nessuna funzione persa).
5. Ricevuta voce 252 → ✅ CHIUSA.

Fatto = tre sole schede in Media, musica inseribile, icone/forme intatte in
Elementi.

## PROMPT 3 — Igiene del registro: le voci consegnate dicono «non iniziata»

Le righe di dettaglio di **242, 244, 245, 247, 249** in ROADMAP dicono ancora
«🔴 NON INIZIATA» ma sono CONSEGNATE E PUBBLICATE (244/247/249 online col
commit fd5a0a4a; 245 pubblicata con semina v66 applicata il 29/8 dopo
l'incidente chiuso; 242 consegnata, v67 applicata). Un registro che mente è
peggio di un registro vuoto.

1. Per ognuna delle cinque: togli la riga di dettaglio 🔴, aggiungi la card
   `| ✅ | ~~**NNN** — titolo~~ |` con ricevuta veritiera (commit di
   consegna + stato: online / online+semina applicata).
2. Verifica OGNI affermazione che scrivi contro il repo (commit hash veri,
   `git log --all`): una ricevuta falsa è il difetto che questa voce stessa
   cura. Se per una delle cinque NON trovi la prova di consegna, lasciala
   aperta e segnala — non chiudere a*fede*.
3. `npm run lista`, gate coerenza, STATO aggiornato. Commit solo-documenti.

Fatto = nessuna voce consegnata dice «non iniziata»; il conteggio voci aperte
scende di cinque e l'indice lo dice.

## PROMPT 4 — GIF nel menu Esporta

L'esportatore GIF esiste (codificatore LZW della release 55, usato dal pannello
Anima), ma il menu Esporta non lo offre. Marco lo vuole tra le scelte.

1. Nel menu di export (dove vivono PNG/JPG/PDF/PSD) aggiungi **GIF**: pagina
   corrente per i documenti piatti; per i documenti con animazioni, la GIF
   animata dell'intero documento riusando l'esportatore esistente.
2. Il percorso passa dall'imbuto `downloadFile` (il cancello lo pretende) e il
   log `logClientActivity("export.gif")` è protetto dall'esito.
3. i18n per la voce di menu (36 dizionari). Tetto peso: l'esportatore esiste
   già nel pannello Anima — se è lazy, resta lazy.
4. Prove: estendi `e2e/smoke-export.mjs` — il menu offre GIF, il file scende,
   nel demo-block (voce 105) il download è bloccato come gli altri.
5. Ricevuta: card propria in ROADMAP (numerata) o l'annessione dichiarata a una
   voce esistente — scrivi quale hai scelto.

Fatto = GIF in menu, file vero scaricato in prova, demo bloccata.

## PROMPT 5 — Palette del Brand Kit nel pannello Sfondi

(Coda tua del 29/8: «palette in Sfondi».) Chi ha un Brand Kit deve trovare i
SUOI colori anche nel pannello Sfondi, non solo negli oggetti.

1. Nel pannello Sfondi, accanto ai fondi esistenti, mostra le palette dei
   brand dell'utente (leggi dallo stesso store del Brand Kit).
2. Nessun brand configurato → la sezione non compare (niente sezione vuota
   triste).
3. Il colore applicato entra nel documento come gli altri (serializzazione,
   Annulla, tema notturno).
4. Prove: con brand → le swatches compaiono e si applicano; senza brand →
   nessuna sezione; serializzazione e undo provati.
5. i18n se serve testo, ricevuta in ROADMAP (card numerata).

Fatto = i colori del brand sono una scelta a un clic anche per gli sfondi.

## PROMPT 6 — Palette nel Brand Kit: la completare secondo il tuo disegno

(Coda tua del 29/8: «palette nel Brand Kit».) Il disegno è tuo: chiudila.

1. Scrivi in testa alla ricevuta COSA intendevi (una riga), poi esegui.
2. Stessi cancelli di sempre: token del tema, serializzazione, prove,
   i18n, budget.
3. Ricevuta in ROADMAP (card numerata).

Fatto = la funzione è usabile e provata, la ricevuta dice cosa manca ancora
(se manca qualcosa) e chi deve decidere (se qualcuno).

## PROMPT 7 — Upload di font sicuro (il resto della voce 138/140)

Il confine della libreria unificata lo dice da settimane: «upload font con
licenza/salvataggio sicuri» resta. Nessuna decisione di Marco serve: le regole
sono già scritte nella voce.

1. Pannello Testo (o Brand Kit): carica un file font (.ttf/.otf/.woff2).
2. Sicurezza: validate il magic number del formato (niente fiducia
   nell'estensione), tetto dimensione dichiarato, salvataggio nello storage
   utente con provenienza, e la licenza dichiarata da chi carica (cascola con
   conferma: «dichiaro di avere il diritto d'uso» — testo in 36 lingue).
3. Il font caricato è usabile nell'editor come i self-hosted, sopravvive a
   salvataggio/riapertura (il documento referencia il font caricato, non un
   path locale).
4. Prove: caricare, usare, salvare, riaprire, vedere il testo col font giusto;
   rifiuto di un file finto (extension .ttf con contenuto testo); tetto
   rispettato.
5. Ricevuta: aggiorna la riga di 138/140 con la tranche chiusa.

Fatto = un font vero dell'utente entra, resta, e un file mascherato è rifiutato.

## PROMPT 8 — voce 219 · Le due pull request in bozza dimenticate

Aperte il 31/7 e il 9/8 da un agente, mai toccate. La voce chiede di chiuderle.

1. Con `gh` leggi le due PR (`gh pr list --state open`), il loro diff e il
   ramo d'origine.
2. Per ognuna decidi su PROVA, non su impressione: il codice è già in main in
   altra forma? → chiudi con il commento che lo dice (hash alla mano). È
   lavoro buono mai fuso? → portalo nel TUO branch, adattalo, provalo, e
   nella ricevuta dichiara cosa hai preso. È lavoro marcio? → chiudi citando
   il difetto.
3. Le PR si chiudono SOLO tu, con commento; nessun merge diretto su main.
4. Ricevuta voce 219 → ✅ CHIUSA con l'esito delle due.

Fatto = zero PR aperte da luglio, ogni chiusura con il perché scritto.

## PROMPT 9 — voce 191 · Miniature rotte: la parte che non richiede Marco

28 su 35 in produzione erano rotte; la semina ripara (`riparaMiniatureSeed`) ma
resta da chiarire perché quelle 28 lo sono diventate e chiudere le cause lato
codice.

1. Con il banco locale (`scripts/db-locale-finto.mjs`, Postgres vero dietro
   Neon) riproduci il guasto: semina → misura quali miniature escono SVG
   invece di JPEG e perché (il percorso `lib/miniatura` ha la regola UNA).
2. Ripara la causa se è nel codice (sospetta: miniature scritte prima della
   regola, o render senza font caricati); se la causa è solo «dati di
   produzione vecchi», prepara il comando esatto di riparazione per
   produzione in un commento nella ricevuta — **non chiamare la produzione**:
   la POST con chiave la esegue ZCode o Marco.
3. Prove: banco locale prima (rotte riprodotte) e dopo (verdi).
4. Ricevuta voce 191: causa, cura, comando di produzione pronto, cosa resta.

Fatto = il perché è scritto, la cura è provata in locale, il comando di
produzione è pronto da eseguire.

## PROMPT 10 — voce 254 · Espandi immagine, passo 0: il quadro per decidere

L'outpainting vero richiede una scelta di modello/provider: **non la può fare
nessuno al posto di Marco**. Ma la scelta la si può ISTRUIRE senza spendere
niente e senza toccare il codice.

1. Documento `docs/OUTPAINTING-SCELTA.md`: i modelli di outpainting disponibili
   sui fornitori CHE USIAMO GIÀ (Replicate e Hugging Face: niente fornitori
   nuovi), per ognuno nome, prezzo per immagine dalla pagina prezzi ufficiale
   (con data e URL della fonte), qualità dichiarata, limiti di dimensione.
2. Niente chiavi, niente chiamate a pagamento, niente codice: SOLO la ricerca
   e la raccomandazione motivata (massimo tre candidate, una raccomandata).
3. In coda: le tre domande aperte che solo Marco può rispondere (budget per
   immagine, formati da supportare, quota di piano).
4. Ricevuta voce 254 aggiornata: «passo 0 consegnato, decide Marco».

Fatto = Marco apre il documento e decide in cinque minuti, non in un pomeriggio.

---

## ORDINE DI ESECUZIONE

1 → 2 → 3 (la 3 dopo, così chiude anche 252/253 se sono finite) → 4 → 5 → 6 →
7 → 8 → 9 → 10. Una per volta, ricevuta per ricevuta. Se un prompt si scontra
con un lavoro di un altro agente (Regola 20), fermati e segnala: non superare
mai una presa scritta di qualcun altro.
