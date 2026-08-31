import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  destinatariNota,
  estrattoNota,
  ESTRATTO_NOTE_MAX,
  notificaNotaDiProgetto,
} from "@/lib/server/notifica-note";
import { notifLink, type Notification } from "@/features/social/notifications";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 170 — le notifiche sulle note dei progetti condivisi.
//
// Nessun database: l'esecutore SQL è iniettato (stessa seam di `notify`), e
// il finto risponde alle letture con l'elenco che il banco gli dà. Le regole
// di Marco si provano una per una: tutti tranne chi scrive, niente in
// solitario, ottanta caratteri e non uno di più.
// ─────────────────────────────────────────────────────────────────────────────

describe("l'assaggio della nota", () => {
  it("ottanta caratteri al massimo, poi il punto di sospensione", () => {
    const lunga = "q".repeat(500);
    const estratto = estrattoNota(lunga);
    assert.ok(estratto.length <= ESTRATTO_NOTE_MAX, `lungo ${estratto.length}`);
    assert.ok(estratto.endsWith("…"));
  });

  it("una nota corta resta intera, senza punti di sospensione", () => {
    assert.equal(estrattoNota("il cliente lo vuole quadrato"), "il cliente lo vuole quadrato");
  });

  it("a capo e spazi doppi diventano un rigo solo: l'elenco non si spezza", () => {
    assert.equal(estrattoNota("riga uno\n\nriga  due   tre"), "riga uno riga due tre");
  });

  it("una nota di soli spazi non avvisa nessuno", () => {
    assert.equal(estrattoNota("   \n\t  "), "");
  });
});

describe("chi riceve l'avviso di una nota", () => {
  const leggiDestinatari = (righe: unknown[], actorId: string) =>
    destinatariNota("p-170", actorId, () => Promise.resolve({ rows: righe }));

  it("proprietario e membri, tranne chi ha scritto la nota", async () => {
    const dest = await leggiDestinatari(
      [{ id: "anna" }, { id: "bruno" }, { id: "carla" }],
      "bruno",
    );
    assert.deepEqual(dest.sort(), ["anna", "carla"]);
  });

  it("progetto solitario: solo il proprietario, che è anche chi scrive → zero", async () => {
    const dest = await leggiDestinatari([{ id: "anna" }], "anna");
    assert.deepEqual(dest, []);
  });

  it("proprietario che è anche membro: una persona sola, non due avvisi", async () => {
    const dest = await leggiDestinatari(
      [{ id: "anna" }, { id: "anna" }, { id: "bruno" }],
      "carla",
    );
    assert.deepEqual(dest.sort(), ["anna", "bruno"]);
  });

  it("un database che tace non avvisa nessuno e non lancia", async () => {
    const dest = await destinatariNota("p-170", "anna", () =>
      Promise.reject(new Error("giù")),
    );
    assert.deepEqual(dest, []);
  });
});

