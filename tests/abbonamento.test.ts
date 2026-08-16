// Prove della regola «questa persona può usare il Pro?» (2/8).
//
// ── PERCHÉ ESISTE QUESTO FILE ──
// Marco ha chiesto i modelli riservati agli abbonati. Il flag e il badge
// c'erano già dal 21/7; mancava il controllo nel server. Andando a scriverlo è
// venuto fuori il motivo per cui non bastava una riga:
//
//   **«ha il Pro» aveva DUE definizioni, e non lo sapeva nessuno.**
//
// Il client chiede `/api/subscriptions/current`, che PRIMA di guardare il
// database applica due scorciatoie — la beta aperta e un'allowlist di email —
// mentre l'unico lettore lato server (`haPro` in `spazio.ts`) non conosceva né
// l'una né l'altra e leggeva solo la riga `subscription`.
//
// ⚠️ **AGGIORNAMENTO 8/8 (blocco 3):** `haPro` non esiste più. Al suo posto c'è
// `pianoPerLeQuote()`, che parte dall'unico risolutore `pianoDi` e ne toglie
// **solo la beta** — l'unica generosità che nessuno ha deciso caso per caso, e
// l'unica che arriverebbe in fattura. Le due definizioni divergenti descritte
// qui sopra sono diventate una, con un asse dichiarato invece che implicito.
//
// Il guasto che ne sarebbe uscito è il peggiore possibile da diagnosticare:
// durante la beta il pannello mostra il modello SBLOCCATO — il client crede
// che tutti siano Pro — e il server risponde «paga». Nessun errore nei log,
// nessuna eccezione: solo una porta che si vede aperta e non si apre.
//
// Quindi le due scorciatoie stanno scritte una volta sola, in
// `lib/server/abbonamento.ts`, e questi test guardano proprio LORO — non il
// caso facile. `proSenzaDatabase` è la parte pura: decide senza toccare Neon,
// quindi si può provare davvero invece che a parole.
import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";

import { betaAperta, proSenzaDatabase, segnaBetaStorica } from "@/lib/server/abbonamento";

const originali = {
  beta: process.env.BETA_OPEN_ACCESS,
  owner: process.env.OWNER_EMAILS,
};

const ambiente = (beta?: string, owner?: string) => {
  if (beta === undefined) delete process.env.BETA_OPEN_ACCESS;
  else process.env.BETA_OPEN_ACCESS = beta;
  if (owner === undefined) delete process.env.OWNER_EMAILS;
  else process.env.OWNER_EMAILS = owner;
};

afterEach(() => {
  ambiente(originali.beta, originali.owner);
});

describe("chi può usare il Pro, senza passare dal database", () => {
  it("con la beta aperta risponde «beta» a chiunque, email o no", () => {
    // È il caso che vale OGGI in produzione, ed è quello che rende invisibile
    // il difetto: se il server non lo conoscesse, oggi rifiuterebbe tutti.
    ambiente(undefined, "");
    assert.equal(proSenzaDatabase("chiunque@example.com"), "beta");
    assert.equal(proSenzaDatabase(null), "beta");
    assert.equal(proSenzaDatabase(undefined), "beta");
  });

  it("la beta si chiude SOLO con la stringa esatta «false»", () => {
    // ⚠️ Il confronto nel codice è `!== "false"`, quindi qualunque altro
    // valore lascia la beta APERTA. Un `BETA_OPEN_ACCESS=0` o `=no` scritto
    // credendo di chiuderla non chiuderebbe niente, e il difetto sarebbe
    // silenzioso: nessun errore, solo tutto gratis per sempre.
    ambiente("0", "");
    assert.equal(proSenzaDatabase("tizio@example.com"), "beta");
    ambiente("no", "");
    assert.equal(proSenzaDatabase("tizio@example.com"), "beta");
    ambiente("false", "");
    assert.equal(proSenzaDatabase("tizio@example.com"), null);
  });

  it("a beta chiusa riconosce l'allowlist, senza badare a maiuscole e spazi", () => {
    ambiente("false", " Marco.Delia@Gmail.com , altro@example.com ");
    assert.equal(proSenzaDatabase("marco.delia@gmail.com"), "owner");
    assert.equal(proSenzaDatabase("  MARCO.DELIA@GMAIL.COM  "), "owner");
    assert.equal(proSenzaDatabase("altro@example.com"), "owner");
  });

  it("a beta chiusa e fuori dall'allowlist risponde null: decide il database", () => {
    ambiente("false", "marco.delia@gmail.com");
    assert.equal(proSenzaDatabase("estraneo@example.com"), null);
    assert.equal(proSenzaDatabase(null), null);
    assert.equal(proSenzaDatabase(""), null);
  });

  it("un'allowlist vuota o assente non promuove nessuno", () => {
    // La forma sbagliata sarebbe `"".split(",")` → `[""]`, che con un'email
    // vuota darebbe «owner» a chi non ha email nel token. Il filtro dei vuoti
    // esiste per questo, e senza questa prova la sua assenza non si vedrebbe.
    ambiente("false", "");
    assert.equal(proSenzaDatabase(""), null);
    assert.equal(proSenzaDatabase(null), null);
    ambiente("false", undefined);
    assert.equal(proSenzaDatabase(""), null);
    ambiente("false", " , , ");
    assert.equal(proSenzaDatabase(""), null);
  });
});


describe("betaAperta: un solo interruttore per la promessa beta (#92)", () => {
  it("è aperta con qualunque valore diverso dalla stringa esatta «false»", () => {
    // Stessa semantica di `proSenzaDatabase`, un posto solo: legare la
    // registrazione a questa riga fa sì che chiudere la beta smetta da solo di
    // grandfatherare i nuovi iscritti.
    ambiente(undefined, "");
    assert.equal(betaAperta(), true);
    ambiente("true", "");
    assert.equal(betaAperta(), true);
    ambiente("0", "");
    assert.equal(betaAperta(), true);
  });

  it("si chiude SOLO con «false»", () => {
    ambiente("false", "");
    assert.equal(betaAperta(), false);
  });
});


describe("segnaBetaStorica: rollout sicuro anche prima di /admin/migrate (#92)", () => {
  it("non propaga l'errore se la colonna non esiste ancora (deploy prima della migrate)", async () => {
    // La finestra deploy→migrate: la UPDATE lancerebbe «column does not exist»
    // DOPO che l'utente è già stato creato. Best-effort: la registrazione non
    // deve fallire, la copertura la recupera il backfill della migrate.
    ambiente("true", "");
    await assert.doesNotReject(
      segnaBetaStorica("u1", () => {
        throw new Error('column "betaStorico" does not exist');
      }),
    );
  });

  it("nemmeno se il database è giù (rifiuto asincrono)", async () => {
    ambiente("true", "");
    await assert.doesNotReject(
      segnaBetaStorica("u1", async () => {
        throw new Error("db down");
      }),
    );
  });

  it("in condizioni normali scrive una sola volta, legato a BETA_OPEN_ACCESS", async () => {
    let scritte = 0;
    ambiente("true", "");
    await segnaBetaStorica("u1", async () => {
      scritte += 1;
    });
    assert.equal(scritte, 1);
  });
});
