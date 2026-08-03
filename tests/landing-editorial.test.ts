import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import { applicaEditorialeCompleto } from "@/lib/landing-editorial";
import { LANDING_LOCALE_CODES, localizeLandingHtml } from "@/lib/landing-locales";

const sorgente = fs.readFileSync(
  path.join(process.cwd(), "src/app/(marketing)/_landing.html"),
  "utf8",
);

test("ogni mercato estero sostituisce tutte le sezioni editoriali italiane", () => {
  for (const locale of LANDING_LOCALE_CODES.filter((code) => code !== "it_it")) {
    const html = applicaEditorialeCompleto(
      localizeLandingHtml(sorgente, locale, 12),
      locale,
    );
    for (const italiano of [
      "Gratis davvero",
      "Le tre funzioni",
      "Semplice come Canva",
      "La magia risalta",
      "Editor grafico web con AI integrata",
      "Creato in Italia",
    ]) {
      assert.equal(html.includes(italiano), false, `${locale}: è rimasto “${italiano}”`);
    }
    assert.match(html, /data-od-id="benefits"/);
    assert.match(html, /data-od-id="gratis"/);
    assert.match(html, /data-od-id="footer"/);
  }
});

test("arabo e CJK contengono testo nativo, non un fallback inglese", () => {
  const render = (locale: "ar_sa" | "zh_cn" | "ja_jp" | "ko_kr") =>
    applicaEditorialeCompleto(localizeLandingHtml(sorgente, locale, 12), locale);
  assert.match(render("ar_sa"), /أدوات احترافية/);
  assert.match(render("zh_cn"), /专业工具/);
  assert.match(render("ja_jp"), /プロ向けツール/);
  assert.match(render("ko_kr"), /전문 도구/);
});
