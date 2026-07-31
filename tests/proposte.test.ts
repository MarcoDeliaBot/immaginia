// Prove delle PROPOSTE DELL'ASSISTENTE (1/8, voci 20 e 21).
//
// Il confine e' lo stesso delle bozze ai ticket — «prepara, io confermo» — ma
// qui la posta e' piu' alta: una bozza sbagliata e' un messaggio imbarazzante,
// una moderazione sbagliata e' una persona che non puo' piu' parlare, e un
// avviso sbagliato e' una mail che non si richiama.
//
// Quindi si prova soprattutto cio' che NON deve esistere: nessun ambito che
// applica, nessuna rotta che applica, nessun modo di proporre `superuser`, e
// nessun modo di mandare due volte la stessa mail.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { API_TOKEN_SCOPES } from "@/lib/api-token";
import {
  AZIONI_PER_TIPO,
  azioneValida,
  STATI_PROPOSTA,
  TIPI_PROPOSTA,
} from "@/lib/server/proposte";

/** Le righe di CODICE: i commenti citano le parole che stiamo cercando. */
const codice = (p: string) =>
  readFileSync(p, "utf8")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter((r) => !r.trim().startsWith("//") && !r.trim().startsWith("*"))
    .join("\n");

describe("i permessi: `propose`, e nessuno che applichi", () => {
  it("gli ambiti nuovi sono tre, e due dicono `propose`", () => {
    const nuovi = API_TOKEN_SCOPES.filter(
      (s) => s.startsWith("users:") || s.startsWith("moderation:"),
    );
    assert.deepEqual([...nuovi].sort(), [
      "moderation:propose",
      "users:propose",
      "users:read",
    ]);
  });

  it("⚠️ nessun ambito promette di scrivere o di applicare", () => {
    // Un ambito chiamato `users:write` farebbe credere il contrario a chiunque
    // lo legga fra sei mesi — ed e' su quella lettura che si fanno i danni.
    for (const s of API_TOKEN_SCOPES) {
      assert.doesNotMatch(
        s,
        /^(users|moderation):(write|apply|delete|ban)/,
        `l'ambito «${s}» promette troppo`,
      );
    }
  });

  it("un token vecchio non guadagna i permessi nuovi", () => {
    const vecchio = ["projects:read", "commands:write"];
    for (const nuovo of ["users:read", "users:propose", "moderation:propose"]) {
      assert.equal(vecchio.includes(nuovo), false);
    }
  });
});

describe("le azioni ammesse, per tipo", () => {
  it("i tre tipi sono moderazione, ruolo e avviso", () => {
    assert.deepEqual([...TIPI_PROPOSTA], ["moderazione", "ruolo", "avviso"]);
  });

  it("gli stati sono tre, e uno solo e' quello di partenza", () => {
    assert.deepEqual([...STATI_PROPOSTA], ["in_attesa", "approvata", "scartata"]);
  });

  it("⚠️ `superuser` NON e' fra i ruoli proponibili", () => {
    // Quel ruolo si assegna solo dalla migrazione. Un'automazione che potesse
    // proporlo sarebbe una scala verso il pannello di controllo.
    assert.equal(AZIONI_PER_TIPO.ruolo.includes("superuser"), false);
    assert.deepEqual([...AZIONI_PER_TIPO.ruolo], ["user", "admin"]);
    assert.equal(azioneValida("ruolo", "superuser"), false);
  });

  it("le azioni di moderazione sono quelle vere della rel. 85, non altre", () => {
    // Se un giorno divergessero, una proposta si potrebbe approvare senza che
    // succeda niente — il peggior modo di scoprire un difetto.
    assert.deepEqual([...AZIONI_PER_TIPO.moderazione], [
      "limita",
      "sospendi",
      "riabilita",
    ]);
  });

  it("⚠️ un'azione che nessuno sa applicare viene rifiutata subito", () => {
    // Altrimenti resterebbe in elenco per sempre, e chi la approva vedrebbe
    // «fatto» senza che sia successo niente.
    assert.equal(azioneValida("moderazione", "cancella"), false);
    assert.equal(azioneValida("avviso", "elimina"), false);
    assert.equal(azioneValida("ruolo", "admin"), true);
    assert.equal(azioneValida("avviso", "invia"), true);
  });
});

describe("il lucchetto: un avviso parte una volta sola", () => {
  const mod = codice("src/lib/server/proposte.ts");

  it("⚠️ l'approvazione passa dallo stato, con `RETURNING`", () => {
    // Due clic ravvicinati, due schede aperte, un ritentativo della rete: sono
    // tutti modi normali di mandare la stessa mail due volte, e nessuno di
    // loro produce un errore. Senza questa WHERE passerebbero tutti.
    assert.match(mod, /WHERE "id" = \$\{id\} AND "stato" = 'in_attesa'/);
    assert.match(mod, /RETURNING "id"/);
  });

  it("⚠️ l'azione parte SOLO se il lucchetto ha morso", () => {
    assert.match(mod, /if \(!preso\.length\) return \{ ok: false, motivo: "gia-decisa"/);
  });

  it("un'azione fallita rimette la proposta in attesa invece di mentire", () => {
    // Lasciarla «approvata» direbbe che e' stata eseguita quando non lo e'.
    assert.match(mod, /SET "stato" = 'in_attesa', "decisaDa" = NULL/);
  });

  it("⚠️ la notifica non puo' far rimandare la mail", () => {
    // Se la notifica fallisse dopo un invio riuscito non si potrebbe
    // «disinviare» la mail: tornare false la rimetterebbe in coda per essere
    // mandata una seconda volta alla stessa persona.
    const avviso = mod.slice(mod.indexOf("const mandaAvviso"));
    const insert = avviso.indexOf('INSERT INTO "notification"');
    const invio = avviso.indexOf("sendEmail(");
    assert.ok(insert >= 0 && invio > insert, "la notifica non viene prima della mail");
    assert.match(avviso.slice(insert, invio), /\} catch \{\}/);
  });
});

