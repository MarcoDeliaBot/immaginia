// ─────────────────────────────────────────────────────────────────────────────
// LE TRE PULIZIE DELLA LETTERA 487 — la prova che le tiene chiuse.
//
// Tre cose che non si vedono ma mentono a chi legge il codice: una variabile
// usata da 44 file e non registrata, una rotta montata due volte, un commento
// che diceva il falso. Nessuno dei tre difetti si vedeva in pagina: si vedono
// solo nel sorgente — quindi la prova legge il sorgente, e per il registro
// legge anche il comportamento.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { AMBIENTE, validaAmbiente } from "../src/lib/ambiente";

describe("l'igiene della lettera 487", () => {
  it("NEXT_PUBLIC_E2E è nel registro, con la verità sul senza", () => {
    const voce = AMBIENTE.find((v) => v.nome === "NEXT_PUBLIC_E2E");
    assert.ok(voce, "la variabile che 44 file leggono non è registrata");
    assert.equal(voce.classe, "funzione", "senza, si spegne UNA cosa: le prove in browser");
    // Il comportamento: accesa valida, spenta è «assente» ma non abbatte l'ok
    // (è una funzione, non un obbligo — in produzione manca di proposito).
    const accesa = validaAmbiente({ NEXT_PUBLIC_E2E: "true" });
    assert.equal(
      accesa.esiti.find((e) => e.nome === "NEXT_PUBLIC_E2E")?.stato,
      "ok",
    );
    const spenta = validaAmbiente({});
    const esito = spenta.esiti.find((e) => e.nome === "NEXT_PUBLIC_E2E");
    assert.equal(esito?.stato, "assente");
    assert.equal(esito?.classe, "funzione", "senza, si spegne UNA cosa, non il prodotto");
    assert.ok(
      (esito?.nota ?? "").includes("window.__ed"),
      "il registro dice cosa si perde senza (la porta delle prove in browser)",
    );
  });

  it("/vettoriale è montata UNA volta sola in route.ts", () => {
    const route = readFileSync(
      "src/app/api/[[...route]]/route.ts",
      "utf8",
    );
    const montature = route.match(/\.route\("\/vettoriale"/g) ?? [];
    assert.equal(
      montature.length,
      1,
      `la rotta è montata ${montature.length} volte: il doppio era la pulizia della 487`,
    );
    // E il modulo che monta è quello giusto: il ramo degli effetti fal,
    // accanto a segmenta, ingrandisci, voce, outpaint e livelli.
    const riga = route.split("\n").findIndex((r) => r.includes('.route("/vettoriale"'));
    const intorno = route.split("\n").slice(riga - 4, riga + 2).join("\n");
    assert.ok(
      /ingrandisci|outpaint|livelli|voce/.test(intorno),
      "la montatura non sta nel ramo degli effetti",
    );
  });

  it("il commento delle board dice chi controlla la proprietà OGGI", () => {
    const boards = readFileSync("src/app/api/[[...route]]/boards.ts", "utf8");
    const testa = boards.slice(0, 1200);
    assert.ok(testa.includes('permesso(me, id, "proprietario")'), "manca il controllo vero");
    assert.ok(!testa.includes("`eMia`"), "il commento nomina ancora la funzione che nessuno chiama");
  });
});
