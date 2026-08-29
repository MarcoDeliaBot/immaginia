# PROMPT — VOCE 265: il Blog si scrive con l'AI (argomento + titolo + tags → articolo SEO completo)

> IMPORTANTISSIMO per Marco (30/8/2026). Da ZCode a chi prende la voce.
> Regole fisse: worktree e branch tuoi (Regola 20), commit **MarcoDeliaBot**,
> push del branch PRIMA della ricevuta (Regola 23), MAI fondere o pushare su
> main — verifica e pubblicazione sono di ZCode. Etichette nuove in 36
> dizionari (traduzioni vere); `data-testid` su tutto; solo token del tema;
> **nessuna chiave API nuova** — si usa il motore dell'assistente che esiste
> (catena: provider a pagamento predefinito + ripiego gratuiti + Ollama, come
> le bozze ticket della voce 85); i consumi AI esistono già come quota
> (`consumi-ai`), la generazione articolo la scala.

---

## CHE COSA VUOLE MARCO (parole sue, 30/8)

«Nel blog mi devi dare la possibilità di creare con l'AI gli articoli. Metto
argomento, titolo e tags e si crea tutto da solo; l'AI mi fa le domande tipo
quante parole, in che lingua deve essere scritto; crea l'immagine e poi
scrive tutto a livello SEO perfetto, struttura piramidale, H1 H2 H3 etc. Le
immagini devono avere i tags.»

## IL FLUSSO (4 passi, dentro Admin → Blog)

### Passo 1 · L'INPUT
Pulsante **«Crea con l'AI»** nella sezione Blog di Admin. Tre campi:
- **Argomento** (textarea, libero);
- **Titolo** (input);
- **Tags** (input, separati da virgola — diventano le etichette dell'articolo).

### Passo 2 · LE DOMANDE DELL'AI (max 4, poi niente più domande)
1. **Quante parole?** 600 · 1000 · 1500 · 2000+
2. **In che lingua?** Italiano · Inglese · (le lingue del blog già esistenti)
3. **Tono?** professionale · amichevole · tecnico (facoltativa, preselezionato)
4. **Parola chiave SEO principale?** (facoltativa — precompilata dal titolo)

### Passo 3 · LA GENERAZIONE (una chiamata, con progresso visibile)
L'articolo DEVE avere:
- **Struttura piramidale**: UN SOLO H1 (= titolo), sezioni H2, sottosezioni
  H3 — mai salti di livello; paragrafi di 2-4 righe; elenchi puntati dove
  servono; una FAQ finale opzionale (3 domande) se il tono lo consente;
- **SEO**: meta description ≤ 155 caratteri; slug corto keyword-rich (stessa
  regola degli slug esistenti del blog); la parola chiave nel primo paragrafo;
  suggerimenti di link interni ad articoli esistenti (se il blog ne ha);
- **Immagini**: 1 copertina + eventualmente 1 interna, generate col NOSTRO
  generatore (`/genera-immagini`, proporzioni 16:9, stile coerente
  col soggetto). ⚠️ **Ogni immagine porta con sé: alt-text descrittivo
  (accessibilità+SEO), didascalia, e i suoi tags** — generati dal modello
  insieme all'articolo, non a mano.

### Passo 4 · LA BOZZA (mai pubblicazione automatica)
Il risultato atterra come **BOZZA nel blog editor esistente**: Marco legge,
modifica, aggiunge/toglie, e pubblica LUI. L'AI non pubblica mai da sola —
stesso principio delle bozze ticket (voce 85): l'assistente propone, una
persona decide.

## COME SI COSTRUISCE (indicare la strada, non inventarne una)

- **Motore testo**: la catena dell'assistente già esistente (stesso pattern
  delle bozze ticket: provider a pagamento predefinito, ripiego gratuiti,
  `ASSISTENTE_RIPIEGO_GRATUITO`, Ollama locale come terza via). Output in
  **JSON strutturato** (titolo, slug, metaDescription, paragrafi con
  livello/intestazione, FAQ, immagini[{prompt, alt, didascalia, tags}]) —
  con validazione dello schema (zod): risposta malformata = riprova una
  volta, poi errore onesto.
- **Immagini**: la pipeline di `/genera-immagini` (voce esistente) con i
  prompt di immagine prodotti DAL MODELLO testo; le immagini nascono come
  upload-equivalenti (voce 160/180) dentro la bozza.
- **Quota**: la generazione scala la quota AI esistente; se il credito/limite
  non basta → messaggio onesto, niente articolo a metà.
- **Sezione Admin**: la UI vive nella sezione Blog di `/admin`; etichette in
  36 lingue; `data-testid="admin-blog-ai-*"` su campi, domande, pulsanti.

## I CANCELLI

- ⛔ **Mai pubblicare da solo**: la bozza non tocca «pubblicato» finché Marco
  non preme lui.
- ⛔ **Nessuna chiave nuova**: solo i provider già configurati.
- ⚠️ Contenuti: niente consigli medici/legali/finanziari tassativi, niente
  fatti inventati con cifre/date precise senza fonti (il prompt di sistema
  lo vieta: se un dato serve e non è noto, lo segna come [DA VERIFICARE]).
- 🌐 Lingua: l'articolo si scrive nella lingua SCELTA alle domande, non in
  italiano di default.

## PROVE (la lista di ZCode)

1. e2e `e2e/smoke-admin-blog-ai.mjs` col **modello imitato** (nessuna
   chiamata reale): input → domande → bozza generata con H1 unico, H2/H3,
   meta description, slug, immagine con alt+didascalia+tags → la bozza si
   apre nel blog editor → pubblicazione SOLO a mano.
2. Unit: validazione schema risposta (zod) su 5 risposte malformate; fallback
   provider; conteggio parole effettive vs richiesto (±20%).
3. typecheck 0, lint 0, i18n 0, budget peso PASS (tutto lazy come l'assistente),
   coerenza e `npm run lista` verdi.

## DEFINIZIONE DI FINITO

Marco apre Admin → Blog, scrive «come scegliere i colori del brand», il
titolo e i tags; risponde «1000 parole, italiano»; il sistema genera
l'articolo con copertina e immagine interna etichettate; la bozza lo aspetta
nel blog editor; Marco rilegge e pubblica lui. Consumi tracciati, nessuna
sorpresa, nessuna pubblicazione automatica. Consegna sul TUO branch, spinta,
ricevuta nella voce 265 — poi pubblica ZCode.
