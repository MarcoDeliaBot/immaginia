// ⚠️ IL CUSTODE DI `securitySchemes` (2/8).
//
// Serve a far comparire in ChatGPT il pulsante «collega». La documentazione
// OpenAI e' netta: senza DUE meta' — i metadati di scoperta **e** i tool che
// dichiarano `securitySchemes` — la UI non appare. E il modo in cui questa
// cosa si rompe e' il peggiore che ci sia: non fallisce niente, non c'e'
// nessun errore, semplicemente il pulsante non c'e'.
//
// ⚠️ E C'E' UNA TRAPPOLA CHE UN CONTROLLO A OCCHIO NON PRENDE.
// Dichiarare `{type:"oauth2", scopes:["tickets:read"]}` e' onesto — e' davvero
// l'ambito che serve — e romperebbe TUTTO: ChatGPT chiederebbe quell'ambito e
// il nostro authorize risponderebbe `invalid_scope`, uccidendo il giro prima
// della pagina di consenso. Questa prova esiste soprattutto per quello.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

// Il ponte MCP e' JavaScript puro: i tipi arrivano dall'inferenza.
import {
  AMBITO_DEI_TOOL,
  CHIAVE_SFIDA,
  ErroreApi,
  metaDelTool,
  safeTool,
} from "../scripts/immaginia-mcp.mjs";
import { POST as mcpPost } from "@/app/mcp/route";
import { API_TOKEN_SCOPES } from "@/lib/api-token";
import { AMBITI_OAUTH } from "@/lib/oauth/protocollo";
import { concedibileViaOauth, sfidaAutenticazione } from "@/lib/oauth/scoperta";

const mappa = AMBITO_DEI_TOOL as Record<string, string | null>;
const nomi = Object.keys(mappa);

describe("la mappa degli ambiti copre gli strumenti veri", () => {
  it("ci sono tutti e quattordici", () => {
    // 14 dal 7/8: `immaginia_duplicate_project` (issue #3).
    assert.equal(nomi.length, 14);
  });

  it("⚠️ ogni ambito nominato esiste davvero fra quelli dell'API", () => {
    // Un refuso qui — `project:read` invece di `projects:read` — produrrebbe un
    // `securitySchemes` che chiede un permesso inesistente, e il giro morirebbe
    // con `invalid_scope` senza che niente indichi la riga sbagliata.
    for (const [nome, ambito] of Object.entries(mappa)) {
      if (ambito === null) continue;
      assert.ok(
        (API_TOKEN_SCOPES as readonly string[]).includes(ambito),
        `${nome} dichiara l'ambito "${ambito}", che non esiste`,
      );
    }
  });

  it("un solo strumento non chiama l'API, ed e' il prontuario dei comandi", () => {
    const senzaApi = nomi.filter((n) => mappa[n] === null);
    assert.deepEqual(senzaApi, ["immaginia_command_reference"]);
  });
});

describe("⚠️ nessuno strumento annuncia un ambito che OAuth non sa concedere", () => {
  it("i `securitySchemes` oauth2 usano solo ambiti concedibili", () => {
    for (const nome of nomi) {
      const meta = metaDelTool(nome) as
        | { securitySchemes: { type: string; scopes?: string[] }[] }
        | undefined;
      if (!meta) continue;
      for (const schema of meta.securitySchemes) {
        if (schema.type !== "oauth2") continue;
        for (const a of schema.scopes ?? []) {
          assert.ok(
            (AMBITI_OAUTH as readonly string[]).includes(a),
            `${nome} annuncia "${a}", che il nostro authorize rifiuta con invalid_scope: il giro morirebbe prima del consenso`,
          );
        }
      }
    }
  });

  it("gli strumenti che OAuth non puo' sbloccare non dichiarano niente", () => {
    // Meglio nessun collegamento che un collegamento che non sblocca.
    for (const [nome, ambito] of Object.entries(mappa)) {
      if (ambito === null || concedibileViaOauth(ambito)) continue;
      assert.equal(
        metaDelTool(nome),
        undefined,
        `${nome} vuole "${ambito}", che via OAuth non si ottiene: non deve promettere un collegamento`,
      );
    }
  });

  it("i cinque che OAuth sblocca lo dichiarano, con l'ambito giusto", () => {
    const attesi = {
      immaginia_list_projects: "projects:read",
      immaginia_create_project: "projects:write",
      immaginia_create_complete_project: "projects:write",
      immaginia_inspect_project: "projects:read",
      immaginia_command_status: "projects:read",
    };
    for (const [nome, ambito] of Object.entries(attesi)) {
      const meta = metaDelTool(nome) as {
        securitySchemes: { type: string; scopes?: string[] }[];
      };
      assert.ok(meta, `${nome} deve dichiarare securitySchemes`);
      assert.deepEqual(meta.securitySchemes, [{ type: "oauth2", scopes: [ambito] }]);
    }
  });

  it("il prontuario dei comandi si dichiara aperto", () => {
    const meta = metaDelTool("immaginia_command_reference") as {
      securitySchemes: { type: string }[];
    };
    assert.deepEqual(meta.securitySchemes, [{ type: "noauth" }]);
  });
});

