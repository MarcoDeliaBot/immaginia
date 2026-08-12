import assert from "node:assert/strict";
import net from "node:net";
import test from "node:test";

import {
  SEZIONI_OBBLIGATORIE,
  costruisciConfermaOrdine,
  dataNel,
  versioneDaData,
  type DatiConferma,
} from "../src/features/legal/conferma-ordine";
import { it as testiIt } from "../src/features/legal/conferma-testi/it";
import { testiConfermaDi, LINGUE_CONFERMA } from "../src/features/legal/conferma-testi";
import { spunteDi } from "../src/features/legal/conferma-testi/spunte";
import { SENZA_LOCALE_STRIPE, localeStripe } from "../src/features/legal/locale-stripe";
import { CODICI_LINGUA } from "../src/lib/i18n/lingue";
import type { TestiConferma } from "../src/features/legal/conferma-testi/tipo";

// ─────────────────────────────────────────────────────────────────────────────
// LA CONFERMA D'ORDINE (9/8)
//
// ⚠️ QUESTE NON SONO PROVE DI FORMATTAZIONE. Ogni asserzione qui sotto
// corrisponde a una voce che l'art. 49 comma 1 del Codice del Consumo pretende
// nella conferma, e a una conseguenza precisa se manca:
//  · manca la lett. h) o la lett. l) → l'art. 57 c.4 azzera quello che possiamo
//    trattenere in caso di recesso, anche a chi ha usato l'editor per 13 giorni;
//  · le condizioni del recesso non fornite validamente → l'art. 53 porta il
//    termine per recedere a DODICI MESI più quattordici giorni, su tutta la base
//    clienti.
// Una riga cancellata qui non rompe un'impaginazione: apre uno di quei due buchi.
//
// ⚠️ E DAL 9/8 GIRANO SU TUTTE E TRENTADUE LE LINGUE. Marco ha respinto la
// prima versione, che era in italiano fisso. Una traduzione sbagliata non è un
// refuso: è la stessa voce obbligatoria che manca, per il cliente che parla
// quella lingua. Le prove per lingua sono meccaniche apposta — cercano segnaposto
// rimasti, sezioni perse, righe vuote — perché un'asserzione sul SENSO in
// trentadue lingue non la può scrivere nessuno, mentre queste trovano davvero
// la classe di guasto che una traduzione produce.
// ─────────────────────────────────────────────────────────────────────────────

const SPUNTA_PAGARE = "Ho capito che questo ordine comporta l'obbligo di pagare {importo} €.";
const SPUNTA_ATTIVAZIONE = "Attiva Immaginia subito, prima che finiscano i 14 giorni.";

const BASE: DatiConferma = {
  lingua: "it",
  nome: "Giulia",
  piano: "pro",
  periodicita: "mensile",
  fase: "primoAnno",
  ricorrenteCentesimi: 790,
  pagatoOggiCentesimi: 790,
  rinnovoCentesimi: 890,
  dataOrdine: new Date("2026-08-09T12:30:00Z"),
  prossimoRinnovo: new Date("2026-09-09T12:30:00Z"),
  attivazioneImmediata: true,
  terminiVersione: "2026-08-09",
  urlBase: "https://www.immaginia.com",
  spuntaPagare: SPUNTA_PAGARE,
  spuntaAttivazione: SPUNTA_ATTIVAZIONE,
};

const con = (p: Partial<DatiConferma>, t: TestiConferma = testiIt) =>
  costruisciConfermaOrdine({ ...BASE, ...p }, t);

/** Tutto il testo delle sezioni in un blocco solo, per cercarci dentro. */
const testoDi = (c: ReturnType<typeof costruisciConfermaOrdine>) =>
  c.sezioni.map((s) => [s.titolo, ...s.corpo].join("\n")).join("\n");

// ── LA SOSTANZA, IN ITALIANO ────────────────────────────────────────────────
// L'italiano è la versione autoritativa del contratto: qui si guarda che cosa
// dice, non solo che ci sia.

test("ci sono tutte le sezioni obbligatorie, e stanno anche nell'HTML", () => {
  const c = con({});
  assert.equal(c.sezioni.length, SEZIONI_OBBLIGATORIE);
  for (const s of c.sezioni) {
    assert.ok(s.titolo.trim().length > 3, `titolo magro: ${s.titolo}`);
    assert.ok(c.html.includes(s.titolo), `«${s.titolo}» non arriva nell'HTML`);
    assert.ok(s.corpo.length > 0, `sezione senza corpo: ${s.titolo}`);
    assert.ok(s.corpo.every((p) => p.trim().length > 0), `riga vuota in ${s.titolo}`);
    // Si misura il totale, non la singola riga: il modulo di recesso è fatto di
    // etichette da compilare, e «Data:» è corta di suo.
    assert.ok(s.corpo.join("").length > 60, `sezione troppo magra: ${s.titolo}`);
  }
});

