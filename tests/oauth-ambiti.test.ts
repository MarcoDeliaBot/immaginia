// ⚠️ IL CUSTODE DEL CAST (2/8).
//
// In `src/lib/api-token.ts` c'è un `as unknown as ApiTokenScope[]`: gli ambiti
// letti da un access token OAuth vengono trattati come ambiti dell'API. È
// sicuro **solo** finché gli ambiti OAuth sono un sottoinsieme di quelli dei
// PAT — e il compilatore, con quel doppio cast, non lo verifica più.
//
// Questo file importa i due elenchi VERI, non il loro testo, e pretende
// l'inclusione. Controprova eseguita: aggiungendo un ambito finto a
// `AMBITI_OAUTH` la prima prova diventa rossa.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { API_TOKEN_SCOPES } from "@/lib/api-token";
import {
  AMBITI_OAUTH,
  AMBITI_RICHIEDIBILI,
  AMBITO_PREDEFINITO,
  AMBITO_RINNOVO,
  leggiAmbiti,
  rileggiAmbiti,
} from "@/lib/oauth/protocollo";
import {
  metadatiRisorsaProtetta,
  metadatiServerAutorizzazione,
} from "@/lib/oauth/scoperta";

describe("gli ambiti OAuth non possono superare quelli dell'API", () => {
  it("⚠️ ogni ambito OAuth esiste fra quelli dei PAT (è ciò che rende sicuro il cast)", () => {
    for (const a of AMBITI_OAUTH) {
      assert.ok(
        (API_TOKEN_SCOPES as readonly string[]).includes(a),
        `l'ambito OAuth "${a}" non esiste fra quelli dell'API: il cast in api-token.ts diventerebbe una bugia`,
      );
    }
  });

  it("sono esattamente i tre chiesti, e nessun altro", () => {
    // `assets:write` dal 7/8: senza, lo strumento predefinito di ChatGPT non
    // avrebbe piu' potuto caricare le immagini di un progetto completo — cioe'
    // il giro OAuth si sarebbe rotto nello stesso commit che lo completava.
    assert.deepEqual(
      [...AMBITI_OAUTH],
      ["projects:read", "projects:write", "assets:write"],
    );
  });

  it("⚠️ niente ticket, utenti, moderazione o comandi: quelli restano ai PAT", () => {
    // Un client OAuth si registra da solo. Questi tre ambiti fanno uscire
    // conversazioni del supporto, anagrafica e proposte di moderazione: non
    // hanno niente a che fare con «costruisci un volantino».
    for (const vietato of [
      "tickets:read",
      "tickets:draft",
      "users:read",
      "users:propose",
      "moderation:propose",
      "commands:write",
    ]) {
      assert.ok(
        !(AMBITI_OAUTH as readonly string[]).includes(vietato),
        `"${vietato}" non deve essere concedibile via OAuth`,
      );
    }
  });

  it("il predefinito è il più debole dei due", () => {
    assert.equal(AMBITO_PREDEFINITO, "projects:read");
  });
});

describe("offline_access si può chiedere, ma non concede niente", () => {
  it("è richiedibile", () => {
    assert.ok((AMBITI_RICHIEDIBILI as readonly string[]).includes(AMBITO_RINNOVO));
    const letto = leggiAmbiti("projects:read offline_access");
    assert.ok(letto.ok);
    assert.deepEqual(letto.ambiti, ["projects:read", "offline_access"]);
  });

  it("⚠️ ma sparisce quando si decide cosa può fare: non è un permesso", () => {
    // È il punto della separazione fra i due elenchi. Se `offline_access`
    // sopravvivesse a `rileggiAmbiti`, diventerebbe un ambito dell'API — con
    // un nome che non somiglia a un permesso, quindi invisibile a chi rilegge.
    assert.deepEqual(rileggiAmbiti("projects:read offline_access"), ["projects:read"]);
    assert.deepEqual(rileggiAmbiti("offline_access"), []);
  });

  it("non è un ambito dei PAT", () => {
    assert.ok(!(API_TOKEN_SCOPES as readonly string[]).includes(AMBITO_RINNOVO as never));
  });
});

describe("un ambito sconosciuto è un errore, non un silenzio", () => {
  it("lo nomina invece di filtrarlo", () => {
    const letto = leggiAmbiti("projects:read tickets:read");
    assert.ok(!letto.ok);
    assert.deepEqual(letto.sconosciuti, ["tickets:read"]);
  });

  it("senza `scope` si concede il minimo", () => {
    const vuoto = leggiAmbiti(undefined);
    assert.ok(vuoto.ok);
    assert.deepEqual(vuoto.ambiti, [AMBITO_PREDEFINITO]);
  });

  it("un ambito ripetuto resta uno", () => {
    const doppio = leggiAmbiti("projects:read projects:read");
    assert.ok(doppio.ok);
    assert.deepEqual(doppio.ambiti, ["projects:read"]);
  });
});

describe("⚠️ i due documenti di scoperta dichiarano elenchi DIVERSI, e devono", () => {
  it("la PRM NON contiene offline_access (MCP: SHOULD NOT)", () => {
    const prm = metadatiRisorsaProtetta();
    assert.ok(!prm.scopes_supported.includes(AMBITO_RINNOVO as never));
  });

  it("i metadati dell'authorization server SÌ (OpenAI: senza, ChatGPT perde l'accesso)", () => {
    const as = metadatiServerAutorizzazione();
    assert.ok((as.scopes_supported as string[]).includes(AMBITO_RINNOVO));
  });

  it("e i due elenchi differiscono solo per quello", () => {
    const prm = metadatiRisorsaProtetta().scopes_supported as string[];
    const as = metadatiServerAutorizzazione().scopes_supported as string[];
    assert.deepEqual(as.filter((s) => s !== AMBITO_RINNOVO), prm);
  });
});
