// ─────────────────────────────────────────────────────────────────────────────
// LE SEZIONI STORICHE DELLA HOMEPAGE, SULL'HTML VERO (voce 44).
//
// ── PERCHÉ QUESTO FILE ESISTE, DATO CHE `page-content-html.test.ts` C'È GIÀ ──
// Quelle prove esercitano `applySectionOverrides` su una landing **finta**:
// due sezioni, un `<h2>` e un `<p>` puliti. Su quella stringa tutto funziona,
// e infatti erano verdi. La homepage vera è un'altra cosa — icone SVG dentro
// le sezioni, un `<h1>` con dei `<span>`, attributi ovunque — e lì la
// riscrittura del corpo della sezione di chiusura **cancellava** `</svg>`,
// l'etichetta della pillola e l'intero `<h2>`, cioè anche il titolo appena
// scritto. Una prova su una finzione non poteva vederlo.
//
// Qui si legge `_landing.html`, quello che va davvero in produzione. Se un
// giorno la landing cambia forma e la riscrittura non la prende più, queste
// prove diventano rosse — che è esattamente il loro mestiere.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import { applySectionOverrides, injectPageBlocks } from "../src/lib/page-content-html";
import {
  LANDING_SECTIONS,
  sanitizePageContent,
  type PageContent,
} from "../src/lib/page-content";

const landing = fs.readFileSync(
  path.join(process.cwd(), "src/app/(marketing)/_landing.html"),
  "utf8",
);

const sezioni = (
  valori: Record<string, { heading?: string; body?: string }>,
): PageContent => ({ blocks: [], sections: valori });

/** Il pezzo di HTML di una sezione, dal suo `data-od-id` al `</section>`. */
const pezzo = (html: string, id: string): string => {
  const inizio = html.indexOf(`data-od-id="${id}"`);
  assert.notEqual(inizio, -1, `sezione ${id} assente dall'HTML`);
  return html.slice(inizio, html.indexOf("</section>", inizio));
};

const quante = (html: string, ago: string): number =>
  html.split(ago).length - 1;

describe("le cinque sezioni storiche esistono nella landing vera", () => {
  for (const sezione of LANDING_SECTIONS) {
    it(`${sezione.id} ha un data-od-id, un titolo e un paragrafo`, () => {
      const chunk = pezzo(landing, sezione.id);
      assert.match(chunk, /<(h1|h2)[^>]*>/, `${sezione.id} senza titolo`);
      assert.match(chunk, /<p(?![0-9a-z-])[^>]*>/i, `${sezione.id} senza paragrafo`);
    });
  }
});

describe("riscrittura applicata all'HTML vero", () => {
  for (const sezione of LANDING_SECTIONS) {
    it(`${sezione.id}: il titolo scritto compare davvero`, () => {
      const atteso = `TITOLO-PROVA-${sezione.id}`;
      const uscita = applySectionOverrides(
        landing,
        sezioni({ [sezione.id]: { heading: atteso } }),
      );
      const chunk = pezzo(uscita, sezione.id);
      // Dentro il titolo, non «da qualche parte nella pagina».
      const titolo = /<(h1|h2)(?![0-9a-z-])[^>]*>([\s\S]*?)<\/\1>/i.exec(chunk);
      assert.equal(titolo?.[2], atteso);
    });

    it(`${sezione.id}: il testo scritto compare davvero`, () => {
      const atteso = `CORPO-PROVA-${sezione.id}`;
      const uscita = applySectionOverrides(
        landing,
        sezioni({ [sezione.id]: { body: atteso } }),
      );
      const chunk = pezzo(uscita, sezione.id);
      const paragrafo = /<p(?![0-9a-z-])[^>]*>([\s\S]*?)<\/p>/i.exec(chunk);
      assert.equal(paragrafo?.[1], atteso);
    });

    it(`${sezione.id}: titolo e testo insieme sopravvivono entrambi`, () => {
      // Il difetto vero stava qui: da soli funzionavano, insieme il corpo
      // mangiava il titolo.
      const uscita = applySectionOverrides(
        landing,
        sezioni({ [sezione.id]: { heading: `T-${sezione.id}`, body: `C-${sezione.id}` } }),
      );
      const chunk = pezzo(uscita, sezione.id);
      assert.ok(chunk.includes(`T-${sezione.id}`), "titolo perso");
      assert.ok(chunk.includes(`C-${sezione.id}`), "testo perso");
    });
  }

  it("la sezione di chiusura tiene icona, etichetta e titolo", () => {
    // La regressione con nome e cognome: `<p[^>]*>` combaciava con `<path>`.
    const prima = pezzo(landing, "close");
    const uscita = applySectionOverrides(
      landing,
      sezioni({ close: { heading: "Nuovo invito", body: "Nuovo testo." } }),
    );
    const dopo = pezzo(uscita, "close");

    assert.equal(quante(dopo, "<svg"), quante(prima, "<svg"), "SVG perso");
    assert.equal(quante(dopo, "</svg>"), quante(prima, "</svg>"), "</svg> perso");
    assert.equal(quante(dopo, "<path"), quante(prima, "<path"), "<path> perso");
    assert.ok(dopo.includes("immagine + magia"), "etichetta della pillola persa");
    assert.equal(quante(dopo, "<h2"), 1, "il titolo è sparito");
    assert.ok(dopo.includes("Nuovo invito"), "il titolo scritto non c'è");
    assert.ok(dopo.includes("Nuovo testo."), "il testo scritto non c'è");
    assert.equal(quante(dopo, "<p"), quante(prima, "<p"), "paragrafi sbilanciati");
    assert.equal(quante(dopo, "</p>"), quante(prima, "</p>"), "</p> sbilanciati");
  });
});

