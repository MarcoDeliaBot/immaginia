import assert from "node:assert/strict";
import test, { describe } from "node:test";

import { haCssFont } from "@/features/editor/utils/carica-font";
import {
  FAMIGLIE_DI_SISTEMA,
  eFamigliaDiSistema,
} from "@/features/editor/utils/famiglie-di-sistema";

// ─────────────────────────────────────────────────────────────────────────────
// ⚠️ PERCHÉ ESISTE QUESTA PROVA (2/9).
// `haCssFont` era scritta `(_nome: string) => true`: ignorava il nome e diceva
// sempre di sì, mentre il suo stesso commento diceva «i font di sistema: no».
// Nessuno la chiamava, quindi il caricatore andava a chiedere
// `/fonts/arial/400.css`, Next rispondeva col 404 in HTML e il browser scriveva
// «Refused to apply style … MIME type ('text/html')». Quattro prove smoke
// cadevano su «nessun errore console», e la pubblicazione si è fermata.
// Una funzione esportata che nessuno chiama e che contraddice il proprio
// commento non è codice morto innocuo: è una promessa che il resto del sistema
// dà per mantenuta.
// ─────────────────────────────────────────────────────────────────────────────

describe("le famiglie che il browser risolve da sé", () => {
  test("i font di sistema NON hanno un css da scaricare", () => {
    for (const nome of ["arial", "helvetica", "Times New Roman", "Georgia", "verdana"]) {
      assert.equal(
        haCssFont(nome),
        false,
        `«${nome}» è di sistema: chiedergli un css produce un 404 servito in HTML`,
      );
    }
  });

  test("le generiche del CSS nemmeno: non sono nomi di famiglia", () => {
    for (const nome of ["serif", "sans-serif", "monospace", "system-ui", "ui-monospace"]) {
      assert.equal(haCssFont(nome), false, `«${nome}» è una parola chiave del CSS`);
    }
  });

  // ⚠️ IL CONTROLLO POSITIVO. Senza, una funzione che tornasse SEMPRE `false`
  // supererebbe le due prove qui sopra — e spegnerebbe il caricamento di tutti
  // i 294 font self-hosted, che è un difetto molto peggiore di quello curato.
  test("le famiglie self-hosted il css ce l'hanno, e si continua a chiederlo", () => {
    for (const nome of ["Poppins", "Abril Fatface", "Alex Brush", "albert-sans"]) {
      assert.equal(
        haCssFont(nome),
        true,
        `«${nome}» è servita da /fonts/: il suo css va chiesto`,
      );
    }
  });

  test("il confronto non si fa lettera per lettera: spazi e maiuscole non contano", () => {
    assert.equal(eFamigliaDiSistema("  ARIAL  "), true);
    assert.equal(eFamigliaDiSistema("Times New Roman"), true);
    assert.equal(eFamigliaDiSistema(null), false);
    assert.equal(eFamigliaDiSistema(""), false);
  });

  test("l'elenco resta piccolo: non deve diventare la copia delle 294", () => {
    // Il caricatore è prova-per-errori di proposito: un elenco lungo nel bundle
    // è esattamente ciò che evita. Se un giorno questo numero crescesse molto,
    // la scelta è cambiata e va discussa, non subita.
    assert.ok(
      FAMIGLIE_DI_SISTEMA.size <= 30,
      `le famiglie di sistema sono ${FAMIGLIE_DI_SISTEMA.size}: l'elenco sta diventando il bundle`,
    );
  });
});
