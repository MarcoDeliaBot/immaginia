// ─────────────────────────────────────────────────────────────────────────────
// LE VARIABILI D'AMBIENTE, DICHIARATE IN UN POSTO SOLO (1/8, punto 4 dell'audit).
//
// ── IL DIFETTO CHE QUESTO FILE CHIUDE ──
// Non era «manca una variabile»: era che **codice e documentazione usavano nomi
// diversi per la stessa cosa**, e nessuno se ne accorgeva finché una funzione
// non restava spenta in produzione con la build verde. Casi veri trovati il
// 1/8: la documentazione diceva `GITHUB_CLIENT_ID`, il codice legge
// `AUTH_GITHUB_ID`; `docs/NOTE.md` pretendeva tre chiavi UploadThing quando ne
// serve una; `.env.example` non nominava nessuna delle sei `STORAGE_*`.
//
// ── ⚠️ PERCHÉ QUESTO FILE NON LANCIA MAI ──
// La tentazione è validare all'avvio e morire se manca qualcosa. Su Vercel
// significherebbe che **una variabile facoltativa mancante abbatte tutto il
// sito**: ogni rotta è la stessa funzione. Questo progetto ha già la regola
// scritta al contrario — «un database muto non deve abbattere la dashboard» —
// e vale identica qui.
//
// Quindi: la validazione **descrive**, non interrompe. Chi manca lo si dice, e
// dove serve davvero il chiamante decide (vedi `carica-asset.ts`, che rifiuta
// il caricamento ma non tocca il resto). Il posto dove invece si fallisce a
// voce alta è **prima**, nel gate: `scripts/check-env.mjs` gira dentro
// `npm run check` e confronta questo elenco con quello che il codice legge e
// con quello che i documenti promettono.
//
// ── PERCHÉ OGNI VOCE PORTA `letta` ──
// `AUTH_GOOGLE_SECRET` e `AUTH_GITHUB_SECRET` **non compaiono in nessun grep**
// del nostro codice: le legge NextAuth per conto suo. Un controllo che si
// limitasse a cercare `process.env.` le dichiarerebbe morte e qualcuno le
// toglierebbe — spegnendo l'accesso con Google in silenzio. Dove il lettore non
// è ovvio, sta scritto.
// ─────────────────────────────────────────────────────────────────────────────

import { z } from "zod";

/**
 * `obbligatoria` — senza, il prodotto non sta in piedi.
 * `funzione`    — senza, si spegne UNA cosa, e il resto continua.
 * `storica`     — nome vecchio tenuto come ripiego; non si aggiunge, si toglie.
 */
export type ClasseVariabile = "obbligatoria" | "funzione" | "storica";

export interface VoceAmbiente {
  nome: string;
  classe: ClasseVariabile;
  /** L'area a cui appartiene: raggruppa la diagnostica. */
  area: string;
  /** Cosa smette di funzionare senza. Frase intera: un'etichetta non aiuta nessuno. */
  senza: string;
  /** Chi la legge, quando NON è il nostro codice. */
  letta?: string;
  schema: z.ZodType<unknown>;
}

const testo = z.string().trim().min(1);
const url = z.string().trim().url();

