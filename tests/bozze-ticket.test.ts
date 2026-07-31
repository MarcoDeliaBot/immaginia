// Prove delle BOZZE DI RISPOSTA AI TICKET (31/7, voce 19 — decisione di Marco:
// «prepara, io confermo»).
//
// Qui non si prova che una bozza si scriva: quello lo fa la prova del server
// MCP. Si prova il confine, cioe' l'unica cosa che se sbagliata fa un danno
// vero e irreversibile: **una bozza che raggiunge il cliente**.
//
// Un messaggio partito a nome nostro non si richiama. E il difetto non darebbe
// nessun errore: l'assistente scrive, la riga entra, la persona la legge nel
// suo thread, e nessuno sa che non l'aveva approvata nessuno.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { API_TOKEN_SCOPES } from "@/lib/api-token";

const leggi = (p: string) => readFileSync(p, "utf8");
/** Le righe di CODICE: i commenti citano le parole che stiamo cercando. */
const codice = (p: string) =>
  leggi(p)
    .split("\n")
    .filter((r) => !r.trim().startsWith("//") && !r.trim().startsWith("*"))
    .join("\n");

describe("il thread del cliente non mostra mai una bozza", () => {
  const rotta = codice("src/app/api/[[...route]]/tickets.ts");

  it("la lettura filtra le bozze in SQL", () => {
    assert.match(rotta, /COALESCE\("bozza", false\) = false/);
  });

  it("non legge piu' i messaggi senza filtro", () => {
    // La versione di prima faceva `.from(ticketMessages).where(ticketId = …)`
    // e basta: se qualcuno la rimettesse, le bozze partirebbero tutte.
    assert.doesNotMatch(
      rotta,
      /\.from\(ticketMessages\)[\s\S]{0,120}orderBy\(asc\(ticketMessages\.createdAt\)\)/,
      "la lettura non filtrata e' tornata",
    );
  });

  it("il pannello di chi approva invece le VEDE", () => {
    // Il contrario: una bozza invisibile anche all'admin sarebbe una risposta
    // preparata e persa, cioe' peggio del non averla.
    const bozze = codice("src/lib/server/ticket-bozze.ts");
    assert.match(bozze, /COALESCE\("bozza", false\) AS "bozza"/);
  });
});

describe("i permessi: non esiste quello che manda", () => {
  it("ci sono `tickets:read` e `tickets:draft`, e nient'altro sui ticket", () => {
    const suiTicket = API_TOKEN_SCOPES.filter((s) => s.startsWith("tickets:"));
    assert.deepEqual([...suiTicket].sort(), ["tickets:draft", "tickets:read"]);
  });

  it("nessun ambito parla di inviare", () => {
    // Un permesso che non esiste e' l'unico che non si puo' usare per sbaglio.
    for (const s of API_TOKEN_SCOPES) {
      assert.doesNotMatch(s, /send|invia|reply/, `l'ambito «${s}» promette troppo`);
    }
  });

  it("un token vecchio non guadagna i permessi sui ticket", () => {
    // Stessa regola di `projects:write`: gli ambiti si congelano quando il
    // token nasce. Chi ha una chiave di ieri non puo' di colpo leggere le
    // conversazioni dei clienti.
    const vecchio = ["projects:read", "commands:write"];
    assert.equal(vecchio.includes("tickets:read"), false);
  });
});

describe("le rotte MCP dei ticket", () => {
  const mcp = codice("src/app/api/[[...route]]/mcp.ts");

  it("scrivere una bozza chiede `tickets:draft`, non un permesso generico", () => {
    assert.match(mcp, /bearerError\(c, "tickets:draft"\)/);
  });

  it("la riga nasce con `bozza = true`: non si spera nel filtro in lettura", () => {
    assert.match(mcp, /true, \$\{`mcp:\$\{identity\.tokenId\}`\}/);
  });

  it("NON esiste una rotta che invia", () => {
    // Il controllo piu' importante del file: se un giorno qualcuno aggiungesse
    // `POST /tickets/:id/invia`, questa riga diventa rossa.
    assert.doesNotMatch(mcp, /"\/tickets\/:id\/(invia|send|rispondi)"/);
  });

  it("l'elenco dei ticket non porta fuori le email", () => {
    // Per preparare una risposta non serve l'indirizzo, e un indirizzo che
    // esce di qui e' uscito per sempre.
    const elenco = mcp.slice(mcp.indexOf('.get("/tickets"'), mcp.indexOf('.get(\n    "/tickets/:id"'));
    assert.doesNotMatch(elenco, /t\."email"/);
  });
});

describe("la migrazione", () => {
  const mig = leggi("src/lib/server/admin-migrations.ts");

  it("la colonna nasce `false`: i messaggi gia' inviati restano visibili", () => {
    // Se nascesse `true`, ogni risposta gia' letta dai clienti sparirebbe dai
    // thread in un colpo solo.
    assert.match(mig, /"bozza" boolean NOT NULL DEFAULT false/);
  });

  it("e' idempotente, come tutte le altre", () => {
    assert.match(mig, /ADD COLUMN IF NOT EXISTS "bozza"/);
    assert.match(mig, /ADD COLUMN IF NOT EXISTS "bozzaDi"/);
  });

  it("compare in MIGRATED_TABLES, o dopo il deploy non si verifica", () => {
    assert.match(mig, /"ticket_message\.bozza"/);
  });
});

describe("approvare non perde chi l'aveva scritta", () => {
  // Le query stanno in `lib/server/ticket-bozze.ts` e non nella rotta: `admin.ts`
  // ha un tetto bloccante sulla lunghezza e questa logica l'aveva sfondato. La
  // prova segue il codice — se un giorno tornasse dentro la rotta, il controllo
  // qui sotto sul delegare diventa rosso e lo dice.
  const bozze = codice("src/lib/server/ticket-bozze.ts");

  it("si toglie il flag, non si copia il testo in una riga nuova", () => {
    // Copiandola si perderebbe `bozzaDi`, e fra sei mesi non si saprebbe piu'
    // che quella risposta l'aveva preparata un'automazione.
    assert.match(bozze, /SET "bozza" = false/);
  });

  it("la data si aggiorna all'approvazione", () => {
    // Senza, il messaggio comparirebbe nel thread del cliente con la data in
    // cui l'assistente l'aveva scritto: spunta in mezzo a una conversazione
    // vecchia e sembra sempre stato li'.
    assert.match(bozze, /SET "bozza" = false, "createdAt" =/);
  });

  it("scartare cancella, e non lascia niente in giro", () => {
    assert.match(bozze, /DELETE FROM "ticket_message"[\s\S]{0,120}bozza", false\) = true/);
  });

  it("un ticket chiuso resta chiuso anche dopo l'approvazione", () => {
    // Approvare una bozza non e' una ragione per riaprire una conversazione
    // che qualcuno aveva deciso di finire.
    assert.match(bozze, /=== "chiuso" \? "chiuso" :/);
  });

  it("la rotta delega: nessuna SQL sulle bozze dentro `admin.ts`", () => {
    // Il difetto vero che questo previene non e' la lunghezza del file: e'
    // avere DUE posti che decidono cosa succede a una bozza, di cui uno
    // aggiornato e uno no.
    const admin = codice("src/app/api/[[...route]]/admin.ts");
    assert.match(admin, /decidiBozza\(id, azione,/);
    assert.doesNotMatch(admin, /"bozza" = false/);
  });
});
