import assert from "node:assert/strict";
import net from "node:net";
import test from "node:test";

import { destinatarioAvviso, linkTicket } from "../src/lib/server/ticket-avviso";

// ─────────────────────────────────────────────────────────────────────────────
// L'AVVISO CHE UN TICKET È ARRIVATO (voce 59, 6/8 — chiesta da Marco)
//
// ⚠️ LA VOCE DICE CHE IL CONFINE È «UNA MAIL DAVVERO RECAPITATA, non una
// funzione che la comporrebbe». Quindi qui non si simula `sendMail`: si apre un
// **server SMTP vero** su una porta libera, si manda l'avviso e si legge il
// messaggio arrivato dall'altra parte del socket. Se domani qualcuno rompe la
// composizione, il trasporto o lo scappamento, questo test se ne accorge — una
// prova che intercetta la propria chiamata direbbe solo «l'ho chiamata».
//
// È la stessa lezione di `page.route("**/api/auth/session**")` del 3/8 in una
// forma diversa: intercettare la cosa che si vuole provare non prova niente.
// ─────────────────────────────────────────────────────────────────────────────

// ── SI DECODIFICA PER DAVVERO, NON A OCCHIO ─────────────────────────────────
// ⚠️ La prima versione di questo test sostituiva `=3D` con `=` «per leggere
// meglio», e così trasformava `onerror=3Dalert` in `onerror=alert`: gridava a
// un XSS che si era inventata da sola. Il soggetto poi è codificato a parole
// (`=?UTF-8?Q?…?=`) e un `includes` non lo trova mai — la prima stesura
// falliva lì, con la mail perfettamente corretta.
const daQuotedPrintable = (testo: string): string => {
  const unito = testo.replace(/=\r?\n/g, "");
  const byte: number[] = [];
  for (let i = 0; i < unito.length; i++) {
    if (unito[i] === "=" && /^[0-9A-Fa-f]{2}$/.test(unito.slice(i + 1, i + 3))) {
      byte.push(parseInt(unito.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      byte.push(unito.charCodeAt(i));
    }
  }
  return Buffer.from(byte).toString("utf8");
};

/** Il soggetto in chiaro. Nelle intestazioni il Q-encoding usa `_` per lo spazio. */
const soggetto = (messaggio: string): string => {
  const righe = messaggio.split(/\r?\n/);
  const i = righe.findIndex((r) => r.startsWith("Subject:"));
  if (i < 0) return "";
  let grezzo = righe[i].slice("Subject:".length).trim();
  for (let k = i + 1; k < righe.length && /^\s+\S/.test(righe[k]); k++) {
    grezzo += righe[k].trim();
  }
  return daQuotedPrintable(
    grezzo.replace(/=\?UTF-8\?Q\?/gi, "").replace(/\?=/g, "").replace(/_/g, " "),
  ).trim();
};

/** Un server SMTP minimo: parla quanto basta perché nodemailer consegni. */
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
  const porta = (server.address() as net.AddressInfo).port;
  return {
    porta,
    messaggi,
    chiudi: () => new Promise<void>((ok) => server.close(() => ok())),
  };
};

/** Prepara l'ambiente per un invio verso il server finto, e lo rimette com'era. */
const conPosta = async (
  porta: number | null,
  corpo: () => Promise<void>,
): Promise<void> => {
  const salva = { ...process.env };
  try {
    if (porta === null) {
      delete process.env.SMTP_HOST;
    } else {
      process.env.SMTP_HOST = "127.0.0.1";
      process.env.SMTP_PORT = String(porta);
    }
    process.env.SMTP_USER = "";
    process.env.SMTP_PASS = "";
    process.env.EMAIL_FROM = "Immaginia <info@immaginia.test>";
    process.env.SUPERUSER_EMAIL = "marco@immaginia.test";
    delete process.env.SUPPORT_ALERT_TO;
    delete process.env.RESEND_API_KEY;
    await corpo();
  } finally {
    process.env = salva;
  }
};

test("il destinatario: SUPPORT_ALERT_TO vince, il superuser è la riserva", () => {
  assert.equal(
    destinatarioAvviso({ SUPPORT_ALERT_TO: "a@x.it", SUPERUSER_EMAIL: "b@x.it" }),
    "a@x.it",
  );
  assert.equal(destinatarioAvviso({ SUPERUSER_EMAIL: "b@x.it" }), "b@x.it");
  // ⚠️ Senza nessuno dei due si torna `null` invece di inventare un indirizzo:
  // un avviso spedito a caso è peggio di un avviso non spedito.
  assert.equal(destinatarioAvviso({}), null);
  assert.equal(destinatarioAvviso({ SUPPORT_ALERT_TO: "   " }), null);
});

test("il link al ticket è assoluto, e non raddoppia la barra", () => {
  assert.equal(
    linkTicket("abc", { NEXT_PUBLIC_APP_URL: "https://www.immaginia.com/" }),
    "https://www.immaginia.com/admin/tickets?id=abc",
  );
  // Senza la variabile si cade sul dominio vero: in una mail un link relativo
  // non è un link.
  assert.ok(linkTicket("abc", {}).startsWith("https://www.immaginia.com/"));
  assert.ok(linkTicket("a b&c", {}).includes("a%20b%26c"));
});

test("l'avviso arriva DAVVERO a un server SMTP, con oggetto, messaggio e link", async () => {
  const posta = await smtpFinto();
  try {
    await conPosta(posta.porta, async () => {
      const { avvisaDelTicket } = await import("../src/lib/server/ticket-avviso");
      const ok = await avvisaDelTicket({
        id: "t-1",
        oggetto: "Progetto scomparso",
        categoria: "bug",
        priorita: "media",
        daEmail: "federico@example.test",
        messaggio: "Lo sposto nel cestino e non c'è più",
      });
      assert.equal(ok, true, "la mail non è partita");
      assert.equal(posta.messaggi.length, 1, "il server non ha ricevuto niente");

      const m = posta.messaggi[0];
      assert.ok(m.includes("marco@immaginia.test"), "destinatario mancante");
      const ogg = soggetto(m);
      assert.ok(ogg.includes("Progetto scomparso"), `oggetto letto: «${ogg}»`);

      const corpo = daQuotedPrintable(m);
      // Il testo del cliente per intero: la voce 59 dice che l'indagine parte
      // da lì, e una mail che obbliga ad aprire il pannello per sapere di cosa
      // si tratta si rimanda a dopo — cioè a mai.
      assert.ok(corpo.includes("cestino"), "il messaggio del cliente non è nel corpo");
      assert.ok(corpo.includes("federico@example.test"), "manca chi ha scritto");
      assert.ok(corpo.includes("/admin/tickets?id=t-1"), "manca il link al ticket");
      // Il piede giusto: chi riceve questa mail non «fa parte di un progetto».
      assert.ok(corpo.includes("riferimento dell'assistenza"), "piè di pagina sbagliato");
    });
  } finally {
    await posta.chiudi();
  }
});

test("la categoria «account» alza la priorità, e si vede nel soggetto", async () => {
  const posta = await smtpFinto();
  try {
    await conPosta(posta.porta, async () => {
      const { avvisaDelTicket } = await import("../src/lib/server/ticket-avviso");
      await avvisaDelTicket({
        id: "t-9",
        oggetto: "Non entro più",
        categoria: "account",
        priorita: "alta",
        daEmail: null,
        messaggio: "la password non funziona",
      });
      const ogg = soggetto(posta.messaggi[0] ?? "");
      // Serve a distinguerlo nella posta senza aprirlo: è l'unica cosa che
      // cambia l'ordine in cui si fanno le cose.
      assert.ok(ogg.startsWith("[urgente]"), `oggetto letto: «${ogg}»`);
    });
  } finally {
    await posta.chiudi();
  }
});

test("il testo del cliente non diventa HTML nella casella di Marco", async () => {
  const posta = await smtpFinto();
  try {
    await conPosta(posta.porta, async () => {
      const { avvisaDelTicket } = await import("../src/lib/server/ticket-avviso");
      await avvisaDelTicket({
        id: "t-2",
        // ⚠️ Arriva grezzo da un `textarea` pubblico: se finisse in HTML,
        // aprirebbe una porta dentro la posta del proprietario.
        oggetto: "<img src=x onerror=alert(1)>",
        categoria: "bug",
        priorita: "media",
        daEmail: null,
        messaggio: "<script>rubaTutto()</script>",
      });
      const corpo = daQuotedPrintable(posta.messaggi[0] ?? "");
      // ⚠️ Ciò che rende innocuo il testo è che `<` e `>` NON arrivino come
      // tag. `onerror=alert(1)` come testo semplice non apre niente: cercarlo
      // sarebbe una prova che fallisce per il motivo sbagliato — ed è
      // esattamente l'errore che ha fatto la prima stesura di questo test.
      assert.ok(!corpo.includes("<script>"), "il tag è passato intero");
      assert.ok(!corpo.includes("<img "), "il tag immagine è passato intero");
      assert.ok(corpo.includes("&lt;script&gt;"), "lo scappamento del corpo non c'è");
      assert.ok(corpo.includes("&lt;img"), "lo scappamento dell'oggetto non c'è");
    });
  } finally {
    await posta.chiudi();
  }
});

test("fuori da una richiesta `programmaAvviso` non lancia, e la mail parte lo stesso", async () => {
  // ⚠️ È IL DIFETTO DEL 6/8 SERA, e nasce da un `void` che in locale
  // funzionava: su Vercel la funzione viene **congelata appena risponde**, e
  // una promessa lasciata andare può non finire mai. Ora c'è `after()`, che
  // tiene viva la funzione — ma `after()` **lancia** fuori da una richiesta.
  // Se lanciasse dentro la rotta, il `catch` risponderebbe 503 per un ticket
  // già scritto: un avviso perso diventerebbe un ticket che sembra fallito.
  // Qui si è fuori da ogni richiesta, quindi si prova esattamente quel ramo.
  const posta = await smtpFinto();
  try {
    await conPosta(posta.porta, async () => {
      const { programmaAvviso } = await import("../src/lib/server/ticket-avviso");
      assert.doesNotThrow(() =>
        programmaAvviso({
          id: "t-5",
          oggetto: "Fuori richiesta",
          categoria: "altro",
          priorita: "media",
          daEmail: null,
          messaggio: "deve partire lo stesso",
        }),
      );
      // La ricaduta è asincrona: si aspetta che il server finto riceva.
      const scadenza = Date.now() + 5_000;
      while (posta.messaggi.length === 0 && Date.now() < scadenza) {
        await new Promise((ok) => setTimeout(ok, 50));
      }
      assert.equal(posta.messaggi.length, 1, "la ricaduta non ha spedito niente");
      assert.ok(daQuotedPrintable(posta.messaggi[0]).includes("deve partire lo stesso"));
    });
  } finally {
    await posta.chiudi();
  }
});

test("senza destinatario non parte niente, e non esplode", async () => {
  const salva = { ...process.env };
  try {
    delete process.env.SUPPORT_ALERT_TO;
    delete process.env.SUPERUSER_EMAIL;
    const { avvisaDelTicket } = await import("../src/lib/server/ticket-avviso");
    assert.equal(
      await avvisaDelTicket({
        id: "t-3",
        oggetto: "x",
        categoria: "altro",
        priorita: "media",
        daEmail: null,
        messaggio: "y",
      }),
      false,
    );
  } finally {
    process.env = salva;
  }
});

test("una posta irraggiungibile NON fa fallire l'avviso in modo rumoroso", async () => {
  // Porta chiusa di proposito. Deve tornare `false`, non lanciare: chi chiama
  // non lo aspetta, e il ticket è già salvo nel database.
  await conPosta(1, async () => {
    const { avvisaDelTicket } = await import("../src/lib/server/ticket-avviso");
    assert.equal(
      await avvisaDelTicket({
        id: "t-4",
        oggetto: "x",
        categoria: "altro",
        priorita: "media",
        daEmail: null,
        messaggio: "y",
      }),
      false,
    );
  });
});
