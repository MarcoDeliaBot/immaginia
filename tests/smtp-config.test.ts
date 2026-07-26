import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  EMPTY_SMTP,
  SMTP_PORTS,
  describeSmtp,
  extractEmail,
  mergeSmtp,
  smtpWarnings,
  validateSmtp,
  type SmtpConfig,
} from "../src/lib/smtp-config";

const valid: SmtpConfig = {
  host: "smtp.immaginia.com",
  port: 465,
  user: "info@immaginia.com",
  pass: "segreta",
  from: "Immaginia <info@immaginia.com>",
  secure: true,
  allowSelfSigned: false,
};

describe("mittente", () => {
  it("accetta l'indirizzo nudo e la forma con il nome", () => {
    assert.equal(extractEmail("info@immaginia.com"), "info@immaginia.com");
    assert.equal(extractEmail("Immaginia <info@immaginia.com>"), "info@immaginia.com");
  });

  it("rifiuta ciò che non è un indirizzo", () => {
    for (const bad of ["", "Immaginia", "info@", "@immaginia.com", "info@immaginia"]) {
      assert.equal(extractEmail(bad), null, bad);
    }
  });
});

describe("validazione", () => {
  it("una configurazione completa passa", () => {
    const result = validateSmtp(valid);
    assert.equal(result.ok, true);
  });

  it("senza server non si può inviare, e lo dice", () => {
    const result = validateSmtp({ ...valid, host: "" });
    assert.equal(result.ok, false);
    if (!result.ok) assert.ok(result.errors.some((e) => /server/i.test(e)));
  });

  it("il server è un nome di macchina, non un indirizzo email", () => {
    const result = validateSmtp({ ...valid, host: "info@smtp.immaginia.com" });
    assert.equal(result.ok, false);
    if (!result.ok) assert.ok(result.errors.some((e) => /chiocciole/i.test(e)));
  });

  it("una porta assurda viene rifiutata", () => {
    for (const port of [0, -1, 70_000, 3.5, Number.NaN]) {
      assert.equal(validateSmtp({ ...valid, port }).ok, false, String(port));
    }
  });

  it("un mittente non valido viene rifiutato con la forma giusta suggerita", () => {
    const result = validateSmtp({ ...valid, from: "Immaginia" });
    assert.equal(result.ok, false);
    if (!result.ok) assert.ok(result.errors.some((e) => e.includes("tuodominio.it")));
  });

  it("utente senza password è quasi sempre una dimenticanza", () => {
    const result = validateSmtp({ ...valid, pass: "" });
    assert.equal(result.ok, false);
    if (!result.ok) assert.ok(result.errors.some((e) => /password/i.test(e)));
  });

  it("nessun utente e nessuna password è invece legittimo", () => {
    assert.equal(validateSmtp({ ...valid, user: "", pass: "" }).ok, true);
  });

  it("la cifratura la decide la porta, non una spunta a caso", () => {
    const su465 = validateSmtp({ ...valid, port: 465, secure: false });
    const su587 = validateSmtp({ ...valid, port: 587, secure: true });
    if (su465.ok) assert.equal(su465.config.secure, true);
    if (su587.ok) assert.equal(su587.config.secure, false);
  });

  it("ogni errore è una frase leggibile, non un codice", () => {
    const result = validateSmtp({});
    assert.equal(result.ok, false);
    if (!result.ok) {
      for (const error of result.errors) assert.ok(error.length > 20, error);
    }
  });
});

describe("password che non si cancella per sbaglio", () => {
  it("salvare senza toccare la password conserva quella esistente", () => {
    const merged = mergeSmtp(valid, { host: "nuovo.host.it", pass: "" });
    assert.equal(merged.pass, "segreta");
    assert.equal(merged.host, "nuovo.host.it");
  });

  it("una password nuova sostituisce la vecchia", () => {
    assert.equal(mergeSmtp(valid, { pass: "nuova" }).pass, "nuova");
  });
});

describe("che cosa si mostra", () => {
  it("la password non esce mai: solo un sì o un no", () => {
    const shown = describeSmtp(valid);
    assert.equal(shown.hasPassword, true);
    assert.equal(JSON.stringify(shown).includes("segreta"), false);
  });

  it("senza server la configurazione non risulta pronta", () => {
    assert.equal(describeSmtp(EMPTY_SMTP).configured, false);
  });
});

describe("avvisi che non bloccano", () => {
  it("la porta 25 viene segnalata", () => {
    const notes = smtpWarnings({ ...valid, port: 25 });
    assert.ok(notes.some((n) => n.includes("25")));
  });

  it("senza utente si spiega che l'invio dipende dall'indirizzo IP", () => {
    const notes = smtpWarnings({ ...valid, user: "", pass: "" });
    assert.ok(notes.some((n) => /IP/.test(n)));
  });

  it("mittente e server su domini diversi: si avvisa di SPF e DKIM", () => {
    const notes = smtpWarnings({ ...valid, host: "smtp.altrodominio.com" });
    assert.ok(notes.some((n) => n.includes("SPF")));
  });

  it("una configurazione coerente non produce allarmi inutili", () => {
    assert.deepEqual(smtpWarnings(valid), []);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// La deroga sul certificato è l'unica impostazione che *abbassa* una difesa.
// Questi test esistono per una ragione sola: renderla impossibile da accendere
// per distrazione. Devono restare severi anche se un domani infastidiscono.
// ─────────────────────────────────────────────────────────────────────────────
describe("deroga sul certificato TLS", () => {
  it("è spenta se non la si chiede", () => {
    const check = validateSmtp({ ...valid, allowSelfSigned: undefined });
    assert.ok(check.ok && check.config.allowSelfSigned === false);
  });

  it("si accende solo con un vero `true`, non con un valore che gli somiglia", () => {
    for (const bugia of ["true", 1, "1", "si", {}, []] as unknown[]) {
      const check = validateSmtp({
        ...valid,
        allowSelfSigned: bugia as boolean,
      });
      assert.ok(check.ok && check.config.allowSelfSigned === false, String(bugia));
    }
    const acceso = validateSmtp({ ...valid, allowSelfSigned: true });
    assert.ok(acceso.ok && acceso.config.allowSelfSigned === true);
  });

  it("quando è accesa lo si dice, e si dice anche che cosa si perde", () => {
    const notes = smtpWarnings({ ...valid, allowSelfSigned: true });
    const testo = notes.join(" ");
    assert.ok(notes.length >= 1);
    assert.match(testo, /cifrata/i);
    assert.match(testo, /non verificato|nessuno garantisce/i);
  });

  it("da spenta non aggiunge rumore", () => {
    assert.deepEqual(smtpWarnings({ ...valid, allowSelfSigned: false }), []);
  });

  it("`describeSmtp` la riporta al pannello: una spunta invisibile è peggio di nessuna spunta", () => {
    assert.equal(describeSmtp({ ...valid, allowSelfSigned: true }).allowSelfSigned, true);
    assert.equal(describeSmtp(valid).allowSelfSigned, false);
  });
});

describe("porte offerte", () => {
  it("sono quelle che si usano davvero, ognuna spiegata", () => {
    assert.deepEqual(SMTP_PORTS.map((p) => p.port), [465, 587, 25]);
    for (const entry of SMTP_PORTS) assert.ok(entry.label.length > 8, entry.label);
  });
});
