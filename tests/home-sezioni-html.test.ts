// ─────────────────────────────────────────────────────────────────────────────
// LA PROVA CHE CONTA: la homepage non è cambiata.
//
// Rendere modificabili le sezioni storiche voleva dire toccare il file HTML
// della home e i tre punti che ne ricostruiscono pezzi a ogni resa. Il rischio
// non era «una funzione nuova non va»: era **spostare una virgola sulla pagina
// più vista del sito senza accorgersene**, in una delle trentasette lingue che
// nessuno guarda mai tutte insieme.
//
// Perciò qui ci sono due prove diverse, e servono tutte e due:
//
//  1. **identità**: senza riscritture, la catena di resa restituisce la stessa
//     identica stringa che le è entrata. Dimostra che il pezzo nuovo, quando
//     non ha niente da fare, non fa niente;
//  2. **fotografia**: il testo visibile e le destinazioni combaciano con quelli
//     presi il 13/8 **prima** di scrivere una riga di questo lavoro. Dimostra
//     che le modifiche al file HTML e ai generatori non hanno cambiato niente.
//
// La (1) da sola non basterebbe: sarebbe verde anche se avessi riscritto mezza
// landing, perché confronta la resa con sé stessa.
// ─────────────────────────────────────────────────────────────────────────────

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import {
  LANDING_LOCALE_CODES,
  localizeLandingHtml,
  type LandingLocale,
} from "../src/lib/landing-locales";
import { applicaEditorialeCompleto } from "../src/lib/landing-editorial";
import {
  applicaSezioniHome,
  leggiRighe,
  leggiValoriCorrenti,
} from "../src/lib/home-sezioni-html";
import { SEZIONI_HOME, type SezioniHome } from "../src/lib/home-sezioni";

const RADICE = process.cwd();
const GREZZA = fs.readFileSync(
  path.join(RADICE, "src/app/(marketing)/_landing.html"),
  "utf8",
);
const FOTOGRAFIA = JSON.parse(
  fs.readFileSync(path.join(RADICE, "tests/home-baseline-13-8.json"), "utf8"),
) as { lingue: Record<string, { testo: string; href: string }> };

/** Un carattere che nell'HTML non c'è: separa i pezzi di testo fra un tag e l'altro. */
const SEPARATORE = String.fromCharCode(1);

const testoVisibile = (html: string): string =>
  html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<svg[\s\S]*?<\/svg>/g, " ")
    .replace(/<[^>]+>/g, SEPARATORE)
    .split(SEPARATORE)
    .map((pezzo) => pezzo.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join(" | ");

const collegamenti = (html: string): string =>
  [...html.matchAll(/<a\b[^>]*href="([^"]*)"/g)].map((m) => m[1]).join(" | ");

/** La catena di resa senza sessione e senza database: le sole funzioni pure. */
const rendi = (lingua: LandingLocale): string => {
  let html = GREZZA.replaceAll("4.000+ template", "10 template reali");
  html = localizeLandingHtml(html, lingua, 10);
  return applicaEditorialeCompleto(html, lingua);
};

const VUOTO: SezioniHome = {
  testi: {},
  azioni: {},
  immagini: {},
  ordine: [],
  nascoste: [],
};

const modello = (over: Partial<SezioniHome> = {}): SezioniHome => ({
  ...VUOTO,
  ...over,
});

/** Dove differiscono due elenchi di pezzi: serve a leggere un rosso in fretta. */
const primaDifferenza = (atteso: string, ottenuto: string): string => {
  const a = atteso.split(" | ");
  const b = ottenuto.split(" | ");
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    if (a[i] !== b[i]) {
      return `pezzo ${i}\n   prima: ${JSON.stringify(a[i])}\n   ora  : ${JSON.stringify(b[i])}`;
    }
  }
  return "nessuna differenza nei pezzi allineati";
};

