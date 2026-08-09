import { CONTENT, TERMS_UPDATED_IT } from "@/features/legal/legal-testi";
import { RIGA_SOCIETA_IT, SOCIETA } from "@/features/legal/societa";
import { QUOTE, euroDaCentesimi } from "@/features/prezzi/listino";
import type { FasePro, Periodicita, Piano } from "@/features/prezzi/listino";

// ─────────────────────────────────────────────────────────────────────────────
// LA CONFERMA D'ORDINE (9/8) — un obbligo di legge, non una cortesia
//
// ── CHE COS'È, IN UNA RIGA ──
// L'art. 51 comma 7 del Codice del Consumo pretende che dopo un acquisto a
// distanza il cliente riceva, su un MEZZO DUREVOLE, la conferma del contratto
// concluso. Fino a oggi Immaginia non la mandava affatto.
//
// ── ⚠️ QUANTO COSTA NON MANDARLA, O MANDARLA MALE ──
// Non è una multa teorica: sono tre effetti che si sommano, e due riguardano i
// soldi già incassati.
//  · Se manca l'informazione sul recesso (lett. h) o quella sul pagamento
//    proporzionale (lett. l), l'art. 57 comma 4 dice che il consumatore «non
//    sostiene alcun costo» per il servizio usato nel periodo di recesso:
//    si rimborsa tutto anche a chi ha lavorato nell'editor per tredici giorni.
//  · Se le condizioni del recesso non sono state fornite validamente, l'art. 53
//    porta il termine per recedere a DODICI MESI più quattordici giorni. Su
//    tutta la base clienti, non su un ordine.
//  · L'AGCM accerta queste violazioni con i poteri dell'art. 27.
//
// ── ⚠️ PERCHÉ LE INFORMAZIONI STANNO QUI DENTRO E NON DIETRO UN COLLEGAMENTO ──
// Perché un collegamento non è un supporto durevole. La Corte di giustizia l'ha
// deciso nel caso Content Services (C-49/11): un'informazione raggiungibile solo
// aprendo una pagina del venditore non è né «fornita» né «ricevuta» in modo
// durevole, perché la pagina la controlla il venditore e nessuno garantisce che
// domani dica la stessa cosa. Quindi ogni voce obbligatoria è scritta nel corpo
// della mail, e i Termini viaggiano ALLEGATI: è l'unico modo di poter dimostrare,
// fra otto mesi, quale testo era applicabile il giorno dell'acquisto.
//
// ── ⚠️ LA FRASE CHE NON SI PUÒ SCRIVERE ──
// «Hai perso il diritto di recesso perché hai chiesto l'attivazione immediata.»
// È falsa per un servizio digitale, ed è la frase che l'AGCM contesta più
// spesso. La spunta dell'art. 51 comma 8 non estingue il recesso: dà solo il
// diritto di trattenere la quota proporzionale ai giorni usati (art. 57 c.3).
// L'eccezione dell'art. 59 lett. o) riguarda il contenuto digitale scaricabile,
// non i servizi; quella della lett. a) pretende la prestazione COMPLETAMENTE
// eseguita, che in un abbonamento non succede mai entro quattordici giorni.
// C'è una prova che la vieta, in `tests/conferma-ordine.test.ts`, e gira su
// entrambe le varianti — con la spunta e senza.
//
// ── PERCHÉ UN MODULO PURO ──
// Niente database, niente Stripe, niente orologio: tutto arriva come argomento.
// È la stessa regola di `listino-prezzi.ts` e `passaggio-fascia.ts`, e qui serve
// più che altrove — un contenuto obbligatorio si prova voce per voce, e una
// funzione che legge l'ora o la rete non si prova.
// ─────────────────────────────────────────────────────────────────────────────

