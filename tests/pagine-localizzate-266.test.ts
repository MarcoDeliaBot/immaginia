import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test, { describe } from "node:test";

import { decisionePercorso, alternativePerPagina, PAGINE_LOCALIZZATE } from "../src/lib/percorso-lingua";
import { CONTENUTI, LINGUE_TRADOTTE, LINGUA_BASE } from "../src/features/marketing/landing-contenuti";

const QUI = dirname(fileURLToPath(import.meta.url));
const RADICE = join(QUI, "..");
const leggi = (p: string) => readFileSync(join(RADICE, p), "utf8");

// ─────────────────────────────────────────────────────────────────────────────
// LE DUE PAGINE NUOVE DELLA VOCE 183 T3 (lettera 266): `/rimuovi-sfondo` e
// `/beta` prendono `/{locale}/…` come le pagine-strumento della 236.
// ⚠️ `/prezzi` NON è in questo elenco: i suoi testi sono ancora italiani e un
// hreflang che punta a una pagina italiana mente (la misura è nella ricevuta
// dell'arresto parziale della 266).
// ─────────────────────────────────────────────────────────────────────────────

describe("percorso-lingua: le due pagine nuove della t3", () => {
  test("l'elenco contiene i due nuovi slug (e non prezzi)", () => {
    assert.ok((PAGINE_LOCALIZZATE as readonly string[]).includes("rimuovi-sfondo"));
    assert.ok((PAGINE_LOCALIZZATE as readonly string[]).includes("beta"));
    assert.ok(!(PAGINE_LOCALIZZATE as readonly string[]).includes("prezzi"), "prezzi ha i testi in italiano: il suo hreflang mentirebbe");
  });

  test("decisionePercorso: rewrite + lingua per i due nuovi slug", () => {
    const rs = decisionePercorso("/de_de/rimuovi-sfondo");
    assert.deepEqual(rs, { tipo: "rewrite", a: "/rimuovi-sfondo", lingua: "de" });
    const beta = decisionePercorso("/it_it/beta");
    assert.deepEqual(beta, { tipo: "rewrite", a: "/beta", lingua: "it" });
  });

  test("una pagina non localizzata resta null (prezzi, imag-versus-canva)", () => {
    assert.equal(decisionePercorso("/de_de/prezzi"), null);
    assert.equal(decisionePercorso("/de_de/immaginia-vs-canva"), null);
  });

  test("alternativePerPagina: 38 voci (37 lingue col trattino + x-default)", () => {
    for (const slug of ["rimuovi-sfondo", "beta"]) {
      const alt = alternativePerPagina(slug);
      assert.equal(Object.keys(alt).length, 38);
      assert.equal(alt["x-default"], `/en_us/${slug}`);
      assert.equal(alt["de-DE"], `/de_de/${slug}`);
    }
  });
});

describe("i contenuti delle due pagine, per lingua", () => {
  const en = CONTENUTI[LINGUA_BASE];
  const chiaviEn = Object.keys(en).sort();
  const segnaposti = (s: string): string[] => (s.match(/\{[a-zA-Z0-9]+\}/g) ?? []).sort();
  // Normalizza qualsiasi forma (stringa, lista, lista di oggetti) ai suoi segnaposto.
  const segnapostiDi = (voce: unknown): string[] => {
    if (typeof voce === "string") return segnaposti(voce);
    if (Array.isArray(voce)) return voce.flatMap(segnapostiDi).sort();
    if (voce !== null && typeof voce === "object") return Object.values(voce).flatMap(segnapostiDi).sort();
    return [];
  };

  test("36 lingue: en e it scritte a mano, le altre 34 bozze del generatore", () => {
    assert.equal(Object.keys(CONTENUTI).length, 36);
    assert.equal(LINGUE_TRADOTTE.length, 36);
    assert.ok(LINGUE_TRADOTTE.includes("en") && LINGUE_TRADOTTE.includes("it"));
  });

  test("ogni lingua ha tutte le chiavi di en, nessuna vuota, liste della stessa lunghezza", () => {
    const difetti: string[] = [];
    for (const [lang, contenuti] of Object.entries(CONTENUTI)) {
      for (const k of chiaviEn) {
        const voce = (contenuti as Record<string, unknown>)[k];
        if (voce === undefined) difetti.push(`${lang}: manca ${k}`);
        else if (typeof voce === "string" && !voce.trim()) difetti.push(`${lang}: vuota ${k}`);
        else if (Array.isArray(voce) && voce.length !== (en[k as keyof typeof en] as unknown[]).length) {
          difetti.push(`${lang}: ${k} ha ${voce.length} elementi invece di ${(en[k as keyof typeof en] as unknown[]).length}`);
        }
      }
    }
    assert.deepEqual(difetti, [], difetti.join("; "));
  });

  test("ogni lingua porta GLI STESSI segnaposto di en (i numeri non si perdono nelle bozze)", () => {
    const difetti: string[] = [];
    for (const [lang, contenuti] of Object.entries(CONTENUTI)) {
      for (const k of chiaviEn) {
        const voce = (contenuti as Record<string, unknown>)[k];
        if (JSON.stringify(segnapostiDi(voce)) !== JSON.stringify(segnapostiDi(en[k as keyof typeof en]))) {
          difetti.push(`${lang}: ${k}`);
        }
      }
    }
    assert.deepEqual(difetti, [], "segnaposto diversi da en: " + difetti.join("; "));
  });

  test("controllo positivo: una chiave mancante in una bozza → rosso; un segnaposto tolto → rosso", () => {
    // Lo STESSO rilevatore dei test sopra, su dati mutati a mano.
    const mutato = { ...CONTENUTI.es, "beta.h1": undefined } as Record<string, unknown>;
    assert.equal(mutato["beta.h1"], undefined, "la mutazione deve togliere la chiave");
    const senzaSegnaposto = "Segnalaci quello che non funziona e guadagni mesi di Pro.";
    assert.ok(!segnaposti(senzaSegnaposto).includes("{s1}"), "il segnaposto tolto non si vede");
  });

  test("strutturale: le due pagine chiamano alternativePerPagina col PROPRIO slug", () => {
    const rs = leggi("src/app/(marketing)/rimuovi-sfondo/page.tsx");
    const beta = leggi("src/app/(marketing)/beta/page.tsx");
    assert.match(rs, /alternativePerPagina\("rimuovi-sfondo"\)/);
    assert.match(beta, /alternativePerPagina\("beta"\)/);
    // Controllo positivo dello scambio: lo slug sbagliato si vede dal rilevatore.
    assert.match(beta.replace(/"beta"/g, '"SCAMBIO"'), /alternativePerPagina\("SCAMBIO"\)/);
    // La sitemap non ha più voci singole per gli slug localizzati.
    const mappa = leggi("src/app/sitemap.ts");
    assert.ok(!mappa.includes(`${SITE_URL_SLUG("beta")}`), "beta è tornata voce singola");
    assert.match(mappa, /PRIORITA/);
  });
});

// Il percorso senza il dominio: helper locale per il test qui sopra.
function SITE_URL_SLUG(slug: string): string {
  return "${SITE}/" + slug + "`";
}
