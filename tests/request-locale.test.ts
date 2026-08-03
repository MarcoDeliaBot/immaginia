import assert from "node:assert/strict";
import { describe, it, test } from "node:test";

import {
  DEFAULT_HTML_LANG,
  htmlDirFromPath,
  htmlLangFromPath,
  htmlLangDaCookie,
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

test("l'arabo è RTL già nel documento, CJK e latino restano LTR", () => {
  assert.equal(htmlDirFromPath("/ar_sa"), "rtl");
  assert.equal(htmlDirFromPath("/zh_cn"), "ltr");
  assert.equal(htmlDirFromPath("/ja_jp"), "ltr");
  assert.equal(htmlDirFromPath("/dashboard", "ar"), "rtl");
  assert.equal(htmlDirFromPath("/en_us", "ar"), "ltr");
});

describe("La lingua nell'HTML servito (29/7, voce 2a-bis)", () => {
  it("sulle pagine pubbliche localizzate vince il PERCORSO, non la preferenza", () => {
    // Dichiarare italiano su /en_us sarebbe una bugia: il contenuto è inglese.
    assert.equal(htmlLangDaCookie("/en_us/prezzi", "it"), "en-US");
    assert.equal(htmlLangDaCookie("/it_it", "en"), "it-IT");
  });

  it("dove il percorso tace decide la lingua scelta", () => {
    // Dashboard ed editor parlano la lingua dell'interfaccia: è qui che Chrome
    // proponeva di tradurre una pagina già italiana.
    assert.equal(htmlLangDaCookie("/dashboard", "it"), "it");
    assert.equal(htmlLangDaCookie("/editor/abc", "fr"), "fr");
  });

  it("senza cookie resta il valore di prima", () => {
    assert.equal(htmlLangDaCookie("/dashboard", undefined), "en");
    assert.equal(htmlLangDaCookie("/dashboard", ""), "en");
  });

  it("un cookie manomesso non entra nel documento", () => {
    // Finirebbe dentro un attributo: qui si accetta solo una sigla di lingua.
    assert.equal(htmlLangDaCookie("/dashboard", '"><script>x</script>'), "en");
    assert.equal(htmlLangDaCookie("/dashboard", "it-IT-x-hack"), "en");
  });
});
