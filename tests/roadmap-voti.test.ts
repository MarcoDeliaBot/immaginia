// Prove del VOTO SULLA ROADMAP (2/8, voce 8).
//
// Il confine diceva: «regole di voto/moderazione: da definire — DEFINIRLE e' il
// lavoro». Quindi qui non si prova il pulsante: si provano le regole, e
// soprattutto le due che qualcuno un giorno vorra' cambiare senza accorgersi
// di cosa comprano.
//
// 1. **Il voto ordina, non promuove.** Nessuna soglia sposta una richiesta da
//    «proposto» a «in arrivo»: sarebbe un impegno preso da un contatore.
// 2. **Il titolo pubblico non e' il subject.** Il subject l'ha scritto un
//    utente, e finirebbe sul sito com'e'.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import {
  STATI_RICHIESTA,
  TITOLO_MAX,
  TITOLO_MIN,
  ordinaRichieste,
  perchePuoiNonVotare,
  siPuoVotare,
  statoDopoIlVoto,
  titoloPubblicabile,
  type RichiestaRoadmap,
  type StatoRichiesta,
} from "@/lib/roadmap-voti";

const leggi = (p: string) => readFileSync(p, "utf8");
const codice = (p: string) =>
  leggi(p)
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter((r) => !r.trim().startsWith("//") && !r.trim().startsWith("*"))
    .join("\n");

const r = (
  id: string,
  stato: StatoRichiesta,
  voti: number,
  titolo = id,
): RichiestaRoadmap => ({ id, titolo, stato, voti, votata: false });

describe("⚠️ il voto ordina, NON promuove", () => {
  it("lo stato dopo il voto e' lo stato di prima, per tutti e tre", () => {
    // La regola che tutti si aspettano diversa. Una soglia automatica e' una
    // promessa presa da un contatore: cento persone votano e all'improvviso
    // c'e' un impegno che nessuno ha deciso di prendere.
    for (const stato of STATI_RICHIESTA) {
      assert.equal(statoDopoIlVoto(stato), stato);
    }
  });

  it("nel codice non esiste nessuna soglia che cambi stato", () => {
    // Se un giorno comparisse, questa riga diventa rossa.
    const regole = codice("src/lib/roadmap-voti.ts");
    const store = codice("src/lib/server/roadmap-voti-store.ts");
    const rotta = codice("src/app/api/[[...route]]/roadmap.ts");
    for (const [nome, testo] of [
      ["regole", regole],
      ["store", store],
      ["rotta", rotta],
    ] as const) {
      assert.doesNotMatch(
        testo,
        /roadmapStatus"?\s*=\s*['"]in-arrivo/,
        `${nome}: qualcosa promuove da solo`,
      );
      assert.doesNotMatch(testo, /soglia|threshold/i, `${nome}: c'e' una soglia`);
    }
  });
});

describe("su cosa si puo' votare", () => {
  it("non si vota una cosa gia' fatta", () => {
    // Il voto serve a decidere la coda, e da una cosa fatta non si torna
    // indietro. Resta visibile — sparire sarebbe togliere la prova che il
    // ciclo funziona — ma senza pulsante.
    assert.equal(siPuoVotare("fatto"), false);
    assert.equal(siPuoVotare("proposto"), true);
    assert.equal(siPuoVotare("in-arrivo"), true);
  });

  it("⚠️ senza account non si vota, e il motivo lo dice", () => {
    // Un voto anonimo non e' un voto: e' un contatore che chiunque puo'
    // girare da un terminale.
    assert.equal(
      perchePuoiNonVotare({ autenticato: false, inRoadmap: true, stato: "proposto" }),
      "serve-accesso",
    );
  });

  it("i tre rifiuti sono tre motivi diversi, non un booleano", () => {
    // «Gia' fatto» e «non in roadmap» vogliono due messaggi diversi, e un 403
    // muto non aiuta nessuno a capire.
    assert.equal(
      perchePuoiNonVotare({ autenticato: true, inRoadmap: false, stato: "proposto" }),
      "non-in-roadmap",
    );
    assert.equal(
      perchePuoiNonVotare({ autenticato: true, inRoadmap: true, stato: "fatto" }),
      "gia-fatto",
    );
    assert.equal(
      perchePuoiNonVotare({ autenticato: true, inRoadmap: true, stato: "proposto" }),
      null,
    );
  });

  it("l'accesso si controlla PRIMA di tutto il resto", () => {
    // Chi non e' entrato non deve sapere se una richiesta esiste o com'e'
    // messa: gli si dice di entrare, e basta.
    assert.equal(
      perchePuoiNonVotare({ autenticato: false, inRoadmap: false, stato: "fatto" }),
      "serve-accesso",
    );
  });
});