export interface DatiConferma {
  /** Come si chiama chi compra. Arriva dal database: va scappato. */
  nome: string | null;
  piano: Exclude<Piano, "gratis">;
  periodicita: Periodicita;
  /** A che fascia appartiene il Pro. `null` per l'Ultra, che non ha fasi. */
  fase: FasePro | null;
  /** Il prezzo per periodo di fatturazione, in centesimi, IVA inclusa. */
  ricorrenteCentesimi: number;
  /**
   * Quanto è stato addebitato ADESSO.
   *
   * ⚠️ Non è sempre uguale al ricorrente: un premio referral può azzerare i
   * primi mesi. Scrivere il ricorrente come «totale pagato» sarebbe falso, e
   * scrivere zero come prezzo del contratto lo sarebbe altrettanto. Vanno detti
   * tutti e due — la lett. e) chiede il costo totale per periodo di
   * fatturazione, non l'addebito di oggi.
   */
  pagatoOggiCentesimi: number;
  /** Il prezzo dal tredicesimo mese, se cambia. `null` se resta lo stesso. */
  rinnovoCentesimi: number | null;
  dataOrdine: Date;
  prossimoRinnovo: Date | null;
  /** La spunta dell'art. 51 c.8. Cambia che cosa si rimborsa, non se si recede. */
  attivazioneImmediata: boolean;
  terminiVersione: string;
  urlBase: string;
}

export interface SezioneConferma {
  titolo: string;
  /** Ogni voce è un capoverso. Testo semplice: l'HTML lo mette il renderer. */
  corpo: string[];
}

export interface ConfermaOrdine {
  oggetto: string;
  sezioni: SezioneConferma[];
  html: string;
  allegato: { nomeFile: string; testo: string };
}

const NOME_PIANO: Record<Exclude<Piano, "gratis">, string> = {
  pro: "Pro",
  ultra: "Ultra",
};

const MESI = [
  "gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno",
  "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre",
];

/**
 * Una data in italiano, sempre nel fuso di Roma.
 *
 * ⚠️ Il fuso è scritto, non ereditato. Su Vercel il server vive in UTC: un
 * ordine delle 00:30 del 10 agosto verrebbe datato 9 agosto, e la data
 * dell'ordine è quella da cui decorrono i quattordici giorni di recesso.
 */
export const dataItaliana = (d: Date, conOra = false): string => {
  const p = new Intl.DateTimeFormat("it-IT", {
    timeZone: "Europe/Rome",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    ...(conOra ? { hour: "2-digit" as const, minute: "2-digit" as const } : {}),
  }).formatToParts(d);
  const v = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  const giorno = `${Number(v("day"))} ${MESI[Number(v("month")) - 1]} ${v("year")}`;
  return conOra ? `${giorno} alle ${v("hour")}:${v("minute")}` : giorno;
};

/** `25_000` MB → «25 GB». I conti restano interi: mai `1024`. */
const spazioLeggibile = (mb: number): string =>
  mb >= 1_000 ? `${Math.round(mb / 1_000)} GB` : `${mb} MB`;

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * Le voci che la conferma DEVE contenere.
 *
 * ⚠️ Questo elenco non è documentazione: lo legge un cancello, che pretende che
 * ogni titolo compaia davvero nella mail costruita. Toglierne uno fa fallire i
 * controlli automatici invece di fallire davanti a un cliente.
 */
export const VOCI_OBBLIGATORIE = [
  "Che cosa hai comprato",
  "Quanto costa",
  "Quando parte e come hai pagato",
  "Durata, rinnovo e disdetta",
  "Il tuo diritto di recesso",
  "Modulo di recesso tipo",
  "Che cosa hai spuntato, e quando",
  "La garanzia legale di conformità",
  "Come funziona e con che cosa",
  "Reclami e assistenza",
  "Chi ti ha venduto il servizio",
] as const;

/** Le caratteristiche principali del piano, dalla sorgente canonica del listino. */
const caratteristiche = (piano: Exclude<Piano, "gratis">): string => {
  const q = QUOTE[piano];
  const voci = [
    `${spazioLeggibile(q.spazioMB)} di spazio per i tuoi progetti`,
    `${q.aiMese.toLocaleString("it-IT")} operazioni di intelligenza artificiale al mese`,
    `${q.brandKit} kit del marchio`,
  ];
  if (q.canzoniMese > 0) voci.push(`${q.canzoniMese} brani musicali al mese`);
  return voci.join(", ");
};

const perPeriodo = (p: Periodicita) => (p === "mensile" ? "al mese" : "all'anno");

