// ─────────────────────────────────────────────────────────────────────────────
// LA TELEMETRIA REGISTRA IL GUASTO, NON LA PERSONA (voce 131, 13/8).
//
// ── PERCHÉ QUESTA PROVA ESISTE ──
// «Registra l'errore senza il prompt né dati sensibili aggiuntivi» è una
// promessa, e una promessa in un commento non è una prova: basta che qualcuno
// aggiunga `prompt` fra le proprietà «per capire meglio cosa succede» e nessuno
// se ne accorge, perché non cambia niente di visibile. Qui si guarda che cosa
// esce davvero, chiave per chiave.
//
// Il prompt di una persona è roba sua: la conservazione ne tiene già una copia
// troncata **per lei**, e allargarla a un registro che legge l'amministratore
// sarebbe tenere di più di quanto la voce autorizza.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  EVENTO_CONSERVAZIONE_FALLITA,
  EVENTO_CONSERVAZIONE_RECUPERATA,
} from "../src/lib/conservazione-generata";
import {
  registraConservazioneFallita,
  registraConservazioneRecuperata,
  type Registratore,
} from "../src/lib/server/conservazione-telemetria";

/** Il registratore finto: tiene tutto quello che gli è stato passato. */
const spia = () => {
  const eventi: Record<string, unknown>[] = [];
  const registra: Registratore = async (e) => {
    eventi.push(e as unknown as Record<string, unknown>);
  };
  return { eventi, registra };
};

describe("che cosa finisce nel registro quando un salvataggio non riesce", () => {
  it("il nome, la persona, il motivo e il tentativo — e nient'altro", async () => {
    const { eventi, registra } = spia();
    await registraConservazioneFallita(
      { userId: "u-123", motivo: "spazio-pieno", tentativo: "primo" },
      registra,
    );

    assert.equal(eventi.length, 1);
    const e = eventi[0];
    assert.equal(e.name, EVENTO_CONSERVAZIONE_FALLITA);
    assert.equal(e.userId, "u-123");
    // ⚠️ ESATTAMENTE queste due proprietà. Un `deepEqual` e non un «contiene»:
    // il difetto da prendere è una proprietà **in più**, e un controllo che
    // guarda solo quelle attese non la vedrebbe mai.
    assert.deepEqual(e.properties, { motivo: "spazio-pieno", tentativo: "primo" });
  });

  it("⚠️ niente prompt, niente chiave, niente byte: si contano i campi", async () => {
    const { eventi, registra } = spia();
    await registraConservazioneFallita(
      { userId: "u-123", motivo: "registro", tentativo: "riprova" },
      registra,
    );
    const e = eventi[0] as { properties: Record<string, unknown> };
    const campi = Object.keys(e.properties).sort();
    assert.deepEqual(campi, ["motivo", "tentativo"]);
    for (const proibito of ["prompt", "testo", "chiave", "dati", "data", "immagine", "email"]) {
      assert.equal(proibito in e.properties, false, `«${proibito}» non deve esserci`);
      assert.equal(proibito in (eventi[0] as object), false, `«${proibito}» non deve esserci`);
    }
    // E il testo intero dell'evento non contiene niente che somigli a un'immagine.
    assert.equal(JSON.stringify(eventi[0]).includes("data:image"), false);
  });

  it("il primo tentativo e la riprova si distinguono", async () => {
    // Senza, il pannello non saprebbe dire se le riprove servono a qualcosa.
    const { eventi, registra } = spia();
    await registraConservazioneFallita(
      { userId: "u-1", motivo: "imprevisto", tentativo: "primo" },
      registra,
    );
    await registraConservazioneFallita(
      { userId: "u-1", motivo: "imprevisto", tentativo: "riprova" },
      registra,
    );
    assert.deepEqual(
      eventi.map((e) => (e.properties as { tentativo: string }).tentativo),
      ["primo", "riprova"],
    );
  });

  it("una richiesta senza sessione non inventa un identificativo", async () => {
    const { eventi, registra } = spia();
    await registraConservazioneFallita(
      { userId: null, motivo: "imprevisto", tentativo: "primo" },
      registra,
    );
    assert.equal(eventi[0].userId, null);
  });
});

describe("anche il lieto fine si registra", () => {
  it("un evento diverso, con il suo nome", async () => {
    // ⚠️ Un registro che conta solo i guasti fa sembrare rotto un meccanismo
    // che sta funzionando: «dieci fallimenti» senza «nove recuperati» è un
    // numero che spaventa e non informa.
    const { eventi, registra } = spia();
    await registraConservazioneRecuperata("u-9", registra);
    assert.equal(eventi[0].name, EVENTO_CONSERVAZIONE_RECUPERATA);
    assert.notEqual(EVENTO_CONSERVAZIONE_RECUPERATA, EVENTO_CONSERVAZIONE_FALLITA);
    assert.equal(eventi[0].userId, "u-9");
    // Nessuna proprietà: non c'è niente da sapere oltre al fatto.
    assert.equal(eventi[0].properties, undefined);
  });
});
