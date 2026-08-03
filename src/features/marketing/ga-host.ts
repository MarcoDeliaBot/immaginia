// ─────────────────────────────────────────────────────────────────────────────
// QUALE PROPRIETA' GA, SU QUESTO HOST (3/8, voce 31).
//
// ── ⚠️ PERCHE' UN FILE SUO, E NON DENTRO `pixel.ts` ──
// Non e' organizzazione: e' **peso misurato**. `pixel.ts` lo importa
// `consenso.tsx`, che vive nel layout RADICE — quindi tutto cio' che sta li'
// dentro entra nel pacchetto iniziale di ogni pagina, editor compreso, che ha
// un tetto bloccante. Queste righe le usa **solo il server** (il layout, per
// decidere che identificativo passare al banner): tenerle in `pixel.ts`
// significava spedirle a ogni browser per niente.
//
// Nessun import da qui in un componente client, o tornano nel pacchetto.
// ─────────────────────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────────────────────
// GOOGLE ANALYTICS (3/8 — chiesto da Marco, voce 31)
//
// ── PERCHÉ NON È NEL `<head>`, COME DICE GOOGLE ──
// La guida di Google dice «incollalo subito dopo `<head>` di ogni pagina». Qui
// non si può, e non per gusto: GA è uno strumento di **profilazione** esatto
// come il pixel di Meta, e per quello la regola è già scritta trenta righe più
// su — non si carica prima di un sì esplicito. Uno script di Google caricato
// ha già fatto la sua richiesta ai loro server: a quel punto il consenso
// arriverebbe tardi, e sarebbe arrivato per finta.
//
// Quindi GA passa dallo stesso interruttore del pixel: `puoTracciare`.
//
// ── ⚠️ E PERCHÉ SOLO SUL DOMINIO VERO ──
// La proprietà GA è **una sola**. Il sito di prova gemello (`staging`), le
// anteprime di Vercel e `localhost` girano lo stesso codice: senza questo
// filtro manderebbero le visite di prova nella stessa proprietà, mescolate a
// quelle vere e **senza modo di separarle dopo**. Un numero sporco è peggio di
// nessun numero, perché lo si guarda credendoci.
//
// Si guarda il **nome dell'host**, non una variabile d'ambiente, per una
// ragione pratica: così funziona senza che nessuno debba ricordarsi di
// impostare qualcosa su Vercel, ed è impossibile accenderlo per sbaglio altrove.
// `NEXT_PUBLIC_GA_ID` resta come scavalco per chi volesse una proprietà diversa.
// ─────────────────────────────────────────────────────────────────────────────

/** La proprietà GA di Immaginia. Non è un segreto: sta nel sorgente di ogni pagina. */
export const ID_GA_PREDEFINITO = "G-3MP3BQ7QTF";

/** Gli unici host su cui la misurazione è vera e non di prova. */
export const HOST_PRODUZIONE = ["www.immaginia.com", "immaginia.com"] as const;

/**
 * L'identificativo GA da usare su questo host, oppure `undefined`.
 *
 * `undefined` fa da sé tutto il lavoro: `puoTracciare` lo rifiuta, quindi su
 * staging e in locale lo script non viene nemmeno scritto nella pagina.
 */
export const idGa = (
  hostname: string | undefined,
  daAmbiente: string | undefined = process.env.NEXT_PUBLIC_GA_ID,
): string | undefined => {
  const host = hostname?.trim().toLowerCase();
  if (!host || !HOST_PRODUZIONE.includes(host as (typeof HOST_PRODUZIONE)[number])) {
    return undefined;
  }
  const scavalco = daAmbiente?.trim();
  const scelto = scavalco && scavalco.length > 0 ? scavalco : ID_GA_PREDEFINITO;
  // ⚠️ LA FORMA SI CONTROLLA QUI, cioe' sul server, per due motivi.
  // Il primo e' il peso: nel client ogni byte lo pagano tutte le pagine.
  // Il secondo conta di piu': questo valore finisce dentro una STRINGA
  // ESEGUIBILE (lo snippet di Google, iniettato come `<script>`), e arriva dal
  // pannello /admin — cioe' dal database. La rotta lo valida in scrittura, ma
  // una riga scritta a mano nel database non passa da li'. Un identificativo
  // libero sarebbe un'iniezione di codice sul sito, con i permessi del sito.
  return /^G-[A-Z0-9]{4,}$/.test(scelto) ? scelto : undefined;
};

/**
 * I due pezzi pronti da inserire nella pagina, oppure `undefined`.
 *
 * ⚠️ **Lo snippet e' quello di Google, parola per parola.** La prima versione
 * lo aveva riscritto in `dataLayer.push(["config", id])` per risparmiare byte:
 * provata dal vivo su www.immaginia.com, lo script si caricava, nessun errore
 * in console, `window.gtag` restava **undefined** e il dato di visita NON
 * PARTIVA MAI — `gtag.js` riconosce soltanto l'oggetto `arguments`. Sembrava
 * installato e non misurava niente. Non si tocca.
 *
 * Sta sul server perche' la stringa, composta nel client, entrerebbe nel
 * pacchetto iniziale di ogni pagina: 201 byte su un tetto senza margine.
 * `id` e' gia' validato da `idGa`, ed e' obbligatorio perche' finisce dentro
 * codice eseguibile.
 */
export const pezziGa = (id: string | undefined) =>
  id
    ? {
        src: `https://www.googletagmanager.com/gtag/js?id=${id}`,
        init: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${id}')`,
      }
    : undefined;