// ── IL MODULO TIPO DI RECESSO (Allegato I, parte B) ──────────────────────────
// ⚠️ RIPRODOTTO, NON DESCRITTO. La lett. h) dell'art. 49 comma 1 lo pretende
// insieme alle condizioni del recesso, e l'art. 51 comma 7 obbliga a ripeterlo
// nella conferma. Scrivere «lo trovi nei Termini» non è fornirlo: senza,
// l'art. 53 porta il termine per recedere a dodici mesi più quattordici giorni.
//
// ⚠️ E non si può imporre: l'art. 54 comma 1 ammette «una qualsiasi altra
// dichiarazione esplicita». Per questo la riga sopra il modulo dice che è
// facoltativo — una mail che dice «annullo tutto» è un recesso valido.
const MODULO_RECESSO = [
  "(compilalo e mandacelo solo se vuoi recedere dal contratto)",
  `Destinatario: ${SOCIETA.ragioneSociale}, ${SOCIETA.via}, ${SOCIETA.citta} — ${SOCIETA.email}`,
  "Con la presente io/noi (*) notifichiamo il recesso dal mio/nostro (*) contratto di fornitura del seguente servizio:",
  "Ordinato il (*) / ricevuto il (*):",
  "Nome del/dei consumatore(i):",
  "Indirizzo del/dei consumatore(i):",
  "Firma del/dei consumatore(i) (solo se il modulo è inviato in versione cartacea):",
  "Data:",
  "(*) Cancellare la dicitura inutile.",
];