describe("l'ordine della roadmap", () => {
  it("prima cio' che sta arrivando, poi il proposto, in fondo il fatto", () => {
    // Chi apre la pagina vuole sapere cosa succede adesso, non cosa e' successo.
    const ordine = ordinaRichieste([
      r("a", "fatto", 99),
      r("b", "proposto", 1),
      r("c", "in-arrivo", 0),
    ]).map((x) => x.id);
    assert.deepEqual(ordine, ["c", "b", "a"]);
  });

  it("dentro ogni gruppo comandano i voti", () => {
    const ordine = ordinaRichieste([
      r("poco", "proposto", 2),
      r("tanto", "proposto", 40),
      r("medio", "proposto", 7),
    ]).map((x) => x.id);
    assert.deepEqual(ordine, ["tanto", "medio", "poco"]);
  });

  it("⚠️ a parita' di voti l'ordine e' stabile, non casuale", () => {
    // Un ordine che cambia a ogni caricamento fa credere che sia successo
    // qualcosa.
    const elenco = [r("z", "proposto", 3, "Zeta"), r("a", "proposto", 3, "Alfa")];
    assert.deepEqual(ordinaRichieste(elenco).map((x) => x.id), ["a", "z"]);
    assert.deepEqual(ordinaRichieste(elenco).map((x) => x.id), ["a", "z"]);
  });

  it("non modifica l'elenco che riceve", () => {
    const elenco = [r("b", "proposto", 1), r("a", "in-arrivo", 1)];
    ordinaRichieste(elenco);
    assert.deepEqual(elenco.map((x) => x.id), ["b", "a"]);
  });

  it("un elenco vuoto resta vuoto", () => {
    assert.deepEqual(ordinaRichieste([]), []);
  });
});

describe("⚠️ il titolo pubblico non e' il subject del ticket", () => {
  it("senza titolo riscritto non si pubblica", () => {
    // Bastava promuovere un ticket con un insulto o un indirizzo email
    // nell'oggetto per metterlo sul sito.
    assert.equal(titoloPubblicabile(null), false);
    assert.equal(titoloPubblicabile(""), false);
    assert.equal(titoloPubblicabile("   "), false);
    assert.equal(titoloPubblicabile("ok"), false, `sotto ${TITOLO_MIN} caratteri`);
  });

  it("un titolo vero passa, uno lunghissimo no", () => {
    assert.equal(titoloPubblicabile("Esporta in SVG"), true);
    assert.equal(titoloPubblicabile("x".repeat(TITOLO_MAX)), true);
    assert.equal(titoloPubblicabile("x".repeat(TITOLO_MAX + 1)), false);
  });

  it("il pannello spegne il pulsante finche' il titolo non c'e'", () => {
    const admin = codice("src/app/admin/tickets/page.tsx");
    assert.match(admin, /!titoloPubblicabile\(current\.roadmapTitolo\)/);
    assert.match(admin, /data-testid="admin-ticket-roadmap-titolo"/);
  });

  it("il server accetta il titolo, e la colonna esiste", () => {
    assert.match(codice("src/app/api/[[...route]]/admin.ts"), /roadmapTitolo: z\.string\(\)/);
    assert.match(leggi("src/lib/server/admin-migrations.ts"), /ADD COLUMN IF NOT EXISTS "roadmapTitolo"/);
  });
});