test("il modulo tipo di recesso è RIPRODOTTO, non descritto", () => {
  // ⚠️ L'art. 49 c.1 lett. h) pretende il modulo dell'Allegato I parte B dentro
  // la conferma. «Lo trovi nei Termini» non è fornirlo: senza, il termine per
  // recedere diventa dodici mesi e quattordici giorni (art. 53).
  const t = testoDi(con({}));
  for (const pezzo of [
    "notifichiamo il recesso",
    "Nome del/dei consumatore(i)",
    "Indirizzo del/dei consumatore(i)",
    "Cancellare la dicitura inutile",
    "Web Agency S.r.l.s.",
  ]) {
    assert.ok(t.includes(pezzo), `il modulo non contiene «${pezzo}»`);
  }
  // E non può essere imposto: l'art. 54 c.1 ammette qualunque dichiarazione.
  assert.ok(
    /non serve un modulo particolare/i.test(t),
    "la conferma deve dire che il modulo è facoltativo",
  );
});

test("con l'attivazione immediata si avvisa del pagamento proporzionale", () => {
  // È la lett. l). Senza questa frase non si può trattenere NIENTE.
  const t = testoDi(con({ attivazioneImmediata: true }));
  assert.match(t, /quota proporzionale ai giorni/i);
  assert.match(t, /prezzo totale concordato/i);
});

