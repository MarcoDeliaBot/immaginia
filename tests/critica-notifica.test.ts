// ─────────────────────────────────────────────────────────────────────────────
// LA CRITICA AVVISA CHI L'HA RICEVUTA (13/8, voce 45).
//
// La pagina, la rotta e le regole sui cinque assi c'erano già: mancava che il
// proprietario dell'opera lo venisse a sapere. Una critica scritta bene sotto
// un lavoro che nessuno ricarica è lavoro buttato.
//
// Qui NON si prova che la riga esista nel sorgente: si prova il comportamento,
// eseguendolo. Le tre decisioni che contano — a chi va, quando NON va, e cosa
// succede se l'avviso non parte — stanno in due funzioni che girano senza
// database, ed è per questo che sono state estratte lì.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { critiqueNotifyTarget } from "@/lib/critique";
import { notify } from "@/lib/server/social-graph";
import { notifLink, type Notification } from "@/features/social/notifications";

const AUTORE = "u-autore";
const PROPRIETARIO = "u-proprietario";

describe("a chi va l'avviso di una critica", () => {
  it("al PROPRIETARIO dell'opera, non a chi l'ha scritta", () => {
    const destinatario = critiqueNotifyTarget({
      esito: "ok",
      authorId: AUTORE,
      ownerId: PROPRIETARIO,
    });
    assert.equal(destinatario, PROPRIETARIO);
    assert.notEqual(destinatario, AUTORE, "l'avviso è andato a chi ha scritto la critica");
  });

  it("a nessuno se autore e proprietario sono la stessa persona", () => {
    // La rotta lo vieta già con un 400, e `notify` lo scarta a sua volta.
    // Resta vietato anche qui: è l'unico dei tre punti che si può provare
    // senza database, e una difesa che si può provare vale più di due che no.
    assert.equal(
      critiqueNotifyTarget({ esito: "ok", authorId: AUTORE, ownerId: AUTORE }),
      null,
    );
  });
});

describe("una critica, al massimo un avviso", () => {
  it("il RITENTATIVO non avvisa una seconda volta", () => {
    // `duplicate` significa che `critique_once_idx` ha respinto la seconda
    // scrittura: la notifica è già partita col primo tentativo. Se qui
    // tornasse il proprietario, ogni doppio clic sarebbe un avviso in più.
    assert.equal(
      critiqueNotifyTarget({ esito: "duplicate", authorId: AUTORE, ownerId: PROPRIETARIO }),
      null,
    );
  });

  it("se la critica non è stata scritta, non si avvisa nessuno", () => {
    // `unavailable` = tabella che non risponde. Avvisare di una critica che
    // non esiste manderebbe il proprietario a cercare una pagina vuota.
    assert.equal(
      critiqueNotifyTarget({ esito: "unavailable", authorId: AUTORE, ownerId: PROPRIETARIO }),
      null,
    );
  });

  it("solo «ok» avvisa: nessun altro esito lo fa", () => {
    const esiti = ["ok", "duplicate", "unavailable"] as const;
    const avvisano = esiti.filter(
      (esito) =>
        critiqueNotifyTarget({ esito, authorId: AUTORE, ownerId: PROPRIETARIO }) !== null,
    );
    assert.deepEqual(avvisano, ["ok"]);
  });
});

describe("l'avviso porta all'opera criticata", () => {
  const avviso = (targetId: string | null): Notification => ({
    id: "n1",
    type: "critique",
    targetId,
    meta: "Locandina concerto",
    read: false,
    createdAt: null,
    actorName: "Ada",
    actorHandle: "ada",
    actorImage: null,
  });

  it("porta a /d/<designId>", () => {
    assert.equal(notifLink(avviso("d-42")), "/d/d-42");
  });

  it("senza bersaglio ripiega sulla galleria, non sul profilo di chi ha criticato", () => {
    // Il ripiego generico manda a `/u/<handle>`: da lì la critica non si vede.
    assert.equal(notifLink(avviso(null)), "/gallery");
  });
});

describe("l'esito dell'avviso", () => {
  // Nessuna rete e nessun database: l'esecutore è iniettato. Una prova che si
  // appoggia a una connessione «tanto fallisce» non è ermetica — basta un
  // ambiente dove quell'indirizzo risponde e la prova scrive davvero.
  const avviso = { userId: PROPRIETARIO, type: "critique" as const, actorId: AUTORE };

  it("«inviata» quando la scrittura riesce", async () => {
    assert.equal(await notify(avviso, () => Promise.resolve(undefined)), "inviata");
  });

  it("«fallita» quando la scrittura rifiuta — e non lancia", async () => {
    // Il ramo che conta: il database non risponde. `notify` deve DIRLO, non
    // propagare l'eccezione (romperebbe la critica) e non tacere.
    const esito = await notify(avviso, () => Promise.reject(new Error("database giù")));
    assert.equal(esito, "fallita");
  });

  it("«saltata» non è un fallimento, e non arriva nemmeno a scrivere", async () => {
    let scritture = 0;
    const spia = () => {
      scritture += 1;
      return Promise.resolve(undefined);
    };
    assert.equal(await notify({ ...avviso, userId: AUTORE }, spia), "saltata");
    assert.equal(await notify({ ...avviso, userId: null }, spia), "saltata");
    assert.equal(scritture, 0, "ha provato a scrivere un avviso che non andava mandato");
  });
});

// Le prove pure qui sopra non possono vedere se la rotta le USA davvero: una
// funzione giusta chiamata da nessuno vale zero. Queste due asserzioni
// strutturali coprono solo quel collegamento.
describe("la rotta è collegata", () => {
  const codice = (p: string) =>
    readFileSync(p, "utf8")
      .split("\n")
      .filter((r) => !r.trim().startsWith("//") && !r.trim().startsWith("*"))
      .join("\n");
  const rotta = codice("src/app/api/[[...route]]/portfolio.ts");

  it("avvisa col tipo «critique» e risponde con notified e critiqueId", () => {
    assert.match(rotta, /type:\s*"critique"/);
    assert.match(rotta, /notified\s*=\s*esito\s*===\s*"inviata"/);
    assert.match(rotta, /critiqueId,/);
  });

  it("il log del fallimento non porta il testo della critica", () => {
    const log = rotta.match(/console\.error\([^)]*\)/)?.[0] ?? "";
    assert.notEqual(log, "", "il fallimento non viene registrato da nessuna parte");
    assert.doesNotMatch(log, /strength|suggestion|check\.critique/);
  });

  it("non è rimasta la seconda query sul proprietario", () => {
    // `designOwner` locale faceva la stessa SELECT di `publicDesignOwner`.
    assert.match(rotta, /publicDesignOwner\("id", designId\)/);
    assert.doesNotMatch(rotta, /const designOwner/);
  });
});
