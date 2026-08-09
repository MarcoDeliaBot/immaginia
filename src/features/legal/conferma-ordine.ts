import { CONTENT, TERMS_UPDATED_IT } from "@/features/legal/legal-testi";
import { RIGA_SOCIETA_IT, SOCIETA } from "@/features/legal/societa";
import { riempi, type TestiConferma } from "@/features/legal/conferma-testi/tipo";
import { QUOTE, euroDaCentesimi } from "@/features/prezzi/listino";
import type { FasePro, Periodicita, Piano } from "@/features/prezzi/listino";
import type { Lang } from "@/lib/i18n";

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
// C'è una prova che la vieta, in `tests/conferma-ordine.test.ts`, e gira su
// **tutte e trentadue le lingue** — non solo sull'italiano.
//
// ── ⚠️ LE PAROLE NON STANNO QUI (9/8, secondo giro) ──
// La prima stesura le aveva dentro, in italiano fisso, e l'avevo presentata a
// Marco come una scelta. Non gli è piaciuta, e aveva ragione: un prodotto che
// parla trentadue lingue non può mandare l'unico documento contrattuale in una
// sola. Adesso arrivano da `conferma-testi/<lingua>.ts` e questa funzione resta
// **pura e sincrona** — riceve le parole già caricate, così le prove possono
// costruire la mail in tutte e trentadue senza toccare il disco.
// ─────────────────────────────────────────────────────────────────────────────