describe("⚠️ il challenge non manda mai a chiedere un ambito che verrebbe rifiutato", () => {
  it("un ambito non concedibile sparisce dal parametro `scope`", () => {
    // Difetto vero, trovato il 2/8: il 403 di una rotta che vuole
    // `tickets:read` annunciava `scope="tickets:read"`. Un client conforme fa
    // quello che gli si dice — e sbatte contro `invalid_scope`.
    const s = sfidaAutenticazione(["tickets:read"], {
      codice: "insufficient_scope",
      descrizione: "serve un token personale",
    });
    assert.ok(!s.includes("tickets:read"));
    assert.ok(!s.includes("scope="), "senza ambiti annunciabili il parametro non ci va proprio");
    // Ma `resource_metadata` resta: la scoperta deve restare possibile.
    assert.match(s, /resource_metadata=/);
  });

  it("un ambito concedibile invece si annuncia", () => {
    const s = sfidaAutenticazione(["projects:write"], {
      codice: "insufficient_scope",
      descrizione: "serve l'ambito projects:write",
    });
    assert.match(s, /scope="projects:write"/);
  });

  it("un elenco misto tiene solo i concedibili", () => {
    const s = sfidaAutenticazione(["projects:read", "users:read"], {
      codice: "insufficient_scope",
    });
    assert.match(s, /scope="projects:read"/);
    assert.ok(!s.includes("users:read"));
  });
});

describe("⚠️ e la catena intera, misurata sulla rotta vera", () => {
  it("`tools/list` porta davvero i securitySchemes fino al client", async () => {
    // Non basta scriverli: questo SDK costruisce la risposta con un elenco
    // CHIUSO di campi, e un campo di primo livello sconosciuto sparisce in
    // silenzio. `_meta` sopravvive — ma «sopravvive» e' un'affermazione sul
    // pacchetto installato, e i pacchetti cambiano. Qui si misura.
    const r = await mcpPost(
      new Request("https://www.immaginia.com/mcp", {
        method: "POST",
        headers: {
          Accept: "application/json, text/event-stream",
          "Content-Type": "application/json",
          Authorization: `Bearer img_oat_${"a".repeat(43)}`,
        },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
      }),
    );
    const corpo = (await r.json()) as {
      result?: { tools?: { name: string; _meta?: { securitySchemes?: unknown } }[] };
    };
    const tools = corpo.result?.tools ?? [];
    // 14 dal 7/8: `immaginia_duplicate_project` (issue #3). Il numero resta
    // scritto a mano perche' e' il suo mestiere — uno strumento comparso senza
    // che nessuno l'abbia aggiunto di proposito lo dice questa riga.
    assert.equal(tools.length, 14);
    const duplicare = tools.find((t) => t.name === "immaginia_duplicate_project");
    assert.deepEqual(duplicare?._meta?.securitySchemes, [
      { type: "oauth2", scopes: ["projects:write"] },
    ]);
    const creare = tools.find((t) => t.name === "immaginia_create_complete_project");
    assert.deepEqual(creare?._meta?.securitySchemes, [
      { type: "oauth2", scopes: ["projects:write"] },
    ]);
    const ticket = tools.find((t) => t.name === "immaginia_list_tickets");
    assert.equal(ticket?._meta?.securitySchemes, undefined);
  });
});

describe("⚠️ la sfida arriva dentro il risultato del tool, o il pulsante non compare", () => {
  const SFIDA =
    `Bearer realm="Immaginia MCP", error="insufficient_scope", ` +
    `error_description="serve l&apos;ambito projects:write", scope="projects:write", ` +
    `resource_metadata="https://www.immaginia.com/.well-known/oauth-protected-resource/mcp"`;

  const esegui = (errore: unknown) =>
    (safeTool as (h: () => Promise<unknown>) => () => Promise<any>)(async () => {
      throw errore;
    })();

  it("un 403 porta `_meta` con la sfida INOLTRATA dal server", async () => {
    const r = await esegui(new ErroreApi("Immaginia API error: insufficient_scope", {
      stato: 403,
      sfida: SFIDA,
    }));
    assert.equal(r.isError, true);
    // Inoltrata tale e quale: una seconda copia scritta nel ponte
    // divergerebbe al primo cambiamento, e la copia sbagliata sarebbe questa.
    assert.deepEqual(r._meta[CHIAVE_SFIDA], [SFIDA]);
  });

  it("anche un 401", async () => {
    const r = await esegui(new ErroreApi("x", { stato: 401, sfida: SFIDA }));
    assert.deepEqual(r._meta[CHIAVE_SFIDA], [SFIDA]);
  });

  it("⚠️ un errore che NON riguarda l'autorizzazione non porta nessuna sfida", async () => {
    // Un 429 o un 500 non si risolvono riautorizzando: mettere la sfida farebbe
    // comparire un pulsante «collega» per un guasto temporaneo, e la persona
    // rifarebbe il consenso senza che cambi niente.
    for (const stato of [400, 404, 429, 500, 502]) {
      const r = await esegui(new ErroreApi("x", { stato, sfida: SFIDA }));
      assert.equal(r.isError, true);
      assert.equal(r._meta, undefined, `lo stato ${stato} non deve portare la sfida`);
    }
  });

  it("un errore qualunque resta un errore, senza `_meta`", async () => {
    const r = await esegui(new Error("rete caduta"));
    assert.equal(r.isError, true);
    assert.equal(r._meta, undefined);
    assert.match(r.content[0].text, /rete caduta/);
  });

  it("un 403 senza header non inventa una sfida", async () => {
    // Se il server non l'ha mandata, il ponte non se la scrive da solo: una
    // sfida costruita qui sarebbe una seconda verita' sullo stesso fatto.
    const r = await esegui(new ErroreApi("x", { stato: 403, sfida: null }));
    assert.equal(r._meta, undefined);
  });
});