describe("la homepage non cambia se non la si cambia", () => {
  it("senza riscritture esce la stessa identica stringa, in tutte le lingue", () => {
    for (const lingua of LANDING_LOCALE_CODES) {
      const html = rendi(lingua);
      assert.equal(
        applicaSezioniHome(html, VUOTO, lingua),
        html,
        `${lingua}: la resa è cambiata senza che nessuno l'abbia chiesto`,
      );
      assert.equal(applicaSezioniHome(html, null, lingua), html, lingua);
    }
  });

  it("anche chiedendo l'ordine che c'è già", () => {
    for (const lingua of ["it_it", "en_us", "ar_sa"] as LandingLocale[]) {
      const html = rendi(lingua);
      const conOrdine = modello({ ordine: SEZIONI_HOME.map((s) => s.id) });
      assert.equal(applicaSezioniHome(html, conOrdine, lingua), html, lingua);
    }
  });

  it("testo e destinazioni combaciano con la fotografia del 13/8", () => {
    for (const lingua of LANDING_LOCALE_CODES) {
      const html = applicaSezioniHome(rendi(lingua), VUOTO, lingua);
      const atteso = FOTOGRAFIA.lingue[lingua];
      assert.ok(atteso, `manca la fotografia di ${lingua}`);
      const ottenuto = testoVisibile(html);
      assert.equal(
        ottenuto,
        atteso.testo,
        `${lingua}: il TESTO della home è cambiato.\n   ${primaDifferenza(atteso.testo, ottenuto)}`,
      );
      assert.equal(
        collegamenti(html),
        atteso.href,
        `${lingua}: le DESTINAZIONI dei collegamenti sono cambiate`,
      );
    }
  });
});

describe("i campi esistono davvero nel markup", () => {
  // ⚠️ Questa prova esiste perché quattro file diversi devono restare
  // d'accordo: `_landing.html`, e i tre punti che ricostruiscono sezioni a
  // ogni resa (`landing-locales.ts` per la beta, `localized-landing.tsx` per i
  // modelli, `landing-editorial.ts` per vantaggi e funzioni gratuite). Togliere
  // un `data-od-slot` da uno dei tre spegne un campo del pannello **in
  // silenzio**: nessun errore, solo un campo che non fa niente.
  it("l'italiano ha tutti i quarantaquattro campi", () => {
    const presenti = Object.keys(leggiValoriCorrenti(rendi("it_it")));
    const attesi = SEZIONI_HOME.flatMap((s) =>
      s.campi.filter((c) => !c.variabileCss).map((c) => c.chiave),
    );
    assert.deepEqual([...presenti].sort(), [...attesi].sort());
  });

  it("le altre trentasei hanno gli stessi campi, meno quelli che non esistono lì", () => {
    // Misurato il 13/8, e non è un difetto introdotto qui: la riscrittura
    // editoriale sostituisce in un colpo solo tutto ciò che sta fra i vantaggi
    // e i modelli, e si porta via «Come funziona». Il pannello lo dice invece
    // di far riscrivere un testo che non arriverebbe a nessun browser.
    const ASSENTI_ALTROVE = [
      "gratis.1.link",
      "how.1.body",
      "how.1.title",
      "how.2.body",
      "how.2.title",
      "how.3.body",
      "how.3.title",
      "how.eyebrow",
      "how.foto",
      "how.lead",
      "how.title",
    ];
    const attesi = SEZIONI_HOME.flatMap((s) =>
      s.campi.filter((c) => !c.variabileCss).map((c) => c.chiave),
    )
      .filter((c) => !ASSENTI_ALTROVE.includes(c))
      .sort();

    for (const lingua of LANDING_LOCALE_CODES.filter((l) => l !== "it_it")) {
      const presenti = Object.keys(leggiValoriCorrenti(rendi(lingua))).sort();
      assert.deepEqual(presenti, attesi, lingua);
    }
  });

  it("legge il testo che c'è adesso, non uno copiato altrove", () => {
    const valori = leggiValoriCorrenti(rendi("it_it"));
    assert.equal(valori["hero.pill"].testo, "Studio creativo italiano · AI inclusa");
    assert.equal(valori["prezzi.cta"].testo, "Entra nella beta");
    assert.equal(valori["prezzi.cta"].href, "/sign-up");
    assert.deepEqual(valori["hero.title"].righe, [
      { testo: "Crea grafiche", evidenzia: false },
      { testo: "professionali.", evidenzia: false },
      { testo: "Libero e gratuito", evidenzia: true },
      { testo: "durante la beta.", evidenzia: false },
    ]);
  });
});