export const AMBIENTE: VoceAmbiente[] = [
  // ── Il minimo per stare in piedi ────────────────────────────────────────
  {
    nome: "DATABASE_URL",
    classe: "obbligatoria",
    area: "database",
    senza: "nessuna pagina che legge dati funziona: progetti, galleria, account",
    schema: testo,
  },
  {
    nome: "DB_LOCALE_FINTO",
    classe: "funzione",
    // Area SUA, non «database»: quell'area risulta accesa con la sola
    // DATABASE_URL, e un interruttore da banco di prova non deve farla
    // sembrare spenta in un deployment sano.
    area: "prove locali",
    senza:
      "niente: e' l'interruttore del banco di prova locale (scripts/db-locale-finto.mjs), e nei deployment non esiste",
    letta:
      "src/db/drizzle.ts — se impostata, il driver Neon manda le query al finto endpoint locale; solo per le prove",
    schema: url,
  },
  {
    nome: "RILETTURA_CONTENUTI_PERCORSO",
    classe: "funzione",
    area: "prove locali",
    senza:
      "niente: e' la sovrascrivibile del file dei contenuti per la rilettura delle bozze (voce 186); serve alle prove per non toccare il repository",
    letta:
      "src/app/api/[[...route]]/rilettura-roadmap.ts — il file che le rotte di rilettura leggono e riscrivono; solo per le prove",
    schema: testo,
  },
  {
    nome: "AUTH_SECRET",
    classe: "obbligatoria",
    area: "accesso",
    senza: "nessuno può accedere, e le firme dei link temporanei non valgono",
    letta: "NextAuth v5, più i nostri link firmati",
    schema: testo,
  },
  // ── L'INTERRUTTORE DELLE VENDITE (10/8) ──────────────────────────────────
  // ⚠️ SENZA prefisso pubblico, di proposito: con `NEXT_PUBLIC_` finirebbe nel
  // pacchetto JavaScript di chiunque apra il sito, e la leva che decide se si
  // incassa non si mette in mano al browser nemmeno in sola lettura.
  {
    nome: "MODALITA_VENDITE",
    classe: "funzione",
    area: "pagamenti",
    senza: "le vendite restano SPENTE: nessuno puo' comprare, ed e' il ripiego voluto",
    letta: "src/lib/server/modalita-vendite.ts — soli valori ammessi: spente, collaudo, aperte; qualunque altra cosa vale spente",
    schema: testo,
  },
  {
    nome: "NEXT_PUBLIC_APP_URL",
    classe: "obbligatoria",
    area: "sito",
    senza: "le anteprime social, la sitemap e i link nelle email puntano al posto sbagliato",
    schema: url,
  },

  // ── LA RICEVUTA DI DEPLOY (voce 137, 16/8) ─────────────────────────────
  // Non si scrivono a mano e non hanno senso fuori da un build Vercel:
  // `next.config.mjs` le assegna durante la costruzione copiandole da
  // VERCEL_GIT_COMMIT_SHA e VERCEL_ENV. Vuote, la ricevuta non esiste — che
  // è il ripiego voluto: una build non distribuita non può dichiararsi
  // online. Lo schema è permissivo proprio perché il vuoto è legittimo.
  {
    nome: "DEPLOY_COMMIT",
    classe: "funzione",
    area: "build",
    senza: "la ricevuta di deploy non esiste: pannello Admin e footer non possono dire quale versione è online",
    letta: "src/lib/server/deploy-receipt.ts; la assegna next.config.mjs durante il build da VERCEL_GIT_COMMIT_SHA",
    schema: z.string(),
  },
  {
    nome: "DEPLOY_ENV",
    classe: "funzione",
    area: "build",
    senza: "la ricevuta di deploy non esiste: una build di anteprima o locale non è quella distribuita, e non deve spacciarsi per tale",
    letta: "src/lib/server/deploy-receipt.ts; la assegna next.config.mjs durante il build da VERCEL_ENV",
    schema: z.string(),
  },
  {
    nome: "DEPLOY_BUILT_AT",
    classe: "funzione",
    area: "build",
    senza: "la ricevuta non può dire quando è stata costruita la versione online",
    letta: "src/lib/server/deploy-receipt.ts; la assegna next.config.mjs con l'istante dell'avvio del build",
    schema: z.string(),
  },

  // ── Accesso con Google e GitHub ─────────────────────────────────────────
  // ⚠️ I due `_SECRET` non compaiono in nessun `process.env.` nostro: li legge
  // NextAuth. Toglierli perché «nessuno li usa» spegnerebbe l'accesso.
  {
    nome: "AUTH_GOOGLE_ID",
    classe: "funzione",
    area: "accesso con Google",
    senza: "il pulsante «Continua con Google» non compare",
    schema: testo,
  },
  {
    nome: "AUTH_GOOGLE_SECRET",
    classe: "funzione",
    area: "accesso con Google",
    senza: "il pulsante compare e l'accesso fallisce a metà: peggio che non averlo",
    letta: "NextAuth v5, per convenzione sul nome — non compare nel nostro codice",
    schema: testo,
  },
  {
    nome: "AUTH_GITHUB_ID",
    classe: "funzione",
    area: "accesso con GitHub",
    senza: "il pulsante «Continua con GitHub» non compare",
    schema: testo,
  },
  {
    nome: "AUTH_GITHUB_SECRET",
    classe: "funzione",
    area: "accesso con GitHub",
    senza: "il pulsante compare e l'accesso fallisce a metà: peggio che non averlo",
    letta: "NextAuth v5, per convenzione sul nome — non compare nel nostro codice",
    schema: testo,
  },
  {
    nome: "AUTH_URL",
    classe: "funzione",
    area: "accesso",
    senza: "su Vercel si deduce da sola; in locale i reindirizzamenti tornano sulla porta sbagliata",
    letta: "NextAuth v5",
    schema: url,
  },

  // ── I file caricati ─────────────────────────────────────────────────────
  {
    nome: "UPLOADTHING_TOKEN",
    classe: "funzione",
    area: "caricamento file",
    senza: "non si carica niente: né dal browser né dall'assistente AI",
    letta: "uploadthing v7 — dalla v7 è l'UNICA che legge, vedi docs/MCP.md",
    schema: testo,
  },

  // ── Lo storage nostro (R2/S3), alternativa a UploadThing ────────────────
  {
    nome: "STORAGE_ENDPOINT",
    classe: "funzione",
    area: "storage S3",
    senza: "le miniature e gli avatar restano nel database invece che su disco",
    schema: url,
  },
  { nome: "STORAGE_BUCKET", classe: "funzione", area: "storage S3", senza: "lo storage nostro resta spento: miniature e avatar restano nel database", schema: testo },
  { nome: "STORAGE_ACCESS_KEY", classe: "funzione", area: "storage S3", senza: "lo storage nostro non si autentica, quindi resta spento", schema: testo },
  { nome: "STORAGE_SECRET_KEY", classe: "funzione", area: "storage S3", senza: "lo storage nostro non si autentica, quindi resta spento", schema: testo },
  {
    nome: "STORAGE_REGION",
    classe: "funzione",
    area: "storage S3",
    senza: "si usa `auto`, che va bene per R2 e non per tutti gli altri",
    schema: testo,
  },
  // ── Voce 256: faster-whisper self-hosted (sottotitoli automatici) ──────
  {
    nome: "WHISPER_ENDPOINT",
    classe: "funzione",
    area: "sottotitoli",
    senza: "i sottotitoli automatici restano sulla strada del browser: niente crash, ma niente motore server",
    schema: url,
  },
  {
    nome: "STORAGE_PUBLIC_URL",
    classe: "funzione",
    area: "storage S3",
    senza: "i file si salvano e non si riescono a mostrare: manca l'indirizzo pubblico",
    schema: url,
  },

  // ── Posta ───────────────────────────────────────────────────────────────
  {
    nome: "EMAIL_FROM",
    classe: "funzione",
    area: "email",
    senza: "le email partono senza mittente riconoscibile e finiscono nello spam",
    schema: testo,
  },
  { nome: "SMTP_HOST", classe: "funzione", area: "email", senza: "«password dimenticata» e gli avvisi non partono", schema: testo },
  { nome: "SMTP_PORT", classe: "funzione", area: "email", senza: "si prova la 587, che non è sempre quella giusta", schema: z.coerce.number().int().positive() },
  { nome: "SMTP_USER", classe: "funzione", area: "email", senza: "il server di posta rifiuta l'invio", schema: testo },
  { nome: "SMTP_PASS", classe: "funzione", area: "email", senza: "il server di posta rifiuta l'invio", schema: testo },
  {
    nome: "SMTP_ALLOW_SELF_SIGNED",
    classe: "funzione",
    area: "email",
    senza: "un certificato autofirmato fa fallire l'invio — ed è la scelta giusta, si accende solo sapendo cosa si fa",
    schema: z.enum(["true", "false"]),
  },
  {
    nome: "RESEND_API_KEY",
    classe: "funzione",
    area: "email",
    senza: "resta solo l'SMTP; se manca anche quello, nessuna email",
    schema: testo,
  },

  // ── Pagamenti ───────────────────────────────────────────────────────────
  { nome: "STRIPE_SECRET_KEY", classe: "funzione", area: "pagamenti", senza: "nessuno può abbonarsi: il checkout non parte", schema: testo },
  // ⚠️ STORICA DAL 9/8, e prima diceva una cosa falsa. Era marcata «funzione»
  // con scritto «senza, il checkout parte e non sa cosa far pagare»: dall'8/8 il
  // checkout sceglie fra gli otto prezzi qui sotto e **nessuno la legge più** —
  // verificato, non c'è un solo `process.env.STRIPE_PRICE_ID` in `src/`. Una
  // variabile dichiarata necessaria e mai letta manda a cercare un guasto che
  // non esiste: il pannello dell'ambiente la segnalava mancante, e chi la
  // impostava non otteneva niente. Resta qui, come le altre storiche, perché
  // esiste sulle installazioni vecchie e toglierla va fatto sapendo dove.
  { nome: "STRIPE_PRICE_ID", classe: "storica", area: "pagamenti", senza: "niente: dall'8/8 il checkout sceglie fra gli otto prezzi e questa non viene piu' letta", schema: testo },
  // ⚠️ QUESTA INVECE SI LEGGE ANCORA, e non è la gemella di quella qui sopra.
  // `listino-prezzi.ts` la usa come **ripiego dichiarato** per le righe vecchie
  // di `subscription`, quelle in cui il webhook scriveva il prodotto (`prod_…`)
  // al posto del prezzo. Si toglie quando quelle righe saranno migrate, non
  // adesso: cancellare l'abbonamento di chi paga per far tornare i conti a una
  // funzione nuova sarebbe il baratto sbagliato.
  // ⚠️ Fino al 9/8 questo commento nominava `pianoDelPrezzo`, che nel frattempo
  // è stata tolta: la legge `pianoDaPrezzoIn`.
  { nome: "STRIPE_PRICE_ID_ULTRA", classe: "funzione", area: "pagamenti", senza: "un pagamento Ultra registrato con una riga vecchia viene letto come Pro", schema: testo },

  // ── GLI OTTO PREZZI DELL'OFFERTA DEFINITIVA (8/8) ────────────────────────
  // ⚠️ OTTO, non sei: la promozione dei primi 500 RESTA ai rinnovi, quindi ha
  // bisogno dei suoi due prezzi ricorrenti e non si puo' ottenere con uno
  // sconto applicato una volta sola. I due `STRIPE_PRICE_ID*` qui sopra sono i
  // vecchi, di quando il Pro aveva un prezzo solo. ⚠️ Questa riga diceva
  // «restano finche' il checkout non e' migrato, poi si tolgono», e il checkout
  // e' migrato l'8/8: il 9/8 la prima e' passata a «storica» e la seconda e'
  // rimasta perche' serve alle righe vecchie, con scritto sopra il perche'.
  // ⚠️ Senza uno di questi il checkout di quella fascia **rifiuta**, non
  // ripiega su un altro prezzo: far pagare una cifra diversa da quella letta
  // e' peggio di non far pagare.
  { nome: "STRIPE_PRICE_PRO_MESE_PROMO", classe: "funzione", area: "pagamenti", senza: "i primi 500 non possono comprare il mensile a 5,90", schema: testo },
  { nome: "STRIPE_PRICE_PRO_ANNO_PROMO", classe: "funzione", area: "pagamenti", senza: "i primi 500 non possono comprare l'annuale a 59", schema: testo },
  { nome: "STRIPE_PRICE_PRO_MESE_ANNO1", classe: "funzione", area: "pagamenti", senza: "nessuno puo' comprare il Pro mensile a 7,90 del primo anno", schema: testo },
  { nome: "STRIPE_PRICE_PRO_ANNO_ANNO1", classe: "funzione", area: "pagamenti", senza: "nessuno puo' comprare il Pro annuale a 79 del primo anno", schema: testo },
  { nome: "STRIPE_PRICE_PRO_MESE", classe: "funzione", area: "pagamenti", senza: "il Pro mensile non sa a quanto rinnovare dal secondo anno (8,90)", schema: testo },
  { nome: "STRIPE_PRICE_PRO_ANNO", classe: "funzione", area: "pagamenti", senza: "il Pro annuale non sa a quanto rinnovare dal secondo anno (89)", schema: testo },
  { nome: "STRIPE_PRICE_ULTRA_MESE", classe: "funzione", area: "pagamenti", senza: "l'Ultra mensile a 14,99 non si puo' comprare", schema: testo },
  { nome: "STRIPE_PRICE_ULTRA_ANNO", classe: "funzione", area: "pagamenti", senza: "l'Ultra annuale a 149 non si puo' comprare", schema: testo },
  {
    nome: "STRIPE_WEBHOOK_SECRET",
    classe: "funzione",
    area: "pagamenti",
    senza: "i pagamenti riescono e l'account NON diventa Pro: il difetto peggiore della lista, perché il soldo entra e il servizio no",
    schema: testo,
  },
  {
    nome: "BETA_OPEN_ACCESS",
    classe: "funzione",
    area: "pagamenti",
    senza: "vale `true`: durante la beta il Pro è di tutti. Metterla a `false` chiude la beta",
    schema: z.enum(["true", "false"]),
  },

  // ── AI e immagini di repertorio ─────────────────────────────────────────
  { nome: "REPLICATE_API_TOKEN", classe: "funzione", area: "AI", senza: "generazione immagini e rimozione sfondo con i modelli a pagamento", schema: testo },
  { nome: "FAL_KEY", classe: "funzione", area: "AI", senza: "espansione immagini e separazione in livelli con fal.ai", schema: testo },
  { nome: "OPENROUTER_API_KEY", classe: "funzione", area: "AI", senza: "i testi scritti dall'assistente", schema: testo },
  // ── L'assistente che propone le bozze di risposta ai ticket (8/8) ──
  // ⚠️ `ASSISTENTE_MODALITA` decide **a chi si mandano i ticket**, che
  // contengono email, indirizzi e ogni tanto password scritte per sbaglio.
  // `pagamento` (predefinita) usa un fornitore che si puo' obbligare a non
  // conservarli; `gratuito` no — e' gratis proprio perche' puo' tenerli;
  // `locale` non li fa uscire di casa.
  { nome: "ASSISTENTE_MODALITA", classe: "funzione", area: "AI", senza: "si usa il modello a pagamento, che e' la scelta predefinita", schema: testo },
  { nome: "ASSISTENTE_MODELLO", classe: "funzione", area: "AI", senza: "si usa il modello predefinito della modalita' scelta", schema: testo },
  // ⚠️ Acceso a mano, e solo a mano: senza, un fornitore a pagamento che non
  // risponde NON fa ripiegare i ticket sui modelli gratuiti di nascosto.
  { nome: "ASSISTENTE_RIPIEGO_GRATUITO", classe: "funzione", area: "AI", senza: "nessun ripiego silenzioso: se il modello a pagamento tace, non esce nessuna bozza", schema: testo },
  { nome: "OLLAMA_URL", classe: "funzione", area: "AI", senza: "in modalita' locale si usa http://127.0.0.1:11434/v1", schema: testo },
  { nome: "HUGGINGFACE_API_KEY", classe: "funzione", area: "AI", senza: "i modelli ospitati da Hugging Face", schema: testo },
  { nome: "HF_TOKEN", classe: "funzione", area: "AI", senza: "lo scaricamento dei modelli con quota più alta", schema: testo },
  { nome: "HF_INPAINT_URL", classe: "funzione", area: "AI", senza: "il riempimento generativo usa il ripiego locale", schema: url },
  // ⚠️ Acceso a mano, e solo a mano (voce 65, 9/8). Le canzoni si fanno
  // GRATIS sullo Space di ACE-Step; questa autorizza il fornitore a pagamento
  // come secondo tentativo, a due centesimi a canzone. Avere
  // `REPLICATE_API_TOKEN` non basta: quella chiave serve già ad altro, e una
  // giornata storta dello Space non deve poter aprire una spesa che nessuno ha
  // deciso. Marco, il 9/8: «io non devo spendere un centesimo di più».
  { nome: "MUSICA_PAGA", classe: "funzione", area: "AI", senza: "le canzoni si fanno solo con lo Space gratuito: nessuna spesa possibile", schema: testo },
  { nome: "NEXT_PUBLIC_UNSPLASH_ACCESS_KEY", classe: "funzione", area: "foto di repertorio", senza: "la ricerca foto perde Unsplash", schema: testo },
  { nome: "PEXELS_API_KEY", classe: "funzione", area: "foto di repertorio", senza: "la ricerca foto perde Pexels", schema: testo },
  { nome: "PIXABAY_API_KEY", classe: "funzione", area: "foto di repertorio", senza: "la ricerca foto perde Pixabay", schema: testo },

  // ── Amministrazione ─────────────────────────────────────────────────────
  {
    nome: "ADMIN_SETUP_KEY",
    classe: "funzione",
    area: "pannello",
    senza: "a database vuoto non c'è modo di creare il primo superuser: è la chiave di avvio",
    schema: testo,
  },
  { nome: "SUPERUSER_EMAIL", classe: "funzione", area: "pannello", senza: "nessun account viene promosso automaticamente al primo accesso", schema: z.string().trim().email() },
  { nome: "OWNER_EMAILS", classe: "funzione", area: "pannello", senza: "come sopra, per più di un indirizzo (separati da virgola)", schema: testo },
  // voce 59 (6/8): a chi va l'avviso quando arriva un ticket. Senza, si
  // ricade su SUPERUSER_EMAIL — che di norma è già configurato.
  { nome: "SUPPORT_ALERT_TO", classe: "funzione", area: "pannello", senza: "l'avviso dei ticket va al superuser; senza nemmeno quello, non parte", schema: z.string().trim().email() },
  // voce 79 (7/8): la chiave con cui Vercel chiama la corsa notturna che
  // svuota il cestino. ⚠️ Senza, quella rotta **rifiuta** invece di lavorare
  // senza protezione: distrugge dati ed e' raggiungibile da Internet, quindi
  // una chiamata nuda la potrebbe fare chiunque. Il cestino resta svuotabile a
  // mano dal pannello.
  { nome: "CRON_SECRET", classe: "funzione", area: "pannello", senza: "la corsa notturna che svuota il cestino resta spenta e risponde 503", schema: testo },

  // ── App mobile (link universali) ────────────────────────────────────────
  { nome: "APPLE_TEAM_ID", classe: "funzione", area: "app mobile", senza: "i link non si aprono nell'app iOS", schema: testo },
  { nome: "APPLE_BUNDLE_ID", classe: "funzione", area: "app mobile", senza: "i link non si aprono nell'app iOS", schema: testo },
  { nome: "ANDROID_PACKAGE", classe: "funzione", area: "app mobile", senza: "i link non si aprono nell'app Android", schema: testo },
  { nome: "ANDROID_SHA256", classe: "funzione", area: "app mobile", senza: "i link non si aprono nell'app Android", schema: testo },

  // ── Misura ──────────────────────────────────────────────────────────────
  { nome: "NEXT_PUBLIC_META_PIXEL_ID", classe: "funzione", area: "annunci", senza: "le campagne non sanno chi si è iscritto", schema: testo },
  // ⚠️ Scavalca il predefinito nel codice, MA NON il pannello: se in /admin
  // c'e' un valore, vince quello. L'ordine sta in `lib/server/misura-store.ts`.
  { nome: "NEXT_PUBLIC_GA_ID", classe: "funzione", area: "annunci", senza: "Google Analytics usa la proprieta' predefinita di Immaginia, o quella scelta in /admin", schema: testo },

  // ── Calendario del Planner ──────────────────────────────────────────────
  // Le tre `GOOGLE_CALENDAR_*` vanno insieme: `plannerGoogleConfig` torna
  // `null` se ne manca una sola, quindi mezzo collegamento non esiste.
  {
    nome: "GOOGLE_CALENDAR_CLIENT_ID",
    classe: "funzione",
    area: "calendario del Planner",
    senza: "le fonti calendario Google non si collegano: il consenso non parte nemmeno",
    schema: testo,
  },
  {
    nome: "GOOGLE_CALENDAR_CLIENT_SECRET",
    classe: "funzione",
    area: "calendario del Planner",
    senza: "le fonti calendario Google non si collegano: senza il segreto lo scambio del codice non si puo' nemmeno tentare",
    schema: testo,
  },
  {
    // ⚠️ `url` e non `testo`: `plannerGoogleConfig` la passa a `new URL()` e
    // pretende https (http solo su localhost), senza credenziali e senza
    // frammento. Un indirizzo storto qui spegne il collegamento in silenzio.
    nome: "GOOGLE_CALENDAR_REDIRECT_URI",
    classe: "funzione",
    area: "calendario del Planner",
    senza: "le fonti calendario Google non si collegano: Google non sa dove riportare chi ha dato il consenso",
    schema: url,
  },
  {
    // ⚠️ AREA A PARTE, e non e' pignoleria: senza questa chiave il calendario
    // continua a funzionare — `planner-calendar-security.ts` ripiega su
    // `AUTH_SECRET`, che e' obbligatoria — quindi metterla accanto alle tre di
    // sopra farebbe dire alla diagnostica «calendario spento» mentre e' acceso.
    // Il minimo di 32 caratteri e' quello che pretende quel modulo: sotto,
    // solleva `secret-not-configured` invece di cifrare con poco.
    nome: "PLANNER_CALENDAR_ENCRYPTION_KEY",
    classe: "funzione",
    area: "cifratura del calendario",
    senza: "i segreti del calendario si cifrano con `AUTH_SECRET`: funziona, ma le due chiavi non si possono piu' ruotare separatamente",
    schema: z.string().trim().min(32),
  },

  // ── Nomi storici ────────────────────────────────────────────────────────
  // ⚠️ Sono i nomi di NextAuth v4. Il codice li legge ancora COME RIPIEGO in
  // cinque punti. Non si aggiungono a un ambiente nuovo: stanno qui perché
  // esistono, e perché toglierli va fatto sapendo dove.
  {
    nome: "UPLOADTHING_SECRET",
    classe: "storica",
    area: "caricamento file",
    senza: "niente: e' il nome della v6 e dalla release 91 non viene piu' letto",
    schema: testo,
  },
  {
    nome: "UPLOADTHING_APP_ID",
    classe: "storica",
    area: "caricamento file",
    senza: "niente: e' il nome della v6 e dalla release 91 non viene piu' letto",
    schema: testo,
  },
  {
    nome: "NEXTAUTH_SECRET",
    classe: "storica",
    area: "accesso",
    senza: "niente, se c'è `AUTH_SECRET`. È il nome della v4",
    schema: testo,
  },
  {
    nome: "NEXTAUTH_URL",
    classe: "storica",
    area: "accesso",
    senza: "niente, se c'è `AUTH_URL`. È il nome della v4",
    schema: url,
  },
  // ── IL FEED «SCOPRI» (voce 38, 14/8) ─────────────────────────────────────
  // ⚠️ Tutte di classe «funzione» — senza, quella funzione resta spenta e il
  // resto sta in piedi — e il valore di partenza è SPENTO: senza nessuna di
  // queste la galleria serve il feed di prima, che funziona. Sono la leva per
  // accenderlo un poco alla volta, non un requisito per stare in piedi.
  {
    nome: "FEED_SEGRETO",
    classe: "funzione",
    area: "galleria",
    senza: "il feed nuovo non si accende: senza segreto non si firmano i cursori, e uno diverso per istanza darebbe una galleria che si comporta in modo diverso a ogni richiesta",
    schema: z.string().trim().min(32),
  },
  {
    nome: "FEED_ACCESO",
    classe: "funzione",
    area: "galleria",
    senza: "il feed nuovo resta spento per tutti — è l'interruttore di emergenza, e vince sulla percentuale",
    schema: testo,
  },
  {
    nome: "FEED_ROLLOUT",
    classe: "funzione",
    area: "galleria",
    senza: "nessuno entra nel feed nuovo: la percentuale parte da zero",
    schema: testo,
  },
  {
    nome: "FEED_VERSIONE",
    classe: "funzione",
    area: "galleria",
    senza: "si serve la versione predefinita. Con il nome di una versione storica si torna a quella, senza riaccendere l'esperimento a tre bracci",
    schema: testo,
  },
  {
    nome: "FEED_EPOCA",
    classe: "funzione",
    area: "galleria",
    senza: "niente. Alzandola si invalidano in blocco i cursori già emessi: è ciò che rende un rollback immediato invece che «da quando ognuno ricomincia»",
    schema: testo,
  },

  // ── LA MUSICA LIBERA (voce 238) ─────────────────────────────────────────
  // Openverse funziona ANCHE senza chiave (anonimo: 20 richieste/minuto,
  // 200 al giorno): la chiave alza solo i tetti. Per questo è «funzione» e
  // non «obbligatoria»: senza, la libreria di musiche libere continua a
  // cercare — solo con la quota di chi arriva senza presentarsi.
  // ⚠️ Perse in una fusione e ripristinate il 30/8 (riparazione cancello):
  // la dichiarazione mancate non rompeva la ricerca, rompeva la DIAGNOSTICA —
  // l'area «musica libera» non esisteva più e il gate la dava per mai nata.
  {
    nome: "OPENVERSE_API_KEY",
    classe: "funzione",
    area: "musica libera",
    senza:
      "la libreria di musiche libere resta sulla quota anonima di Openverse (20 richieste/minuto, 200/giorno): funziona, ma senza il tetto di chi si presenta",
    letta: "src/app/api/[[...route]]/musica-libera.ts — la chiave va nell'header Authorization delle richieste Openverse",
    schema: testo,
  },

  // ── IL BRACCIO SERVER DEL BANCO LIVELLI V2 (voce 250) ───────────────────
  // Grounded-SAM2 gira su GPU che non abbiamo: l'endpoint è il server CHE SI
  // MONTA A PARTE (pesi da verificare prima di produzione, dice la voce).
  // Senza, il banco non muore: il braccio browser (OWLv2 + SlimSAM) continua
  // a misurare, e il braccio server si dichiara «non-configurato» — che è il
  // ripiego voluto, non un guasto.
  {
    nome: "NEXT_PUBLIC_BANCO_SAM_ENDPOINT",
    // ⚠️ CON prefisso pubblico, di proposito (l'opposto di MODALITA_VENDITE):
    // lo legge il BROWSER dalla pagina del banco (src/app/dev/livelli-v2-banco/
    // page.tsx) per raggiungere il braccio server, e non porta segreti.
    classe: "funzione",
    area: "AI",
    senza: "il braccio server Grounded-SAM2 del banco livelli si dichiara «non-configurato»: le misure vengono solo dal braccio browser",
    letta: "src/app/dev/livelli-v2-banco/page.tsx — URL base del server Grounded-SAM2 da interrogare",
    schema: url,
  },
  {
    nome: "RATE_LIMIT_STORE",
    classe: "funzione",
    // Area SUA, non «database»: un"area risulta accesa" quando TUTTE le sue
    // variabili ci sono, e un freno in memoria non spegne il database (stessa
    // scelta di DB_LOCALE_FINTO, che ha la sua area).
    area: "rate-limit",
    senza:
      "il freno a raffica resta in memoria: il tetto vale per istanza e su Vercel moltiplica per il numero di istanze (voce 10, tranche 3 (258): la tabella nasce dal migratore)",
    letta:
      "src/lib/rate-limit-condiviso.ts — la scelta dello store del freno (memoria | postgres)",
    schema: testo,
  },
  // ── La porta delle prove nel browser (lettera 487: dichiarata, perché 44
  // file di prodotto la leggono e il registro non la nominava) ──────────
  // Si imposta SOLO sui build per i banchi in browser: senza, il prodotto non
  // cambia nulla — l'editor non espone window.__ed/__fabric e le prove non
  // possono guidarlo.
  {
    nome: "NEXT_PUBLIC_E2E",
    classe: "funzione",
    area: "prove nel browser (e2e)",
    senza: "l'editor non espone window.__ed/__fabric: i banchi in browser non possono guidare l'editor e il prodotto resta identico",
    schema: testo,
  },

];

