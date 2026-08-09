import assert from "node:assert/strict";
import net from "node:net";
import test from "node:test";

import {
  VOCI_OBBLIGATORIE,
  costruisciConfermaOrdine,
  dataItaliana,
  versioneDaData,
  type DatiConferma,
} from "../src/features/legal/conferma-ordine";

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
// ─────────────────────────────────────────────────────────────────────────────

const BASE: DatiConferma = {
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
  terminiVersione: "2026-08-08",
  urlBase: "https://www.immaginia.com",
};

const con = (p: Partial<DatiConferma>) => costruisciConfermaOrdine({ ...BASE, ...p });

/** Tutto il testo delle sezioni in un blocco solo, per cercarci dentro. */
const testoDi = (c: ReturnType<typeof costruisciConfermaOrdine>) =>
  c.sezioni.map((s) => [s.titolo, ...s.corpo].join("\n")).join("\n");

test("ci sono tutte le voci obbligatorie, e stanno anche nell'HTML", () => {
  const c = con({});
  for (const voce of VOCI_OBBLIGATORIE) {
    assert.ok(
      c.sezioni.some((s) => s.titolo === voce),
      `manca la sezione «${voce}»`,
    );
    assert.ok(c.html.includes(voce), `«${voce}» non arriva nell'HTML`);
  }
  // Nessuna sezione vuota: un titolo senza corpo è una voce non fornita.
  // Si misura il totale, non la singola riga — il modulo di recesso è fatto di
  // etichette da compilare, e «Data:» è corta di suo.
  for (const s of c.sezioni) {
    assert.ok(s.corpo.length > 0, `sezione senza corpo: ${s.titolo}`);
    assert.ok(s.corpo.every((p) => p.trim().length > 0), `riga vuota in ${s.titolo}`);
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
  // ⚠️ E non deve comparire la pretesa opposta: chi non ha chiesto l'attivazione
  // anticipata non paga i giorni usati.
  assert.ok(
    !/quota proporzionale ai giorni/i.test(t),
    "senza la spunta non si può pretendere la quota proporzionale",
  );
});

test("non si scrive MAI che il recesso è perso per via della spunta", () => {
  // ⚠️ È la frase che l'AGCM contesta più spesso, ed è falsa per un servizio
  // digitale: la spunta dell'art. 51 c.8 dà il diritto di trattenere la quota
  // proporzionale, non estingue il recesso. Si prova su entrambe le varianti.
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
  const t = testoDi(con({ periodicita: "annuale", ricorrenteCentesimi: 7_900, pagatoOggiCentesimi: 7_900, rinnovoCentesimi: 8_900 }));
  assert.match(t, /79 € all'anno, IVA inclusa/);
  assert.ok(!/al mese/.test(t.split("Quanto costa")[1].split("Quando parte")[0]));
});

test("il rincaro dopo dodici mesi è annunciato, con la cifra", () => {
  assert.match(testoDi(con({ rinnovoCentesimi: 890 })), /8,90 € al mese/);
  // E chi non lo subisce non se lo sente annunciare.
  const primi500 = testoDi(con({ fase: "primi500", rinnovoCentesimi: null, ricorrenteCentesimi: 590 }));
  assert.ok(!/Dopo dodici mesi/.test(primi500));
  assert.match(primi500, /resta il tuo anche ai rinnovi/);
});

test("se oggi ha pagato meno, si dicono tutte e due le cifre", () => {
  // Un premio referral può azzerare l'addebito: scrivere «hai pagato 7,90» sarebbe
  // falso, scrivere «il servizio costa 0» lo sarebbe altrettanto.
  const t = testoDi(con({ pagatoOggiCentesimi: 0 }));
  assert.match(t, /7,90 € al mese/);
  assert.match(t, /non ti abbiamo addebitato niente/i);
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
  assert.equal(dataItaliana(new Date("2026-08-09T22:30:00Z")), "10 agosto 2026");
  assert.equal(dataItaliana(new Date("2026-01-09T22:30:00Z")), "9 gennaio 2026");
  assert.match(dataItaliana(new Date("2026-08-09T22:30:00Z"), true), /alle 00:30/);
});

test("i Termini sono allegati, con la versione nel nome del file", () => {
  // ⚠️ Allegati e non collegati: un collegamento non è un supporto durevole
  // (Corte di giustizia, C-49/11), e fra otto mesi non direbbe più quale testo
  // era applicabile il giorno dell'acquisto.
  const c = con({});
  assert.equal(c.allegato.nomeFile, "termini-immaginia-2026-08-08.txt");
  assert.ok(c.allegato.testo.length > 5_000, "l'allegato è troppo corto per essere il contratto");
  for (const parola of ["recesso", "rimborso", "rinnovo", "disdet"]) {
    assert.ok(c.allegato.testo.toLowerCase().includes(parola), `l'allegato non nomina «${parola}»`);
  }
  assert.match(testoDi(c), /allegat/i);
});

test("versioneDaData legge l'etichetta italiana", () => {
  assert.equal(versioneDaData("Ultimo aggiornamento: 8 agosto 2026"), "2026-08-08");
  assert.equal(versioneDaData("Ultimo aggiornamento: 20 luglio 2026"), "2026-07-20");
  assert.equal(versioneDaData("qualcosa d'altro"), "corrente");
});

test("l'oggetto dice che cosa è, senza aprirla", () => {
  assert.equal(con({}).oggetto, "Conferma d'ordine — Immaginia Pro mensile");
  assert.equal(
    con({ piano: "ultra", periodicita: "annuale" }).oggetto,
    "Conferma d'ordine — Immaginia Ultra annuale",
  );
});

test("niente immagini caricate da noi: la mail deve restare identica nel tempo", () => {
  // È una delle condizioni perché valga come supporto durevole. Se il logo fosse
  // un `<img>` sul nostro dominio, cambiarlo domani cambierebbe una conferma
  // spedita l'anno scorso.
  assert.ok(!/<img/i.test(con({}).html), "la conferma non deve contenere immagini remote");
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
    const partita = await sendOrderConfirmationEmail("giulia@example.test", BASE);
    assert.equal(partita, true, "la conferma non è partita");

    assert.equal(posta.messaggi.length, 1);
    const grezzo = posta.messaggi[0];
    assert.match(grezzo, /To: giulia@example\.test/);
    // Il messaggio è a più parti proprio perché porta l'allegato.
    assert.match(grezzo, /multipart\/mixed/i);
    assert.match(grezzo, /termini-immaginia-2026-08-08\.txt/);
    // E il contratto c'è davvero, non solo il suo nome: `filename=` sta
    // nell'intestazione, questa parola sta nel corpo dell'allegato.
    assert.match(grezzo, /Termini di Servizio/i);
  } finally {
    process.env = salva;
    await posta.chiudi();
  }
});