describe("riscrivere un campo", () => {
  it("cambia il testo della sezione, e solo quello", () => {
    const prima = rendi("it_it");
    const dopo = applicaSezioniHome(
      prima,
      modello({ testi: { it_it: { "hero.pill": "Ciao mondo" } } }),
      "it_it",
    );
    assert.ok(dopo.includes("Ciao mondo"));
    assert.ok(!dopo.includes("Studio creativo italiano"));
    // il resto della pagina non si muove
    assert.equal(
      testoVisibile(prima).split(" | ").length,
      testoVisibile(dopo).split(" | ").length,
    );
  });

  it("NON tocca le altre lingue", () => {
    // È il difetto della riscrittura del 26/7, che valeva per tutte insieme:
    // un titolo battuto in italiano compariva anche sulla home giapponese.
    const conItaliano = modello({ testi: { it_it: { "hero.pill": "Ciao mondo" } } });
    for (const lingua of ["en_us", "ja_jp", "ar_sa"] as LandingLocale[]) {
      const html = rendi(lingua);
      assert.equal(applicaSezioniHome(html, conItaliano, lingua), html, lingua);
    }
  });

  it("conserva l'icona dentro il pulsante", () => {
    // Il pulsante secondario dell'apertura contiene il triangolo del
    // «riproduci»: sostituire tutto il contenuto lo cancellerebbe, e il
    // difetto si vedrebbe solo dopo aver pubblicato.
    const dopo = applicaSezioniHome(
      rendi("it_it"),
      modello({ testi: { it_it: { "hero.cta2": "Vedi il video" } } }),
      "it_it",
    );
    const pulsante = /data-od-slot="hero\.cta2"[\s\S]*?<\/a>/.exec(dopo)![0];
    assert.ok(pulsante.includes("Vedi il video"));
    assert.ok(pulsante.includes("play-ic"), "l'icona è sparita");
    assert.ok(pulsante.includes("<svg"), "il disegno è sparito");
  });

  it("cambia dove porta un pulsante senza toccarne il testo", () => {
    const dopo = applicaSezioniHome(
      rendi("it_it"),
      modello({ azioni: { "prezzi.cta": "/prezzi" } }),
      "it_it",
    );
    const valori = leggiValoriCorrenti(dopo);
    assert.equal(valori["prezzi.cta"].href, "/prezzi");
    assert.equal(valori["prezzi.cta"].testo, "Entra nella beta");
  });

  it("il titolo di apertura si ricostruisce dalle righe", () => {
    const dopo = applicaSezioniHome(
      rendi("it_it"),
      modello({
        testi: {
          it_it: {
            "hero.title": [
              { testo: "Prima riga", evidenzia: false },
              { testo: "Seconda", evidenzia: true },
            ],
          },
        },
      }),
      "it_it",
    );
    const titolo = /data-od-slot="hero\.title"[^>]*>([\s\S]*?)<\/h1>/.exec(dopo)![1];
    assert.equal(titolo, 'Prima riga<br><span class="em">Seconda</span>');
    assert.deepEqual(leggiRighe(titolo), [
      { testo: "Prima riga", evidenzia: false },
      { testo: "Seconda", evidenzia: true },
    ]);
  });

  it("mette l'immagine scelta, e solo dentro il suo campo", () => {
    const dopo = applicaSezioniHome(
      rendi("it_it"),
      modello({ immagini: { "how.foto": "/templates/mega-sale.png" } }),
      "it_it",
    );
    assert.ok(dopo.includes('<img src="/templates/mega-sale.png"'));
  });
});

describe("niente markup dal database", () => {
  // La ripulitura è la prima porta; questa è la seconda. Se un giorno la prima
  // si aprisse per un difetto, qui il markup deve restare lettere sullo
  // schermo invece che codice eseguito nel browser di ogni visitatore.
  const VELENI = [
    '<script>alert(1)</script>',
    '<img src=x onerror=alert(1)>',
    '"><script>alert(1)</script>',
    "</h2><script>alert(1)</script><h2>",
    "<iframe src=//evil.example></iframe>",
    "javascript:alert(1)",
    "<svg/onload=alert(1)>",
  ];

  it("un testo velenoso esce come testo, non come codice", () => {
    for (const veleno of VELENI) {
      const dopo = applicaSezioniHome(
        rendi("it_it"),
        modello({ testi: { it_it: { "close.title": veleno } } }),
        "it_it",
      );
      assert.ok(
        !dopo.includes("<script>alert(1)</script>"),
        `è passato uno script: ${veleno}`,
      );
      assert.ok(!/<img src=x onerror/.test(dopo), veleno);
      assert.ok(!/<iframe/.test(dopo), veleno);
      assert.ok(!/<svg\/onload/.test(dopo), veleno);
      // e il testo si vede, scritto per esteso
      assert.ok(dopo.includes("&lt;") || !veleno.includes("<"), veleno);
    }
  });

  it("una riga velenosa del titolo esce come testo", () => {
    const dopo = applicaSezioniHome(
      rendi("it_it"),
      modello({
        testi: {
          it_it: {
            "hero.title": [{ testo: '</h1><script>alert(1)</script>', evidenzia: true }],
          },
        },
      }),
      "it_it",
    );
    assert.ok(!dopo.includes("<script>"));
    assert.ok(dopo.includes("&lt;/h1&gt;&lt;script&gt;"));
  });

  it("il numero di tag non aumenta scrivendo del markup", () => {
    // La misura che non si può aggirare: se del markup passasse, i tag
    // sarebbero di più.
    const prima = rendi("it_it");
    const dopo = applicaSezioniHome(
      prima,
      modello({ testi: { it_it: { "close.lead": "<b>a</b><i>b</i><u>c</u>" } } }),
      "it_it",
    );
    assert.equal(
      (dopo.match(/</g) ?? []).length,
      (prima.match(/</g) ?? []).length,
    );
  });
});