export const costruisciConfermaOrdine = (d: DatiConferma): ConfermaOrdine => {
  const nomePiano = `Immaginia ${NOME_PIANO[d.piano]}`;
  const annuale = d.periodicita === "annuale";
  const ricorrente = `${euroDaCentesimi(d.ricorrenteCentesimi)} € ${perPeriodo(d.periodicita)}, IVA inclusa`;

  // ── 1. Che cosa (art. 49 c.1 lett. a) ────────────────────────────────────
  const sezioni: SezioneConferma[] = [
    {
      titolo: "Che cosa hai comprato",
      corpo: [
        `${nomePiano}, abbonamento ${annuale ? "annuale" : "mensile"}.`,
        `Immaginia è un editor grafico che funziona nel browser. Il piano ${NOME_PIANO[d.piano]} comprende: ${caratteristiche(d.piano)}.`,
      ],
    },
  ];

  // ── 2. Il prezzo (lett. e) ────────────────────────────────────────────────
  // ⚠️ La lettera e) per gli abbonamenti chiede il costo totale PER PERIODO DI
  // FATTURAZIONE: sull'annuale si scrive il totale dell'anno, non l'equivalente
  // mensile. È la voce che si sbaglia più spesso.
  const prezzo: string[] = [`${ricorrente}. Non ci sono costi aggiuntivi.`];
  if (d.pagatoOggiCentesimi !== d.ricorrenteCentesimi) {
    prezzo.push(
      d.pagatoOggiCentesimi === 0
        ? "Oggi non ti abbiamo addebitato niente: stai usando i mesi che hai guadagnato con i premi. Il prezzo qui sopra è quello che pagherai quando finiranno."
        : `Oggi ti abbiamo addebitato ${euroDaCentesimi(d.pagatoOggiCentesimi)} €, perché hai usato uno sconto. Il prezzo qui sopra è quello del contratto.`,
    );
  }
  if (d.rinnovoCentesimi !== null) {
    prezzo.push(
      `Dopo dodici mesi il prezzo di rinnovo diventa ${euroDaCentesimi(d.rinnovoCentesimi)} € ${perPeriodo(d.periodicita)}. Te lo diciamo adesso perché fa parte del contratto: non è un aumento deciso dopo.`,
    );
  }
  if (d.fase === "primi500") {
    prezzo.push(
      "Sei fra i primi 500 clienti: questo prezzo resta il tuo anche ai rinnovi, finché non interrompi l'abbonamento.",
    );
  }
  sezioni.push({ titolo: "Quanto costa", corpo: prezzo });

  // ── 3. Quando parte e come si paga (lett. g) ─────────────────────────────
  sezioni.push({
    titolo: "Quando parte e come hai pagato",
    corpo: [
      `Ordine del ${dataItaliana(d.dataOrdine, true)}.`,
      "Hai pagato con carta o PayPal attraverso Stripe, che gestisce il pagamento per noi: i dati della tua carta non passano dai nostri server.",
      "Il servizio è attivo da subito: puoi entrare e usare tutte le funzioni del tuo piano appena ricevi questa email.",
      ...(d.prossimoRinnovo
        ? [`Il prossimo rinnovo è previsto per il ${dataItaliana(d.prossimoRinnovo)}.`]
        : []),
    ],
  });

  // ── 4. Durata, rinnovo, disdetta (lett. q e r) ───────────────────────────
  // ⚠️ La lett. r) — durata minima degli obblighi — si scrive solo se c'è. Qui
  // non c'è: né il mensile né l'annuale legano a un periodo minimo, e scriverla
  // per prudenza sarebbe una riga falsa dentro un contratto.
  sezioni.push({
    titolo: "Durata, rinnovo e disdetta",
    corpo: [
      annuale
        ? "Il contratto dura un anno e si rinnova da solo ogni anno, finché non lo disdici."
        : "Il contratto dura un mese e si rinnova da solo ogni mese, finché non lo disdici.",
      "Non c'è nessuna durata minima: non sei legato per nessun periodo.",
      `Puoi disdire quando vuoi dalle impostazioni del tuo account (${d.urlBase}/account), con un clic e senza dover dare spiegazioni. La disdetta ha effetto alla fine del periodo che hai già pagato: fino a quel giorno continui a usare tutto.`,
    ],
  });

  // ── 5. Il recesso (lett. h e l) ──────────────────────────────────────────
  // ⚠️ È la sezione che costa di più se manca o è sbagliata. Le due varianti
  // sotto NON dicono «hai perso il recesso»: cambia solo che cosa si rimborsa.
  const recesso = [
    "Se compri come consumatore hai 14 giorni dalla conclusione del contratto per cambiare idea, senza dover dare nessuna motivazione.",
    `Per esercitarlo basta una tua dichiarazione esplicita: scrivi a ${SOCIETA.email} prima che i 14 giorni finiscano. Non serve un modulo particolare — va bene qualunque frase da cui si capisca che vuoi recedere.`,
    "Ti rimborsiamo entro 14 giorni dalla tua comunicazione, con lo stesso mezzo di pagamento che hai usato, senza nessun costo per te.",
  ];
  if (d.attivazioneImmediata) {
    // Art. 49 c.1 lett. l): senza questo avviso non si può trattenere NIENTE.
    recesso.push(
      "Hai chiesto di attivare il servizio subito, prima della scadenza dei 14 giorni. Se receti in quei giorni ti addebitiamo solo la quota proporzionale ai giorni in cui hai avuto il servizio, calcolata sul prezzo totale concordato: il resto te lo restituiamo.",
    );
  } else {
    recesso.push(
      "Non ci hai chiesto di attivare il servizio prima della scadenza dei 14 giorni. Lo abbiamo attivato lo stesso, perché ci sembra sbagliato farti aspettare due settimane dopo che hai pagato — ma la conseguenza è a tuo favore: se receti entro i 14 giorni ti restituiamo l'intero importo, senza trattenere niente per i giorni che hai usato.",
    );
  }
  recesso.push(
    "Il nostro è un servizio digitale continuativo, non un file che si scarica una volta: il diritto di recesso non si perde per il fatto che il servizio sia già attivo.",
  );
  sezioni.push({ titolo: "Il tuo diritto di recesso", corpo: recesso });
  sezioni.push({ titolo: "Modulo di recesso tipo", corpo: MODULO_RECESSO });

  // ── 6. La prova del consenso ─────────────────────────────────────────────
  // ⚠️ Non sono voci dell'art. 49: sono la NOSTRA prova. Per questo si riporta
  // il testo esatto delle caselle e l'ora, non un generico «hai accettato».
  sezioni.push({
    titolo: "Che cosa hai spuntato, e quando",
    corpo: [
      `Il ${dataItaliana(d.dataOrdine, true)} hai spuntato: «Ho capito che questo ordine comporta l'obbligo di pagare ${euroDaCentesimi(d.ricorrenteCentesimi)} €.»`,
      d.attivazioneImmediata
        ? "E hai spuntato anche: «Attiva subito Immaginia, prima che finiscano i 14 giorni per cambiare idea. Ho capito che una volta che il servizio sarà stato fornito per intero perderò il diritto di recesso, e che se receto prima pago i giorni che ho usato.»"
        : "Non hai spuntato la richiesta di attivazione immediata: la casella era vuota e l'hai lasciata vuota.",
      `Hai accettato i Termini di Servizio, versione ${d.terminiVersione}. Li trovi allegati a questa email come file di testo: conservali insieme a lei, perché sono la versione applicabile al tuo contratto.`,
    ],
  });

  // ── 7. Garanzia di conformità (lett. n-ter e n-quater) ───────────────────
  sezioni.push({
    titolo: "La garanzia legale di conformità",
    corpo: [
      "Come per ogni servizio digitale venduto a un consumatore, hai diritto alla garanzia legale di conformità prevista dagli articoli 135-octies e seguenti del Codice del Consumo: se il servizio non funziona come promesso, puoi chiederci di ripristinarlo e, se non ci riusciamo, ottenere una riduzione del prezzo o la fine del contratto con il rimborso della parte non goduta.",
      "Gli aggiornamenti necessari a mantenere il servizio conforme sono compresi nel prezzo, per tutta la durata dell'abbonamento.",
    ],
  });

  // ── 8. Funzionalità e compatibilità (lett. t e u) ────────────────────────
  sezioni.push({
    titolo: "Come funziona e con che cosa",
    corpo: [
      "Immaginia funziona in un browser aggiornato (Chrome, Edge, Firefox o Safari), su computer, tablet e telefono: non c'è niente da installare e non serve un sistema operativo particolare.",
      "Puoi esportare i tuoi progetti in PNG, JPG, WebP, SVG e PDF, e salvarne il file di lavoro per ricaricarlo. Non mettiamo filigrane sulle esportazioni del tuo piano e non blocchiamo il download.",
      "Se un giorno disdici o passi al piano gratuito, i tuoi progetti restano tuoi: puoi sempre aprirli, modificarli e scaricarli. Tornano a valere i limiti del piano gratuito, ma non chiudiamo niente a chiave.",
    ],
  });

  // ── 9. Reclami (lett. d e g) ─────────────────────────────────────────────
  sezioni.push({
    titolo: "Reclami e assistenza",
    corpo: [
      // ⚠️ `/support`, non `/supporto`. La prima stesura scriveva l'indirizzo
      // in italiano e rispondeva **404**: una pagina inesistente promessa
      // dentro un documento contrattuale. Trovato solo misurandolo dal browser,
      // ed è il motivo per cui la prova adesso apre ogni indirizzo che questa
      // mail nomina invece di fidarsi di come è scritto.
      `Per qualunque problema o reclamo scrivi a ${SOCIETA.email}, oppure apri una richiesta da ${d.urlBase}/support. Rispondiamo entro due giorni lavorativi.`,
      `L'indirizzo per i reclami scritti è lo stesso della sede: ${SOCIETA.via}, ${SOCIETA.citta}.`,
    ],
  });

  // ── 10. Chi vende (lett. b e c) ──────────────────────────────────────────
  sezioni.push({
    titolo: "Chi ti ha venduto il servizio",
    corpo: [
      RIGA_SOCIETA_IT + ".",
      `Posta elettronica: ${SOCIETA.email}. Codice destinatario per la fattura elettronica: ${SOCIETA.sdi}.`,
    ],
  });

  const oggetto = `Conferma d'ordine — ${nomePiano} ${annuale ? "annuale" : "mensile"}`;

  return {
    oggetto,
    sezioni,
    html: rendiHtml(d, sezioni),
    allegato: allegatoTermini(),
  };
};