export const NOMI_AMBIENTE: string[] = AMBIENTE.map((v) => v.nome);

export interface EsitoVariabile {
  nome: string;
  area: string;
  classe: ClasseVariabile;
  stato: "ok" | "assente" | "non valida";
  /** Perché è un problema. Mai il valore: questo esito si mostra. */
  nota?: string;
}

/**
 * ⚠️ PURA, E NON LANCIA MAI. Torna il quadro completo; decidere cosa farne è
 * di chi chiama. È anche il motivo per cui si può provare senza un ambiente
 * vero: si passa un oggetto, non si legge il mondo.
 */
export const validaAmbiente = (
  env: Record<string, string | undefined> = process.env,
): { ok: boolean; esiti: EsitoVariabile[] } => {
  const esiti = AMBIENTE.map((voce): EsitoVariabile => {
    const grezzo = env[voce.nome]?.trim();
    if (!grezzo) {
      return {
        nome: voce.nome,
        area: voce.area,
        classe: voce.classe,
        stato: "assente",
        nota: voce.senza,
      };
    }
    const esito = voce.schema.safeParse(grezzo);
    if (!esito.success) {
      return {
        nome: voce.nome,
        area: voce.area,
        classe: voce.classe,
        stato: "non valida",
        // Il messaggio dello schema, MAI il valore: questo testo si mostra.
        nota: esito.error.issues[0]?.message ?? "formato non valido",
      };
    }
    return { nome: voce.nome, area: voce.area, classe: voce.classe, stato: "ok" };
  });
  // «ok» guarda solo le obbligatorie: una funzione spenta non è un guasto.
  const ok = esiti.every((e) => e.classe !== "obbligatoria" || e.stato === "ok");
  return { ok, esiti };
};

/**
 * Il riassunto per il pannello: cosa è acceso, cosa è spento e perché.
 * Non contiene nessun valore, quindi si può mostrare senza pensarci.
 */
export const statoAmbiente = (
  env: Record<string, string | undefined> = process.env,
): {
  ok: boolean;
  aree: { area: string; acceso: boolean; mancano: { nome: string; senza: string }[] }[];
} => {
  const { ok, esiti } = validaAmbiente(env);
  const perArea = new Map<string, EsitoVariabile[]>();
  for (const e of esiti) {
    if (e.classe === "storica") continue; // un ripiego non è un'area da accendere
    perArea.set(e.area, [...(perArea.get(e.area) ?? []), e]);
  }
  const aree = [...perArea.entries()].map(([area, voci]) => ({
    area,
    acceso: voci.every((v) => v.stato === "ok"),
    mancano: voci
      .filter((v) => v.stato !== "ok")
      .map((v) => ({ nome: v.nome, senza: v.nota ?? "" })),
  }));
  return { ok, aree };
};
