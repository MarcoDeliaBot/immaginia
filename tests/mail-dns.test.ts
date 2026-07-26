import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  DKIM_SELECTORS,
  checkMailDns,
  mailDnsVerdict,
  type MailDnsFacts,
} from "../src/lib/mail-dns";

// Lo stato reale di immaginia.com il 26/7: nessuna autenticazione. È il caso
// che ha fatto sparire la prima email di prova, quindi è il caso da tenere
// sotto test — non un esempio inventato.
const nudo: MailDnsFacts = {
  txt: ["google-site-verification=Zt-tf_1e7"],
  dmarc: [],
  dkimSelettori: [],
  ip: "77.39.213.118",
};

const completo: MailDnsFacts = {
  txt: ["v=spf1 a mx ip4:77.39.213.118 ~all"],
  dmarc: ["v=DMARC1; p=none"],
  dkimSelettori: ["default"],
  ip: "77.39.213.118",
};

const check = (facts: MailDnsFacts, id: "spf" | "dkim" | "dmarc") =>
  checkMailDns(facts).find((entry) => entry.id === id)!;

describe("SPF", () => {
  it("assente: lo dice, e dice anche che è la causa più probabile", () => {
    const spf = check(nudo, "spf");
    assert.equal(spf.stato, "assente");
    assert.match(spf.spiegazione, /Gmail/);
  });

  it("il valore suggerito include l'IP del server, quando lo conosciamo", () => {
    assert.equal(check(nudo, "spf").daScrivere, "v=spf1 a mx ip4:77.39.213.118 ~all");
  });

  it("senza IP il suggerimento resta valido, solo più generico", () => {
    assert.equal(
      check({ ...nudo, ip: null }, "spf").daScrivere,
      "v=spf1 a mx ~all",
    );
  });

  it("suggerisce sempre ~all e mai -all: una dimenticanza non deve far sparire la posta", () => {
    for (const facts of [nudo, { ...nudo, ip: null }]) {
      const suggerito = check(facts, "spf").daScrivere!;
      assert.ok(suggerito.endsWith("~all"), suggerito);
      assert.ok(!suggerito.includes("-all"), suggerito);
    }
  });

  it("un SPF esistente con -all viene segnalato come rischioso, non come errore", () => {
    const spf = check({ ...nudo, txt: ["v=spf1 a mx -all"] }, "spf");
    assert.equal(spf.stato, "sospetto");
    assert.match(spf.spiegazione, /~all/);
  });

  it("un SPF tollerante è a posto", () => {
    assert.equal(check(completo, "spf").stato, "ok");
  });

  it("non si confonde con gli altri TXT del dominio", () => {
    const spf = check(
      { ...nudo, txt: ["google-site-verification=x", "v=spf1 mx ~all"] },
      "spf",
    );
    assert.equal(spf.stato, "ok");
    assert.equal(spf.trovato, "v=spf1 mx ~all");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// LA TRAPPOLA DEL PANNELLO DI CONTROLLO (26/7).
//
// L'SPF di immaginia.com era in Plesk dalle 13:00 — visibile, corretto,
// inutile: Plesk non è autoritativo, e la zona vera stava su dns4userver.com.
// Marco l'ha dato per fatto e ha continuato a ricevere rimbalzi per due ore.
// Il messaggio giusto qui non è «scrivilo» ma «spostalo»: sono due azioni
// diverse, e dire quella sbagliata fa perdere un altro pomeriggio.
// ─────────────────────────────────────────────────────────────────────────────
describe("SPF presente solo nel pannello del server", () => {
  const soloPlesk: MailDnsFacts = {
    ...nudo,
    txtServerPosta: [
      "google-site-verification=Zt-tf_1e7",
      "v=spf1 +a +mx +a:v02mup-primosugoogl.sphostserver.com -all",
    ],
  };

  it("si riconosce, e si dice che va SPOSTATO e non riscritto", () => {
    const spf = check(soloPlesk, "spf");
    assert.equal(spf.stato, "assente");
    assert.match(spf.spiegazione, /non è autoritativo|autoritativ/i);
    assert.match(spf.trovato ?? "", /^v=spf1/);
  });

  it("il valore proposto è QUELLO già scritto, con -all ammorbidito in ~all", () => {
    assert.equal(
      check(soloPlesk, "spf").daScrivere,
      "v=spf1 +a +mx +a:v02mup-primosugoogl.sphostserver.com ~all",
    );
  });

  it("il verdetto parla di spostare, non di mancanza", () => {
    const v = mailDnsVerdict(checkMailDns(soloPlesk));
    assert.equal(v.grave, true);
    assert.match(v.testo, /spostato|spostare/i);
    assert.ok(!/Mancano sia SPF sia DKIM/.test(v.testo));
  });

  it("se il record c'è nella zona vera, quello sul server non conta più", () => {
    const spf = check({ ...soloPlesk, txt: ["v=spf1 a mx ~all"] }, "spf");
    assert.equal(spf.stato, "ok");
  });

  it("un pannello senza SPF non attiva la diagnosi speciale", () => {
    const spf = check({ ...nudo, txtServerPosta: ["altro=valore"] }, "spf");
    assert.equal(spf.stato, "assente");
    assert.equal(spf.trovato, undefined);
    assert.match(spf.spiegazione, /Nessun record SPF/);
  });
});

describe("DKIM", () => {
  it("assente: si dice dove si genera, perché il valore non possiamo darlo noi", () => {
    const dkim = check(nudo, "dkim");
    assert.equal(dkim.stato, "assente");
    assert.equal(dkim.daScrivere, undefined);
    assert.match(dkim.spiegazione, /Plesk/);
  });

  it("presente: si elencano i selettori trovati", () => {
    assert.equal(check(completo, "dkim").trovato, "default._domainkey");
  });

  it("i selettori tentati coprono Plesk, cPanel e Google", () => {
    for (const atteso of ["default", "plesk", "google", "selector1"]) {
      assert.ok(DKIM_SELECTORS.includes(atteso as never), atteso);
    }
  });
});

describe("DMARC", () => {
  it("assente: si suggerisce p=none, che non rischia nulla", () => {
    const dmarc = check(nudo, "dmarc");
    assert.equal(dmarc.stato, "assente");
    assert.match(dmarc.daScrivere!, /p=none/);
  });

  it("un TXT che non è DMARC non conta come DMARC", () => {
    assert.equal(check({ ...nudo, dmarc: ["qualcosa=altro"] }, "dmarc").stato, "assente");
  });

  it("presente: riconosciuto", () => {
    assert.equal(check(completo, "dmarc").stato, "ok");
  });
});

describe("verdetto in una frase", () => {
  it("né SPF né DKIM: si dice che le email NON arrivano, non che finiscono nello spam", () => {
    const v = mailDnsVerdict(checkMailDns(nudo));
    assert.equal(v.grave, true);
    assert.match(v.testo, /scartano|non finiscono nemmeno nello spam/i);
  });

  it("solo uno dei due: il problema si riduce allo spam, e si dice così", () => {
    const v = mailDnsVerdict(
      checkMailDns({ ...nudo, dkimSelettori: ["default"] }),
    );
    assert.equal(v.grave, true);
    assert.match(v.testo, /spam/i);
    assert.ok(!/non finiscono nemmeno/i.test(v.testo));
  });

  it("tutto a posto: si manda a cercare la causa altrove, invece di lasciare in dubbio", () => {
    const v = mailDnsVerdict(checkMailDns(completo));
    assert.equal(v.grave, false);
    assert.match(v.testo, /altrove/i);
  });

  it("un -all rischioso non viene declassato a «tutto a posto»", () => {
    const v = mailDnsVerdict(
      checkMailDns({ ...completo, txt: ["v=spf1 a mx -all"] }),
    );
    assert.equal(v.grave, false);
    assert.match(v.testo, /rischioso/i);
  });
});