// ─────────────────────────────────────────────────────────────────────────────
// LA RESA IN HTML
//
// ⚠️ NON PASSA DA `shell()` di `send-email.ts`, ed è una scelta. Quel guscio
// mette il corpo dentro un `<p>`: infilarci dentro una tabella di dieci sezioni
// produce HTML non valido, e i programmi di posta chiudono il paragrafo per
// conto loro spezzando l'impaginazione a metà. Il logo, i colori e le misure
// sono gli stessi, perché la mail deve somigliare alle altre.
//
// ⚠️ E niente immagini caricate da un nostro indirizzo. Una delle condizioni
// perché una mail valga come supporto durevole è la riproduzione IDENTICA nel
// tempo: se il logo fosse un `<img>` sul nostro dominio, cambiarlo domani
// cambierebbe una conferma spedita l'anno scorso. Qui il logo è testo.
// ─────────────────────────────────────────────────────────────────────────────
const rendiHtml = (d: DatiConferma, sezioni: SezioneConferma[]): string => {
  const saluto = d.nome ? `Ciao ${esc(d.nome)},` : "Ciao,";
  const blocchi = sezioni
    .map(
      (s) => `
      <tr>
        <td data-sezione style="padding:18px 0;border-top:1px solid #E6E2F0">
          <div style="font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:#6B6580">${esc(s.titolo)}</div>
          ${s.corpo
            .map(
              (p) =>
                `<p style="margin:8px 0 0;font-size:15px;line-height:1.65;color:#1A1533">${esc(p)}</p>`,
            )
            .join("")}
        </td>
      </tr>`,
    )
    .join("");

  return `
  <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;padding:28px;color:#1A1533">
    <div style="font-size:22px;font-weight:800;margin-bottom:6px">
      <span style="color:#7C3AED">imm</span>aginia
    </div>
    <h2 style="font-size:19px;margin:18px 0 8px">Il tuo ordine è confermato</h2>
    <p style="font-size:15px;line-height:1.65;color:#453F5C">
      ${saluto} grazie. Qui sotto trovi la conferma del contratto che hai appena
      concluso. Conservala: contiene le informazioni che per legge dobbiamo
      darti in una forma che tu possa rileggere quando vuoi, e i Termini che hai
      accettato sono allegati a questa email.
    </p>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin-top:18px">
      ${blocchi}
    </table>
    <p style="margin:26px 0">
      <a href="${d.urlBase}/dashboard"
         style="background:#7C3AED;color:#fff;text-decoration:none;padding:12px 22px;border-radius:10px;font-weight:700;font-size:14px;display:inline-block">
        Apri Immaginia
      </a>
    </p>
    <p style="font-size:12px;color:#6B6580;line-height:1.6">
      Ricevi questa email perché hai acquistato un abbonamento su Immaginia: è la
      conferma del tuo ordine, non un messaggio pubblicitario. In allegato trovi i
      Termini di Servizio nella versione che hai accettato.
    </p>
  </div>`;
};

