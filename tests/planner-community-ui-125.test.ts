import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test, { describe } from "node:test";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import {
  createPlannerCustomStyle,
  type PlannerCustomStyle,
} from "@/features/planner/planner-style";
import type { PlannerStylePublication } from "@/features/planner/planner-style-api";
import {
  PLANNER_COMMUNITY_LICENSES,
  type PlannerCommunityLicense,
} from "@/features/planner/planner-community-terms";
import {
  plannerCommunityFavoriteSnapshot,
  plannerCommunityHasMore,
  plannerCommunityInitialState,
  plannerCommunityReducer,
  plannerPublicationFormErrors,
  plannerPublicationFormValues,
  type PlannerCommunityUiState,
} from "@/features/planner/planner-community-state";
import {
  CommunityAuthorLine,
  CommunityFavoriteButton,
  CommunityLicenseBadge,
  CommunityPublishFields,
} from "@/features/planner/planner-community-parts";
import * as ReactNamespace from "react";

import { PlannerStyleEditor } from "@/features/planner/planner-style-editor";

// ⚠️ PERCHE' QUESTA RIGA, E PERCHE' NON E' UNA MODIFICA DI PRODOTTO.
// `tsconfig.json` dichiara `"jsx": "preserve"`: sotto `tsx` la JSX viene
// trasformata nella forma CLASSICA, cioe' in chiamate a `React.createElement`.
// In produzione compila Next, che usa la forma AUTOMATICA, e quel simbolo non
// serve mai — infatti `planner-style-editor.tsx` importa da react soltanto dei
// tipi. Qui dentro invece il simbolo va messo a disposizione, altrimenti il
// componente vero non si rende affatto e la controprova non si puo' nemmeno
// tentare. E' un dettaglio del BANCO DI PROVA: nessuna riga del prodotto cambia,
// e i componenti gia' provati in questo file non ne sono toccati.
(globalThis as unknown as { React?: unknown }).React = ReactNamespace;

// ─────────────────────────────────────────────────────────────────────────────
// LA COMMUNITY LATO CLIENTE (voce 125)
//
// ── COSA SI ESERCITA QUI, E PERCHE' COSI' ──
// Non c'e' `@testing-library` in questo progetto, e non si installa niente per
// una prova. Quindi il comportamento si esercita dove vive davvero:
//   · lo STATO, come riduttore puro esportato — e' li' che si decide se «c'e'
//     dell'altro», ed e' li' che un ripiego ottimistico deve saper tornare
//     indietro;
//   · il MARCATO, con `renderToStaticMarkup` (precedente: `pagine-collegate`) —
//     e' li' che si vede se un cuore e' un pulsante con un nome accessibile o
//     un `div` colorato.
// Le due asserzioni statiche in fondo NON sono prove di comportamento: sono
// controlli di cablaggio, e sono etichettate come tali.
//
// ── LA REGOLA CHE QUESTO FILE DIFENDE ──
// «C'e' dell'altro?» lo dice IL CURSORE DEL SERVER, mai `items.length`. Una
// pagina puo' essere vuota e avere un seguito — succede quando tutti gli
// snapshot di una finestra sono illeggibili — e chi guarda `length` costruisce
// un vicolo cieco proprio nel caso in cui serve andare avanti.
// ─────────────────────────────────────────────────────────────────────────────

const stile = (id: string, nome: string): PlannerCustomStyle => ({
  ...createPlannerCustomStyle("studio", "botanical", nome, id),
  revision: 1,
  createdAt: 1_700_000_000_000,
  updatedAt: 1_700_000_000_000,
});

/**
 * Un costruttore TIPATO, non un cast: se `PlannerStylePublication` cambia, qui
 * si accende `tsc` invece di lasciar passare una prova che non prova piu'
 * niente. È il motivo per cui in questa tranche non c'è nessun `as never`.
 */
const pubblicazione = (
  parziale: Partial<PlannerStylePublication> & { id: string },
): PlannerStylePublication => ({
  revision: 1,
  sourceStyleId: `style-${parziale.id}`,
  authorId: "u1",
  author: { id: "u1", name: "Ada", handle: "ada", profileHref: "/u/ada" },
  title: "Botanico",
  description: "",
  license: "non-dichiarata",
  style: stile(`style-${parziale.id}`, "Botanico"),
  snapshotRevision: 1,
  copyCount: 0,
  favoriteCount: 0,
  favorited: false,
  publishedAt: 1_700_000_000_000,
  ...parziale,
});

const stato = (parziale: Partial<PlannerCommunityUiState> = {}): PlannerCommunityUiState => ({
  ...plannerCommunityInitialState,
  ...parziale,
});

const ETICHETTE = {
  favoriteAdd: "Salva nei preferiti",
  favoriteRemove: "Togli dai preferiti",
  favoriteCount: "preferiti",
  by: "di",
  authorUnknown: "autore non disponibile",
  licenseLabel: "Uso dichiarato",
  licenseNote: "È una dichiarazione dell'autore, non una licenza.",
  licenses: {
    "non-dichiarata": "Non dichiarato",
    "uso-personale": "Uso personale",
    "remix-attribuzione": "Remix con attribuzione",
  } satisfies Record<PlannerCommunityLicense, string>,
  descriptionLabel: "Descrizione (facoltativa)",
  errors: {
    "planner.community.error.descriptionLong": "La descrizione è troppo lunga.",
    "planner.community.error.license": "Scegli un uso dichiarato fra quelli previsti.",
  } as Record<string, string>,
};

// ── 1. IL MODULO DI PUBBLICAZIONE ──────────────────────────────────────────

describe("pubblicare: descrizione e uso dichiarato, con errori leggibili", () => {
  test("una descrizione entro il limite passa, e i valori restano quelli scritti", () => {
    const valori = plannerPublicationFormValues({
      description: "  Verde, righe larghe.  ",
      license: "remix-attribuzione",
    });
    assert.deepEqual(valori, { description: "Verde, righe larghe.", license: "remix-attribuzione" });
    assert.deepEqual(plannerPublicationFormErrors(valori), {});
  });

  test("una descrizione troppo lunga produce un errore sul CAMPO, non un rifiuto muto", () => {
    const errori = plannerPublicationFormErrors({ description: "x".repeat(281), license: "uso-personale" });
    assert.equal(errori.description, "planner.community.error.descriptionLong");
    assert.equal(errori.license, undefined);
  });

  test("un uso dichiarato inventato viene rifiutato per nome", () => {
    const errori = plannerPublicationFormErrors({ description: "", license: "uso-commerciale-libero" });
    assert.equal(errori.license, "planner.community.error.license");
  });

  test("i valori NON si perdono quando la convalida fallisce", () => {
    // ⚠️ Il modo piu' rapido di far riscrivere tutto a una persona: azzerare il
    // modulo quando l'errore e' su un campo solo.
    const scritti = { description: "y".repeat(400), license: "uso-personale" };
    const valori = plannerPublicationFormValues(scritti);
    assert.ok(plannerPublicationFormErrors(valori).description);
    assert.equal(valori.description.length, 400, "la descrizione e' stata troncata di nascosto");
    assert.equal(valori.license, "uso-personale", "l'uso dichiarato e' stato azzerato");
  });

  test("tutti e tre gli usi previsti sono accettati, e nessun altro", () => {
    for (const licenza of PLANNER_COMMUNITY_LICENSES) {
      assert.deepEqual(plannerPublicationFormErrors({ description: "", license: licenza }), {});
    }
  });
});

describe("il modulo di pubblicazione e' un modulo vero, con etichette e allarmi", () => {
  const marcato = (errori: Record<string, string> = {}) =>
    renderToStaticMarkup(
      createElement(CommunityPublishFields, {
        values: { description: "Verde", license: "uso-personale" as PlannerCommunityLicense },
        errors: errori,
        testo: ETICHETTE,
        onChange: () => {},
      }),
    );

  test("descrizione e uso dichiarato hanno un'etichetta collegata al campo", () => {
    const html = marcato();
    const idDescrizione = /<label[^>]*for="([^"]+)"[^>]*>Descrizione \(facoltativa\)/.exec(html)?.[1];
    assert.ok(idDescrizione, `nessuna etichetta collegata alla descrizione:\n${html}`);
    assert.ok(
      new RegExp(`<textarea[^>]*id="${idDescrizione}"`).test(html),
      "l'etichetta della descrizione non punta a nessun campo",
    );
    const idLicenza = /<label[^>]*for="([^"]+)"[^>]*>Uso dichiarato/.exec(html)?.[1];
    assert.ok(idLicenza, "nessuna etichetta collegata all'uso dichiarato");
    assert.ok(new RegExp(`<select[^>]*id="${idLicenza}"`).test(html), "l'etichetta dell'uso non punta al menu");
  });

  test("il menu offre esattamente gli usi previsti, tradotti", () => {
    const html = marcato();
    for (const licenza of PLANNER_COMMUNITY_LICENSES) {
      assert.ok(html.includes(`value="${licenza}"`), `manca l'opzione ${licenza}`);
      assert.ok(html.includes(ETICHETTE.licenses[licenza]), `l'opzione ${licenza} non e' tradotta`);
    }
    assert.ok(!html.includes("uso-commerciale"), "un uso commerciale non esiste e non deve comparire");
  });

  test("la nota dice che NON e' una licenza", () => {
    // Il confine delle voci 129/130 vive anche qui: se la scheda lo chiamasse
    // «licenza» senza dirlo, prometterebbe un contratto che non esiste.
    assert.ok(marcato().includes("non una licenza"), marcato());
  });

  test("un errore compare come allarme, ed e' il campo a dichiararlo", () => {
    const html = marcato({ description: "planner.community.error.descriptionLong" });
    const idErrore = /<p[^>]*role="alert"[^>]*id="([^"]+)"/.exec(html)?.[1]
      ?? /<p[^>]*id="([^"]+)"[^>]*role="alert"/.exec(html)?.[1];
    assert.ok(idErrore, `l'errore non e' un allarme annunciato:\n${html}`);
    assert.ok(html.includes(ETICHETTE.errors["planner.community.error.descriptionLong"]), "l'errore non e' tradotto");
    assert.ok(
      new RegExp(`<textarea[^>]*aria-describedby="[^"]*${idErrore}`).test(html) ||
        new RegExp(`<textarea[^>]*aria-invalid="true"[^>]*aria-describedby="[^"]*${idErrore}`).test(html),
      "il campo non punta al proprio errore con aria-describedby",
    );
    assert.ok(/<textarea[^>]*aria-invalid="true"/.test(html), "il campo in errore non e' dichiarato non valido");
  });

  test("senza errori non si annuncia niente", () => {
    // Controllo positivo del controllo precedente: se `role="alert"` ci fosse
    // sempre, la prova sopra sarebbe verde per il motivo sbagliato.
    assert.ok(!marcato().includes('role="alert"'));
  });
});

