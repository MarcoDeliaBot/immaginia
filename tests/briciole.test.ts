// Prove delle BRICIOLE DI PANE (1/8, voce 17).
//
// Il confine scritto in coda e' l'unica cosa difficile: «la scala deve
// rispecchiare la NAVIGAZIONE VERA, non inventare livelli che nel sito non
// esistono, o Google la segnala come non valida».
//
// Quindi qui si prova soprattutto cio' che NON deve succedere: nessun anello
// verso una pagina che non c'e', nessun nome ricavato dall'URL, e nessuna
// differenza fra quello che si vede e quello che legge Google.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import {
  NOMI_PRIMO_LIVELLO,
  RADICI,
  SENZA_BRICIOLE,
  bricioleJsonLd,
  briciolePer,
  eRadice,
} from "@/lib/briciole";

const SITO = "https://www.immaginia.com";

describe("la radice non ha un percorso: e' il percorso", () => {
  it("la home non prende briciole", () => {
    assert.deepEqual(briciolePer("/"), []);
  });

  it("⚠️ le home localizzate nemmeno, e si derivano dall'elenco delle lingue", () => {
    // Scrivendole a mano ne avevo dimenticate due (`pt_pt` e `ru_ru`): l'audit
    // le ha subito segnalate come prive di percorso. Una lingua nuova domani
    // deve entrare da sola.
    assert.ok(RADICI.length > 3, `solo ${RADICI.length} radici: sono scritte a mano?`);
    for (const r of RADICI) {
      assert.deepEqual(briciolePer(r), [], `${r} non dovrebbe avere briciole`);
      assert.equal(eRadice(r), true);
    }
  });

  it("la barra finale non cambia niente", () => {
    assert.deepEqual(briciolePer("/modelli/"), briciolePer("/modelli"));
    assert.equal(eRadice("/"), true);
  });
});

describe("la scala rispecchia la navigazione vera", () => {
  it("una pagina di primo livello ha due anelli, non tre", () => {
    assert.deepEqual(
      briciolePer("/prezzi").map((b) => b.nome),
      ["Home", "Prezzi"],
    );
  });

  it("⚠️ le pagine-strumento NON stanno sotto un livello inventato", () => {
    // `/strumenti` non esiste. Un anello che ci puntasse manderebbe chi lo
    // clicca su un 404, e Google marcherebbe la struttura non valida.
    for (const p of ["/collage", "/diagrammi", "/sottotitoli", "/rimuovi-sfondo"]) {
      const scala = briciolePer(p);
      assert.equal(scala.length, 2, `${p} ha ${scala.length} anelli`);
      assert.ok(
        !scala.some((b) => b.percorso === "/strumenti"),
        `${p} punta a /strumenti, che non esiste`,
      );
    }
  });

  it("i modelli hanno la gerarchia vera, categoria compresa", () => {
    const scala = briciolePer("/modelli/social/post-estate", {
      intermedio: "Social",
      foglia: "Post estate",
    });
    assert.deepEqual(
      scala.map((b) => b.nome),
      ["Home", "Modelli", "Social", "Post estate"],
    );
    assert.deepEqual(
      scala.map((b) => b.percorso),
      ["/", "/modelli", "/modelli/social", "/modelli/social/post-estate"],
    );
  });

  it("un articolo sta sotto il blog", () => {
    assert.deepEqual(
      briciolePer("/blog/come-fare", { foglia: "Come fare un volantino" }).map((b) => b.nome),
      ["Home", "Blog", "Come fare un volantino"],
    );
  });

  it("⚠️ ogni anello intermedio punta a una pagina che ESISTE davvero", () => {
    // Tutti i percorsi non finali devono essere la home, una pagina di primo
    // livello dell'elenco, o `/modelli/<categoria>`.
    const casi = [
      briciolePer("/modelli/social/x", { intermedio: "Social", foglia: "X" }),
      briciolePer("/blog/x", { foglia: "X" }),
      briciolePer("/gallery"),
    ];
    for (const scala of casi) {
      for (const b of scala.slice(0, -1)) {
        const noto =
          b.percorso === "/" ||
          b.percorso in NOMI_PRIMO_LIVELLO ||
          /^\/modelli\/[^/]+$/.test(b.percorso);
        assert.ok(noto, `anello verso una pagina inesistente: ${b.percorso}`);
      }
    }
  });

  it("⚠️ una pagina che l'elenco non copre non prende un nome inventato dall'URL", () => {
    // «/qualcosa-di-nuovo» → «Qualcosa di nuovo» sarebbe automatico e
    // sbagliato: le briciole le legge una persona. Meglio niente, col
    // controllo automatico che intanto e' gia' rosso.
    assert.deepEqual(briciolePer("/pagina-mai-vista"), []);
  });
});