// ─────────────────────────────────────────────────────────────────────────────
// I TERMINI, ALLEGATI COME FILE DI TESTO
//
// ⚠️ Un file allegato e un collegamento non sono la stessa cosa. Il collegamento
// punta a una pagina che possiamo riscrivere: fra otto mesi non saprebbe più
// dire quale testo era applicabile il giorno dell'acquisto, e l'onere di
// provarlo è nostro (art. 49 commi 5 e ultimo). Il file, invece, è dentro la
// casella di posta del cliente e nessuno di noi due lo può cambiare.
//
// Testo semplice e non PDF: la legge non chiede un PDF — l'email stessa è già un
// supporto durevole — e un file di testo si apre ovunque, non ha bisogno di
// nessuna libreria e pesa qualche decina di chilobyte.
// ─────────────────────────────────────────────────────────────────────────────
export const allegatoTermini = (): { nomeFile: string; testo: string } => {
  const doc = CONTENT.terms.it;
  const righe = [
    doc.title.toUpperCase(),
    doc.updated,
    "",
    doc.intro,
    "",
  ];
  for (const s of doc.sections) {
    righe.push("");
    righe.push(s.h);
    righe.push("-".repeat(s.h.length));
    for (const p of s.p) righe.push(p, "");
  }
  righe.push("", RIGA_SOCIETA_IT + ".");
  return {
    nomeFile: `termini-immaginia-${versioneDaData(TERMS_UPDATED_IT)}.txt`,
    testo: righe.join("\r\n"),
  };
};

/**
 * «Ultimo aggiornamento: 8 agosto 2026» → `2026-08-08`.
 *
 * Il nome del file porta la versione perché un cliente che ne riceve due, a
 * distanza di un anno, deve poterli distinguere senza aprirli.
 */
export const versioneDaData = (etichetta: string): string => {
  const m = /(\d{1,2})\s+([a-zà-ù]+)\s+(\d{4})/i.exec(etichetta);
  if (!m) return "corrente";
  const mese = MESI.indexOf(m[2].toLowerCase()) + 1;
  if (mese === 0) return "corrente";
  return `${m[3]}-${String(mese).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
};