// ── 2. LE SCHEDE: LICENZA, DESCRIZIONE, AUTORE ─────────────────────────────

describe("la scheda mostra cio' che l'autore ha dichiarato", () => {
  test("l'uso dichiarato compare tradotto, mai come chiave grezza", () => {
    for (const licenza of PLANNER_COMMUNITY_LICENSES) {
      const html = renderToStaticMarkup(
        createElement(CommunityLicenseBadge, { license: licenza, testo: ETICHETTE }),
      );
      assert.ok(html.includes(ETICHETTE.licenses[licenza]), `${licenza} non e' tradotto: ${html}`);
      assert.ok(!html.includes("planner.community."), "una chiave grezza e' finita sullo schermo");
      assert.ok(!html.includes(licenza), `il valore tecnico «${licenza}» e' visibile all'utente`);
    }
  });

  test("l'autore con handle diventa un collegamento al profilo", () => {
    const html = renderToStaticMarkup(
      createElement(CommunityAuthorLine, {
        author: { id: "u1", name: "Ada", handle: "ada", profileHref: "/u/ada" },
        testo: ETICHETTE,
      }),
    );
    assert.ok(/<a[^>]*href="\/u\/ada"/.test(html), html);
    assert.ok(html.includes("Ada"));
  });

  test("senza collegamento non si finge un profilo", () => {
    const html = renderToStaticMarkup(
      createElement(CommunityAuthorLine, {
        author: { id: "u1", name: null, handle: null, profileHref: null },
        testo: ETICHETTE,
      }),
    );
    assert.ok(!html.includes("<a "), "un autore senza profilo non deve essere cliccabile");
    assert.ok(html.includes(ETICHETTE.authorUnknown));
  });
});

// ── 3. IL PREFERITO: UN CONTROLLO VERO, CON RITORNO INDIETRO ───────────────

describe("preferito: un pulsante con un nome, non un cuore decorativo", () => {
  const marcato = (favorited: boolean, pending = false) =>
    renderToStaticMarkup(
      createElement(CommunityFavoriteButton, {
        favorited,
        favoriteCount: favorited ? 3 : 2,
        pending,
        testo: ETICHETTE,
        onToggle: () => {},
      }),
    );

  test("e' un <button> con un nome accessibile che dice cosa fara'", () => {
    assert.ok(/<button[^>]*type="button"/.test(marcato(false)), marcato(false));
    assert.ok(marcato(false).includes(ETICHETTE.favoriteAdd));
    assert.ok(marcato(true).includes(ETICHETTE.favoriteRemove));
  });

  test("dichiara lo stato con aria-pressed, non solo con un colore", () => {
    assert.ok(/aria-pressed="false"/.test(marcato(false)));
    assert.ok(/aria-pressed="true"/.test(marcato(true)));
  });

  test("mentre la richiesta e' in volo il pulsante e' disabilitato", () => {
    // Senza questo, due tocchi rapidi mandano due scritture per un solo gesto.
    const attributoDisabilitato = /<button[^>]*\sdisabled(=|\s|>)/;
    assert.ok(attributoDisabilitato.test(marcato(false, true)), marcato(false, true));
    assert.ok(!attributoDisabilitato.test(marcato(false, false)), "disabilitato senza motivo");
  });

  test("il totale e' visibile e ha un'etichetta, non un numero nudo", () => {
    assert.ok(marcato(true).includes("3"));
    assert.ok(marcato(true).includes(ETICHETTE.favoriteCount));
  });
});

describe("preferito ottimistico: si accende subito, e sa tornare indietro", () => {
  const iniziale = stato({
    items: [pubblicazione({ id: "p1", favorited: false, favoriteCount: 4 })],
    status: "ready",
  });

  test("l'ottimismo cambia stato e conteggio prima della risposta", () => {
    const dopo = plannerCommunityReducer(iniziale, {
      type: "favorite",
      publicationId: "p1",
      favorited: true,
    });
    assert.equal(dopo.items[0].favorited, true);
    assert.equal(dopo.items[0].favoriteCount, 5);
  });

  test("il ritorno indietro riporta ESATTAMENTE lo stato di prima", () => {
    // ⚠️ Non basta rimettere `favorited`: se il conteggio non torna, la scheda
    // resta con un numero che nessun server ha mai detto.
    const istantanea = plannerCommunityFavoriteSnapshot(iniziale, "p1");
    assert.deepEqual(istantanea, { publicationId: "p1", favorited: false, favoriteCount: 4 });
    const ottimistico = plannerCommunityReducer(iniziale, {
      type: "favorite",
      publicationId: "p1",
      favorited: true,
    });
    const tornato = plannerCommunityReducer(ottimistico, {
      type: "favorite-rollback",
      snapshot: istantanea!,
    });
    assert.deepEqual(tornato.items[0].favorited, false);
    assert.deepEqual(tornato.items[0].favoriteCount, 4);
  });

  test("la conferma del server vince sull'ottimismo", () => {
    const ottimistico = plannerCommunityReducer(iniziale, {
      type: "favorite",
      publicationId: "p1",
      favorited: true,
    });
    const confermato = plannerCommunityReducer(ottimistico, {
      type: "favorite-confirmed",
      publicationId: "p1",
      favorited: true,
      favoriteCount: 9,
    });
    assert.equal(confermato.items[0].favoriteCount, 9, "il totale vero e' quello del server");
  });

  test("un preferito su una scheda che non c'e' non inventa righe", () => {
    const dopo = plannerCommunityReducer(iniziale, {
      type: "favorite",
      publicationId: "mai-esistita",
      favorited: true,
    });
    assert.deepEqual(dopo.items, iniziale.items);
    assert.equal(plannerCommunityFavoriteSnapshot(iniziale, "mai-esistita"), null);
  });

  test("il conteggio non scende sotto zero nemmeno per un ottimismo sbagliato", () => {
    const zero = stato({ items: [pubblicazione({ id: "p1", favorited: true, favoriteCount: 0 })] });
    const dopo = plannerCommunityReducer(zero, {
      type: "favorite",
      publicationId: "p1",
      favorited: false,
    });
    assert.equal(dopo.items[0].favoriteCount, 0);
  });
});

// ── 4. «C'E' DELL'ALTRO?» LO DICE IL CURSORE ───────────────────────────────

describe("paginazione: l'autorita' e' il cursore del server, mai la lunghezza", () => {
  test("zero schede e un cursore: c'e' dell'altro", () => {
    // ⚠️ IL CASO CHE ROMPEVA TUTTO. Una finestra di soli snapshot illeggibili
    // torna vuota con un cursore valido: chi guarda `items.length` conclude
    // «finito» e chiude la strada proprio dove bisogna proseguire.
    const s = stato({ items: [], cursor: "abc", skipped: 24, status: "ready" });
    assert.equal(plannerCommunityHasMore(s), true);
  });

  test("schede piene e nessun cursore: e' finita", () => {
    const s = stato({
      items: [pubblicazione({ id: "p1" }), pubblicazione({ id: "p2" })],
      cursor: null,
      status: "ready",
    });
    assert.equal(plannerCommunityHasMore(s), false);
  });

  test("una pagina appesa aggiunge in coda e aggiorna il cursore", () => {
    const primo = plannerCommunityReducer(stato(), {
      type: "page",
      append: false,
      query: "",
      items: [pubblicazione({ id: "p1" })],
      cursor: "c1",
      skipped: 0,
    });
    const secondo = plannerCommunityReducer(primo, {
      type: "page",
      append: true,
      query: "",
      items: [pubblicazione({ id: "p2" })],
      cursor: null,
      skipped: 2,
    });
    assert.deepEqual(secondo.items.map((v) => v.id), ["p1", "p2"]);
    assert.equal(secondo.cursor, null);
    assert.equal(plannerCommunityHasMore(secondo), false, "il cursore assente chiude, e basta quello");
    assert.equal(secondo.skipped, 2);
  });

  test("una ricerca nuova azzera elenco e cursore: il vecchio non vale piu'", () => {
    const pieno = stato({ items: [pubblicazione({ id: "p1" })], cursor: "c1", status: "ready" });
    const cercando = plannerCommunityReducer(pieno, { type: "search-start", query: "ada" });
    assert.deepEqual(cercando.items, [], "le schede della ricerca precedente sarebbero un risultato falso");
    assert.equal(cercando.cursor, null);
    assert.equal(cercando.query, "ada");
    assert.equal(cercando.status, "loading");
    assert.equal(plannerCommunityHasMore(cercando), false);
  });

  test("un errore NON svuota l'elenco: «non lo so» non e' «non c'e' niente»", () => {
    const pieno = stato({ items: [pubblicazione({ id: "p1" })], cursor: "c1", status: "ready" });
    const rotto = plannerCommunityReducer(pieno, { type: "failed", error: "unavailable" });
    assert.deepEqual(rotto.items.map((v) => v.id), ["p1"]);
    assert.equal(rotto.status, "error");
    assert.equal(rotto.error, "unavailable");
    assert.equal(plannerCommunityHasMore(rotto), true, "l'errore non deve chiudere la strada");
  });

  test("«sto caricando ancora» non cancella quello che si vede gia'", () => {
    const pieno = stato({ items: [pubblicazione({ id: "p1" })], cursor: "c1", status: "ready" });
    const ancora = plannerCommunityReducer(pieno, { type: "more-start" });
    assert.deepEqual(ancora.items.map((v) => v.id), ["p1"]);
    assert.equal(ancora.status, "more");
  });
});