describe("i nomi sono scritti per una persona", () => {
  it("nessun nome e' uno slug", () => {
    for (const [percorso, nome] of Object.entries(NOMI_PRIMO_LIVELLO)) {
      assert.doesNotMatch(nome, /^[a-z0-9-]+$/, `«${nome}» (${percorso}) sembra uno slug`);
    }
  });

  it("l'elenco copre ogni pagina di primo livello della sitemap", () => {
    // La sitemap e' la fonte: una pagina nuova che non passa di qui resta
    // senza percorso, ed e' esattamente il difetto che questa voce chiude.
    const sitemap = readFileSync("src/app/sitemap.ts", "utf8");
    const percorsi = [...sitemap.matchAll(/\$\{SITE\}\/([a-z0-9-]+)`/g)]
      .map((m) => `/${m[1]}`)
      .filter((p) => !RADICI.includes(p));
    assert.ok(percorsi.length > 10, `trovati solo ${percorsi.length} percorsi`);
    for (const p of new Set(percorsi)) {
      assert.ok(
        p in NOMI_PRIMO_LIVELLO || p in SENZA_BRICIOLE,
        `${p} e' in sitemap ma non ha ne' un nome ne' un motivo per non averlo`,
      );
    }
  });

  it("chi non ha briciole ha un MOTIVO scritto, non un silenzio", () => {
    for (const [percorso, motivo] of Object.entries(SENZA_BRICIOLE)) {
      assert.ok(motivo.length > 40, `il motivo per ${percorso} e' troppo corto`);
    }
  });
});

describe("visibile e dichiarato non possono divergere", () => {
  it("il JSON-LD si costruisce dalla stessa scala", () => {
    const scala = briciolePer("/modelli/social", { foglia: "Social" });
    const jsonLd = bricioleJsonLd(scala, SITO) as {
      itemListElement: { position: number; name: string; item: string }[];
    };
    assert.equal(jsonLd.itemListElement.length, scala.length);
    jsonLd.itemListElement.forEach((voce, i) => {
      assert.equal(voce.position, i + 1);
      assert.equal(voce.name, scala[i].nome);
      assert.equal(voce.item, `${SITO}${scala[i].percorso === "/" ? "" : scala[i].percorso}`);
    });
  });

  it("la home nel JSON-LD non ha la barra doppia", () => {
    const jsonLd = bricioleJsonLd(briciolePer("/prezzi"), SITO) as {
      itemListElement: { item: string }[];
    };
    assert.equal(jsonLd.itemListElement[0].item, SITO);
    assert.doesNotMatch(jsonLd.itemListElement[1].item, /\/\/prezzi/);
  });

  it("meno di due anelli non produce nessun JSON-LD", () => {
    // Un `BreadcrumbList` con un elemento solo e' una struttura che dice
    // «questa pagina sta sotto se stessa».
    assert.equal(bricioleJsonLd([], SITO), null);
    assert.equal(bricioleJsonLd([{ nome: "Home", percorso: "/" }], SITO), null);
  });

  it("⚠️ il componente disegna la nav E il JSON-LD dalla STESSA variabile", () => {
    // Due sorgenti sarebbero due cose che col tempo divergono — ed e' proprio
    // la struttura che non corrisponde alla pagina che Google marca non valida.
    const comp = readFileSync("src/components/briciole.tsx", "utf8");
    assert.match(comp, /const scala = briciolePer\(/);
    assert.match(comp, /bricioleJsonLd\(scala,/);
    assert.match(comp, /scala\.map\(/);
    assert.equal((comp.match(/briciolePer\(/g) ?? []).length, 1);
  });

  it("l'ultimo anello non e' un collegamento, e lo dice a chi non vede", () => {
    const comp = readFileSync("src/components/briciole.tsx", "utf8");
    assert.match(comp, /aria-current="page"/);
    assert.match(comp, /aria-label="Percorso"/);
  });
});

describe("il controllo automatico esiste, o si dimentica in silenzio", () => {
  const audit = readFileSync("scripts/seo-audit.mjs", "utf8");

  it("l'audit SEO pretende il BreadcrumbList su ogni URL della sitemap", () => {
    assert.match(audit, /nessun BreadcrumbList/);
  });

  it("⚠️ e pretende anche che la briciola SI VEDA", () => {
    // Solo il JSON-LD sarebbe una struttura che non corrisponde al contenuto.
    assert.match(audit, /briciola dichiarata ma non visibile/);
  });

  it("le eccezioni sono poche e nominate", () => {
    assert.match(audit, /const SENZA_BRICIOLE = \["\/", "\/demo", "\/sign-up"\]/);
  });
});