export interface DatiConferma {
  /** In che lingua gli abbiamo presentato l'ordine. È parte del consenso. */
  lingua: Lang;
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
  /**
   * Il testo ESATTO delle due caselle, nella lingua in cui le ha viste.
   *
   * ⚠️ Non una parafrasi. La conferma non serve a dire «hai accettato», serve a
   * poter dimostrare **che cosa** ha accettato: un generico «hai accettato le
   * condizioni» non prova niente. Chi chiama lo legge dal dizionario vero
   * (`conferma-testi/spunte.ts`), non lo riscrive.
   */
  spuntaPagare: string;
  spuntaAttivazione: string;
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

/**
 * Quante sezioni deve avere la conferma.
 *
 * ⚠️ Non è documentazione: lo legge una prova, che costruisce la mail in tutte
 * e trentadue le lingue e pretende questo numero. Una sezione persa in una
 * traduzione è una voce obbligatoria non fornita — e le voci obbligatorie
 * mancanti hanno un prezzo scritto in cima a questo file.
 */
export const SEZIONI_OBBLIGATORIE = 11;

/**
 * Una data, nella lingua del cliente e sempre nel fuso di Roma.
 *
 * ⚠️ Il fuso è scritto, non ereditato. Su Vercel il server vive in UTC: un
 * ordine delle 00:30 del 10 agosto verrebbe datato 9 agosto, e la data
 * dell'ordine è quella da cui decorrono i quattordici giorni di recesso.
 *
 * ⚠️ E il formato lo decide `Intl`, non un elenco di mesi scritto a mano. La
 * prima stesura aveva i dodici mesi italiani in un array: in trentadue lingue
 * sarebbero stati trecentottantaquattro nomi da mantenere, e ogni sbaglio
 * sarebbe finito su un documento contrattuale.
 */
export const dataNel = (lingua: Lang, d: Date, conOra = false): string => {
  try {
    return new Intl.DateTimeFormat(lingua, {
      timeZone: "Europe/Rome",
      dateStyle: "long",
      ...(conOra ? { timeStyle: "short" as const } : {}),
    }).format(d);
  } catch {
    // Se una lingua non fosse nota a ICU si scrive comunque una data leggibile,
    // invece di far fallire l'intera conferma per il nome di un mese.
    return d.toISOString().slice(0, conOra ? 16 : 10).replace("T", " ");
  }
};

/** Come si chiama l'inglese, nella lingua di chi legge. Per l'allegato. */
export const nomeInglese = (lingua: Lang): string => {
  try {
    return new Intl.DisplayNames([lingua], { type: "language" }).of("en") ?? "English";
  } catch {
    return "English";
  }
};

/** `25_000` MB → «25 GB». I conti restano interi: mai `1024`. */
const spazioLeggibile = (mb: number): string =>
  mb >= 1_000 ? `${Math.round(mb / 1_000)} GB` : `${mb} MB`;

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Le caratteristiche principali del piano, dalla sorgente canonica del listino. */
const caratteristiche = (
  piano: Exclude<Piano, "gratis">,
  lingua: Lang,
  t: TestiConferma,
): string => {
  const q = QUOTE[piano];
  const numero = (n: number) => {
    try {
      return n.toLocaleString(lingua);
    } catch {
      return String(n);
    }
  };
  const voci = [
    riempi(t.carSpazio, { valore: spazioLeggibile(q.spazioMB) }),
    riempi(t.carAi, { valore: numero(q.aiMese) }),
    riempi(t.carBrand, { valore: numero(q.brandKit) }),
  ];
  if (q.canzoniMese > 0) {
    voci.push(riempi(t.carMusica, { valore: numero(q.canzoniMese) }));
  }
  return voci.join(", ");
};

export const costruisciConfermaOrdine = (
  d: DatiConferma,
  t: TestiConferma,
): ConfermaOrdine => {
  const nomePiano = `Immaginia ${NOME_PIANO[d.piano]}`;
  const annuale = d.periodicita === "annuale";
  const periodo = annuale ? t.periodoAnnuale : t.periodoMensile;
  const perPeriodo = annuale ? t.perPeriodoAnnuale : t.perPeriodoMensile;

  // ── 1. Che cosa (art. 49 c.1 lett. a) ────────────────────────────────────
  const sezioni: SezioneConferma[] = [
    {
      titolo: t.s1Titolo,
      corpo: [
        riempi(t.s1Cosa, { piano: nomePiano, periodo }),
        riempi(t.s1Descrizione, {
          livello: NOME_PIANO[d.piano],
          caratteristiche: caratteristiche(d.piano, d.lingua, t),
        }),
      ],
    },
  ];

  // ── 2. Il prezzo (lett. e) ────────────────────────────────────────────────
  // ⚠️ La lettera e) per gli abbonamenti chiede il costo totale PER PERIODO DI
  // FATTURAZIONE: sull'annuale si scrive il totale dell'anno, non l'equivalente
  // mensile. È la voce che si sbaglia più spesso.
  const prezzo: string[] = [
    riempi(t.s2Prezzo, { importo: euroDaCentesimi(d.ricorrenteCentesimi), perPeriodo }),
  ];
  if (d.pagatoOggiCentesimi !== d.ricorrenteCentesimi) {
    prezzo.push(
      d.pagatoOggiCentesimi === 0
        ? t.s2OggiZero
        : riempi(t.s2OggiMeno, { importo: euroDaCentesimi(d.pagatoOggiCentesimi) }),
    );
  }
  if (d.rinnovoCentesimi !== null) {
    prezzo.push(
      riempi(t.s2Rincaro, {
        importo: euroDaCentesimi(d.rinnovoCentesimi),
        perPeriodo,
      }),
    );
  }
  if (d.fase === "primi500") prezzo.push(t.s2Primi500);
  sezioni.push({ titolo: t.s2Titolo, corpo: prezzo });

  // ── 3. Quando parte e come si paga (lett. g) ─────────────────────────────
  sezioni.push({
    titolo: t.s3Titolo,
    corpo: [
      riempi(t.s3Data, { data: dataNel(d.lingua, d.dataOrdine, true) }),
      t.s3Pagamento,
      t.s3Attivo,
      ...(d.prossimoRinnovo
        ? [riempi(t.s3Rinnovo, { data: dataNel(d.lingua, d.prossimoRinnovo) })]
        : []),
    ],
  });

  // ── 4. Durata, rinnovo, disdetta (lett. q e r) ───────────────────────────
  // ⚠️ La lett. r) — durata minima degli obblighi — si scrive solo se c'è. Qui
  // non c'è: né il mensile né l'annuale legano a un periodo minimo, e scriverla
  // per prudenza sarebbe una riga falsa dentro un contratto.
  sezioni.push({
    titolo: t.s4Titolo,
    corpo: [
      annuale ? t.s4DurataAnnuale : t.s4DurataMensile,
      t.s4NessunVincolo,
      riempi(t.s4Disdetta, { url: `${d.urlBase}/account` }),
    ],
  });

  // ── 5. Il recesso (lett. h e l) ──────────────────────────────────────────
  // ⚠️ È la sezione che costa di più se manca o è sbagliata. Le due varianti
  // sotto NON dicono «hai perso il recesso»: cambia solo che cosa si rimborsa.
  sezioni.push({
    titolo: t.s5Titolo,
    corpo: [
      t.s5Diritto,
      riempi(t.s5Come, { email: SOCIETA.email }),
      t.s5Rimborso,
      // Art. 49 c.1 lett. l): senza questo avviso non si trattiene NIENTE.
      d.attivazioneImmediata ? t.s5ConSpunta : t.s5SenzaSpunta,
      t.s5Continuativo,
    ],
  });

  // ── 6. Il modulo tipo (Allegato I parte B) ───────────────────────────────
  // ⚠️ RIPRODOTTO, NON DESCRITTO. Scrivere «lo trovi nei Termini» non è
  // fornirlo: senza, l'art. 53 porta il termine per recedere a dodici mesi più
  // quattordici giorni. E non si può imporre: l'art. 54 c.1 ammette «una
  // qualsiasi altra dichiarazione esplicita», ed è per questo che `s5Come` dice
  // che il modulo è facoltativo.
  sezioni.push({
    titolo: t.s6Titolo,
    corpo: [
      t.s6Avvertenza,
      riempi(t.s6Destinatario, {
        venditore: `${SOCIETA.ragioneSociale}, ${SOCIETA.via}, ${SOCIETA.citta} — ${SOCIETA.email}`,
      }),
      t.s6Dichiarazione,
      t.s6Ordinato,
      t.s6Nome,
      t.s6Indirizzo,
      t.s6Firma,
      t.s6Data,
      t.s6Nota,
    ],
  });

  // ── 7. La prova del consenso ─────────────────────────────────────────────
  // ⚠️ Non sono voci dell'art. 49: sono la NOSTRA prova. Per questo si riporta
  // il testo esatto delle caselle e l'ora, non un generico «hai accettato».
  const allegatoInItaliano = d.lingua === "it";
  const allegatoNellaSuaLingua = allegatoInItaliano || d.lingua === "en";
  sezioni.push({
    titolo: t.s7Titolo,
    corpo: [
      riempi(t.s7Spunta1, {
        data: dataNel(d.lingua, d.dataOrdine, true),
        spunta: riempi(d.spuntaPagare, {
          importo: euroDaCentesimi(d.ricorrenteCentesimi),
        }),
      }),
      d.attivazioneImmediata
        ? riempi(t.s7Spunta2Si, { spunta: d.spuntaAttivazione })
        : t.s7Spunta2No,
      allegatoNellaSuaLingua
        ? riempi(t.s7Termini, { versione: d.terminiVersione })
        : riempi(t.s7TerminiAltraLingua, {
            versione: d.terminiVersione,
            lingua: nomeInglese(d.lingua),
          }),
    ],
  });

  // ── 8. Garanzia di conformità (lett. n-ter e n-quater) ───────────────────
  sezioni.push({ titolo: t.s8Titolo, corpo: [t.s8Garanzia, t.s8Aggiornamenti] });

  // ── 9. Funzionalità e compatibilità (lett. t e u) ────────────────────────
  sezioni.push({ titolo: t.s9Titolo, corpo: [t.s9Browser, t.s9Export, t.s9Fine] });

  // ── 10. Reclami (lett. d e g) ────────────────────────────────────────────
  // ⚠️ `/support`, non `/supporto`. La prima stesura scriveva l'indirizzo in
  // italiano e rispondeva 404: una pagina inesistente promessa dentro un
  // documento contrattuale. Trovato solo misurandolo dal browser, ed è il motivo
  // per cui la prova adesso apre ogni indirizzo che questa mail nomina.
  sezioni.push({
    titolo: t.s10Titolo,
    corpo: [
      riempi(t.s10Reclami, {
        email: SOCIETA.email,
        url: `${d.urlBase}/support`,
      }),
      riempi(t.s10Indirizzo, { indirizzo: `${SOCIETA.via}, ${SOCIETA.citta}` }),
    ],
  });

  // ── 11. Chi vende (lett. b e c) ──────────────────────────────────────────
  sezioni.push({
    titolo: t.s11Titolo,
    corpo: [
      riempi(t.s11Societa, { riga: RIGA_SOCIETA_IT }),
      riempi(t.s11Contatti, { email: SOCIETA.email, sdi: SOCIETA.sdi }),
    ],
  });

  return {
    oggetto: riempi(t.oggetto, { piano: nomePiano, periodo }),
    sezioni,
    html: rendiHtml(d, t, sezioni),
    allegato: allegatoTermini(allegatoInItaliano ? "it" : "en"),
  };
};

// ─────────────────────────────────────────────────────────────────────────────
// LA RESA IN HTML
//
// ⚠️ NON PASSA DA `shell()` di `send-email.ts`, ed è una scelta. Quel guscio
// mette il corpo dentro un `<p>`: infilarci dentro una tabella di undici sezioni
// produce HTML non valido, e i programmi di posta chiudono il paragrafo per
// conto loro spezzando l'impaginazione a metà. Il logo, i colori e le misure
// sono gli stessi, perché la mail deve somigliare alle altre.
//
// ⚠️ E niente immagini caricate da un nostro indirizzo. Una delle condizioni
// perché una mail valga come supporto durevole è la riproduzione IDENTICA nel
// tempo: se il logo fosse un `<img>` sul nostro dominio, cambiarlo domani
// cambierebbe una conferma spedita l'anno scorso. Qui il logo è testo.
// ─────────────────────────────────────────────────────────────────────────────
const rendiHtml = (
  d: DatiConferma,
  t: TestiConferma,
  sezioni: SezioneConferma[],
): string => {
  // ⚠️ Il nome NON si scappa qui: il saluto finisce dentro `intro`, e la riga
  // intera passa da `esc()` più sotto. Scapparlo due volte trasformerebbe
  // «&lt;» in «&amp;lt;», cioè farebbe leggere al cliente il codice HTML del
  // proprio nome. Preso da una prova, non a ragionamento.
  const saluto = d.nome ? riempi(t.salutoCon, { nome: d.nome }) : t.salutoSenza;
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
  <div lang="${d.lingua}" style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;padding:28px;color:#1A1533">
    <div style="font-size:22px;font-weight:800;margin-bottom:6px">
      <span style="color:#7C3AED">imm</span>aginia
    </div>
    <h2 style="font-size:19px;margin:18px 0 8px">${esc(t.titolo)}</h2>
    <p style="font-size:15px;line-height:1.65;color:#453F5C">${esc(riempi(t.intro, { saluto }))}</p>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin-top:18px">
      ${blocchi}
    </table>
    <p style="margin:26px 0">
      <a href="${d.urlBase}/dashboard"
         style="background:#7C3AED;color:#fff;text-decoration:none;padding:12px 22px;border-radius:10px;font-weight:700;font-size:14px;display:inline-block">
        ${esc(t.pulsante)}
      </a>
    </p>
    <p style="font-size:12px;color:#6B6580;line-height:1.6">${esc(t.piede)}</p>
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
//
// ⚠️ **IL CONTRATTO ESISTE SOLO IN DUE LINGUE**, e la mail lo dice. Tradurlo in
// trentadue senza un avvocato sarebbe più pericoloso del problema che risolve:
// una clausola tradotta male è una clausola che vale, e vale contro di noi. Chi
// non legge italiano né inglese riceve l'inglese, e la conferma — che invece è
// nella sua lingua — gli spiega che l'italiano fa fede e che può chiedere.
// ─────────────────────────────────────────────────────────────────────────────
export const allegatoTermini = (
  lingua: "it" | "en",
): { nomeFile: string; testo: string } => {
  const doc = CONTENT.terms[lingua];
  const righe = [doc.title.toUpperCase(), doc.updated, "", doc.intro, ""];
  for (const s of doc.sections) {
    righe.push("");
    righe.push(s.h);
    righe.push("-".repeat(s.h.length));
    for (const p of s.p) righe.push(p, "");
  }
  righe.push("", RIGA_SOCIETA_IT + ".");
  return {
    nomeFile: `termini-immaginia-${lingua}-${versioneDaData(TERMS_UPDATED_IT)}.txt`,
    testo: righe.join("\r\n"),
  };
};

const MESI_IT = [
  "gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno",
  "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre",
];

/**
 * «Ultimo aggiornamento: 8 agosto 2026» → `2026-08-08`.
 *
 * Il nome del file porta la versione perché un cliente che ne riceve due, a
 * distanza di un anno, deve poterli distinguere senza aprirli. L'etichetta da
 * cui si legge è sempre quella **italiana**: la versione del contratto è una
 * sola, anche quando il file allegato è in inglese.
 */
export const versioneDaData = (etichetta: string): string => {
  const m = /(\d{1,2})\s+([a-zà-ù]+)\s+(\d{4})/i.exec(etichetta);
  if (!m) return "corrente";
  const mese = MESI_IT.indexOf(m[2].toLowerCase()) + 1;
  if (mese === 0) return "corrente";
  return `${m[3]}-${String(mese).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
};