describe("la struttura storica resta intatta", () => {
  const tutte = sezioni(
    Object.fromEntries(
      LANDING_SECTIONS.map((s) => [s.id, { heading: `H-${s.id}`, body: `B-${s.id}` }]),
    ),
  );
  const uscita = applySectionOverrides(landing, tutte);

  for (const ago of ["<section", "</section>", "<svg", "</svg>", "<path", "<a ", "</a>", "data-od-id="]) {
    it(`il numero di ${ago} non cambia`, () => {
      assert.equal(quante(uscita, ago), quante(landing, ago));
    });
  }

  it("l'ordine e i nomi dei data-od-id sono gli stessi", () => {
    const elenco = (html: string) =>
      (html.match(/data-od-id="[^"]*"/g) ?? []).join(",");
    assert.equal(elenco(uscita), elenco(landing));
  });

  it("i pulsanti e i link storici sono ancora lì", () => {
    for (const link of ['href="/sign-up"', 'href="/demo"', 'href="/modelli"', 'href="/prezzi"']) {
      assert.equal(quante(uscita, link), quante(landing, link), `${link} cambiato`);
    }
    assert.ok(uscita.includes("Crea gratis — senza carta di credito"));
    assert.ok(uscita.includes("Guarda la demo"));
  });

  it("le classi delle sezioni non vengono toccate", () => {
    for (const classe of [
      'class="sec hero container"',
      'class="sec container" id="gratis"',
      'class="sec container" id="prezzi"',
      'class="close-cta"',
    ]) {
      assert.equal(quante(uscita, classe), quante(landing, classe), `${classe} cambiata`);
    }
  });
});

describe("il testo dell'utente non è un modello", () => {
  // `String.replace` legge `$&`, `` $` ``, `$'` e `$1` dentro la stringa di
  // sostituzione. L'escape HTML trasforma l'apostrofo in `&#39;`, quindi un
  // `$` prima di un apostrofo bastava a far rientrare pezzi di pagina.
  for (const [nome, testo] of [
    ["dollaro-e-commerciale", "PRIMA$&DOPO"],
    ["dollaro-apostrofo", "PRIMA$'DOPO"],
    ["dollaro-accento", "PRIMA$`DOPO"],
    ["dollaro-cifra", "PRIMA$1DOPO"],
  ] as const) {
    it(`${nome}: entra letterale e non allunga la pagina`, () => {
      const uscita = applySectionOverrides(landing, sezioni({ gratis: { heading: testo } }));
      const chunk = pezzo(uscita, "gratis");
      const titolo = /<h2(?![0-9a-z-])[^>]*>([\s\S]*?)<\/h2>/i.exec(chunk)?.[1] ?? "";
      // L'apostrofo e la e-commerciale escono passati dall'escape, il resto no.
      assert.ok(titolo.startsWith("PRIMA"), `titolo inatteso: ${titolo}`);
      assert.ok(titolo.endsWith("DOPO"), `titolo inatteso: ${titolo}`);
      assert.ok(!titolo.includes("<h2"), "un pezzo di pagina è rientrato nel titolo");
      assert.ok(!titolo.includes("</h2>"), "un pezzo di pagina è rientrato nel titolo");
      // Una pagina che si duplica si vede dalla lunghezza.
      assert.ok(
        Math.abs(uscita.length - landing.length) < 300,
        `la pagina è cambiata di ${uscita.length - landing.length} caratteri`,
      );
    });
  }

  it("il segnaposto dei blocchi non torna in pagina", () => {
    const contenuto = sanitizePageContent(
      { blocks: [{ id: "b1", heading: "X$&Y", body: "corpo", visible: true }] },
      "home",
    );
    const uscita = injectPageBlocks(landing, contenuto);
    assert.equal(
      quante(uscita, "<!-- BLOCCHI-EDITOR -->"),
      0,
      "il segnaposto è rientrato: al giro dopo si riempirebbe due volte",
    );
  });
});

describe("quello che non deve passare", () => {
  it("script, gestori di eventi e javascript: restano lettere", () => {
    const uscita = applySectionOverrides(
      landing,
      sezioni({
        hero: {
          heading: `<script>alert(1)</script>`,
          body: `<img src=x onerror="alert(1)"> <a href="javascript:alert(1)">x</a>`,
        },
      }),
    );
    const chunk = pezzo(uscita, "hero");
    assert.ok(!chunk.includes("<script>"), "script eseguibile in pagina");
    assert.ok(!chunk.includes("onerror=\""), "gestore di eventi in pagina");
    assert.ok(!chunk.includes('href="javascript:'), "javascript: in un href");
    assert.ok(chunk.includes("&lt;script&gt;"), "il testo doveva restare visibile");
  });

  it("una sezione sconosciuta non entra e non tocca la pagina", () => {
    const ripulito = sanitizePageContent(
      { blocks: [], sections: { footer: { heading: "X" }, topnav: { heading: "Y" } } },
      "home",
    );
    assert.equal(ripulito.sections, undefined);
    assert.equal(applySectionOverrides(landing, ripulito), landing);
  });

  it("le chiavi inattese dentro una riscrittura vengono buttate", () => {
    const ripulito = sanitizePageContent(
      {
        blocks: [],
        sections: {
          gratis: { heading: "ok", body: "ok", ctaHref: "https://esterno", visible: false },
        },
      },
      "home",
    );
    assert.deepEqual(ripulito.sections?.gratis, { heading: "ok", body: "ok" });
  });

  it("il testo troppo lungo viene tagliato prima del database", () => {
    const ripulito = sanitizePageContent(
      { blocks: [], sections: { gratis: { heading: "a".repeat(5000), body: "b".repeat(5000) } } },
      "home",
    );
    assert.equal(ripulito.sections?.gratis.heading?.length, 200);
    assert.equal(ripulito.sections?.gratis.body?.length, 900);
  });

  it("un blocco nuovo non può spacciarsi per una sezione storica", () => {
    const contenuto = sanitizePageContent(
      {
        blocks: [
          { id: "hero", heading: 'finto data-od-id="hero"', body: "testo", visible: true },
        ],
      },
      "home",
    );
    const uscita = injectPageBlocks(landing, contenuto);
    // Un solo `data-od-id="hero"`: quello storico.
    assert.equal(quante(uscita, 'data-od-id="hero"'), 1);
    // E la riscrittura continua a colpire quello vero, non il blocco.
    const conRiscrittura = applySectionOverrides(uscita, sezioni({ hero: { heading: "VERO" } }));
    const chunk = pezzo(conRiscrittura, "hero");
    assert.ok(chunk.includes("VERO"));
  });
});

describe("controllo positivo", () => {
  // Una prova che non sa fallire non è una prova. Qui si dimostra che questi
  // controlli vedono davvero la differenza fra «riscrittura applicata» e
  // «riscrittura persa», invece di sperarlo.
  const nonApplica = (html: string, _contenuto: PageContent | null): string => html;

  for (const sezione of LANDING_SECTIONS) {
    it(`${sezione.id}: una riscrittura che non viene applicata si vede`, () => {
      const atteso = `SENTINELLA-${sezione.id}`;
      const contenuto = sezioni({ [sezione.id]: { heading: atteso, body: atteso } });

      const finta = nonApplica(landing, contenuto);
      assert.equal(
        finta.includes(atteso),
        false,
        "il controllo non distinguerebbe un no-op",
      );

      const vera = applySectionOverrides(landing, contenuto);
      assert.equal(vera.includes(atteso), true, "la funzione vera non applica");
    });
  }
});