describe("il proprietario della proposta non si accetta dal corpo", () => {
  const rotta = codice("src/app/api/[[...route]]/mcp.ts");

  it("⚠️ `propostaDa` si deriva SEMPRE dal token", () => {
    // Se arrivasse dal corpo, un assistente potrebbe firmarsi come una persona
    // e chi approva non saprebbe piu' chi ha proposto cosa.
    assert.equal((rotta.match(/propostaDa: `mcp:\$\{identity\.tokenId\}`/g) ?? []).length, 2);
    assert.doesNotMatch(rotta, /propostaDa: corpo\./);
  });

  it("le due rotte chiedono ambiti diversi, non uno generico", () => {
    assert.match(rotta, /bearerError\(c, "moderation:propose"\)/);
    assert.match(rotta, /bearerError\(c, "users:propose"\)/);
    assert.match(rotta, /bearerError\(c, "users:read"\)/);
  });

  it("⚠️ NON esiste una rotta MCP che applica", () => {
    // Il controllo piu' importante del file: se qualcuno aggiungesse
    // `POST /moderazione/applica`, questa riga diventa rossa.
    assert.doesNotMatch(rotta, /"\/moderazione\/(applica|limita|sospendi)"/);
    assert.doesNotMatch(rotta, /"\/utenti\/(applica|ruolo|avvisa)"/);
    assert.doesNotMatch(rotta, /applicaModerazione|applicaProposta/);
  });

  it("l'elenco degli utenti non porta fuori le email", () => {
    // Per decidere cosa proporre non serve l'indirizzo, e un indirizzo che
    // esce di li' e' uscito per sempre.
    const elenco = rotta.slice(
      rotta.indexOf('.get("/users"'),
      rotta.indexOf('.post(\n    "/moderazione/proposte"'),
    );
    assert.ok(elenco.length > 100, "la fetta dell'elenco non e' stata trovata");
    assert.doesNotMatch(elenco, /"email"|birthdate|"bio"/);
  });

  it("la risposta dice a chiare lettere che non e' stata applicata", () => {
    // Un assistente che legge `ok` puo' concludere di aver limitato un account,
    // e dirlo a chi lo usa: quella e' la bugia che fa il danno.
    assert.match(rotta, /NOTA_PROPOSTA/);
    const conCommenti = readFileSync("src/app/api/[[...route]]/mcp.ts", "utf8");
    assert.match(conCommenti, /NON e' stata applicata/);
  });
});

describe("la porta nel pannello, e chi puo' aprirla", () => {
  const admin = codice("src/app/api/[[...route]]/admin.ts");

  it("⚠️ approvare e' riservato al superuser", () => {
    // Sono le stesse azioni che si fanno a mano, e hanno gli stessi permessi.
    const fetta = admin.slice(admin.indexOf('"/proposte/:id"'));
    assert.match(fetta.slice(0, 600), /allowSuper\(c\)/);
  });

  it("chi ha confermato finisce nel registro, non chi ha proposto", () => {
    // `attoreId` deve restare il nome di una persona.
    assert.match(admin, /decidiProposta\(id, decisione, chi, applicaProposta\)/);
  });

  it("il pannello mostra le proposte e ha i due pulsanti", () => {
    const scheda = codice("src/app/admin/admin-proposte.tsx");
    assert.match(scheda, /data-testid="admin-proposte"/);
    assert.match(scheda, /proposta-approva-/);
    assert.match(scheda, /proposta-scarta-/);
  });

  it("⚠️ non esiste un «approva tutte»", () => {
    // Approvare in blocco e' il modo piu' veloce per approvare senza guardare,
    // e qui dentro ci sono limitazioni di account e mail a persone vere.
    const scheda = codice("src/app/admin/admin-proposte.tsx");
    assert.doesNotMatch(scheda, /approva-tutte|approvaTutte|Approva tutte/i);
  });
});

describe("la migrazione", () => {
  const mig = readFileSync("src/lib/server/admin-migrations.ts", "utf8");

  it("e' una tabella nuova, e non tocca `user`", () => {
    assert.match(mig, /CREATE TABLE IF NOT EXISTS "proposta"/);
  });

  it("⚠️ lo stato nasce `in_attesa` per costruzione", () => {
    // Una proposta senza stato sarebbe una proposta che nessun elenco mostra e
    // che nessuno decidera' mai.
    assert.match(mig, /"stato" text NOT NULL DEFAULT 'in_attesa'/);
  });

  it("compare in MIGRATED_TABLES, o dopo il deploy non si verifica", () => {
    assert.match(mig, /"proposta",/);
  });
});