// ── 5. CONTROLLI DI CABLAGGIO (NON sono prove di comportamento) ────────────

describe("il driver browser della Community e' registrato e copre i casi", () => {
  // ⚠️ Controlli di CABLAGGIO, non di comportamento: dicono che il driver
  // esiste, che qualcuno lo lancia e che nomina ogni caso richiesto. Che poi
  // faccia quello che dice lo prova la corsa, non questa lettura.
  const driver = readFileSync(new URL("../e2e/test-community-125.mjs", import.meta.url), "utf8");
  const pacchetto = readFileSync(new URL("../package.json", import.meta.url), "utf8");

  test("e' citato in package.json, quindi non e' orfano", () => {
    assert.ok(pacchetto.includes("e2e/test-community-125.mjs"), "nessuno script lo lancia");
  });

  test("copre tutti i casi chiesti, uno per uno", () => {
    const casi = [
      ["ricerca", "planner-community-search-submit"],
      ["azzera", "planner-community-search-clear"],
      ["zero risultati", "zzz-nessuno"],
      ["autore collegato", "planner-community-author-link"],
      ["autore assente", "non disponibile"],
      ["paginazione", "planner-community-more"],
      ["stato di fine", "planner-community-end"],
      ["usa e copia", "/copy"],
      ["preferito", "planner-community-favorite"],
      ["preferito rifiutato", "Accedi per salvare i preferiti"],
      ["segnalazione: motivo", "planner-community-report-reason"],
      ["segnalazione: successo", "Segnalazione inviata"],
      ["segnalazione: duplicato", "segnalato"],
      ["segnalazione: errore", "Segnalazione non riuscita"],
      ["moderazione assente", "moderate"],
      ["mobile 320", "width: 320"],
      ["rotte impreviste", "impreviste"],
      ["scritture fuori namespace", "scrittureFuori"],
    ];
    const mancanti = casi.filter(([, ago]) => !driver.includes(ago)).map(([nome]) => nome);
    assert.deepEqual(mancanti, [], `casi non coperti: ${mancanti.join(", ")}`);
  });

  test("non usa scorciatoie: niente force, evaluate-click, skip o attese gonfiate", () => {
    // ⚠️ SENZA COMMENTI. La prima stesura leggeva anche la prosa, e cadeva
    // sull'intestazione del driver che ELENCA le scorciatoie vietate per
    // dichiarare di non usarle: il cancello segnalava se stesso. È lo stesso
    // avvertimento scritto in `check-quality-budgets.mjs`.
    // ⚠️ SI TOGLIE SOLO LA RIGA INTERAMENTE COMMENTO, UNA A UNA — come le
    // sonde sorelle di questo file. La stesura precedente toglieva ANCHE i
    // blocchi, e qui era una falla VERA, misurata il 15/8: il driver nomina il
    // glob `**/api/planner-styles/**`, la cui coda `/**` apre un finto blocco
    // che si chiude al primo `*/` piu' avanti. Cosi' sparivano le righe 15-92,
    // 229-243 e 259-277 — cioe' i CORPI dei gestori di rotta. Un
    // `waitForTimeout(5000)` dentro il gestore generico NON veniva visto: la
    // sonda restava verde. E il controllo positivo non se ne accorgeva perche'
    // guardava `driver` (il testo grezzo) invece del testo ripulito su cui le
    // asserzioni lavorano davvero: misurava la scatola, non il numero.
    const soloCodice = (sorgente: string) =>
      sorgente
        .split("\n")
        .filter((riga) => !/^\s*\/\//.test(riga))
        .join("\n");
    const codice = soloCodice(driver);
    const vietati = ["force: true", "dispatchEvent", "test.skip", "waitForTimeout"];

    // (b) POSITIVO, e SUL TESTO RIPULITO: ogni termine, se sta in codice
    // eseguibile, si vede. (c) NEGATIVO: lo stesso termine commentato non conta.
    for (const vietato of vietati) {
      assert.equal(
        soloCodice(`  await p.click({ ${vietato} });`).includes(vietato),
        true,
        `la sonda non vede «${vietato}» nemmeno in codice eseguibile`,
      );
      assert.equal(
        soloCodice(`  // ${vietato}`).includes(vietato),
        false,
        `la sonda legge anche i commenti («${vietato}»)`,
      );
    }

    // (d) NEGATIVO sul difetto trovato: una scorciatoia VERA innestata nel
    // corpo del gestore generico — la regione che la vecchia ripulitura si
    // portava via — deve essere vista. Se un giorno tornasse a togliere i
    // blocchi, questa riga diventa rossa.
    const mutante = driver.replace(
      "scrittureFuori.push(chiave);",
      "scrittureFuori.push(chiave); await route.request().frame().waitForTimeout(5000);",
    );
    assert.notEqual(mutante, driver, "il mutante non ha morso");
    assert.equal(
      soloCodice(mutante).includes("waitForTimeout"),
      true,
      "un waitForTimeout dentro il gestore generico sfugge alla ripulitura",
    );
    for (const vietato of vietati) {
      assert.equal(codice.includes(vietato), false, `il driver usa «${vietato}»`);
    }
    // Un solo valore di attesa, dichiarato una volta.
    const attese = [...codice.matchAll(/timeout:\s*([A-Z_0-9]+)/g)].map((m) => m[1]);
    assert.deepEqual([...new Set(attese)].sort(), ["ATTESA"], "piu' di un timeout in giro");
  });

  // ⚠️ TUTTI I CONTROLLI DI QUESTO BLOCCO SONO STATICI: leggono il sorgente del
  // driver. Dicono che una proprieta' e' CABLATA, mai che vale davvero — quello
  // lo dira' la corsa. Sono qui perche' sei difetti trovati in revisione erano
  // tutti invisibili al cancello precedente, e devono restare visibili.
  test("statico: il browser si apre col contratto condiviso, non con una copia", () => {
    // STATICO, e sul CABLAGGIO: dice che il driver CHIEDE il browser a
    // `e2e/e2e-base.mjs`, non che il lancio riesca — quello lo dice la corsa.
    // Esiste perche' il 15/8 tre corse di fila non hanno raggiunto NESSUNA
    // pagina: `chromium.launch` riceveva un `executablePath` risolto a mano da
    // `process.env.CHROMIUM_PATH`, cioe' il frammento che regge solo se a
    // lanciare e' `e2e/run.mjs` — l'unico che quella variabile la popola,
    // chiamando `percorsoBrowser()`. Ma `npm run test:e2e:community` lancia il
    // driver DIRETTAMENTE: la variabile restava vuota, Playwright cercava la
    // propria cache, che su questa macchina non esiste, e moriva sul primo
    // `launch()` — con un errore che parla della cache mancante e non del
    // Chrome che invece c'e'. Il contratto condiviso e' l'unico posto dove
    // quel percorso si risolve: copiarne meta' lascia fuori la meta' che conta.
    //
    // SOLO le righe interamente di commento, tolte UNA A UNA. Niente
    // sostituzione sui blocchi: il driver nomina `**/api/planner-styles/**`
    // nella propria prosa, e li' dentro c'e' una sequenza che apre un blocco
    // di commento chiuso centinaia di righe piu' giu' — portandosi via anche
    // gli `import`. La prima stesura di questo controllo faceva cosi' ed era
    // rossa per QUEL motivo, non per il difetto che cerca: il controllo
    // positivo qui sotto l'ha reso visibile alla prima corsa.
    const codice = driver
      .split("\n")
      .filter((riga) => !/^\s*\/\//.test(riga))
      .join("\n");

    // Controllo positivo: la sonda sa vedere un import da `e2e-base.mjs`. Senza
    // questa riga un refuso nel nome del modulo renderebbe VERDI, e per il
    // motivo sbagliato, tutte e tre le asserzioni che seguono.
    assert.ok(
      /import\s*\{[^}]*\bBASE_URL\b[^}]*\}\s*from\s*"\.\/e2e-base\.mjs"/.test(codice),
      "controllo positivo fallito: la sonda non vede nemmeno l'import di BASE_URL",
    );

    assert.ok(
      /import\s*\{[^}]*\blaunchOptions\b[^}]*\}\s*from\s*"\.\/e2e-base\.mjs"/.test(codice),
      "il driver non importa `launchOptions` da e2e/e2e-base.mjs",
    );
    assert.ok(
      /chromium\.launch\(\s*(?:launchOptions\b|\{[^}]*\.\.\.launchOptions\b)/.test(codice),
      "`chromium.launch` non riceve `launchOptions`: contratto importato e non usato",
    );
    assert.equal(
      /executablePath/.test(codice),
      false,
      "il driver risolve il browser per conto suo invece di chiederlo a e2e-base.mjs",
    );
  });

  test("statico: la pagina e' sorvegliata prima di navigare", () => {
    for (const evento of ["pageerror", "console", "dialog", "requestfailed"]) {
      assert.ok(driver.includes(`p.on("${evento}"`), `manca l'ascolto di ${evento}`);
    }
    assert.ok(
      driver.includes("abortiVoluti.has("),
      "i requestfailed non distinguono gli abort voluti: falsi rossi garantiti",
    );
    assert.ok(
      driver.indexOf("const page = sorveglia(") < driver.indexOf("await apriStudio("),
      "la sorveglianza arriva dopo la navigazione",
    );
  });

  test("statico: una scrittura fuori allowlist si abortisce, non si lascia passare", () => {
    const generico = driver.slice(driver.indexOf('await ctx.route("**/api/**"'));
    const blocco = generico.slice(0, generico.indexOf("});"));
    assert.ok(blocco.includes("scrittureFuori.push"), "la scrittura fuori namespace non viene registrata");
    assert.ok(blocco.includes('route.abort("failed")'), "la scrittura fuori namespace non viene abortita");
    assert.ok(
      blocco.indexOf('route.abort("failed")') < blocco.indexOf("route.fallback()"),
      "il fallback precede l'abort: la scrittura partirebbe lo stesso",
    );
  });

  test("statico: le tre risposte della segnalazione si cercano dentro un annuncio", () => {
    assert.ok(driver.includes('[role="status"], [role="alert"], [aria-live]'), "nessun contenitore di annuncio");
    for (const frase of ["Segnalazione inviata", "segnalato questo tema", "Segnalazione non riuscita"]) {
      assert.ok(driver.includes(`annunciato("${frase}`), `«${frase}» non passa dall'annuncio`);
    }
  });

  test("statico: il driver e' scritto per chiudere sempre il browser", () => {
    // ⚠️ QUESTO CONTROLLO E' STATICO E NON PROVA LA PULIZIA A RUNTIME. Dice
    // soltanto che la rete di sicurezza e' SCRITTA: che un throw a meta' corsa
    // venga davvero classificato e il processo davvero chiuso lo dimostra una
    // corsa che fallisce sul serio, non una lettura del sorgente.
    assert.ok(/^let browser = null;$/m.test(driver), "il browser non nasce fuori dal try");
    const iCatch = driver.indexOf("} catch (errore) {");
    const iFinally = driver.indexOf("} finally {");
    assert.ok(iCatch > 0, "manca il catch attorno alla scena");
    assert.ok(iFinally > iCatch, "manca il finally dopo il catch");
    assert.ok(
      driver.slice(iCatch, iFinally).includes("ko.push("),
      "l'eccezione non finisce fra i falliti: verrebbe inghiottita",
    );
    assert.ok(
      driver.slice(iFinally).includes("await browser.close()"),
      "il finally non chiude il browser: un Chromium orfano a ogni rosso",
    );
    assert.ok(
      driver.indexOf("RISULTATO") > iFinally,
      "il riepilogo non e' dopo il finally: un throw lo salterebbe",
    );
    assert.ok(
      driver.slice(iFinally).includes("chiusura del browser non riuscita"),
      "un errore di chiusura mascherherebbe quello primario",
    );
  });

  test("statico: nessun selettore di testo con la barra verticale", () => {
    // Il rilevatore guarda il CODICE: le righe che sono interamente commento si
    // tolgono prima. Il driver spiega nei propri commenti perche' quel
    // selettore e' sbagliato, e senza questo taglio la sonda segnalerebbe la
    // propria spiegazione — succede in questa voce per la terza volta.
    const soloCodice = (sorgente: string) =>
      sorgente
        .split("\n")
        .filter((riga) => !/^\s*\/\//.test(riga))
        .join("\n");

    // ⚠️ LETTERALE, non `new RegExp("…")` costruita da una stringa. In una
    // stringa JS `\n` e' un a capo vero e `\|` e' un semplice `|`: la sorgente
    // diventava `text=[^"'`<a capo>]*|`, cioe' un'alternanza con un ramo VUOTO
    // — vera su qualunque testo. Ho ripetuto quell'errore tre volte finche' non
    // ho tolto del tutto il livello di escape, che e' la vera correzione.
    const conBarra = /text=[^"'`\n]*\|/;

    // (a) il driver di oggi e' pulito
    assert.equal(
      conBarra.test(soloCodice(driver)),
      false,
      "selettore di testo con barra verticale nel codice del driver",
    );

    // (b) controllo POSITIVO: un caso eseguibile va visto
    const eseguibile = '  await p.locator("text=/foo|bar/");';
    assert.equal(conBarra.test(soloCodice(eseguibile)), true, "la sonda non vede un caso eseguibile");

    // (c) controllo NEGATIVO: lo stesso testo, ma commentato, non conta
    const commentato = "  // text=/foo|bar/";
    assert.equal(conBarra.test(soloCodice(commentato)), false, "la sonda legge anche i commenti");
  });

  test("statico: a 320px si misurano entrambi i bordi e l'altezza", () => {
    assert.ok(driver.includes("riquadro.x >= 0"), "il bordo sinistro non e' misurato");
    assert.ok(driver.includes("riquadro.x + riquadro.width <= 320"), "il bordo destro non e' misurato");
    assert.ok(driver.includes("height >= 44"), "l'area toccabile non e' misurata");
  });

  test("statico: il collegamento all'autore si attiva con l'attesa armata prima", () => {
    const blocco = driver.slice(driver.indexOf("const pagina = sorveglia("));
    assert.ok(blocco.includes("waitForURL(/\\/u\\/ada$/"), "nessuna attesa sull'URL del profilo");
    assert.ok(
      blocco.indexOf("waitForURL") < blocco.indexOf("author-link\"]').first().click()"),
      "l'attesa e' armata dopo il clic: una navigazione veloce sfuggirebbe",
    );
  });

  test("statico: la copia prova l'incompatibile a zero richieste e l'incorporazione", () => {
    assert.ok(driver.includes('FAMIGLIA_INCOMPATIBILE = "dark-digital"'), "famiglia incompatibile non presa dai dati veri");
    assert.ok(driver.includes('PROFILO_INCOMPATIBILE = "print"'), "profilo incompatibile assente");
    assert.ok(driver.includes("copieChieste === 0"), "non si prova che nessuna copia parte");
    assert.ok(driver.includes("Copia di Botanico"), "non si prova che il tema copiato viene incorporato");
  });

  test("il router e' fail-closed: cio' che non e' in tabella viene abortito", () => {
    assert.ok(driver.includes("route.abort("), "le richieste impreviste non vengono bloccate");
    assert.ok(driver.includes("TABELLA.find("), "non esiste una tabella di rotte attese");
  });

  test("statico: le due navigazioni puntano a una rotta che esiste davvero", () => {
    // ⚠️ STATICO E SUL CABLAGGIO, NON COMPORTAMENTALE. Dice che il bersaglio
    // delle `goto` ha un `page.tsx` in `src/app`; NON dice che quella pagina
    // risponda 200, ne' che i selettori ci siano — quello lo dice la corsa.
    // Esiste perche' il 15/8 il driver navigava su `/cockpit`, che un
    // `page.tsx` non l'ha mai avuto in tutta la storia del repo: la corsa
    // prendeva un 404, moriva sul primo selettore, e i controlli «nessuna
    // richiesta imprevista» uscivano VERDI perche' non era partita nessuna
    // richiesta. Un bersaglio inesistente deve essere rosso qui, a costo zero,
    // non fra dieci minuti di build.
    const soloCodice = (sorgente: string) =>
      sorgente
        .split("\n")
        .filter((riga) => !/^\s*\/\//.test(riga))
        .join("\n");
    const codice = soloCodice(driver);

    // Una cartella e' una rotta solo se contiene un `page.tsx`. I gruppi
    // `(...)` e gli slot `@...` non compaiono nell'URL — ed e' esattamente il
    // motivo per cui `src/app/(dashboard)/cockpit/`, che di `page.tsx` non ne
    // ha, non e' una rotta pur avendo quel nome. I segmenti dinamici `[id]`
    // restano letterali: qui i bersagli sono statici e va bene cosi'.
    const rotte = new Set<string>();
    const scendi = (dir: string, percorso: string) => {
      for (const voce of readdirSync(dir, { withFileTypes: true })) {
        if (voce.isDirectory()) {
          const nascosto = /^\(.*\)$/.test(voce.name) || voce.name.startsWith("@");
          scendi(join(dir, voce.name), nascosto ? percorso : `${percorso}/${voce.name}`);
        } else if (/^page\.(tsx|ts|jsx|js)$/.test(voce.name)) {
          rotte.add(percorso === "" ? "/" : percorso);
        }
      }
    };
    scendi(fileURLToPath(new URL("../src/app/", import.meta.url)), "");

    // Controllo POSITIVO in due tempi: la mappa vede una rotta vera...
    assert.ok(
      rotte.has("/dev/dashboard-preview"),
      "controllo positivo: la mappa non vede nemmeno /dev/dashboard-preview",
    );
    // ...e RIFIUTA una inventata. Senza questa riga una mappa che dicesse di
    // si' a tutto renderebbe vacuamente verdi le asserzioni che seguono.
    assert.equal(
      rotte.has("/rotta-inventata-125"),
      false,
      "controllo positivo: la mappa accetta qualunque cosa",
    );

    const bersagli = (sorgente: string) =>
      [...sorgente.matchAll(/\.goto\(\s*`\$\{BASE_URL\}([^`]*)`/g)].map(
        (m) => m[1].split("?")[0].replace(/\/+$/, "") || "/",
      );

    const oggi = bersagli(codice);
    assert.equal(oggi.length, 3, `le navigazioni del driver devono restare tre (${oggi.length})`);
    for (const percorso of oggi) {
      assert.ok(
        rotte.has(percorso),
        `il driver naviga su «${percorso}», che non e' una rotta di src/app`,
      );
    }

    // Controllo NEGATIVO: il difetto di stamattina deve restare rosso. Si
    // rimette `/cockpit` in una COPIA in memoria, e la lettura deve vederlo.
    const mutante = codice.split("/dev/dashboard-preview").join("/cockpit");
    assert.notEqual(mutante, codice, "il mutante non ha morso");
    assert.ok(
      bersagli(mutante).some((percorso) => !rotte.has(percorso)),
      "con /cockpit al posto della rotta vera questa sonda resterebbe VERDE",
    );
  });

  test("statico: la telemetria di pagina ha una regola esatta, e una deriva la rompe", () => {
    // ⚠️ STATICO. Dice che la regola e' SCRITTA con metodo e percorso esatti e
    // un tetto dichiarato e verificato; quanti invii arrivino davvero lo dice
    // la corsa.
    //
    // CLASSIFICAZIONE, non silenzio: `POST /api/analytics/events` NON nasce
    // dalla Community. Lo emette `<ProductAnalytics/>`, montato nel layout
    // RADICE (src/app/layout.tsx), che a ogni pagina manda `app_open` e
    // `web_performance` via src/lib/product-analytics.ts. Nessun file della
    // voce 125 chiama `trackProductEvent`. E' quindi telemetria di pagina
    // ATTESA, fuori dagli invarianti di scrittura della Community — e resta
    // tale anche su /dev/dashboard-preview, quindi cambiare rotta non la fa
    // sparire. Modellarla stretta e' l'unico modo di non trasformarla in una
    // deroga: metodo esatto, percorso per UGUAGLIANZA, tetto di cardinalita'.
    const soloCodice = (sorgente: string) =>
      sorgente
        .split("\n")
        .filter((riga) => !/^\s*\/\//.test(riga))
        .join("\n");
    const codice = soloCodice(driver);

    /** Le condizioni della regola, applicabili a QUALUNQUE sorgente. */
    const regola = (sorgente: string) => {
      const problemi: string[] = [];
      if (!sorgente.includes('ctx.route("**/api/analytics/events"')) {
        problemi.push("regola dedicata assente");
      } else if (
        // Playwright fa `_routes.unshift`: vince l'ULTIMA rotta registrata.
        // Se la regola della telemetria sta PRIMA della generica non viene
        // mai consultata, e la POST tornerebbe fra le scritture fuori.
        sorgente.indexOf('ctx.route("**/api/**"') >
        sorgente.indexOf('ctx.route("**/api/analytics/events"')
      ) {
        problemi.push("registrata prima della generica: non verrebbe consultata");
      }
      if (!sorgente.includes('metodo !== "POST"')) problemi.push("metodo non fissato a POST");
      if (!sorgente.includes("url.pathname !== TELEMETRIA_PERCORSO")) {
        problemi.push("percorso non confrontato per uguaglianza");
      }
      if (!/TELEMETRIA_PERCORSO = "\/api\/analytics\/events"/.test(sorgente)) {
        problemi.push("percorso esatto non dichiarato");
      }
      if (!/TELEMETRIA_MAX = \d+/.test(sorgente)) problemi.push("tetto non dichiarato");
      if (!sorgente.includes("telemetria.length <= TELEMETRIA_MAX")) {
        problemi.push("tetto non verificato a fine corsa");
      }
      return problemi;
    };

    assert.deepEqual(regola(codice), [], "la regola della telemetria non e' completa");

    // Nessuna deroga per prefisso: /api/analytics/events-altro deve morire.
    assert.equal(
      /startsWith\("\/api\/analytics/.test(codice),
      false,
      "il percorso e' accettato per prefisso: un sottopercorso passerebbe",
    );

    // Controlli NEGATIVI: ogni deriva deve essere vista. Si mutila una COPIA.
    const derive: Array<[string, string]> = [
      ["metodo", codice.split('metodo !== "POST"').join("false")],
      ["percorso", codice.split("url.pathname !== TELEMETRIA_PERCORSO").join("false")],
      ["cardinalita'", codice.split("telemetria.length <= TELEMETRIA_MAX").join("true")],
      ["tetto", codice.split("TELEMETRIA_MAX = 6").join("TELEMETRIA_MAX = Infinity")],
      [
        "regola rimossa",
        codice
          .split('await ctx.route("**/api/analytics/events"')
          .join('await ctx.routeAltro("**/api/analytics/events"'),
      ],
    ];
    for (const [nome, mutante] of derive) {
      assert.notEqual(mutante, codice, `il mutante «${nome}» non ha morso`);
      assert.notDeepEqual(regola(mutante), [], `la deriva «${nome}» non viene vista`);
    }

    // NEGATIVO sull'ORDINE, su una sorgente sintetica: una regola registrata
    // prima della generica ha tutto al posto giusto tranne l'unica cosa che
    // conta, ed e' proprio il caso che una lettura ingenua lascerebbe passare.
    const invertita = [
      'await ctx.route("**/api/analytics/events", async (route) => {',
      '  if (metodo !== "POST" || url.pathname !== TELEMETRIA_PERCORSO) {}',
      "});",
      'await ctx.route("**/api/**", async (route) => {});',
      'const TELEMETRIA_PERCORSO = "/api/analytics/events";',
      "const TELEMETRIA_MAX = 6;",
      'check(telemetria.length <= TELEMETRIA_MAX, "");',
    ].join("\n");
    assert.notDeepEqual(
      regola(invertita),
      [],
      "l'ordine di registrazione non viene controllato",
    );
  });

  // ── CONTROPROVE DEL CICLO DI CORREZIONE (15/8) ─────────────────────────────
  // ⚠️ TUTTE STATICHE: leggono il sorgente del driver e dei suoi vicini. Dicono
  // che una proprieta' e' CABLATA, mai che vale a runtime — quello lo dice la
  // corsa. Sono nate rosse, di proposito, prima della correzione.

  test("statico: profilo al passo 0, poi `planner-next`, poi la ricerca al passo 1", () => {
    // Esiste perche' il 15/8 `apriStudio()` aspettava `planner-community-search`
    // restando al passo 0. Quel campo vive dentro `{step === 1 && …}` di
    // `planner-studio-dialog.tsx`, mentre `planner-profile-*` sta al passo 0 e
    // si sale solo con `planner-next`. La galleria partiva lo stesso, perche'
    // `usePlannerStyles(open)` si abilita all'APERTURA del dialogo: la rotta
    // vista NON provava di essere arrivati al passo giusto, ed e' esattamente
    // il modo in cui una spia verde convive con un timeout sul selettore.
    const soloCodice = (sorgente: string) =>
      sorgente
        .split("\n")
        .filter((riga) => !/^\s*\/\//.test(riga))
        .join("\n");
    const codice = soloCodice(driver);

    /** Le tre posizioni della sequenza, applicabili a QUALUNQUE sorgente. */
    const ordine = (sorgente: string) => ({
      profilo: sorgente.indexOf("planner-profile-"),
      avanti: sorgente.indexOf("planner-next"),
      ricerca: sorgente.indexOf('planner-community-search"'),
    });

    const oggi = ordine(codice);
    assert.ok(oggi.profilo > 0, "il driver non sceglie nessun profilo");
    assert.ok(oggi.avanti > 0, "il driver non preme `planner-next`: resterebbe al passo 0");
    assert.ok(oggi.ricerca > 0, "il driver non cerca mai il campo della Community");
    assert.ok(
      oggi.profilo < oggi.avanti,
      "il profilo si sceglie DOPO `planner-next`: al passo 1 quel comando non esiste",
    );
    assert.ok(
      oggi.avanti < oggi.ricerca,
      "si aspetta il campo di ricerca PRIMA di salire al passo 1",
    );

    // Il profilo si sceglie UNA volta sola, al passo 0. La sezione 5 non deve
    // ritentare dopo: a quel punto il driver e' al passo 1 e il comando non c'e'.
    assert.equal(
      [...codice.matchAll(/planner-profile-/g)].length,
      1,
      "il profilo viene scelto piu' di una volta: la seconda cadrebbe al passo 1",
    );

    // Controllo POSITIVO: la sonda sa vedere una sequenza sbagliata.
    const invertita = [
      'await page.waitForSelector("[data-testid=planner-community-search\\"]");',
      'await page.click("[data-testid=planner-next]");',
      'await page.click("[data-testid=planner-profile-print]");',
    ].join("\n");
    const rovescio = ordine(invertita);
    assert.ok(
      !(rovescio.profilo < rovescio.avanti && rovescio.avanti < rovescio.ricerca),
      "controllo positivo: la sonda accetta anche la sequenza rovesciata",
    );
  });

  test("statico: la sessione e' firmata davvero, non un contrassegno scritto a mano", () => {
    // `src/app/layout.tsx` scrive `data-auth` dalla SESSIONE del server. Finche'
    // il driver lo scriveva da solo con `evaluate`, il guscio restava senza
    // sessione: il browser chiedeva le rotte protette e il server rispondeva
    // 401, che questo driver conta — giustamente — come guasto di pagina.
    // Il cookie si firma con lo stesso `@auth/core/jwt` gia' usato dalle prove
    // di rotta di questa voce, e il segreto arriva dall'AMBIENTE: qui dentro
    // non si scrive nessun segreto, nemmeno quello finto dello staging.
    const soloCodice = (sorgente: string) =>
      sorgente
        .split("\n")
        .filter((riga) => !/^\s*\/\//.test(riga))
        .join("\n");
    const codice = soloCodice(driver);

    assert.ok(
      /import\s*\{[^}]*\bencode\b[^}]*\}\s*from\s*"@auth\/core\/jwt"/.test(codice),
      "il driver non firma nessun cookie: manca `encode` da @auth/core/jwt",
    );
    assert.ok(codice.includes("authjs.session-token"), "nessun cookie di sessione");
    assert.ok(codice.includes("addCookies("), "il cookie non viene messo nel contesto");
    assert.ok(
      /process\.env\.AUTH_SECRET/.test(codice),
      "il segreto non viene dall'ambiente: sarebbe scritto da qualche parte",
    );
    assert.equal(
      /setAttribute\(\s*"data-auth"/.test(codice),
      false,
      "il contrassegno `data-auth` viene ancora scritto a mano: non e' una sessione",
    );
    // NESSUN segreto nel file, nemmeno quello finto: si legge, non si copia.
    assert.equal(
      /immaginia-staging-local-only/.test(driver),
      false,
      "un segreto, anche finto, non si scrive dentro una prova",
    );
  });

  test("statico: `test:e2e:community` sta in esattamente un gruppo di suite", () => {
    // Uno script in `package.json` non e' un controllo finche' nessun gruppo lo
    // esegue: `check-suite-groups.mjs` era 5/6 proprio per questo. Qui si guarda
    // il registro dei gruppi; il cancello vero resta quello script.
    const gruppi = readFileSync(new URL("../e2e/suite-groups.mjs", import.meta.url), "utf8");
    const quante = (sorgente: string, suite: string) =>
      [...sorgente.matchAll(new RegExp(`"${suite}"`, "g"))].length;

    // Controllo POSITIVO: il registro nomina davvero le suite, una volta ciascuna.
    assert.equal(quante(gruppi, "test:e2e:core"), 1, "controllo positivo: il registro non nomina `core`");

    assert.equal(
      quante(gruppi, "test:e2e:community"),
      1,
      "`test:e2e:community` non sta in esattamente un gruppo",
    );
    // E resta citata in package.json: gruppo e script devono coesistere.
    assert.ok(pacchetto.includes('"test:e2e:community"'), "lo script e' sparito da package.json");
  });

  test("statico: la spiegazione del tetto telemetria conta i documenti veri", () => {
    // Il tetto NON si allarga: si corregge la ragione. La stesura precedente
    // diceva «DUE documenti (la pagina principale e quella a 320px)», e sbagliava
    // due volte: `setViewportSize` non carica un documento, e i documenti sono
    // tre — le due `goto` piu' la navigazione per clic verso il profilo.
    const soloCodice = (sorgente: string) =>
      sorgente
        .split("\n")
        .filter((riga) => !/^\s*\/\//.test(riga))
        .join("\n");
    const codice = soloCodice(driver);

    const gotos = [...codice.matchAll(/\.goto\(\s*.\$\{BASE_URL\}/g)].length;
    const perClic = [...codice.matchAll(/waitForURL\(/g)].length;
    assert.equal(gotos, 3, `le navigazioni con goto devono restare tre (${gotos})`);
    assert.equal(perClic, 1, `le navigazioni per clic devono restare una (${perClic})`);
    // ⚠️ TENTATIVI ≠ DOCUMENTI. Le `goto` sono TRE, ma una e' il controllo
    // negativo: la sua navigazione viene intercettata e ABORTITA, e un
    // documento abortito non si carica e non emette telemetria. I documenti
    // che arrivano davvero restano TRE — le due `goto` che riescono piu' la
    // navigazione per clic verso il profilo — e il tetto non si allarga.
    assert.equal(gotos + perClic, 4, "i tentativi di navigazione non sono quattro");
    const abortiti = [...codice.matchAll(/route\.abort\("aborted"\)/g)].length;
    assert.equal(
      abortiti,
      1,
      `le navigazioni abortite di proposito devono restare una (${abortiti})`,
    );
    assert.equal(gotos + perClic - abortiti, 3, "i documenti caricati non sono tre");

    assert.equal(
      /carica DUE documenti/.test(driver),
      false,
      "la spiegazione dichiara ancora DUE documenti",
    );
    assert.ok(/TRE documenti/.test(driver), "la spiegazione non dichiara i TRE documenti veri");
    assert.ok(
      /setViewportSize/.test(driver),
      "la spiegazione non dice che cambiare viewport non carica un documento",
    );
    assert.ok(/TELEMETRIA_MAX = 6;/.test(codice), "il tetto non e' piu' 6: non si allarga");
  });
});

describe("cablaggio: due letture del sorgente, dichiarate come tali", () => {
  /**
   * ⚠️ I commenti si tolgono PRIMA di cercare. Un cancello che legge anche la
   * prosa segnala se stesso: queste stesse righe nominano il costrutto vietato
   * per spiegarlo, e senza questo taglio il controllo sarebbe rosso per aver
   * letto la propria spiegazione. Vale anche per un `--` dentro una stringa
   * SQL: si misura il codice, non il testo attorno.
   */
  const sorgente = (percorso: string) =>
    readFileSync(new URL(`../${percorso}`, import.meta.url), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, " ")
      .replace(/^\s*\/\/.*$/gm, " ");

  test("nessun cast totale nei file di questa voce", () => {
    // Un `as never` rende un fixture immune a ogni controllo di tipo: la prova
    // resta verde mentre il prodotto cambia sotto.
    const file = [
      "src/lib/server/planner-community.ts",
      "src/lib/server/planner-community-db.ts",
      "src/app/api/[[...route]]/planner-community.ts",
      "src/features/planner/planner-community-terms.ts",
      "src/features/planner/planner-community-state.ts",
      "src/features/planner/planner-community-parts.tsx",
      "tests/planner-community-125.test.ts",
      "tests/planner-community-client-125.test.ts",
      "tests/planner-community-ui-125.test.ts",
      "e2e/test-planner-community-db.ts",
      "e2e/banco-community-125.ts",
    ];
    // Il termine si compone: scriverlo intero qui dentro lo farebbe trovare
    // dal controllo stesso, e il rosso parlerebbe della sonda invece che del
    // prodotto.
    const vietato = ["as", "never"].join(" ");
    const positivo = `const x = 1 ${vietato};`;
    assert.ok(positivo.includes(vietato), "controllo positivo: la sonda sa riconoscere il costrutto");
    for (const percorso of file) {
      assert.ok(!sorgente(percorso).includes(vietato), `costrutto vietato ancora presente in ${percorso}`);
    }
  });

});

// ─────────────────────────────────────────────────────────────────────────────
// CONTROPROVE DEL 15/8 — LE DUE OSSERVABILI SBAGLIATE DEL DRIVER
//
// La corsa precedente era ROSSA 21/2 per due motivi diversi, e nessuno dei due
// era un guasto del prodotto:
//   1. dopo una copia riuscita il driver cercava «Copia di Botanico» come TESTO
//      VISIBILE. Il prodotto non lo rende mai come testo: lo mette nel VALORE
//      di un campo. La prova qui sotto e' di COMPORTAMENTO — rende il componente
//      vero e guarda il marcato prodotto;
//   2. il guscio chiedeva rotte che il driver non serviva, e annullava prefetch
//      speculativi mentre il driver gli correva davanti.
// Le prove del secondo gruppo sono STATICHE — leggono il sorgente del driver —
// e sono etichettate come tali: dicono «il driver e' cablato cosi'», non «la
// corsa e' verde».
// ─────────────────────────────────────────────────────────────────────────────

describe("controprova di comportamento: il nome copiato vive in un CAMPO", () => {
  const atelier = (nome: string) =>
    renderToStaticMarkup(
      createElement(PlannerStyleEditor, {
        value: createPlannerCustomStyle("studio", "botanical", nome, "mio-1"),
        locale: "it",
        onChange: () => {},
        onSave: () => {},
        onDuplicate: () => {},
        onDelete: () => {},
        onClose: () => {},
      }),
    );

  const soloTesto = (html: string) => html.replace(/<[^>]*>/g, " ");

  test("il tema copiato e' il VALORE del campo, e non e' testo visibile", () => {
    // ⚠️ CONTROLLO POSITIVO PRIMA DI TUTTO: se lo spoglia-tag non sapesse
    // vedere il testo quando c'e' davvero, l'asserzione negativa piu' sotto
    // sarebbe verde per un difetto della sonda, non per un fatto del prodotto.
    assert.ok(
      soloTesto(renderToStaticMarkup(createElement("p", null, "Copia di Botanico"))).includes(
        "Copia di Botanico",
      ),
      "controllo positivo: lo spoglia-tag non riconosce nemmeno il testo visibile",
    );

    const html = atelier("Copia di Botanico");

    // 1. il campo esiste e porta esattamente il nome tornato dal server.
    assert.ok(
      /<input[^>]*data-testid="planner-style-name"[^>]*>/.test(html),
      "il campo del nome non viene reso",
    );
    const campo = html.match(/<input[^>]*data-testid="planner-style-name"[^>]*>/)![0];
    assert.ok(
      campo.includes('value="Copia di Botanico"'),
      `il campo del nome non porta il tema copiato: ${campo}`,
    );

    // 2. e quel nome NON compare come testo: e' esattamente il motivo per cui
    //    `getByText("Copia di Botanico")` non poteva che scadere.
    assert.equal(
      soloTesto(html).includes("Copia di Botanico"),
      false,
      "il nome comparirebbe anche come testo visibile: allora getByText non era l'errore",
    );

    // 3. e il campo e' MODIFICABILE: il contratto non e' «mostrato», e'
    //    «caricato nell'atelier e modificabile».
    assert.equal(/disabled/.test(campo), false, "il campo del nome e' disabilitato");
    assert.equal(/readonly/i.test(campo), false, "il campo del nome e' in sola lettura");
  });
});

describe("cablaggio del driver 125: le correzioni del 15/8, lette nel sorgente", () => {
  // ⚠️ I commenti si tolgono PRIMA di cercare: queste stesse correzioni sono
  // spiegate a parole nel driver, e senza il taglio il controllo leggerebbe la
  // propria spiegazione invece del codice.
  // ⚠️ SI TOGLIE SOLO LA RIGA INTERAMENTE COMMENTO, UNA A UNA — come le sonde
  // sorelle di questo file, e per la stessa ragione MISURATA: la ripulitura a
  // BLOCCHI si portava via i byte 855-3723 del driver, perche' il glob
  // `**/api/planner-styles/**` citato nella prosa contiene un `/*` che apre un
  // finto blocco, chiuso solo dal primo `*/` molto piu' avanti. Dentro quella
  // regione c'erano `ATTESA = 10_000`, la tabella delle risposte finte e le
  // costanti dell'incompatibile: questa sonda non li ha MAI visti, e ogni
  // asserzione che li riguardasse sarebbe stata verde su un file vuoto.
  const codice = readFileSync(new URL("../e2e/test-community-125.mjs", import.meta.url), "utf8")
    .split("\n")
    .filter((riga) => !/^\s*\/\//.test(riga))
    .join("\n");

  test("controllo positivo: il taglio dei commenti non svuota il file", () => {
    assert.ok(codice.includes("chromium.launch"), "il taglio ha mangiato anche il codice");
    assert.equal(
      codice.includes("L'unica finta oltre alle risposte"),
      false,
      "controllo positivo: i commenti non sono stati tolti davvero",
    );
  });

  test("la copia si prova sull'atelier e sul valore del campo, mai con getByText", () => {
    assert.equal(
      codice.includes('getByText("Copia di Botanico"'),
      false,
      "il driver cerca ancora il nome come testo visibile",
    );
    assert.ok(codice.includes("planner-style-editor"), "il driver non aspetta l'atelier");
    assert.ok(codice.includes("planner-style-name"), "il driver non guarda il campo del nome");
    assert.ok(/inputValue\(\)/.test(codice), "il driver non legge il VALORE del campo");
    assert.ok(/isEditable\(\)/.test(codice), "il driver non prova che il tema e' modificabile");
    assert.ok(
      codice.includes("planner-theme-in-use"),
      "il driver non prova la transizione di stato",
    );
  });

  test("/api/planners: metodo esatto, percorso esatto, corpo che il prodotto sa leggere", () => {
    assert.ok(codice.includes('"**/api/planners**"'), "il guscio non serve /api/planners");
    assert.ok(
      codice.includes('url.pathname !== "/api/planners"'),
      "il percorso non e' preteso esatto: una sottorotta verrebbe finta",
    );
    assert.ok(
      codice.includes('metodo !== "GET"'),
      "il metodo non e' preteso esatto: una scrittura verrebbe finta",
    );
    assert.ok(
      codice.includes("data: [], nextPage: null, limit: 50"),
      "il corpo non e' quello che `plannerDocumentApi.list` legge davvero",
    );
    assert.ok(
      codice.includes("url.pathname}${url.search}"),
      "l'URL servito non e' osservabile per intero: manca la query",
    );
  });

  /** Il sorgente GREZZO del driver: qui sotto alcune sonde guardano i COMMENTI. */
  const driver = readFileSync(new URL("../e2e/test-community-125.mjs", import.meta.url), "utf8");

  // ── IL DISCRIMINATORE DEI PREFETCH: INTESTAZIONI, NON INDIRIZZI ───────────
  // ⚠️ PERCHE' IL PREDICATO E' CAMBIATO, E CHI L'HA SMENTITO. La stesura
  // precedente pretendeva `tipo === "document"` e un elenco CHIUSO di TRE
  // indirizzi (`PREFETCH_GUSCIO`). Erano due affermazioni false, e la corsa
  // conservata in /tmp/mis-125-finale/CORSA2-browser.log le ha smentite
  // entrambe, con sei richieste finite fra i guasti:
  //   · i prefetch dell'App Router NON sono documenti. Next 15.5.21 li manda
  //     con `fetch()` — node_modules/next/dist/client/components/router-reducer/
  //     fetch-server-response.js, funzione `createFetch` — quindi per Playwright
  //     sono `resourceType() === "fetch"` e `isNavigationRequest() === false`:
  //     `tipo === "document"` non poteva essere vero NEMMENO UNA VOLTA, e il
  //     predicato non ha mai messo da parte niente;
  //   · gli indirizzi non erano tre. `src/app/(dashboard)/sidebar-routes.tsx`
  //     ne dichiara NOVE, piu' `/messages` dalla busta: quella corsa ne ha
  //     annullati SEI — /dashboard, /messages, /support, /brand-kit, /cestino,
  //     /video — e tre stavano fuori dall'elenco «chiuso». Un elenco scritto a
  //     mano e' sempre in ritardo di una voce di menu.
  // Il segno vero sta nell'intestazione che Next mette SOLO sulla speculazione:
  // `next-router-prefetch: 1`, aggiunta quando `prefetchKind === AUTO`, cioe' il
  // comportamento predefinito di `<Link>`; insieme a `RSC: 1` e al parametro di
  // rottura cache `_rsc`. Una navigazione vera porta `RSC: 1` ma NON la prima.

  /**
   * Costruisce il predicato del driver DAL SORGENTE e lo ESEGUE. Non e' una
   * lettura del codice: e' un controllo di comportamento su una funzione pura,
   * che nel driver vive accanto a un browser e qui gira da sola.
   */
  const predicatoDalSorgente = (sorgente: string, eccezioni: number) => {
    const dichiarazioni = [
      ...sorgente.matchAll(
        /^const (?:NEXT_[A-Z_0-9]+|ORIGINE_LOCALE|PREFETCH_GUSCIO|navigazioniPrincipali) = .*$/gm,
      ),
    ].map((m) => m[0]);
    const predicato = sorgente.match(/^const eSpeculativo = [\s\S]*?;$/m);
    assert.ok(predicato, "il predicato `eSpeculativo` non si trova nel driver");
    const fabbrica = new Function(
      "BASE_URL",
      "eccezioniViste",
      `${dichiarazioni.join("\n")}\n${predicato![0]}\nreturn eSpeculativo;`,
    );
    return fabbrica("http://localhost:3000", eccezioni) as (
      q: Record<string, unknown>,
    ) => boolean;
  };

  const ORIGINE = "http://localhost:3000";
  /** Il caso vero, con i valori che Playwright riporta davvero per un prefetch di Next. */
  const SPECULATIVO = {
    origine: ORIGINE,
    percorso: "/brand-kit",
    errore: "net::ERR_ABORTED",
    tipo: "fetch",
    eNavigazione: false,
    intestazioni: { rsc: "1", "next-router-prefetch": "1" },
    ricerca: "?_rsc=1a2b3c",
  };
  /** Una navigazione VERA del frame principale, annullata: deve restare un guasto. */
  const NAVIGAZIONE_VERA = {
    origine: ORIGINE,
    percorso: "/support",
    errore: "net::ERR_ABORTED",
    tipo: "document",
    eNavigazione: true,
    intestazioni: { rsc: "1" },
    ricerca: "",
  };

  test("comportamento: il prefetch speculativo VERO viene riconosciuto", () => {
    // ⚠️ QUESTA RIGA VIENE PRIMA DI TUTTE LE ALTRE DI PROPOSITO: se cade, ogni
    // «non e' speculativo» qui sotto e' VACUO — un predicato che dice sempre no
    // li supera tutti. E' esattamente cio' che faceva la stesura precedente.
    const eSpeculativo = predicatoDalSorgente(driver, 0);
    assert.equal(
      eSpeculativo(SPECULATIVO),
      true,
      "una fetch con next-router-prefetch=1, RSC=1, _rsc e ERR_ABORTED non viene riconosciuta come speculativa",
    );
  });

  test("comportamento: una navigazione VERA annullata resta un guasto", () => {
    const eSpeculativo = predicatoDalSorgente(driver, 0);
    assert.equal(
      eSpeculativo(NAVIGAZIONE_VERA),
      false,
      "una navigazione del frame principale annullata verrebbe assolta come speculazione",
    );
  });

  test("comportamento: basta una condizione a far cadere il riconoscimento", () => {
    const eSpeculativo = predicatoDalSorgente(driver, 0);
    // Ogni variante cambia UNA cosa sola rispetto al caso buono.
    const varianti: Array<[string, Record<string, unknown>]> = [
      ["e' un documento, non una fetch", { ...SPECULATIVO, tipo: "document" }],
      ["e' una navigazione del frame", { ...SPECULATIVO, eNavigazione: true }],
      [
        "manca l'intestazione di prefetch",
        { ...SPECULATIVO, intestazioni: { rsc: "1" } },
      ],
      [
        "manca l'intestazione RSC",
        { ...SPECULATIVO, intestazioni: { "next-router-prefetch": "1" } },
      ],
      [
        "l'intestazione di prefetch non vale 1",
        { ...SPECULATIVO, intestazioni: { rsc: "1", "next-router-prefetch": "0" } },
      ],
      ["manca il parametro _rsc di rottura cache", { ...SPECULATIVO, ricerca: "" }],
      ["l'origine e' straniera", { ...SPECULATIVO, origine: "https://esempio.invalid" }],
      ["l'errore non e' ERR_ABORTED", { ...SPECULATIVO, errore: "net::ERR_FAILED" }],
    ];
    for (const [motivo, variante] of varianti) {
      assert.equal(eSpeculativo(variante), false, `assolto lo stesso — ${motivo}`);
    }
    // L'ultima condizione dipende dallo STATO della corsa, non dalla richiesta.
    const dopoUnLancio = predicatoDalSorgente(driver, 1);
    assert.equal(
      dopoUnLancio(SPECULATIVO),
      false,
      "dopo un'eccezione di pagina gli abort vengono ancora assolti",
    );
  });

  test("nessun elenco di indirizzi: il predicato non confronta percorsi scritti a mano", () => {
    assert.equal(
      /PREFETCH_GUSCIO/.test(driver),
      false,
      "l'elenco chiuso di indirizzi e' ancora nel driver: una voce di menu nuova lo scavalca",
    );
    const predicato = driver.match(/^const eSpeculativo = [\s\S]*?;$/m);
    assert.ok(predicato, "il predicato non si trova");
    const corpo = predicato![0];
    // ⚠️ CONTROLLO POSITIVO della sonda, prima di fidarsene: sa vedere un
    // percorso letterale quando c'e' davvero.
    assert.equal(
      /["'`]\/[a-z][a-z-]*["'`]/.test('const x = a === "/dashboard";'),
      true,
      "controllo positivo: la sonda non vede nemmeno un percorso letterale",
    );
    assert.equal(
      /["'`]\/[a-z][a-z-]*["'`]/.test(corpo),
      false,
      `il predicato confronta ancora un indirizzo scritto a mano: ${corpo}`,
    );
    assert.ok("const x = a || b;".includes("||"), "controllo positivo: la sonda non vede un ||");
    assert.equal(
      corpo.includes("||"),
      false,
      "il predicato ammette alternative: non e' piu' un AND di condizioni",
    );
    // E il segno su cui si decide dev'essere quello di Next, non un'invenzione.
    assert.ok(
      driver.includes("next-router-prefetch"),
      "il driver non nomina l'intestazione che distingue la speculazione",
    );
  });

  test("la diagnostica di un abort dice tipo, navigazione, prefetch e query", () => {
    // Senza questi quattro campi il 15/8 sono servite due corse per capire che
    // i prefetch erano `fetch` e non `document`: il log riportava solo l'errore.
    const inizio = codice.indexOf('p.on("requestfailed"');
    assert.notEqual(inizio, -1, "il gestore `requestfailed` non si trova");
    const fine = codice.indexOf("return p;", inizio);
    assert.ok(fine > inizio, "il gestore `requestfailed` non si chiude dentro `sorveglia`");
    const corpo = codice.slice(inizio, fine);
    // Controllo POSITIVO: la fetta e' quella giusta e non e' vuota.
    assert.ok(corpo.includes("guasti.push("), "controllo positivo: la fetta non contiene il gestore");
    for (const campo of [
      "url.search",
      "r.resourceType()",
      "r.isNavigationRequest()",
      "r.headers()",
      "diagnostica(",
    ]) {
      assert.ok(corpo.includes(campo), `il gestore dell'abort non raccoglie ${campo}`);
    }
    // E la riga stampata deve dire il VALORE dell'intestazione su cui si decide.
    assert.ok(
      codice.includes('NEXT_INTESTAZIONE_PREFETCH = "next-router-prefetch"'),
      "il driver non nomina l'intestazione che distingue la speculazione",
    );
    assert.ok(
      codice.includes("${NEXT_INTESTAZIONE_PREFETCH}="),
      "la riga di diagnostica non stampa il valore di next-router-prefetch",
    );
  });

  test("i controlli del prefetch stanno nel driver: uno positivo e uno negativo, veri", () => {
    // POSITIVO: almeno una speculazione dev'essere stata OSSERVATA, altrimenti
    // «nessun prefetch e' diventato guasto» e' vero anche su una corsa che non
    // ha aperto niente.
    assert.ok(
      codice.includes("prefetchVisti"),
      "nessun controllo positivo: non si conta nessuna speculazione osservata",
    );
    assert.ok(
      /prefetchVisti\.length >= 1/.test(codice),
      "il controllo positivo non pretende almeno una speculazione osservata",
    );
    // NEGATIVO, e di COMPORTAMENTO: una navigazione vera intercettata e
    // abortita deve finire fra i guasti. E' l'unica prova che il predicato non
    // assolve per categoria, e vive in browser, non in una lettura.
    assert.ok(
      codice.includes("controllo-navigazione"),
      "manca il controllo negativo con una navigazione vera abortita",
    );
    assert.ok(
      /route\.abort\("aborted"\)/.test(codice),
      "il controllo negativo non aborta davvero la navigazione",
    );
    assert.ok(
      codice.includes("guastiVoluti"),
      "il guasto del controllo negativo non viene tolto per indice e stampato",
    );
    assert.equal(
      codice.includes("abortiVoluti.add(CONTROLLO"),
      false,
      "il controllo negativo si dichiara abort voluto: il predicato non verrebbe mai esercitato",
    );
  });

  test("gli invarianti di fine corsa cadono su una corsa che non ha aperto nessuna pagina", () => {
    // ⚠️ IL 15/8 TRE CORSE DI FILA NON HANNO APERTO NESSUNA PAGINA e i controlli
    // «nessuna richiesta imprevista» sono usciti VERDI, perche' non era partita
    // nessuna richiesta. Il rimedio non e' un commento: sono due invarianti che
    // cadono proprio in quel caso.
    assert.ok(
      /navigazioniPrincipali\.size >= 1/.test(codice),
      "niente vieta i verdi vacui: una corsa senza nessuna navigazione passerebbe",
    );
    assert.ok(
      /viste\.length >= 1/.test(codice),
      "una corsa che non chiede NESSUNA rotta della Community passerebbe",
    );
    const mutante = codice
      .split("navigazioniPrincipali.size >= 1")
      .join("true")
      .split("viste.length >= 1")
      .join("true");
    assert.notEqual(mutante, codice, "il mutante non ha morso");
    assert.equal(
      /navigazioniPrincipali\.size >= 1/.test(mutante),
      false,
      "la sonda resterebbe verde anche senza l'invariante",
    );
  });

  test("la fine scena si dichiara nel finally, prima della chiusura del browser", () => {
    // Il 15/8 `scenaFinita = true` stava in fondo al `try`: l'eccezione della
    // sezione 6 e' saltata direttamente al `catch`, la scena non e' mai stata
    // dichiarata finita, e gli abort di chiusura sono diventati guasti.
    const iFinally = driver.indexOf("} finally {");
    assert.ok(iFinally > 0, "manca il finally");
    const coda = driver.slice(iFinally);
    const iScena = coda.indexOf("scenaFinita = true");
    const iChiusura = coda.indexOf("await browser.close()");
    assert.ok(iScena > 0, "la fine scena non si dichiara nel finally");
    assert.ok(iChiusura > 0, "il finally non chiude il browser");
    assert.ok(
      iScena < iChiusura,
      "la fine scena si dichiara DOPO la chiusura: gli abort di smontaggio sarebbero guasti",
    );
    assert.equal(
      /^\s*scenaFinita = true;$/m.test(driver.slice(0, iFinally)),
      false,
      "la fine scena si dichiara ancora dentro il try: un throw la salterebbe",
    );
  });

  test("l'attesa del preferito e' esplicita: non si cade nei 30s di Playwright", () => {
    // Il timeout stampato nella corsa del 15/8 era 30000ms, non ATTESA: nessun
    // `timeout:` era scritto, e valeva il valore predefinito di Playwright.
    const blocco = codice.slice(codice.indexOf("const cuore = "));
    const finoAlPrimoUso = blocco.slice(0, blocco.indexOf("getAttribute"));
    assert.ok(
      /waitFor\(\{[^}]*timeout: ATTESA/.test(finoAlPrimoUso),
      "il cuore non si aspetta con ATTESA: la caduta arriverebbe dopo 30s e col messaggio sbagliato",
    );
    assert.ok(/ATTESA = 10_000/.test(codice), "il valore dell'attesa e' cambiato");
  });

  test("la scena in browser e' completa e nell'ordine che la rende eseguibile", () => {
    // ⚠️ L'ORDINE NON E' ESTETICA. `copyCommunityTheme` chiude con
    // `setEditingStyle(true)` e `<PlannerStyleEditor/>` prende IL POSTO della
    // galleria (planner-studio-dialog.tsx): dopo la copia le schede non esistono
    // piu'. Il 15/8 la copia stava PRIMA del preferito e la sezione 6 cercava un
    // cuore in una galleria smontata: sedici asserzioni non sono mai state
    // eseguite. La copia va per ultima fra le tappe che usano le schede.
    const tappe: Array<[string, string]> = [
      ["1 ricerca", "planner-community-search-submit"],
      ["2 tastiera", 'keyboard.press("Enter")'],
      ["3 autori", "planner-community-author-link"],
      ["4 paginazione", "planner-community-more"],
      ["5 incompatibile", "copieChieste === 0"],
      ["6 preferito", "aria-pressed"],
      ["7 segnalazione", "planner-community-report-send"],
      ["8 moderazione", 'data-testid*="moderate"'],
      ["9 mobile 320", "width: 320"],
      ["10 copia incorporata", "planner-style-editor"],
      ["11 profilo autore", "waitForURL"],
    ];
    const posizioni = tappe.map(([nome, ago]) => {
      const i = codice.indexOf(ago);
      assert.notEqual(i, -1, `la scena non contiene piu' la tappa «${nome}»`);
      return [nome, i] as const;
    });
    for (let k = 1; k < posizioni.length; k += 1) {
      assert.ok(
        posizioni[k][1] > posizioni[k - 1][1],
        `la tappa «${posizioni[k][0]}» precede «${posizioni[k - 1][0]}»: dopo la copia la galleria e' smontata`,
      );
    }
  });

  test("le affermazioni smentite dalla corsa non sono piu' scritte nel driver", () => {
    // ⚠️ SI LEGGE `driver`, NON `codice`: qui il bersaglio SONO i commenti. Ogni
    // frase di questo elenco e' stata smentita da
    // /tmp/mis-125-finale/CORSA2-browser.log e non deve tornare.
    const smentite: Array<[string, string]> = [
      ["l'elenco chiuso di tre indirizzi", "L'insieme e' CHIUSO"],
      ["i «tre» href del guscio", "i tre indirizzi qui sotto sono ESATTAMENTE"],
      ["le «sette» condizioni", "SETTE CONDIZIONI"],
      ["le «tre» condizioni della chiusura", "Tre condizioni insieme"],
      ["assestaGuscio come CAUSA tolta", "quindi la CAUSA degli annullamenti"],
      ["i prefetch come documenti", "il prefetch di un DOCUMENTO"],
    ];
    for (const [nome, frase] of smentite) {
      assert.equal(driver.includes(frase), false, `il driver afferma ancora: ${nome} («${frase}»)`);
    }
    // Controllo POSITIVO della sonda: una frase che c'e' DAVVERO va vista, se no
    // questo elenco sarebbe verde anche su un file vuoto.
    assert.ok(
      driver.includes("LA COMMUNITY DEI TEMI, GUARDATA DAVVERO"),
      "controllo positivo: la sonda non legge nemmeno l'intestazione del driver",
    );
  });
});
