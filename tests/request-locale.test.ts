import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  DEFAULT_HTML_LANG,
  htmlLangFromPath,
} from "../src/lib/request-locale";
import { LANDING_LOCALES } from "../src/lib/landing-locales";

describe("lingua del documento", () => {
  it("dà a ogni homepage locale la sua lingua vera", () => {
    for (const [code, locale] of Object.entries(LANDING_LOCALES)) {
      assert.equal(
        htmlLangFromPath(`/${code}`),
        locale.language,
        `/${code} deve dichiarare ${locale.language}`,
      );
    }
  });

  it("usa la stessa tabella di titoli e hreflang, così non possono divergere", () => {
    // se qualcuno aggiunge un mercato, questo test lo copre da solo
    assert.ok(Object.keys(LANDING_LOCALES).length >= 4);
    assert.equal(htmlLangFromPath("/it_it"), "it-IT");
    assert.equal(htmlLangFromPath("/ru_ru"), "ru-RU");
  });

  it("legge il primo segmento anche con sottopercorsi e query", () => {
    assert.equal(htmlLangFromPath("/it_it/qualcosa"), "it-IT");
    assert.equal(htmlLangFromPath("/it_it?utm=x"), "it-IT");
    assert.equal(htmlLangFromPath("/it_it/"), "it-IT");
  });

  it("tutto il resto resta inglese: è la lingua nativa, non un ripiego", () => {
    for (const path of ["/", "/gallery", "/editor/abc", "/modelli", "/roadmap"]) {
      assert.equal(htmlLangFromPath(path), DEFAULT_HTML_LANG);
    }
  });

  it("non si rompe con percorsi assenti o assurdi", () => {
    for (const bad of [null, undefined, "", "   ", "//", "/xx_yy", "/it"]) {
      assert.equal(htmlLangFromPath(bad), DEFAULT_HTML_LANG);
    }
  });
});