describe("ordine e visibilità in pagina", () => {
  const sezioniRese = (html: string) =>
    [...html.matchAll(/<section[^>]*data-od-id="([^"]+)"/g)].map((m) => m[1]);

  it("riordinare cambia l'ordine vero delle sezioni", () => {
    const dopo = applicaSezioniHome(
      rendi("it_it"),
      modello({ ordine: ["close", "hero", "benefits", "gratis", "how", "template", "prezzi"] }),
      "it_it",
    );
    assert.deepEqual(sezioniRese(dopo), [
      "close",
      "hero",
      "benefits",
      "gratis",
      "how",
      "template",
      "prezzi",
    ]);
  });

  it("riordinare non perde né duplica niente", () => {
    const prima = rendi("it_it");
    const dopo = applicaSezioniHome(
      prima,
      modello({ ordine: ["prezzi", "close", "hero"] }),
      "it_it",
    );
    assert.deepEqual(sezioniRese(dopo).sort(), sezioniRese(prima).sort());
    // stessi pezzi di testo, in ordine diverso
    assert.deepEqual(
      testoVisibile(dopo).split(" | ").sort(),
      testoVisibile(prima).split(" | ").sort(),
    );
  });

  it("nascondere toglie la sezione dalla pagina", () => {
    const dopo = applicaSezioniHome(
      rendi("it_it"),
      modello({ nascoste: ["prezzi"] }),
      "it_it",
    );
    assert.ok(!sezioniRese(dopo).includes("prezzi"));
    assert.ok(!dopo.includes("Entra nella beta"));
    assert.equal(sezioniRese(dopo).length, 6);
  });

  it("nascondere tutto NON svuota la home", () => {
    const prima = rendi("it_it");
    const dopo = applicaSezioniHome(
      prima,
      modello({ nascoste: SEZIONI_HOME.map((s) => s.id) }),
      "it_it",
    );
    assert.deepEqual(sezioniRese(dopo), sezioniRese(prima));
  });

  it("chiedere una sezione che questa lingua non ha non rompe niente", () => {
    // «Come funziona» c'è solo in italiano: un ordine che la nomina deve
    // semplicemente saltarla.
    const dopo = applicaSezioniHome(
      rendi("en_us"),
      modello({ ordine: ["how", "close", "hero"] }),
      "en_us",
    );
    const rese = sezioniRese(dopo);
    assert.ok(!rese.includes("how"));
    assert.equal(rese[0], "close");
    assert.equal(rese.length, 6);
  });
});

describe("guardie contro il markup imprevisto", () => {
  it("due sezioni con lo stesso identificativo: non si applica niente", () => {
    // Ricomporre da una mappa per id ne perderebbe una, e sparirebbe un pezzo
    // di homepage senza nessun messaggio. Meglio lasciare la pagina com'è.
    const html = rendi("it_it");
    const doppia = html.replace(
      '<section class="sec container" data-od-id="close">',
      '<section class="sec container" data-od-id="close"></section>' +
        '<section class="sec container" data-od-id="close">',
    );
    assert.equal(
      applicaSezioniHome(doppia, modello({ nascoste: ["prezzi"] }), "it_it"),
      doppia,
    );
  });

  it("senza `<main>` non si tocca niente", () => {
    const html = "<div><section data-od-id=\"hero\">ciao</section></div>";
    assert.equal(
      applicaSezioniHome(html, modello({ nascoste: ["prezzi"] }), "it_it"),
      html,
    );
  });
});