test("senza la spunta si rimborsa tutto, e lo si scrive", () => {
  const t = testoDi(con({ attivazioneImmediata: false }));
  assert.match(t, /l'intero importo/i);
  assert.match(t, /senza trattenere niente/i);
  assert.ok(
    !/quota proporzionale ai giorni/i.test(t),
    "senza la spunta non si può pretendere la quota proporzionale",
  );
});

test("non si scrive MAI che il recesso è perso per via della spunta", () => {
  // ⚠️ È la frase che l'AGCM contesta più spesso, ed è falsa per un servizio
  // digitale: la spunta dell'art. 51 c.8 dà il diritto di trattenere la quota
  // proporzionale, non estingue il recesso.
  for (const spunta of [true, false]) {
    const t = testoDi(con({ attivazioneImmediata: spunta }));
    assert.ok(
      !/perd(i|e|uto|erai) il diritto di recesso perch/i.test(t),
      "la conferma non può dire che il recesso è perso",
    );
    assert.ok(
      !/non hai (piu'|più) (il )?diritto di recesso/i.test(t),
      "la conferma non può negare il recesso",
    );
    assert.match(t, /14 giorni/);
  }
});

test("sull'annuale il prezzo scritto è il TOTALE dell'anno", () => {
  // La lett. e) chiede il costo totale per periodo di fatturazione: scrivere
  // l'equivalente mensile su un piano annuale è la voce che si sbaglia di più.
  const c = con({
    periodicita: "annuale",
    ricorrenteCentesimi: 7_900,
    pagatoOggiCentesimi: 7_900,
    rinnovoCentesimi: 8_900,
  });
  const prezzo = c.sezioni[1].corpo.join(" ");
  assert.match(prezzo, /79 € all'anno, IVA inclusa/);
  assert.ok(!/al mese/.test(prezzo), "sull'annuale non si scrive il prezzo mensile");
});

test("il rincaro dopo dodici mesi è annunciato, con la cifra", () => {
  assert.match(testoDi(con({ rinnovoCentesimi: 890 })), /8,90 € al mese/);
  const primi500 = testoDi(
    con({ fase: "primi500", rinnovoCentesimi: null, ricorrenteCentesimi: 590 }),
  );
  assert.ok(!/Dopo dodici mesi/.test(primi500));
  assert.match(primi500, /resta il tuo anche ai rinnovi/);
});

test("se oggi ha pagato meno, si dicono tutte e due le cifre", () => {
  const t = testoDi(con({ pagatoOggiCentesimi: 0 }));
  assert.match(t, /7,90 € al mese/);
  assert.match(t, /non ti abbiamo addebitato niente/i);
});

test("le due caselle sono citate col loro testo vero, non parafrasate", () => {
  // ⚠️ «Hai accettato le condizioni» non prova niente: la conferma deve poter
  // dimostrare CHE COSA c'era scritto sullo schermo. E l'importo dentro la
  // prima casella va riempito, altrimenti resta un segnaposto in un documento.
  const t = testoDi(con({}));
  assert.match(t, /Ho capito che questo ordine comporta l'obbligo di pagare 7,90 €/);
  assert.match(t, /Attiva Immaginia subito/);
  const senza = testoDi(con({ attivazioneImmediata: false }));
  assert.ok(!/Attiva Immaginia subito/.test(senza));
  assert.match(senza, /la casella era vuota e l'hai lasciata vuota/);
});

test("il nome arriva dal database, quindi va scappato", () => {
  const c = con({ nome: "<script>alert(1)</script>" });
  assert.ok(!c.html.includes("<script>"), "HTML iniettabile nella conferma");
  assert.ok(c.html.includes("&lt;script&gt;"));
});

test("le date sono nel fuso di Roma, non in quello del server", () => {
  // ⚠️ Su Vercel il server vive in UTC. Un ordine delle 00:30 del 10 agosto
  // ora italiana è ancora il 9 agosto in UTC — e la data dell'ordine è quella
  // da cui decorrono i quattordici giorni di recesso.
  assert.equal(dataNel("it", new Date("2026-08-09T22:30:00Z")), "10 agosto 2026");
  assert.equal(dataNel("it", new Date("2026-01-09T22:30:00Z")), "9 gennaio 2026");
  assert.match(dataNel("it", new Date("2026-08-09T22:30:00Z"), true), /00:30/);
});

test("versioneDaData legge l'etichetta italiana", () => {
  assert.equal(versioneDaData("Ultimo aggiornamento: 9 agosto 2026"), "2026-08-09");
  assert.equal(versioneDaData("Ultimo aggiornamento: 20 luglio 2026"), "2026-07-20");
  assert.equal(versioneDaData("qualcosa d'altro"), "corrente");
});

test("niente immagini caricate da noi: la mail deve restare identica nel tempo", () => {
  // È una delle condizioni perché valga come supporto durevole. Se il logo fosse
  // un `<img>` sul nostro dominio, cambiarlo domani cambierebbe una conferma
  // spedita l'anno scorso.
  assert.ok(!/<img/i.test(con({}).html), "la conferma non deve contenere immagini remote");
});

// ── E ADESSO TUTTE E TRENTADUE ──────────────────────────────────────────────

test("il caricatore conosce esattamente le lingue del prodotto", () => {
  assert.deepEqual([...LINGUE_CONFERMA].sort(), [...CODICI_LINGUA].sort());
  // ⚠️ 12/8: qui c'era `32` scritto a mano, ed e' diventato falso il giorno
  // in cui sono entrate arabo, cinese, giapponese e coreano. La cosa VERA la
  // garantisce gia' l'assert qui sopra (l'elenco combacia con CODICI_LINGUA);
  // il numero si deriva, cosi' non puo' piu' invecchiare da solo.
  assert.equal(LINGUE_CONFERMA.length, CODICI_LINGUA.length);
});

test("in ogni lingua la conferma è completa, e non resta nessun segnaposto", async () => {
  const guasti: string[] = [];
  for (const lingua of CODICI_LINGUA) {
    const testi = await testiConfermaDi(lingua);
    for (const attivazioneImmediata of [true, false]) {
      const c = costruisciConfermaOrdine(
        { ...BASE, lingua, attivazioneImmediata },
        testi,
      );
      const testo = testoDi(c);

      if (c.sezioni.length !== SEZIONI_OBBLIGATORIE) {
        guasti.push(`${lingua}: ${c.sezioni.length} sezioni invece di ${SEZIONI_OBBLIGATORIE}`);
      }
      // ⚠️ IL CONTROLLO CHE VALE PIÙ DI TUTTI. Un segnaposto rimasto vuol dire
      // che la traduzione l'ha tradotto («{amount}» invece di «{importo}») o
      // l'ha perso: il cliente riceve una graffa stampata dentro un documento
      // contrattuale, o peggio una cifra che non c'è.
      const rimasti = testo.match(/\{\w+\}/g);
      if (rimasti) guasti.push(`${lingua}: segnaposto non sostituiti — ${[...new Set(rimasti)].join(" ")}`);

      if (c.sezioni.some((s) => !s.titolo.trim() || s.corpo.some((p) => !p.trim()))) {
        guasti.push(`${lingua}: una sezione ha titolo o riga vuota`);
      }
      // Il modulo di recesso ha nove righe in tutte le lingue: è un modulo, non
      // una prosa, e perderne una vuol dire non averlo fornito.
      const modulo = c.sezioni[5];
      if (modulo.corpo.length !== 9) {
        guasti.push(`${lingua}: il modulo di recesso ha ${modulo.corpo.length} righe invece di 9`);
      }
      if (!c.oggetto.includes("Immaginia Pro")) {
        guasti.push(`${lingua}: l'oggetto non nomina il piano — «${c.oggetto}»`);
      }
      // I 14 giorni sono un numero, e restano un numero in ogni lingua.
      if (!/14/.test(c.sezioni[4].corpo.join(" "))) {
        guasti.push(`${lingua}: la sezione del recesso non nomina i 14 giorni`);
      }
    }

    // Le due varianti devono dire cose DIVERSE: se coincidessero, una delle due
    // sarebbe falsa — e quella sbagliata costa un rimborso intero o una pretesa
    // che non si può fare.
    const conSpunta = costruisciConfermaOrdine({ ...BASE, lingua, attivazioneImmediata: true }, testi);
    const senza = costruisciConfermaOrdine({ ...BASE, lingua, attivazioneImmediata: false }, testi);
    if (conSpunta.sezioni[4].corpo[3] === senza.sezioni[4].corpo[3]) {
      guasti.push(`${lingua}: con e senza spunta il recesso dice la stessa cosa`);
    }
  }
  assert.deepEqual(guasti, [], `\n${guasti.join("\n")}`);
});

test("nessuna lingua è rimasta in italiano o in inglese per sbaglio", async () => {
  // Un agente che restituisce la sorgente invariata è il guasto silenzioso di
  // un lavoro di traduzione: tutto compila, tutto passa, e il cliente riceve
  // una lingua che non è la sua.
  const inglese = await testiConfermaDi("en");
  const guasti: string[] = [];
  for (const lingua of CODICI_LINGUA) {
    const t = await testiConfermaDi(lingua);
    const lunghe = ["s5ConSpunta", "s5Continuativo", "s8Garanzia"] as const;
    if (lingua !== "it" && lunghe.every((k) => t[k] === testiIt[k])) {
      guasti.push(`${lingua}: identica all'italiano`);
    }
    if (lingua !== "en" && lunghe.every((k) => t[k] === inglese[k])) {
      guasti.push(`${lingua}: identica all'inglese`);
    }
  }
  assert.deepEqual(guasti, []);
});

test("i Termini allegati sono in italiano solo per chi legge italiano", async () => {
  // ⚠️ Il contratto esiste in due lingue: tradurne ventitré sezioni in
  // trentadue senza un avvocato sarebbe più pericoloso del problema che
  // risolve. Chi non legge né italiano né inglese riceve l'inglese, e la
  // conferma — che è nella sua lingua — glielo dice, invece di lasciarglielo
  // scoprire aprendo l'allegato.
  const italiana = con({ lingua: "it" }, await testiConfermaDi("it"));
  assert.equal(italiana.allegato.nomeFile, "termini-immaginia-it-2026-08-10.txt");

  for (const lingua of CODICI_LINGUA) {
    const c = costruisciConfermaOrdine({ ...BASE, lingua }, await testiConfermaDi(lingua));
    const atteso = lingua === "it" ? "it" : "en";
    assert.equal(
      c.allegato.nomeFile,
      `termini-immaginia-${atteso}-2026-08-10.txt`,
      `allegato sbagliato per ${lingua}`,
    );
    assert.ok(
      c.allegato.testo.length > 5_000,
      `l'allegato di ${lingua} è troppo corto per essere il contratto`,
    );
  }
});

test("le due caselle si leggono dal dizionario che le ha mostrate", async () => {
  // ⚠️ Non da una copia tradotta a parte: la conferma deve citare la stringa
  // ESATTA che `/acquista` ha reso al cliente. Se questo si rompesse, la
  // conferma citerebbe qualcosa che nessuno ha mai visto sullo schermo.
  const guasti: string[] = [];
  for (const lingua of CODICI_LINGUA) {
    const s = await spunteDi(lingua);
    if (!s.pagare?.includes("{importo}")) guasti.push(`${lingua}: la prima casella ha perso {importo}`);
    if (!s.attivazione || s.attivazione.length < 40) guasti.push(`${lingua}: la seconda casella è vuota o monca`);
    if (!/14/.test(s.attivazione)) guasti.push(`${lingua}: la seconda casella non nomina i 14 giorni`);
  }
  assert.deepEqual(guasti, []);
});

test("il locale di Stripe è una lista di permessi, non un'indovinata", () => {
  // ⚠️ Stripe rifiuta una sessione con un locale che non conosce: un pagamento
  // che non si apre. Quindi o è nell'elenco, o non si passa niente.
  const ammessi = new Set([
    "bg", "cs", "da", "de", "el", "en", "en-GB", "es", "es-419", "et", "fi",
    "fil", "fr", "fr-CA", "hr", "hu", "id", "it", "ja", "ko", "lt", "lv", "ms",
    "mt", "nb", "nl", "pl", "pt", "pt-BR", "ro", "ru", "sk", "sl", "sv", "th",
    "tr", "vi", "zh", "zh-HK", "zh-TW",
  ]);
  for (const lingua of CODICI_LINGUA) {
    const l = localeStripe(lingua);
    if (l === null) {
      assert.ok(
        SENZA_LOCALE_STRIPE.includes(lingua),
        `${lingua} non ha un locale ma non è nell'elenco dichiarato`,
      );
    } else {
      assert.ok(ammessi.has(l), `${lingua} → «${l}», che Stripe non conosce`);
    }
  }
  assert.equal(localeStripe("no"), "nb", "Stripe elenca il bokmål, non «no»");
  assert.equal(localeStripe("be"), null);
});

// ─────────────────────────────────────────────────────────────────────────────
// E ADESSO IL CONFINE VERO: LA MAIL PARTE DAVVERO, CON L'ALLEGATO DENTRO
//
// Stessa scelta di `tests/ticket-avviso.test.ts`: un server SMTP vero su una
// porta libera, e si legge quello che arriva dall'altra parte del socket. Qui
// serve ancora di più — l'allegato è la parte nuova del trasporto, ed è
// esattamente la parte che una prova sulla composizione non vedrebbe.
// ─────────────────────────────────────────────────────────────────────────────

const smtpFinto = async (): Promise<{
  porta: number;
  messaggi: string[];
  chiudi: () => Promise<void>;
}> => {
  const messaggi: string[] = [];
  const server = net.createServer((sock) => {
    let inDati = false;
    let buffer = "";
    sock.write("220 immaginia-test\r\n");
    sock.on("data", (chunk) => {
      const testo = chunk.toString("utf8");
      if (inDati) {
        buffer += testo;
        const fine = buffer.indexOf("\r\n.\r\n");
        if (fine >= 0) {
          messaggi.push(buffer.slice(0, fine));
          inDati = false;
          buffer = "";
          sock.write("250 OK\r\n");
        }
        return;
      }
      for (const riga of testo.split("\r\n").filter(Boolean)) {
        const cmd = riga.slice(0, 4).toUpperCase();
        if (cmd === "EHLO" || cmd === "HELO") sock.write("250-immaginia-test\r\n250 OK\r\n");
        else if (cmd === "DATA") {
          inDati = true;
          sock.write("354 vai\r\n");
        } else if (cmd === "QUIT") {
          sock.write("221 ciao\r\n");
          sock.end();
        } else sock.write("250 OK\r\n");
      }
    });
    sock.on("error", () => {});
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  return {
    porta: (server.address() as net.AddressInfo).port,
    messaggi,
    chiudi: () => new Promise<void>((ok) => server.close(() => ok())),
  };
};

test("la conferma esce dal socket con i Termini allegati", async () => {
  const posta = await smtpFinto();
  const salva = { ...process.env };
  try {
    process.env.SMTP_HOST = "127.0.0.1";
    process.env.SMTP_PORT = String(posta.porta);
    process.env.SMTP_USER = "";
    process.env.SMTP_PASS = "";
    process.env.EMAIL_FROM = "Immaginia <info@immaginia.test>";
    delete process.env.RESEND_API_KEY;

    const { sendOrderConfirmationEmail } = await import("../src/lib/send-email");
    // Una in italiano e una in polacco: la seconda prova che la lingua arriva
    // fino al trasporto, e che l'allegato cambia con lei.
    assert.equal(await sendOrderConfirmationEmail("giulia@example.test", BASE), true);
    assert.equal(
      await sendOrderConfirmationEmail("jan@example.test", { ...BASE, lingua: "pl" }),
      true,
    );

    assert.equal(posta.messaggi.length, 2);
    const [italiana, polacca] = posta.messaggi;
    assert.match(italiana, /To: giulia@example\.test/);
    // Il messaggio è a più parti proprio perché porta l'allegato.
    assert.match(italiana, /multipart\/mixed/i);
    assert.match(italiana, /termini-immaginia-it-2026-08-10\.txt/);
    assert.match(italiana, /Termini di Servizio/i);

    assert.match(polacca, /To: jan@example\.test/);
    assert.match(polacca, /termini-immaginia-en-2026-08-10\.txt/);
  } finally {
    process.env = salva;
    await posta.chiudi();
  }
});
