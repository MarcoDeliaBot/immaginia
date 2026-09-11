// ─────────────────────────────────────────────────────────────────────────────
// CHI NON HA MAI SCELTO NON RICEVE RICHIESTE (voce 36, 15/8).
//
// ── LA DECISIONE, E DI CHI È ──
// Il valore di partenza era `tutti`, con un ragionamento scritto: un portfolio
// esiste per essere trovato, e con i contatti chiusi la voce 36 non sarebbe
// successa a nessuno. L'argomento è buono per chi arriva domani e sceglie.
// Non lo è per chi c'è già: al momento della migrazione ogni account esistente
// sarebbe diventato contattabile **senza aver scelto niente**, perché la
// preferenza assente ripiegava su `tutti`. Un consenso che nessuno ha dato non
// si deduce da un valore predefinito.
//
// Il direttore ha deciso: si parte da `nessuno`. Chi vuole essere contattato lo
// dice, con un clic, nelle impostazioni dell'account — dove le tre scelte ci
// sono già ed è raggiungibile. La funzione non sparisce: cambia chi deve fare
// il gesto, e il gesto lo fa chi ci guadagna.
//
// ⚠️ Il prezzo è dichiarato, non nascosto: finché una persona non sceglie, sul
// suo profilo il bottone «Contatta» resta spento. È il comportamento voluto.
//
// La prova che l'assenza di preferenza si legge come `nessuno` ANCHE dal
// database sta in `tests/contatti-politica.mock-test.ts`, che intercetta la
// lettura vera: qui si prova la regola, lì il ripiego.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import test from "node:test";

import * as React from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import {
  CHI_PUO_CONTATTARE,
  PREDEFINITO_CONTATTI,
  eChiPuoContattare,
  valutaRelazione,
  type ChiPuoContattare,
  type FattiContatto,
} from "../src/lib/contatti";
import {
  creaRichiestaContatto,
  type DipendenzeInvio,
} from "../src/lib/server/contatti-store";
import { PreferenzaContatti } from "../src/features/social/preferenza-contatti";

// ⚠️ `tsconfig` dichiara `"jsx": "preserve"` — è Next che se ne occupa in
// produzione. Fuori da Next il compilatore ripiega sulla trasformazione
// classica, che chiama `React.createElement` a ogni resa e si aspetta di
// trovare `React` fra le variabili globali. I componenti di prodotto non lo
// importano perché non ne hanno bisogno con la trasformazione automatica: la
// riga qui sotto serve alle prove, non al prodotto, e sta qui invece che in
// `tsconfig` perché quel file lo condividono tutte le altre sessioni.
(globalThis as unknown as { React: typeof React }).React = React;

// ── 1 · IL VALORE DI PARTENZA ────────────────────────────────────────────────
test("si parte da «nessuno»: nessun account diventa contattabile senza sceglierlo", () => {
  assert.equal(
    PREDEFINITO_CONTATTI,
    "nessuno",
    "il valore di partenza riaprirebbe i contatti di chi non ha mai scelto",
  );
  assert.equal(eChiPuoContattare(PREDEFINITO_CONTATTI), true);
});

// ── 2 · LA REGOLA, NON SOLO LA COSTANTE ─────────────────────────────────────
const FATTI: FattiContatto = {
  mittenteId: "cliente",
  destinatarioId: "creator",
  preferenza: PREDEFINITO_CONTATTI,
  bloccato: false,
  destinatarioSegueMittente: true,
  giaInAttesa: false,
  giaAccettata: false,
  rifiutataDiRecente: false,
  duplicata: false,
};

test("con il valore di partenza la relazione dice no", () => {
  assert.deepEqual(valutaRelazione(FATTI), { ok: false, motivo: "contatti-chiusi" });
});

test("e con una scelta esplicita dice sì: la funzione non è sparita", () => {
  assert.deepEqual(valutaRelazione({ ...FATTI, preferenza: "tutti" }), { ok: true });
  assert.deepEqual(valutaRelazione({ ...FATTI, preferenza: "seguo" }), { ok: true });
});

// ── 3 · ATTRAVERSO L'INVIO VERO: ZERO SCRITTURE, ZERO CAMPANELLE ────────────
test("a chi non ha mai scelto non si scrive e non si suona", async () => {
  const conteggi = { inserimenti: 0, notifiche: 0 };
  const deps: DipendenzeInvio = {
    preferenzaDi: async () => PREDEFINITO_CONTATTI,
    bloccatoFra: async () => false,
    segue: async () => true,
    giaInAttesa: async () => false,
    giaAccettata: async () => false,
    rifiutataDiRecente: async () => false,
    duplicata: async () => false,
    consumaLimite: async () => ({ allowed: true, retryAfter: 0 }),
    scriviSottoIlTetto: async () => {
      conteggi.inserimenti += 1;
      return { esito: "scritta" as const };
    },
    notifica: async () => {
      conteggi.notifiche += 1;
    },
    registra: () => {},
  };
  const esito = await creaRichiestaContatto(
    {
      mittenteId: "cliente",
      destinatarioId: "creator",
      motivo: "lavoro",
      messaggio: "Ciao, mi servirebbe una locandina per un concerto a maggio.",
    },
    deps,
  );
  assert.deepEqual(esito, { ok: false, motivo: "contatti-chiusi" });
  assert.equal(conteggi.inserimenti, 0);
  assert.equal(conteggi.notifiche, 0);
});

// ── 4 · L'ADESIONE ESPLICITA ESISTE E SI RAGGIUNGE ──────────────────────────
// Un valore di partenza chiuso è privacy-sicuro solo se la strada per aprirlo
// è davvero lì: senza questa metà, «nessuno» sarebbe la rimozione della voce.
test("le impostazioni offrono l'adesione esplicita a «tutti» e a «seguo»", () => {
  const html = renderToStaticMarkup(createElement(PreferenzaContatti));

  assert.ok(html.length > 100, `resi solo ${html.length} caratteri: la sonda legge il vuoto`);
  assert.equal(
    CHI_PUO_CONTATTARE.length,
    3,
    "le scelte non sono più tre: rileggere questa prova",
  );

  for (const valore of CHI_PUO_CONTATTARE) {
    assert.ok(
      html.includes(`contatti-scelta-${valore}`),
      `manca la scelta «${valore}»: senza, il valore di partenza chiuso è una porta murata`,
    );
  }

  const spuntate = (html.match(/checked/g) ?? []).length;
  assert.equal(spuntate, 1, "deve esserci esattamente una scelta spuntata all'apertura");
});

test("all'apertura la scelta spuntata è quella di partenza, non «tutti»", () => {
  const html = renderToStaticMarkup(createElement(PreferenzaContatti));
  // La riga della scelta porta `data-scelta="1"` quando è quella attiva:
  // si legge quale, invece di fidarsi del conteggio.
  const attiva = html.match(/data-testid="contatti-scelta-([a-z]+)"[^>]*data-scelta="1"/)?.[1];
  assert.equal(
    attiva,
    PREDEFINITO_CONTATTI as ChiPuoContattare,
    "all'apertura le impostazioni mostrano una scelta diversa da quella vera",
  );
});