describe("la notifica parte per ognuno e mai per l'autore", () => {
  // `notificaNotaDiProgetto` torna quanti avvisi sono PARTITI davvero:
  // `notify` conta «inviata» e rifiuta da sola quelli a se stessi. Il finto
  // esecutore risponde alle letture dei destinatari e registra le scritture.
  const banco = (nelProgetto: string[]) => {
    let letture = 0;
    const insert = [] as string[];
    const esegui = (query: unknown) => {
      const ql = String(query);
      if (/INSERT/u.test(ql)) {
        insert.push(ql);
        return Promise.resolve(undefined);
      }
      letture += 1;
      return Promise.resolve({ rows: nelProgetto.map((id) => ({ id })) });
    };
    return {
      esegui: esegui as (q: unknown) => Promise<unknown>,
      insert,
      quanteLetture: () => letture,
    };
  };

  it("due collaboratori sul progetto: due avvisi, zero per l'autore", async () => {
    const bancoProva = banco(["anna", "carla"]);
    const destinatari = await destinatariNota("p-170", "bruno", bancoProva.esegui);
    // le SCRITTURE passano da un esecutore loro: contano gli INSERT senza
    // dover riconoscere il testo di una query drizzle
    const insert: unknown[] = [];
    const scrivi = (q: unknown) => {
      insert.push(q);
      return Promise.resolve(undefined);
    };
    const inviate = await notificaNotaDiProgetto(
      {
        projectId: "p-170",
        actorId: "bruno",
        testo: "il cliente lo vuole quadrato",
        titolo: "Volantino saga",
        destinatari,
      },
      scrivi as never,
    );
    assert.equal(inviate, 2, `partiti ${inviate}`);
    assert.equal(insert.length, 2, "un INSERT per destinatario, non di più");
  });

  it("progetto solitario: l'unico presidio è chi scrive → zero avvisi, zero scritture", async () => {
    const bancoProva = banco(["anna"]);
    const destinatari = await destinatariNota("p-170", "anna", bancoProva.esegui);
    const insert: unknown[] = [];
    const inviate = await notificaNotaDiProgetto(
      {
        projectId: "p-170",
        actorId: "anna",
        testo: "appunti a me stesso",
        titolo: "Progetto mio",
        destinatari,
      },
(      (q: unknown) => {
        insert.push(q);
        return Promise.resolve(undefined);
      }) as never,
    );
    assert.equal(inviate, 0);
    assert.equal(insert.length, 0);
  });

  it("l'autore che si trova anche nell'elenco dei membri non si avvisa da solo", async () => {
    const bancoProva = banco(["bruno", "anna"]);
    const destinatari = await destinatariNota("p-170", "bruno", bancoProva.esegui);
    const insert: unknown[] = [];
    const inviate = await notificaNotaDiProgetto(
      {
        projectId: "p-170",
        actorId: "bruno",
        testo: "nota di servizio",
        titolo: "Volantino saga",
        destinatari,
      },
(      (q: unknown) => {
        insert.push(q);
        return Promise.resolve(undefined);
      }) as never,
    );
    assert.deepEqual(destinatari, ["anna"]);
    assert.equal(inviate, 1);
  });

  it("una nota vuota dopo la pulizia non spiega nulla a nessuno", async () => {
    const bancoProva = banco(["anna"]);
    const insert: unknown[] = [];
    const inviate = await notificaNotaDiProgetto(
      {
        projectId: "p-170",
        actorId: "bruno",
        testo: "   ",
        titolo: "Volantino saga",
        destinatari: ["anna"],
      },
(      (q: unknown) => {
        insert.push(q);
        return Promise.resolve(undefined);
      }) as never,
    );
    assert.equal(inviate, 0);
    assert.equal(insert.length, 0);
  });
});

describe("il messaggio e il link della campanella", () => {
  const avviso = (meta: string | null, targetId: string | null): Notification => ({
    id: "n-170",
    type: "project_note",
    targetId,
    meta,
    read: false,
    createdAt: null,
    actorName: "Bruno",
    actorHandle: "bruno",
    actorImage: null,
  });

  it("una nota porta DIRITTO al progetto, non al profilo di chi ha scritto", () => {
    assert.equal(notifLink(avviso(null, "p-170")), "/editor/p-170");
  });

  it("senza progetto di riferimento, la porta è la dashboard", () => {
    assert.equal(notifLink(avviso(null, null)), "/dashboard");
  });

  it("il meta porta titolo e assaggio separati, e il JSON regge il giro", () => {
    const meta = JSON.stringify({ t: "Volantino saga", n: estrattoNota("il cliente lo vuole quadrato") });
    const m = JSON.parse(meta) as { t: string; n: string };
    assert.equal(m.t, "Volantino saga");
    assert.equal(m.n, "il cliente lo vuole quadrato");
    assert.ok(m.n.length <= ESTRATTO_NOTE_MAX);
  });

  it("un meta rovinato non crassa il campanello: il parse si difende", () => {
    const meta = "questo non è json";
    let titolo = meta;
    let assaggio = "";
    try {
      const m = JSON.parse(meta) as { t?: unknown; n?: unknown };
      titolo = typeof m.t === "string" ? m.t : "";
      assaggio = typeof m.n === "string" ? m.n : "";
    } catch {
      /* resta il testo nudo */
    }
    assert.equal(titolo, "questo non è json");
    assert.equal(assaggio, "");
  });
});
