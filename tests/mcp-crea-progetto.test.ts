// Prove di CREARE UN PROGETTO COL TOKEN (31/7, richiesta di Marco: «modifica
// l'MCP in modo che possa creare progetti»).
//
// Qui non si prova che la creazione funzioni — quello lo fa la prova in browser
// del server MCP. Si prova la parte che, se sbagliata, non da' nessun sintomo:
// **chi puo' creare**. Un ambito che si allarga da solo ai token gia' in giro
// non produce errori, non compare nei log, e si scopre quando qualcuno ha usato
// una chiave per fare una cosa che nessuno gli aveva permesso.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  API_TOKEN_SCOPES,
  parseApiTokenScopes,
} from "@/lib/api-token";

describe("gli ambiti di un token", () => {
  it("gli ambiti sono esattamente questi, e si contano a mano", () => {
    // Scritti per intero apposta: e' l'elenco dei poteri che si possono dare a
    // un assistente esterno. Aggiungerne uno deve costare una riga QUI, cosi'
    // nessuno lo fa distrattamente. Il 31/7 questa prova e' diventata rossa
    // aggiungendo i due dei ticket — ed e' esattamente il suo mestiere.
    assert.deepEqual([...API_TOKEN_SCOPES].sort(), [
      // `assets:write` dal 7/8 (issue #3): serve solo alle chiamate che
      // caricano davvero delle immagini.
      "assets:write",
      "commands:write",
      "moderation:propose",
      "projects:read",
      "projects:write",
      "tickets:draft",
      "tickets:read",
      "users:propose",
      "users:read",
    ]);
  });

  it("un token EMESSO PRIMA non guadagna il potere di creare", () => {
    // Il caso che conta. Gli ambiti si salvano dentro la riga del token al
    // momento della creazione: un token vecchio porta i suoi due e basta.
    // Se un giorno qualcuno «semplificasse» `parseApiTokenScopes` facendogli
    // tornare l'elenco completo, ogni chiave gia' in circolazione
    // guadagnerebbe di colpo il permesso di scrivere — in silenzio.
    const vecchio = JSON.stringify(["projects:read", "commands:write"]);
    const ambiti = parseApiTokenScopes(vecchio);
    assert.equal(ambiti.includes("projects:write" as never), false);
    assert.deepEqual(ambiti, ["projects:read", "commands:write"]);
  });

  it("un token nuovo che lo dichiara ce l'ha", () => {
    const nuovo = JSON.stringify([...API_TOKEN_SCOPES]);
    assert.equal(parseApiTokenScopes(nuovo).includes("projects:write"), true);
  });

  it("un ambito inventato viene scartato, non accettato", () => {
    // Chi riuscisse a scrivere nella colonna non si autoproclama amministratore.
    const falso = JSON.stringify(["projects:read", "utenti:cancella", "admin:*"]);
    assert.deepEqual(parseApiTokenScopes(falso), ["projects:read"]);
  });

  it("una colonna corrotta non apre niente: torna vuoto", () => {
    for (const rotto of ["", "{}", "null", "non-json", '"projects:write"']) {
      assert.deepEqual(parseApiTokenScopes(rotto), [], `«${rotto}»`);
    }
  });
});

describe("i limiti della creazione", () => {
  // Le stesse misure di `/api/templates/ingest`: due limiti diversi per la
  // stessa domanda sono due limiti di cui uno prima o poi si dimentica.
  const LATO_MIN = 50;
  const LATO_MAX = 8000;
  const valido = (n: number) => Number.isInteger(n) && n >= LATO_MIN && n <= LATO_MAX;

  it("accetta i formati veri, compresi i due bordi", () => {
    for (const n of [LATO_MIN, 1080, 1600, 1920, LATO_MAX]) {
      assert.equal(valido(n), true, `${n} deve passare`);
    }
  });

  it("rifiuta zero, negativi, decimali e fuori scala", () => {
    for (const n of [0, -1, 49, 8001, 12.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      assert.equal(valido(n), false, `${n} non deve passare`);
    }
  });
});
