// ─────────────────────────────────────────────────────────────────────────────
// UN AMBITO ORFANO NON DEVE POTER ESISTERE (23/8).
//
// ── PERCHÉ QUESTO FILE ESISTE ──
// Fino al 23/8 gli ambiti di un token erano un elenco solo, e la rotta che crea
// una chiave personale li concedeva TUTTI a chiunque avesse fatto il login. Fra
// quelli c'erano `users:read` e `tickets:read`, che leggono l'anagrafica e le
// conversazioni di ALTRE persone: chiunque si iscrivesse poteva chiedersi una
// chiave e leggerle.
//
// La riparazione divide gli ambiti in due famiglie. Una divisione però vale
// finché qualcuno la mantiene, e nessuno la mantiene per forza di volontà: fra
// sei mesi chi aggiunge `fatture:read` lo scrive in `API_TOKEN_SCOPES` e va
// avanti. Se quell'elenco fosse ancora scritto a mano, l'ambito nuovo non
// starebbe in nessuna delle due famiglie — e la domanda «è amministrativo?»
// risponderebbe **no** in silenzio, che è la risposta sbagliata e anche quella
// che non fa rumore.
//
// Qui l'unione si pretende ESATTA nei due versi. Controprova eseguita: con un
// ambito finto aggiunto a una sola delle due famiglie, la prima prova diventa
// rossa e lo nomina.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  AMBITI_AMMINISTRATIVI,
  AMBITI_PERSONALI,
  API_TOKEN_SCOPES,
  ambitiPerRuolo,
  eAmbitoAmministrativo,
} from "@/lib/api-token";

const personali = [...AMBITI_PERSONALI] as string[];
const amministrativi = [...AMBITI_AMMINISTRATIVI] as string[];
const tutti = [...API_TOKEN_SCOPES] as string[];

describe("le due famiglie di ambiti coprono tutto e non si sovrappongono", () => {
  it("⚠️ l'unione delle due È esattamente API_TOKEN_SCOPES", () => {
    assert.deepEqual(
      [...personali, ...amministrativi].sort(),
      [...tutti].sort(),
      "un ambito che non sta in nessuna delle due famiglie non verrebbe mai considerato amministrativo, in silenzio",
    );
  });

  it("nessun ambito sta in tutte e due", () => {
    const doppi = personali.filter((s) => amministrativi.includes(s));
    assert.deepEqual(doppi, [], `ambiti in entrambe le famiglie: ${doppi.join(", ")}`);
  });

  it("nessun ambito è orfano: ognuno ha una famiglia", () => {
    const orfani = tutti.filter(
      (s) => !personali.includes(s) && !amministrativi.includes(s),
    );
    assert.deepEqual(orfani, [], `ambiti senza famiglia: ${orfani.join(", ")}`);
  });

  it("nessuna famiglia inventa un ambito che non esiste", () => {
    for (const s of [...personali, ...amministrativi]) {
      assert.ok(tutti.includes(s), `"${s}" non è un ambito dell'API`);
    }
  });

  it("sono i quattro personali e i cinque amministrativi, scritti a mano", () => {
    // Scritti per intero apposta, come in `mcp-crea-progetto.test.ts`: spostare
    // un ambito da una famiglia all'altra è la cosa che, se fatta per sbaglio,
    // non produce nessun sintomo. Deve costare una riga qui.
    assert.deepEqual([...personali].sort(), [
      "assets:write",
      "commands:write",
      "projects:read",
      "projects:write",
    ]);
    assert.deepEqual([...amministrativi].sort(), [
      "moderation:propose",
      "tickets:draft",
      "tickets:read",
      "users:propose",
      "users:read",
    ]);
  });
});

describe("il predicato risponde alla domanda giusta", () => {
  it("dice sì per i cinque che toccano le cose degli altri", () => {
    for (const s of amministrativi) {
      assert.equal(eAmbitoAmministrativo(s), true, s);
    }
  });

  it("dice no per i quattro personali", () => {
    for (const s of personali) {
      assert.equal(eAmbitoAmministrativo(s), false, s);
    }
  });

  it("un ambito inventato non è amministrativo, ma non è nemmeno un ambito", () => {
    // Non è una contraddizione: `eAmbitoAmministrativo` risponde solo alla sua
    // domanda. Chi decide se un ambito esiste è `parseApiTokenScopes`, e lo
    // prova `mcp-crea-progetto.test.ts`.
    assert.equal(eAmbitoAmministrativo("admin:*"), false);
    assert.equal(eAmbitoAmministrativo(""), false);
  });
});

describe("⚠️ una chiave nuova porta solo quello che spetta a chi la chiede", () => {
  it("un utente normale NON riceve nessun ambito amministrativo", () => {
    const dati = ambitiPerRuolo("user");
    for (const vietato of amministrativi) {
      assert.ok(
        !(dati as string[]).includes(vietato),
        `"${vietato}" è finito in una chiave di un utente normale: è la falla del 23/8`,
      );
    }
    assert.deepEqual([...dati].sort(), [...personali].sort());
  });

  it("chi non ha ruolo — e chi ha un ruolo che non conosciamo — nemmeno", () => {
    for (const ruolo of [null, "", "commenter", "editor", "viewer", "moderatore"]) {
      assert.deepEqual(
        [...ambitiPerRuolo(ruolo)].sort(),
        [...personali].sort(),
        `ruolo «${ruolo}»`,
      );
    }
  });

  it("⚠️ fail-closed: il database che non risponde dà `null`, e `null` non apre", () => {
    // `ruoloDiUtente` torna `null` sia per «non ha ruolo» sia per «il database
    // è giù». Le due cose devono avere lo stesso esito, e deve essere il più
    // chiuso: un guasto che concedesse i poteri amministrativi li concederebbe
    // proprio nel momento in cui nessuno sta guardando.
    assert.deepEqual([...ambitiPerRuolo(null)].sort(), [...personali].sort());
  });

  it("un amministratore li riceve tutti e nove", () => {
    for (const ruolo of ["admin", "superuser"]) {
      assert.deepEqual([...ambitiPerRuolo(ruolo)].sort(), [...tutti].sort(), ruolo);
    }
  });

  it("i due ruoli che aprono sono gli stessi che aprono il pannello", () => {
    // Non si riscrive `ruolo === "admin"` a casa propria: la fonte è
    // `ruoloApreIlPannello` in `lib/server/admin-auth.ts`, e questa prova
    // esiste perché una copia invecchia da sola.
    assert.notDeepEqual([...ambitiPerRuolo("admin")], [...ambitiPerRuolo("user")]);
  });
});