describe("l'unicita' sta nel database, non in un `if`", () => {
  it("⚠️ c'e' l'indice UNIQUE su (ticketId, userId)", () => {
    // Due clic ravvicinati e due schede aperte sono modi normali di mandare
    // due volte la stessa richiesta. Un `if` si supera correndo, un indice no.
    const mig = leggi("src/lib/server/admin-migrations.ts");
    assert.match(mig, /CREATE UNIQUE INDEX IF NOT EXISTS "roadmap_vote_unique"/);
    assert.match(mig, /ON "roadmap_vote" \("ticketId", "userId"\)/);
  });

  it("e la scrittura NON tratta il conflitto come un errore", () => {
    assert.match(
      codice("src/lib/server/roadmap-voti-store.ts"),
      /ON CONFLICT \("ticketId", "userId"\) DO NOTHING/,
    );
  });

  it("compare in MIGRATED_TABLES, o dopo il deploy non si verifica", () => {
    const mig = leggi("src/lib/server/admin-migrations.ts");
    assert.match(mig, /"roadmap_vote",/);
    assert.match(mig, /"ticket\.roadmapTitolo",/);
  });
});

describe("cosa NON esce dalla roadmap pubblica", () => {
  const store = codice("src/lib/server/roadmap-voti-store.ts");

  it("⚠️ l'elenco pubblico non porta fuori chi ha chiesto ne' chi ha votato", () => {
    // Un elenco di chi ha votato cosa e' un profilo di opinioni.
    const elenco = store.slice(
      store.indexOf("export const richiestePubbliche"),
      store.indexOf("export interface EsitoVoto"),
    );
    assert.ok(elenco.length > 200, "la fetta non e' stata trovata");
    assert.doesNotMatch(elenco, /t\."email"|t\."userId"/);
  });

  it("i votanti si leggono solo per avvisarli, e restano dentro il server", () => {
    assert.match(store, /export const votantiDi/);
    assert.doesNotMatch(codice("src/app/api/[[...route]]/roadmap.ts"), /votantiDi/);
  });

  it("l'avviso di «fatto» parte una volta sola", () => {
    // Una notifica ripetuta e' un assillo, e qui parlerebbe a decine di
    // persone insieme.
    assert.match(store, /ON CONFLICT \("userId", "key"\) DO NOTHING/);
    assert.match(store, /RETURNING "id"/);
    assert.match(codice("src/app/api/[[...route]]/admin.ts"), /avvisaChiHaVotato\(/);
  });
});

describe("la rotta: pubblica in lettura, protetta in scrittura", () => {
  const rotta = codice("src/app/api/[[...route]]/roadmap.ts");

  it("⚠️ la lettura NON usa verifyAuth: la roadmap resta pubblica", () => {
    // Metterlo avrebbe reso la roadmap un'area riservata senza che nessuno
    // l'avesse deciso.
    const lettura = rotta.slice(rotta.indexOf('.get("/"'), rotta.indexOf('.post('));
    assert.doesNotMatch(lettura, /verifyAuth\(\)/);
    assert.match(lettura, /getAuthUser/);
  });

  it("la scrittura invece la usa", () => {
    assert.match(rotta.slice(rotta.indexOf(".post(")), /verifyAuth\(\)/);
  });

  it("c'e' un tetto orario per persona", () => {
    // L'unicita' impedisce il voto doppio sulla stessa richiesta, non a
    // qualcuno di votarne trecento in un minuto con uno script.
    assert.match(rotta, /await consumeRateLimitCondiviso\(`roadmap:voto:\$\{me\}`/);
  });

  it("e' montata sull'app", () => {
    assert.match(codice("src/app/api/[[...route]]/route.ts"), /\.route\("\/roadmap", roadmap\)/);
  });
});
