// ─────────────────────────────────────────────────────────────────────────────
// LA VOCE 90: OGNI PAGINA DICHIARATA MODIFICABILE È DAVVERO SERVITA
//
// ── PERCHÉ QUESTO FILE ESISTE ──
// L'editor delle pagine è stato consegnato due volte come «fatto» mentre due
// pagine su tre non leggevano niente: si pubblicava, il pannello confermava, il
// sito restava identico. La prova che c'era — `e2e/test-pages-editor.mjs` —
// **mocka tutta l'API** e controllava che nel pannello esistesse una linguetta
// per ciascuna pagina. Con quell'asserzione verde il difetto è sopravvissuto
// settimane: la linguetta c'è comunque.
//
// ── COME SI PROVA QUI ──
// 1. **AST, non testo.** La corrispondenza slug → consumer si verifica con il
//    compilatore TypeScript: si cerca la CallExpression giusta, con
//    l'argomento giusto, **nel file giusto** della mappa esplicita. Una
//    `grep` passerebbe su un commento, su un file morto, o sul file di
//    un'altra pagina — ed è proprio lo scambio che si vuole cogliere.
// 2. **Le funzioni vere.** `creaStorePagine` è il codice di produzione, con al
//    posto del database un esecutore iniettato che registra le query. Le
//    quattro decisioni del pannello sono importate e chiamate.
// 3. **Trasformazione vera**, una prova per ogni forma di consumer: si rende
//    `BlocchiPagina` con `react-dom/server`, e per la home si esercitano le
//    funzioni che cuciono l'HTML.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as React from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

import {
  EDITABLE_PAGES,
  LANDING_SECTIONS,
  NIENTE_DA_SALVARE,
  PAGINE_CON_TEMA,
  SEZIONI_PER_PAGINA,
  bloccoVisibile,
  cSonoContenuti,
  isEditablePage,
  paginaUsaTema,
  parsePageContent,
  safeHref,
  safeImage,
  sanitizePageContent,
  type EditablePage,
  type PageContent,
} from "../src/lib/page-content";
import { BlocchiPagina, riscrittura, testoSezione } from "../src/lib/page-content-react";
import { applySectionOverrides, injectPageBlocks } from "../src/lib/page-content-html";
import { creaStorePagine } from "../src/lib/server/page-content-core";
import {
  normalizzaRisposta,
  payloadDaPubblicare,
  siPuoPubblicare,
  temaVisibile,
} from "../src/app/admin/pages-editor-logica";

// ⚠️ `tsconfig.json` dichiara `jsx: "preserve"`: Next si occupa lui della
// trasformazione, con il runtime automatico, e per questo i componenti non
// importano React. Fuori da Next il transpilatore delle prove usa invece il
// runtime classico e cerca `React.createElement`, che non troverebbe. Lo si
// mette a disposizione qui: e' una nota della PROVA, non del prodotto, e la
// configurazione del progetto resta intatta.
(globalThis as unknown as { React: unknown }).React = React;

const leggi = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

const albero = (file: string) =>
  ts.createSourceFile(file, leggi(file), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

/** Gli argomenti stringa passati a `nome(...)`, ovunque nel file. */
const argomentiDi = (sf: ts.SourceFile, nome: string): string[] => {
  const trovati: string[] = [];
  const visita = (n: ts.Node) => {
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === nome) {
      const primo = n.arguments[0];
      if (primo && ts.isStringLiteral(primo)) trovati.push(primo.text);
      else if (primo && ts.isIdentifier(primo)) trovati.push(`<${primo.text}>`);
    }
    ts.forEachChild(n, visita);
  };
  visita(sf);
  return trovati;
};

/** Il valore dell'attributo JSX `nome`, ovunque nel file. */
const attributiJsx = (sf: ts.SourceFile, nome: string): string[] => {
  const trovati: string[] = [];
  const visita = (n: ts.Node) => {
    if (ts.isJsxAttribute(n) && ts.isIdentifier(n.name) && n.name.text === nome) {
      const v = n.initializer;
      if (v && ts.isStringLiteral(v)) trovati.push(v.text);
    }
    ts.forEachChild(n, visita);
  };
  visita(sf);
  return trovati;
};

/** `true` se il file rende davvero l'elemento JSX `tag`. */
const rendeElemento = (sf: ts.SourceFile, tag: string): boolean => {
  let trovato = false;
  const visita = (n: ts.Node) => {
    if (ts.isJsxSelfClosingElement(n) || ts.isJsxOpeningElement(n)) {
      if (ts.isIdentifier(n.tagName) && n.tagName.text === tag) trovato = true;
    }
    ts.forEachChild(n, visita);
  };
  visita(sf);
  return trovato;
};

/**
 * Il nome passato a `contenuto={...}` sul componente `tag`.
 *
 * `null` se il componente non c'e'; la stringa `"<non-identificatore>"` se
 * la prop c'e' ma non e' una variabile (per esempio `contenuto={null}`) —
 * che e' proprio uno dei modi di fingere di servire una pagina.
 */
const propContenutoDi = (sf: ts.SourceFile, tag: string): string | null => {
  let nome: string | null = null;
  const visita = (n: ts.Node) => {
    if (
      (ts.isJsxSelfClosingElement(n) || ts.isJsxOpeningElement(n)) &&
      ts.isIdentifier(n.tagName) &&
      n.tagName.text === tag
    ) {
      for (const a of n.attributes.properties) {
        if (ts.isJsxAttribute(a) && ts.isIdentifier(a.name) && a.name.text === "contenuto") {
          const init = a.initializer;
          nome =
            init && ts.isJsxExpression(init) && init.expression && ts.isIdentifier(init.expression)
              ? init.expression.text
              : "<non-identificatore>";
        }
      }
    }
    ts.forEachChild(n, visita);
  };
  visita(sf);
  return nome;
};

const nomiLegati = (b: ts.BindingName): string[] => {
  if (ts.isIdentifier(b)) return [b.text];
  const nomi: string[] = [];
  const visita = (n: ts.Node) => {
    if (ts.isBindingElement(n) && ts.isIdentifier(n.name)) nomi.push(n.name.text);
    ts.forEachChild(n, visita);
  };
  visita(b);
  return nomi;
};

/**
 * L'espressione che alimenta DAVVERO `nome` in questa dichiarazione.
 *
 * Con una destrutturazione di `Promise.all` non basta che la chiamata sia da
 * qualche parte nell'inizializzazione: in
 *
 *     const [all, categories, contenuto] = await Promise.all([a(), b(), c()]);
 *
 * l'inizializzazione contiene `c()` per tutti e tre i nomi, quindi `all` e
 * `categories` risulterebbero «legati alla lettura» esattamente come
 * `contenuto`. Si prende l'elemento allo STESSO INDICE, e basta.
 *
 * Se la forma non e' una di quelle riconosciute torna `null`, cioe' rosso: una
 * prova che non capisce come e' scritta la pagina deve fermarsi, non passare.
 */
const sorgenteDelNome = (
  d: ts.VariableDeclaration,
  nome: string,
): ts.Node | null => {
  if (!d.initializer) return null;
  if (ts.isIdentifier(d.name)) {
    return d.name.text === nome ? d.initializer : null;
  }
  if (!ts.isArrayBindingPattern(d.name)) return null;

  const indice = d.name.elements.findIndex(
    (e) => ts.isBindingElement(e) && ts.isIdentifier(e.name) && e.name.text === nome,
  );
  if (indice < 0) return null;

  let init: ts.Node = d.initializer;
  if (ts.isAwaitExpression(init)) init = init.expression;
  if (ts.isCallExpression(init) && init.arguments.length === 1) {
    const primo = init.arguments[0];
    if (ts.isArrayLiteralExpression(primo)) return primo.elements[indice] ?? null;
  }
  return null;
};

/** `true` se in `n` c'e' una chiamata `chiamata(arg)`. */
const contieneChiamata = (n: ts.Node, chiamata: string, arg: string): boolean => {
  let trovato = false;
  const visita = (x: ts.Node) => {
    if (ts.isCallExpression(x) && ts.isIdentifier(x.expression) && x.expression.text === chiamata) {
      const primo = x.arguments[0];
      const letto =
        primo && ts.isStringLiteral(primo)
          ? primo.text
          : primo && ts.isIdentifier(primo)
            ? `<${primo.text}>`
            : null;
      if (letto === arg) trovato = true;
    }
    ts.forEachChild(x, visita);
  };
  visita(n);
  return trovato;
};

/** `true` se `nome` viene proprio da `chiamata(arg)`, per indice se serve. */
const legatoAllaChiamata = (
  sf: ts.SourceFile,
  nome: string,
  chiamata: string,
  arg: string,
): boolean => {
  let ok = false;
  const visita = (n: ts.Node) => {
    if (ts.isVariableDeclaration(n)) {
      const sorgente = sorgenteDelNome(n, nome);
      if (sorgente && contieneChiamata(sorgente, chiamata, arg)) ok = true;
    }
    ts.forEachChild(n, visita);
  };
  visita(sf);
  return ok;
};

/**
 * Il secondo argomento passato a `chiamata(...)`.
 *
 * Sulla home le trasformazioni prendono `(html, contenuto)`: verificare che
 * esistano non basta: `applySectionOverrides(html, null)` esiste ed e' inerte.
 */
const secondoArgomentoDi = (sf: ts.SourceFile, chiamata: string): string | null => {
  let nome: string | null = null;
  const visita = (n: ts.Node) => {
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === chiamata) {
      const secondo = n.arguments[1];
      nome = secondo && ts.isIdentifier(secondo) ? secondo.text : "<non-identificatore>";
    }
    ts.forEachChild(n, visita);
  };
  visita(sf);
  return nome;
};

/** I moduli importati dal file. */
const importazioni = (sf: ts.SourceFile): string[] => {
  const moduli: string[] = [];
  for (const s of sf.statements) {
    if (ts.isImportDeclaration(s) && ts.isStringLiteral(s.moduleSpecifier)) {
      moduli.push(s.moduleSpecifier.text);
    }
  }
  return moduli;
};

const slugDichiarati = Object.keys(EDITABLE_PAGES) as EditablePage[];

// ═══ 1. L'INSIEME DEGLI SLUG ════════════════════════════════════════════════

const SLUG_ATTESI = [
  "home", "modelli", "prezzi", "collage", "diagrammi", "immaginia-vs-canva",
  "sottotitoli", "rimuovi-sfondo", "prova", "beta", "changelog",
] as const;

test("gli slug dichiarati sono esattamente gli undici previsti", () => {
  assert.deepEqual([...slugDichiarati].sort(), [...SLUG_ATTESI].sort());
});

test("gallery non e' piu' dichiarata: nessuna pagina la serviva", () => {
  assert.equal(Object.hasOwn(EDITABLE_PAGES, "gallery"), false);
  assert.equal(isEditablePage("gallery"), false);
});

test("ogni slug ha un percorso interno e un'etichetta", () => {
  for (const slug of slugDichiarati) {
    const voce = EDITABLE_PAGES[slug];
    assert.ok(voce.label.trim(), `${slug}: etichetta vuota`);
    assert.match(voce.path, /^\/[a-z-]*$/, `${slug}: percorso sospetto`);
  }
});

// ═══ 2. MAPPA ESPLICITA slug → CONSUMER, VERIFICATA SULL'AST ═══════════════

type Forma = "diretta" | "tool-landing" | "home";

const CONSUMER: Record<EditablePage, { file: string; forma: Forma }> = {
  home: { file: "src/app/(marketing)/localized-landing.tsx", forma: "home" },
  modelli: { file: "src/app/(marketing)/modelli/page.tsx", forma: "diretta" },
  prezzi: { file: "src/app/(marketing)/prezzi/page.tsx", forma: "diretta" },
  collage: { file: "src/app/(marketing)/collage/page.tsx", forma: "tool-landing" },
  diagrammi: { file: "src/app/(marketing)/diagrammi/page.tsx", forma: "tool-landing" },
  sottotitoli: { file: "src/app/(marketing)/sottotitoli/page.tsx", forma: "tool-landing" },
  "immaginia-vs-canva": { file: "src/app/(marketing)/immaginia-vs-canva/page.tsx", forma: "diretta" },
  "rimuovi-sfondo": { file: "src/app/(marketing)/rimuovi-sfondo/page.tsx", forma: "diretta" },
  prova: { file: "src/app/(marketing)/prova/page.tsx", forma: "diretta" },
  beta: { file: "src/app/(marketing)/beta/page.tsx", forma: "diretta" },
  changelog: { file: "src/app/(marketing)/changelog/page.tsx", forma: "diretta" },
};

test("la mappa dei consumer copre tutti e soli gli slug dichiarati", () => {
  assert.deepEqual(Object.keys(CONSUMER).sort(), [...slugDichiarati].sort());
});

test("consumer diretto: chiama il lettore col PROPRIO slug e rende i blocchi", () => {
  for (const slug of slugDichiarati) {
    const { file, forma } = CONSUMER[slug];
    if (forma !== "diretta") continue;
    const sf = albero(file);
    assert.deepEqual(
      argomentiDi(sf, "contenutoPubblicatoDiPagina"),
      [slug],
      `${file}: deve leggere il contenuto di «${slug}», e di nessun altro`,
    );
    assert.ok(rendeElemento(sf, "BlocchiPagina"), `${file}: legge il contenuto e non lo rende`);

    // E lo rende DAVVERO: la prop deve essere la variabile che viene dalla
    // lettura. Senza questo legame, `contenuto={null}` accanto a una
    // chiamata il cui risultato si butta via passerebbe la prova.
    const prop = propContenutoDi(sf, "BlocchiPagina");
    assert.ok(prop, `${file}: <BlocchiPagina> senza la prop contenuto`);
    assert.ok(
      legatoAllaChiamata(sf, prop as string, "contenutoPubblicatoDiPagina", slug),
      `${file}: <BlocchiPagina> riceve «${prop}», che non viene dalla lettura di «${slug}»`,
    );
  }
});

test("pagina-strumento: dichiara il proprio slug a ToolLanding", () => {
  for (const slug of slugDichiarati) {
    const { file, forma } = CONSUMER[slug];
    if (forma !== "tool-landing") continue;
    const sf = albero(file);
    assert.deepEqual(attributiJsx(sf, "pagina"), [slug], `${file}: pagina sbagliata o assente`);
    assert.ok(rendeElemento(sf, "ToolLanding"), `${file}: non rende ToolLanding`);
    assert.deepEqual(
      argomentiDi(sf, "contenutoPubblicatoDiPagina"),
      [],
      `${file}: la lettura la fa ToolLanding, non la pagina`,
    );
  }
});

test("ToolLanding legge e rende davvero, invece di accettare la prop e basta", () => {
  // Senza questa prova `pagina="collage"` sarebbe una decorazione, e tre slug
  // resterebbero dichiarati e non serviti: esattamente la voce 90.
  const sf = albero("src/features/marketing/tool-landing.tsx");
  assert.deepEqual(
    argomentiDi(sf, "contenutoPubblicatoDiPagina"),
    ["<pagina>"],
    "ToolLanding deve leggere il contenuto della pagina che le viene passata",
  );
  assert.ok(rendeElemento(sf, "BlocchiPagina"));
  const prop = propContenutoDi(sf, "BlocchiPagina");
  assert.ok(
    prop && legatoAllaChiamata(sf, prop, "contenutoPubblicatoDiPagina", "<pagina>"),
    `ToolLanding: <BlocchiPagina> riceve «${prop}», che non viene dalla lettura`,
  );
  assert.deepEqual(argomentiDi(sf, "testoSezione"), ["<contenuto>", "<contenuto>"]);
});

test("la home passa dal suo percorso storico, e il contenuto ci arriva", () => {
  // La home NON usa `contenutoPubblicatoDiPagina`: legge lo store e fonde il
  // contenuto con l'HTML della landing e con le traduzioni. E' materia della
  // voce 44 e non si tocca — ma va provata, o sarebbe uno slug senza verifica.
  const sf = albero(CONSUMER.home.file);
  assert.deepEqual(argomentiDi(sf, "getPublishedPageContent"), ["home"]);

  // L'HTML e' il primo argomento; il contenuto e' il secondo, ed e' quello che
  // conta: `applySectionOverrides(html, null)` esisterebbe e non farebbe
  // niente. Il nome non si scrive qui a mano — si prende da com'e' chiamata la
  // trasformazione, e poi si pretende che venga dalla lettura.
  const passato = secondoArgomentoDi(sf, "applySectionOverrides");
  assert.ok(
    passato && passato !== "<non-identificatore>",
    `applySectionOverrides riceve «${passato}» invece di una variabile`,
  );
  assert.ok(
    legatoAllaChiamata(sf, passato as string, "getPublishedPageContent", "home"),
    `applySectionOverrides riceve «${passato}», che non viene dalla lettura di «home»`,
  );
  assert.equal(
    secondoArgomentoDi(sf, "injectPageBlocks"),
    passato,
    "le due trasformazioni devono ricevere lo stesso contenuto letto",
  );
  assert.deepEqual(argomentiDi(sf, "applySectionOverrides"), ["<html>"]);
  assert.deepEqual(argomentiDi(sf, "injectPageBlocks"), ["<html>"]);
});

test("nessun file di consumer legge il contenuto di un'altra pagina", () => {
  // La prova che coglie lo scambio prezzi/beta: si guarda file per file, non
  // in giro per il progetto.
  for (const slug of slugDichiarati) {
    const sf = albero(CONSUMER[slug].file);
    for (const nome of ["contenutoPubblicatoDiPagina", "getPublishedPageContent"]) {
      for (const arg of argomentiDi(sf, nome)) {
        if (arg.startsWith("<")) continue;
        assert.equal(arg, slug, `${CONSUMER[slug].file}: legge il contenuto di «${arg}»`);
        assert.ok(isEditablePage(arg), `${arg}: slug non dichiarato`);
      }
    }
  }
});

// ═══ 3. IL CONFINE CLIENT / SERVER ═════════════════════════════════════════

test("il pannello non si trascina dietro il database nel browser", () => {
  // `admin-pages-editor.tsx` e' `use client`. Se la sua logica importasse
  // `lib/server`, drizzle-orm finirebbe nel bundle del browser per una riga di
  // regola. Il modulo puro puo' dipendere solo da altro puro.
  for (const file of [
    "src/app/admin/pages-editor-logica.ts",
    "src/app/admin/admin-pages-editor.tsx",
  ]) {
    for (const modulo of importazioni(albero(file))) {
      assert.equal(
        modulo.includes("/lib/server") || modulo.startsWith("drizzle-orm"),
        false,
        `${file}: importa ${modulo}, che appartiene al server`,
      );
    }
  }
});

test("il modulo puro non importa il server, ed e' il core a dipendere da lui", () => {
  // ⚠️ Diceva `deepEqual(puro, [])` — zero dipendenze — e con la voce 44
  // `page-content.ts` ne ha una: `home-sezioni.ts`, il registro delle sezioni
  // storiche della home. La regola che conta non era «zero import», era «niente
  // server nel modulo puro», e qui si scrive quella: ogni dipendenza deve stare
  // sotto `@/lib/` e **essere pura a sua volta**. È piu' stretta di prima, non
  // piu' larga: adesso il divieto e' transitivo, e un `lib/server` nascosto un
  // piano piu' sotto non passa.
  const puro = importazioni(albero("src/lib/page-content.ts"));
  for (const modulo of puro) {
    assert.ok(
      modulo.startsWith("@/lib/") && !modulo.startsWith("@/lib/server"),
      `page-content.ts importa ${modulo}, che non e' un modulo puro`,
    );
    const nonno = importazioni(albero(`src/${modulo.slice("@/".length)}.ts`));
    for (const suo of nonno) {
      assert.equal(
        suo.includes("/lib/server") || suo.startsWith("drizzle-orm"),
        false,
        `${modulo} importa ${suo}: la purezza di page-content.ts non e' transitiva`,
      );
    }
  }
  const core = importazioni(albero("src/lib/server/page-content-core.ts"));
  assert.ok(core.includes("@/lib/page-content"), "il core deve dipendere dal puro");
});

// ═══ 4. TRASFORMAZIONE, UNA PROVA PER OGNI FORMA ═══════════════════════════

const contenutoDiProva = (): PageContent =>
  sanitizePageContent(
    {
      blocks: [
        { id: "b1", heading: "Titolo pubblicato", body: "Testo pubblicato", ctaLabel: "Vai", ctaHref: "/sign-up", visible: true },
      ],
      sections: { hero: { heading: "Apertura riscritta", body: "Sommario riscritto" } },
    },
    "modelli",
  );

const rendi = (contenuto: PageContent | null) =>
  renderToStaticMarkup(createElement(BlocchiPagina, { contenuto }));

test("FORMA diretta/tool-landing: i blocchi diventano markup vero", () => {
  const html = rendi(contenutoDiProva());
  assert.match(html, /<section class="sec container page-blocks"/);
  assert.match(html, /<h2 class="page-block__title">Titolo pubblicato<\/h2>/);
  assert.match(html, /<p class="page-block__body">Testo pubblicato<\/p>/);
  assert.match(html, /<a class="btn btn-magia page-block__cta" href="\/sign-up">Vai<\/a>/);
});

test("FORMA diretta/tool-landing: senza contenuto non si rende niente", () => {
  assert.equal(rendi(null), "");
  assert.equal(rendi(sanitizePageContent({ blocks: [] }, "modelli")), "");
});

test("FORMA diretta/tool-landing: un blocco nascosto non arriva al pubblico", () => {
  const contenuto = sanitizePageContent(
    {
      blocks: [
        { id: "a", heading: "Visibile", body: "", visible: true },
        { id: "b", heading: "Nascosto", body: "", visible: false },
      ],
    },
    "modelli",
  );
  const html = rendi(contenuto);
  assert.ok(html.includes("Visibile"));
  assert.equal(html.includes("Nascosto"), false);
});

test("FORMA diretta/tool-landing: il markup ostile esce come TESTO", () => {
  const contenuto = sanitizePageContent(
    {
      blocks: [{
        id: "x",
        heading: '<script>alert("xss")</script>',
        body: '<img src=x onerror="alert(1)">',
        ctaLabel: "clicca",
        ctaHref: "javascript:alert(1)",
        image: 'data:image/svg+xml,<svg onload="alert(1)">',
        visible: true,
      }],
    },
    "modelli",
  );
  const html = rendi(contenuto);

  // Il criterio e' «non nasce markup», non «non compaiono certe lettere»:
  // `onerror=` DEVE potersi leggere nel testo escapato, ed e' innocuo — sono
  // caratteri dentro un nodo di testo. Pretendere la sua assenza sarebbe
  // un'asserzione piu' severa e meno vera, che il giorno che diventa rossa non
  // dice niente di utile.
  assert.equal(html.includes("<script"), false, "lo script non deve essere un tag");
  assert.equal(html.includes("<img"), false, "l'immagine non deve essere un tag");
  assert.match(html, /&lt;script&gt;/, "lo script deve comparire come testo");
  assert.match(html, /&lt;img/, "anche l'immagine deve restare testo");

  // E i campi che diventerebbero ATTRIBUTI non arrivano proprio.
  assert.equal(html.includes("javascript:"), false, "destinazione pericolosa resa");
  assert.equal(html.includes("data:image"), false, "immagine `data:` resa");
  assert.equal(html.includes("href="), false, "senza destinazione valida non c'e' pulsante");
});

test("FORMA diretta/tool-landing: le riscritture vincono, altrimenti l'originale", () => {
  const contenuto = contenutoDiProva();
  assert.equal(testoSezione(contenuto, "hero", "heading", "Originale"), "Apertura riscritta");
  assert.equal(testoSezione(null, "hero", "heading", "Originale"), "Originale");
  assert.equal(testoSezione(contenuto, "close", "heading", "Originale"), "Originale");
  assert.equal(riscrittura(contenuto, "hero", "heading"), "Apertura riscritta");
  assert.equal(riscrittura(contenuto, "close", "heading"), null);
  assert.equal(riscrittura(null, "hero", "heading"), null);
});

const LANDING_FINTA = [
  '<section class="sec" data-od-id="hero">',
  "  <h1>Titolo originale</h1>",
  "  <p>Sommario originale</p>",
  "</section>",
  "<!-- BLOCCHI-EDITOR -->",
].join("\n");

test("FORMA home: le riscritture entrano nell'HTML della landing", () => {
  const contenuto = sanitizePageContent(
    { blocks: [], sections: { hero: { heading: "Titolo nuovo", body: "Sommario nuovo" } } },
    "home",
  );
  const html = applySectionOverrides(LANDING_FINTA, contenuto);
  assert.match(html, /<h1>Titolo nuovo<\/h1>/);
  assert.match(html, /<p>Sommario nuovo<\/p>/);
  assert.equal(html.includes("Titolo originale"), false);
});

test("FORMA home: i blocchi entrano al segnaposto", () => {
  const html = injectPageBlocks(LANDING_FINTA, contenutoDiProva());
  assert.match(html, /<h2 class="page-block__title">Titolo pubblicato<\/h2>/);
  assert.equal(html.includes("<!-- BLOCCHI-EDITOR -->"), false);
});

test("FORMA home: senza contenuto l'HTML resta quello di prima", () => {
  assert.equal(applySectionOverrides(LANDING_FINTA, null), LANDING_FINTA);
  const html = injectPageBlocks(LANDING_FINTA, null);
  assert.ok(html.includes("Titolo originale"));
  assert.equal(html.includes("page-block__title"), false);
});

test("FORMA home: anche qui il markup ostile diventa testo", () => {
  const contenuto = sanitizePageContent(
    { blocks: [], sections: { hero: { heading: "<script>alert(1)</script>", body: "" } } },
    "home",
  );
  const html = applySectionOverrides(LANDING_FINTA, contenuto);
  assert.equal(html.includes("<script>"), false);
  assert.match(html, /&lt;script&gt;/);
});

// ═══ 5. «C'È QUALCOSA DA MOSTRARE» È UNA DEFINIZIONE SOLA ══════════════════

test("cSonoContenuti e BlocchiPagina sono d'accordo, caso per caso", () => {
  // Prima non lo erano: un blocco vuoto o nascosto faceva dire «si puo'
  // pubblicare», il server accettava, e la pagina non mostrava niente.
  const casi: { nome: string; input: unknown }[] = [
    { nome: "un blocco pieno", input: { blocks: [{ id: "a", heading: "Ciao", body: "", visible: true }] } },
    { nome: "un blocco vuoto", input: { blocks: [{ id: "a", heading: "", body: "", visible: true }] } },
    { nome: "un blocco nascosto", input: { blocks: [{ id: "a", heading: "Ciao", body: "", visible: false }] } },
    { nome: "solo riscritture", input: { blocks: [], sections: { hero: { heading: "Titolo", body: "" } } } },
    { nome: "niente", input: { blocks: [] } },
    {
      nome: "uno pieno e uno nascosto",
      input: {
        blocks: [
          { id: "a", heading: "Ciao", body: "", visible: true },
          { id: "b", heading: "Nascosto", body: "", visible: false },
        ],
      },
    },
  ];

  for (const { nome, input } of casi) {
    const contenuto = sanitizePageContent(input, "modelli");
    const dice = cSonoContenuti(contenuto);
    const rende = rendi(contenuto) !== "" || !!contenuto.sections;
    assert.equal(dice, rende, `${nome}: la regola dice ${dice} ma si vede ${rende}`);
  }
});

test("bloccoVisibile e' la definizione condivisa", () => {
  assert.equal(bloccoVisibile({ id: "a", heading: "Ciao", body: "", visible: true }), true);
  assert.equal(bloccoVisibile({ id: "a", heading: "", body: "", visible: true }), false);
  assert.equal(bloccoVisibile({ id: "a", heading: "  ", body: "  ", visible: true }), false);
  assert.equal(bloccoVisibile({ id: "a", heading: "Ciao", body: "", visible: false }), false);
});

// ═══ 6. LE SEZIONI SONO QUELLE DELLA PAGINA ════════════════════════════════

test("la home tiene le sue sezioni storiche, le altre solo l'apertura", () => {
  assert.deepEqual(SEZIONI_PER_PAGINA.home.map((s) => s.id), LANDING_SECTIONS.map((s) => s.id));
  for (const slug of slugDichiarati.filter((s) => s !== "home")) {
    assert.deepEqual(SEZIONI_PER_PAGINA[slug].map((s) => s.id), ["hero"], slug);
  }
});

test("il server scarta le riscritture che la pagina non sa applicare", () => {
  const inviato = {
    blocks: [],
    sections: {
      hero: { heading: "Titolo nuovo", body: "" },
      gratis: { heading: "Non esiste su prezzi", body: "" },
      close: { heading: "Nemmeno questa", body: "" },
    },
  };
  assert.deepEqual(Object.keys(sanitizePageContent(inviato, "prezzi").sections ?? {}), ["hero"]);
  assert.deepEqual(
    Object.keys(sanitizePageContent(inviato, "home").sections ?? {}).sort(),
    ["close", "gratis", "hero"],
  );
});

test("una riscrittura vuota non cancella il testo originale", () => {
  const pulito = sanitizePageContent(
    { blocks: [], sections: { hero: { heading: "   ", body: "" } } },
    "beta",
  );
  assert.equal(pulito.sections, undefined);
});

// ═══ 7. IL TEMA SOLO DOVE VIENE APPLICATO ══════════════════════════════════

test("solo la home applica il tema, oggi", () => {
  assert.deepEqual([...PAGINE_CON_TEMA], ["home"]);
  assert.equal(paginaUsaTema("home"), true);
  for (const slug of slugDichiarati.filter((s) => s !== "home")) {
    assert.equal(paginaUsaTema(slug), false, slug);
  }
});

test("un tema mandato per una landing non viene conservato", () => {
  const conTema = {
    blocks: [{ id: "b", heading: "Ciao", body: "Testo", visible: true }],
    theme: { accent: "#ff0000", background: "#000000", radius: 4, density: "ariosa" },
  };
  for (const slug of slugDichiarati.filter((s) => s !== "home")) {
    assert.equal(sanitizePageContent(conTema, slug).theme, undefined, slug);
  }
  const home = sanitizePageContent(conTema, "home");
  assert.equal(home.theme?.accent, "#ff0000");
  assert.equal(home.theme?.density, "ariosa");
});

test("il pannello emette il tema solo dove vale", () => {
  const blocks = [{ id: "b", heading: "Ciao", body: "", visible: true }];
  const theme = { accent: "#ff0000", background: "#ffffff", radius: 8, density: "normale" } as const;
  const senza = payloadDaPubblicare({ blocks, sections: {}, theme, tema: false });
  assert.equal("theme" in senza.content, false);
  const con = payloadDaPubblicare({ blocks, sections: {}, theme, tema: true });
  assert.equal((con.content as { theme?: unknown }).theme, theme);
});

test("il pannello mostra i comandi del tema solo se il server lo dice", () => {
  assert.equal(temaVisibile({ tema: true }), true);
  assert.equal(temaVisibile({ tema: false }), false);
  assert.equal(temaVisibile(null), false);
  assert.equal(temaVisibile(undefined), false);
  assert.equal(temaVisibile(normalizzaRisposta({}, "prezzi")), false);
  assert.equal(temaVisibile(normalizzaRisposta({ tema: "si" }, "home")), false);
  assert.equal(temaVisibile(normalizzaRisposta({ tema: true }, "home")), true);
});

test("cio' che il pannello emette sopravvive intatto al server", () => {
  const blocks = [{ id: "b", heading: "Ciao", body: "Testo", visible: true }];
  const theme = { accent: "#ff0000", background: "#ffffff", radius: 8, density: "normale" } as const;
  const payload = payloadDaPubblicare({ blocks, sections: {}, theme, tema: false });
  const salvato = sanitizePageContent(payload.content, "prezzi");
  assert.equal(salvato.theme, undefined);
  assert.equal(salvato.blocks[0].heading, "Ciao");
});

// ═══ 8. IL PANNELLO NON SI FIDA DELLA RISPOSTA ═════════════════════════════

test("una risposta di forma inattesa non fa crollare il pannello", () => {
  for (const strana of [null, undefined, 42, "testo", [], { ok: false }]) {
    const r = normalizzaRisposta(strana, "prezzi");
    assert.equal(r.page, "prezzi");
    assert.deepEqual(r.history, []);
    assert.deepEqual(r.sezioni, []);
    assert.deepEqual(r.pages, []);
    assert.equal(r.content, null);
    assert.equal(r.tema, false);
    assert.equal(r.path, "/");
  }
});

test("il pannello scarta le voci malformate invece di mostrarle", () => {
  const r = normalizzaRisposta(
    {
      page: "prezzi",
      path: "https://evil.example.com",
      pages: [{ key: "prezzi", label: "Prezzi", path: "/prezzi" }, null, { key: 1 }],
      sezioni: [{ id: "hero", label: "Apertura" }, { id: 5 }, null],
    },
    "prezzi",
  );
  assert.equal(r.path, "/", "un percorso esterno non e' un percorso di pagina");
  assert.equal(r.pages.length, 1);
  assert.deepEqual(r.sezioni, [{ id: "hero", label: "Apertura" }]);
});

test("«Pubblica» si accende solo su qualcosa che si vedrebbe", () => {
  const theme = { accent: "#ffffff", background: "#ffffff", radius: 8, density: "normale" } as const;
  const base = { page: "prezzi" as EditablePage, theme, tema: false };

  assert.equal(siPuoPubblicare({ ...base, blocks: [], sections: {} }), false);
  assert.equal(
    siPuoPubblicare({ ...base, blocks: [{ id: "a", heading: "", body: "", visible: true }], sections: {} }),
    false,
    "un blocco vuoto non e' qualcosa da mostrare",
  );
  assert.equal(
    siPuoPubblicare({ ...base, blocks: [{ id: "a", heading: "Ciao", body: "", visible: false }], sections: {} }),
    false,
    "un blocco nascosto nemmeno",
  );
  assert.equal(
    siPuoPubblicare({ ...base, blocks: [], sections: { hero: { heading: "Titolo", body: "" } } }),
    true,
    "una pagina di sole riscritture deve poter uscire",
  );
  assert.equal(
    siPuoPubblicare({ ...base, blocks: [], sections: { gratis: { heading: "Non esiste qui", body: "" } } }),
    false,
    "una riscrittura che il server scarta non deve accendere il pulsante",
  );
  assert.equal(
    siPuoPubblicare({ ...base, blocks: [{ id: "a", heading: "Ciao", body: "", visible: true }], sections: {} }),
    true,
  );
});

// ═══ 9. SANIFICAZIONE ══════════════════════════════════════════════════════

test("una destinazione pericolosa non sopravvive", () => {
  for (const cattiva of [
    "javascript:alert(1)", "JavaScript:alert(1)", "https://evil.example.com",
    "//evil.example.com", "data:text/html,<script>", "",
  ]) {
    assert.equal(safeHref(cattiva), undefined, cattiva);
  }
  assert.equal(safeHref("/sign-up"), "/sign-up");
});

test("un'immagine `data:` non entra, una interna o https si", () => {
  assert.equal(safeImage('data:image/svg+xml,<svg onload="x">'), undefined);
  assert.equal(safeImage("//evil.example.com/x.png"), undefined);
  assert.equal(safeImage("/hero.png"), "/hero.png");
  assert.equal(safeImage("https://cdn.example.com/x.png"), "https://cdn.example.com/x.png");
});

test("i caratteri di controllo vengono tolti dal testo", () => {
  // La regex che lo fa conteneva byte GREZZI, NUL compreso, e rendeva
  // page-content.ts binario per git. Riscritta con gli escape: qui si prova
  // che il comportamento non e' cambiato. Anche qui gli escape, o questo file
  // erediterebbe lo stesso difetto.
  const conControlli = "a\u0000b\u001Fc\u007Fd";
  assert.notEqual(conControlli, "a b c d", "controllo positivo della prova");
  const pulito = sanitizePageContent(
    { blocks: [{ id: "x", heading: conControlli, body: "", visible: true }] },
    "beta",
  );
  assert.equal(pulito.blocks[0].heading, "a b c d");
});

test("i limiti di lunghezza sono ancora quelli", () => {
  const lungo = "x".repeat(1000);
  const pulito = sanitizePageContent(
    { blocks: [{ id: lungo, heading: lungo, body: lungo, ctaLabel: lungo, visible: true }] },
    "beta",
  );
  assert.equal(pulito.blocks[0].heading.length, 120);
  assert.equal(pulito.blocks[0].body.length, 600);
  assert.equal(pulito.blocks[0].ctaLabel?.length, 40);
  assert.equal(pulito.blocks[0].id.length, 40);
});

// ═══ 10. FALLBACK ══════════════════════════════════════════════════════════

test("da un contenuto illeggibile non nasce contenuto", () => {
  for (const schifezza of [null, undefined, "", "   ", "{", "[]", "non json", 42, {}]) {
    assert.equal(parsePageContent(schifezza as unknown), null, String(schifezza));
  }
});

test("una riga senza niente da mostrare vale come «nessun contenuto»", () => {
  assert.equal(parsePageContent('{"blocks":[]}', "prezzi"), null);
  assert.equal(parsePageContent('{"blocks":[],"theme":{"accent":"#ffffff"}}', "home"), null);
});

test("una riga storica con un blocco vuoto o nascosto cade sul fallback", () => {
  // Righe cosi' esistono gia' nel database: prima `parsePageContent`
  // contava i blocchi e le restituiva come contenuto valido, quindi la
  // pagina smetteva di usare i suoi testi per non mostrare niente.
  assert.equal(
    parsePageContent('{"blocks":[{"id":"a","heading":"","body":"","visible":true}]}', "prezzi"),
    null,
    "un solo blocco vuoto non e' contenuto",
  );
  assert.equal(
    parsePageContent('{"blocks":[{"id":"a","heading":"Ciao","body":"","visible":false}]}', "prezzi"),
    null,
    "un solo blocco nascosto nemmeno",
  );
  // Ma con una riscrittura accanto la riga vale, blocco vuoto compreso.
  const misto = parsePageContent(
    '{"blocks":[{"id":"a","heading":"","body":"","visible":true}],"sections":{"hero":{"heading":"Titolo","body":""}}}',
    "prezzi",
  );
  assert.equal(misto?.sections?.hero?.heading, "Titolo");
});

// ═══ 11. LO STORE VERO, CON UN ESECUTORE INIETTATO ═════════════════════════

const pezziDi = (query: unknown) => {
  const chunks = ((query as { queryChunks?: unknown[] }).queryChunks ?? []) as unknown[];
  let testo = "";
  const parametri: unknown[] = [];
  for (const c of chunks) {
    const valore = (c as { value?: unknown } | null)?.value;
    if (Array.isArray(valore)) testo += valore.join("");
    else parametri.push(c);
  }
  return { testo, parametri };
};

const databaseFinto = ({ guasto = false } = {}) => {
  const righe: { id: string; page: string; content: string }[] = [];
  let invalidazioni = 0;
  const store = creaStorePagine({
    esegui: async (query) => {
      if (guasto) throw new Error("database irraggiungibile");
      const { testo, parametri } = pezziDi(query);
      if (testo.includes("INSERT INTO")) {
        righe.push({ id: String(parametri[0]), page: String(parametri[1]), content: String(parametri[2]) });
        return { rows: [] };
      }
      const page = String(parametri[0]);
      const sue = righe.filter((r) => r.page === page).reverse();
      return { rows: sue.slice(0, 1).map((r) => ({ content: r.content })) };
    },
    invalida: () => {
      invalidazioni += 1;
    },
  });
  return { store, righe, invalidazioni: () => invalidazioni };
};

test("pubblica -> rileggi: il contenuto torna indietro, per ogni slug", async () => {
  const { store } = databaseFinto();
  for (const slug of slugDichiarati) {
    const esito = await store.salva({
      page: slug,
      authorId: "marco",
      content: {
        blocks: [{ id: "b1", heading: `Titolo di ${slug}`, body: "Testo", ctaLabel: "Vai", ctaHref: "/sign-up", visible: true }],
        sections: { hero: { heading: `Apertura di ${slug}`, body: "" } },
      },
    });
    assert.equal(esito.ok, true, `${slug}: salvataggio rifiutato`);
    const letto = await store.leggiPubblicato(slug);
    assert.equal(letto?.blocks[0]?.heading, `Titolo di ${slug}`, `${slug}: blocco perso`);
    assert.equal(letto?.blocks[0]?.ctaHref, "/sign-up", `${slug}: destinazione persa`);
    assert.equal(letto?.sections?.hero?.heading, `Apertura di ${slug}`, `${slug}: apertura persa`);
  }
});

test("lo store inserisce e non sovrascrive: vince la piu' recente", async () => {
  const { store, righe } = databaseFinto();
  await store.salva({ page: "beta", authorId: null, content: { blocks: [{ id: "a", heading: "Prima", body: "", visible: true }] } });
  await store.salva({ page: "beta", authorId: null, content: { blocks: [{ id: "a", heading: "Seconda", body: "", visible: true }] } });
  assert.equal(righe.filter((r) => r.page === "beta").length, 2);
  assert.equal((await store.leggiPubblicato("beta"))?.blocks[0]?.heading, "Seconda");
});

test("lo store non fa uscire il contenuto di un'altra pagina", async () => {
  const { store } = databaseFinto();
  await store.salva({ page: "beta", authorId: null, content: { blocks: [{ id: "a", heading: "Solo beta", body: "", visible: true }] } });
  assert.equal(await store.leggiPubblicato("prezzi"), null);
});

test("lo store ripulisce conoscendo la pagina, in scrittura e in lettura", async () => {
  const { store, righe } = databaseFinto();
  await store.salva({
    page: "prezzi",
    authorId: null,
    content: {
      blocks: [{ id: "a", heading: "Ciao", body: "", ctaHref: "javascript:alert(1)", visible: true }],
      sections: { hero: { heading: "Buona", body: "" }, gratis: { heading: "Da scartare", body: "" } },
      theme: { accent: "#ff0000", background: "#ffffff", radius: 4, density: "ariosa" },
    },
  });
  const salvato = righe[0].content;
  assert.equal(salvato.includes("javascript:"), false, "destinazione pericolosa salvata");
  assert.equal(salvato.includes("Da scartare"), false, "sezione inesistente salvata");
  assert.equal(salvato.includes("theme"), false, "tema salvato dove non si applica");

  const letto = await store.leggiPubblicato("prezzi");
  assert.equal(letto?.blocks[0]?.ctaHref, undefined);
  assert.deepEqual(Object.keys(letto?.sections ?? {}), ["hero"]);
});

test("si pubblica con le sole riscritture, e il vuoto viene rifiutato", async () => {
  const { store, righe, invalidazioni } = databaseFinto();
  const soleSezioni = await store.salva({
    page: "prezzi",
    authorId: null,
    content: { blocks: [], sections: { hero: { heading: "L'editor e' gratis", body: "" } } },
  });
  assert.equal(soleSezioni.ok, true);

  const vuoto = await store.salva({ page: "prezzi", authorId: null, content: { blocks: [], sections: {} } });
  assert.equal(vuoto.ok, false);
  assert.equal(vuoto.error, NIENTE_DA_SALVARE);
  assert.equal(righe.length, 1, "il rifiuto non deve scrivere");
  assert.equal(invalidazioni(), 1, "e non deve invalidare");
});

test("un blocco vuoto non basta a pubblicare: il server la pensa come il pannello", async () => {
  const { store, righe } = databaseFinto();
  const esito = await store.salva({
    page: "prezzi",
    authorId: null,
    content: { blocks: [{ id: "a", heading: "", body: "", visible: true }] },
  });
  assert.equal(esito.ok, false);
  assert.equal(righe.length, 0);
});

test("pubblicare invalida la cache: senza, il sito resterebbe indietro", async () => {
  const { store, invalidazioni } = databaseFinto();
  assert.equal(invalidazioni(), 0);
  await store.salva({ page: "modelli", authorId: null, content: { blocks: [{ id: "a", heading: "Ciao", body: "", visible: true }] } });
  assert.equal(invalidazioni(), 1);
});

test("col database guasto non esce contenuto e non esplode niente", async () => {
  const { store } = databaseFinto({ guasto: true });
  assert.equal(await store.leggiPubblicato("modelli"), null);
  assert.deepEqual(await store.cronologia("modelli"), []);
  const esito = await store.salva({
    page: "modelli",
    authorId: null,
    content: { blocks: [{ id: "a", heading: "Ciao", body: "", visible: true }] },
  });
  assert.equal(esito.ok, false);
});

test("col database guasto non esce nemmeno il contenuto ostile", async () => {
  const { store } = databaseFinto({ guasto: true });
  await store.salva({
    page: "modelli",
    authorId: null,
    content: { blocks: [{ id: "a", heading: "<script>", body: "", ctaHref: "javascript:alert(1)", visible: true }] },
  });
  const letto = await store.leggiPubblicato("modelli");
  assert.equal(letto, null);
  assert.equal(rendi(letto), "", "e la pagina non rende niente");
});

// ═══ 11-ter. UNA BOZZA NON DIVENTA PUBBLICA DA SOLA (voce 44) ══════════════
//
// Il difetto che queste prove chiudono, trovato in revisione: nella finestra
// fra il rilascio del codice e l'esecuzione della migrazione la colonna `stato`
// non esiste, e il salvataggio **ritentava l'INSERT senza quella colonna** —
// anche per una bozza. Quella riga nasceva priva di stato, e la migrazione le
// assegnava `DEFAULT 'pubblicata'`: una bozza che nessuno aveva pubblicato
// compariva sulla pagina più vista del sito.
//
// «Meglio salvare come pubblicata che perdere venti righe scritte» non è un
// compromesso accettabile, perché le due cose non sono paragonabili: il testo
// perso lo sa chi l'ha scritto e lo riscrive, una bozza pubblicata per sbaglio
// la vedono tutti e non lo sa nessuno. Chi salva una bozza sta dicendo
// «questo NON deve vedersi»: è l'unica cosa che il salvataggio non può tradire.

/**
 * Un database **prima della migrazione**: la colonna `stato` non c'è, quindi
 * qualunque query che la nomini fallisce come farebbe Postgres.
 */
const databasePreMigrazione = () => {
  const righe: { id: string; page: string; content: string; stato?: string }[] = [];
  const query: string[] = [];
  let invalidazioni = 0;
  const store = creaStorePagine({
    esegui: async (q) => {
      const { testo, parametri } = pezziDi(q);
      query.push(testo);
      if (testo.includes('"stato"')) {
        const errore = new Error('column "stato" does not exist');
        (errore as { code?: string }).code = "42703";
        throw errore;
      }
      if (testo.includes("INSERT INTO")) {
        righe.push({ id: String(parametri[0]), page: String(parametri[1]), content: String(parametri[2]) });
        return { rows: [] };
      }
      const page = String(parametri[0]);
      const sue = righe.filter((r) => r.page === page).reverse();
      return { rows: sue.slice(0, 1).map((r) => ({ content: r.content })) };
    },
    invalida: () => {
      invalidazioni += 1;
    },
  });
  return { store, righe, query, invalidazioni: () => invalidazioni };
};

const CONTENUTO = {
  blocks: [{ id: "a", heading: "Titolo segreto", body: "Non ancora pubblico", visible: true }],
};

test("una bozza su schema pre-migrazione NON viene scritta come pubblicata", async () => {
  const { store, righe, invalidazioni } = databasePreMigrazione();
  const esito = await store.salva({
    page: "home",
    authorId: "marco",
    content: CONTENUTO,
    stato: "bozza",
  });
  // Nessuna riga: meglio niente che una riga che la migrazione promuove.
  assert.equal(righe.length, 0, "la bozza e' finita nel database senza stato");
  assert.equal(esito.ok, false, "il salvataggio deve fallire, non riuscire a meta'");
  assert.ok(esito.error, "e deve dire perche', cosi' il pannello lo racconta");
  assert.equal(invalidazioni(), 0, "una bozza non invalida mai la cache pubblica");
});

test("il secondo INSERT senza stato non parte nemmeno, per una bozza", async () => {
  const { store, query } = databasePreMigrazione();
  await store.salva({ page: "home", authorId: null, content: CONTENUTO, stato: "bozza" });
  const inserimenti = query.filter((q) => q.includes("INSERT INTO"));
  assert.equal(inserimenti.length, 1, "ha ritentato l'INSERT senza la colonna stato");
  assert.ok(inserimenti[0].includes('"stato"'), "il solo tentativo deve essere quello con lo stato");
});

test("una PUBBLICAZIONE esplicita invece resta compatibile col vecchio schema", async () => {
  const { store, righe, invalidazioni } = databasePreMigrazione();
  const esito = await store.salva({ page: "home", authorId: null, content: CONTENUTO });
  assert.equal(esito.ok, true, "pubblicare non deve rompersi durante la finestra");
  assert.equal(righe.length, 1);
  assert.equal(invalidazioni(), 1, "e il sito deve aggiornarsi");
});

test("nemmeno il ripristino puo' aggirare la regola", async () => {
  // Il ripristino PUBBLICA una copia, quindi il ripiego gli spetta — ma deve
  // restare una pubblicazione dichiarata, non una porta di servizio per far
  // entrare una riga senza stato con l'intenzione di una bozza.
  const { store, righe } = databasePreMigrazione();
  await store.salva({ page: "home", authorId: null, content: CONTENUTO });
  const esito = await store.ripristina({ page: "home", versionId: righe[0].id, authorId: null });
  assert.equal(esito.ok, true);
  assert.equal(righe.length, 2, "il ripristino aggiunge una riga, non ne riscrive una");
});

test("un guasto passeggero non fa uscire una bozza dalla porta di servizio", async () => {
  // ⚠️ La colonna C'E', ed esiste una bozza piu' recente della pubblicata. Se
  // la lettura filtrata fallisce per un motivo qualunque — un timeout — il
  // ripiego «leggi l'ultima riga» consegnerebbe al pubblico proprio la bozza.
  // Il ripiego vale per la finestra della migrazione, cioe' per la colonna che
  // non c'e': qualunque altro guasto deve dare i testi predefiniti, che sono
  // sempre sicuri.
  let primaLettura = true;
  const store = creaStorePagine({
    esegui: async (q) => {
      const { testo } = pezziDi(q);
      if (testo.includes('"stato" = ') && primaLettura) {
        primaLettura = false;
        throw new Error("connessione interrotta");
      }
      // L'ultima riga della pagina e' una BOZZA.
      return {
        rows: [
          {
            content: JSON.stringify({
              blocks: [{ id: "a", heading: "BOZZA RISERVATA", body: "", visible: true }],
            }),
          },
        ],
      };
    },
    invalida: () => {},
  });
  const letto = await store.leggiPubblicato("home");
  assert.equal(
    letto?.blocks[0]?.heading,
    undefined,
    "una bozza e' uscita al pubblico passando dal ripiego",
  );
  assert.equal(letto, null, "in dubbio si mostrano i testi predefiniti");
});

/**
 * Un database in cui **l'INSERT con lo stato fallisce**, con l'errore che si
 * vuole. Serve a separare due cose che il primo tentativo di correzione aveva
 * confuso: «la colonna non esiste» e «il database non ha risposto».
 */
const databaseCheRifiutaLInsert = (errore: Error) => {
  const inserimenti: string[] = [];
  let invalidazioni = 0;
  const store = creaStorePagine({
    esegui: async (q) => {
      const { testo } = pezziDi(q);
      if (testo.includes("INSERT INTO")) {
        inserimenti.push(testo);
        // Solo quello CON lo stato fallisce: il legacy, se venisse tentato,
        // riuscirebbe — così la prova vede se è stato tentato davvero.
        if (testo.includes('"stato"')) throw errore;
        return { rows: [] };
      }
      return { rows: [] };
    },
    invalida: () => {
      invalidazioni += 1;
    },
  });
  return { store, inserimenti, invalidazioni: () => invalidazioni };
};

const erroreDiRete = () => {
  // Nessun `code`: è come si presenta un timeout o una connessione caduta.
  const e = new Error("Connection terminated unexpectedly");
  return e;
};

const CONTENUTO_2 = {
  blocks: [{ id: "a", heading: "Qualcosa", body: "da salvare", visible: true }],
};

test("bozza + guasto di rete: nessun ripiego, e NON si racconta la migrazione", async () => {
  const { store, inserimenti, invalidazioni } = databaseCheRifiutaLInsert(erroreDiRete());
  const esito = await store.salva({
    page: "home",
    authorId: null,
    content: CONTENUTO_2,
    stato: "bozza",
  });
  assert.equal(inserimenti.length, 1, "ha ritentato l'INSERT legacy su un guasto di rete");
  assert.equal(invalidazioni(), 0);
  assert.equal(esito.ok, false);
  // ⚠️ Il punto della prova: un guasto passeggero NON deve essere raccontato
  // come «database non migrato». Chi legge quel messaggio va a premere il
  // pulsante della migrazione — che è già stata fatta — e resta convinto di
  // avere un problema di schema mentre ha un problema di rete.
  const messaggio = String(esito.error ?? "").toLowerCase();
  assert.equal(messaggio.includes("migrazione"), false, `diagnosi falsa: ${esito.error}`);
  assert.equal(messaggio.includes("bozze non sono ancora attive"), false);
  assert.equal(messaggio.includes("non ancora migrata"), false);
  assert.ok(messaggio.length > 0, "e comunque deve dire qualcosa");
});

test("pubblicazione + guasto di rete: nessun secondo INSERT, niente doppioni", async () => {
  // ⚠️ Un timeout non dice che la scrittura NON è avvenuta: dice che la
  // risposta non è arrivata. Ritentare un INSERT — che aggiunge sempre una
  // riga nuova, non aggiorna — può lasciare due versioni identiche nella
  // storia, e la seconda senza stato.
  const { store, inserimenti, invalidazioni } = databaseCheRifiutaLInsert(erroreDiRete());
  const esito = await store.salva({ page: "home", authorId: null, content: CONTENUTO_2 });
  assert.equal(inserimenti.length, 1, "ha ritentato l'INSERT legacy su un guasto di rete");
  assert.equal(invalidazioni(), 0, "non si dichiara pubblicato ciò che non è stato scritto");
  assert.equal(esito.ok, false);
  assert.ok(esito.error, "e il fallimento deve essere esplicito");
});

test("il ripiego legacy vale SOLO per la colonna assente, e solo pubblicando", async () => {
  const colonnaAssente = () => {
    const e = new Error('column "stato" of relation "page_content" does not exist');
    (e as { code?: string }).code = "42703";
    return e;
  };
  // Pubblicazione + 42703: il ripiego è ammesso, ed è la compatibilità.
  const pubblica = databaseCheRifiutaLInsert(colonnaAssente());
  const esitoPubblica = await pubblica.store.salva({
    page: "home",
    authorId: null,
    content: CONTENUTO_2,
  });
  assert.equal(esitoPubblica.ok, true);
  assert.equal(pubblica.inserimenti.length, 2, "il ripiego legacy deve restare per la pubblicazione");
  assert.equal(pubblica.invalidazioni(), 1);

  // Bozza + 42703: niente ripiego, e QUI il messaggio della migrazione è quello giusto.
  const bozza = databaseCheRifiutaLInsert(colonnaAssente());
  const esitoBozza = await bozza.store.salva({
    page: "home",
    authorId: null,
    content: CONTENUTO_2,
    stato: "bozza",
  });
  assert.equal(esitoBozza.ok, false);
  assert.equal(bozza.inserimenti.length, 1);
  assert.equal(bozza.invalidazioni(), 0);
  assert.ok(
    String(esitoBozza.error).includes("migrazione"),
    "con la colonna davvero assente il messaggio specifico serve",
  );
});

test("all'utente non arriva mai il messaggio grezzo del database", async () => {
  // Un messaggio del driver può contenere nomi di tabelle, di colonne, di host
  // e frammenti della query: non è roba da mostrare in un pannello.
  const parlante = new Error(
    'relation "page_content" violates constraint on host db-prod-42.internal:5432',
  );
  for (const stato of ["bozza", "pubblicata"] as const) {
    const { store } = databaseCheRifiutaLInsert(parlante);
    const esito = await store.salva({
      page: "home",
      authorId: null,
      content: CONTENUTO_2,
      stato,
    });
    const messaggio = String(esito.error ?? "");
    for (const spia of ["db-prod-42", "5432", "violates", "relation"]) {
      assert.equal(
        messaggio.includes(spia),
        false,
        `${stato}: il messaggio grezzo del database e' uscito («${spia}»)`,
      );
    }
  }
});

test("la storia non spaccia una bozza per pubblicata quando il database tossisce", async () => {
  // Stesso ripiego, stesso criterio: se la colonna C'E' e la lettura fallisce
  // per un guasto passeggero, la seconda query scrive `'pubblicata'` su ogni
  // riga — e il pannello legge `bozzaViva` da qui. Direbbe «nessuna bozza» con
  // una bozza aperta, e chi pubblica crederebbe di pubblicare quella.
  // ⚠️ Si distingue per ORDINE, non per testo: le due varianti della query si
  // differenziano in un frammento `sql` annidato, che non compare nel testo
  // ricostruito da `pezziDi`. Un finto che cercasse «COALESCE» non
  // intercetterebbe niente e la prova passerebbe per il motivo sbagliato —
  // verificato mentre la si scriveva.
  let chiamate = 0;
  const store = creaStorePagine({
    esegui: async () => {
      chiamate += 1;
      if (chiamate === 1) throw new Error("connessione interrotta");
      return {
        rows: [
          {
            id: "v1",
            page: "home",
            content: JSON.stringify({
              blocks: [{ id: "a", heading: "In lavorazione", body: "", visible: true }],
            }),
            authorId: null,
            createdAt: "2026-08-17T10:00:00Z",
            stato: "pubblicata",
          },
        ],
      };
    },
    invalida: () => {},
  });
  assert.deepEqual(
    await store.cronologia("home"),
    [],
    "meglio nessuna storia che una storia che dichiara stati inventati",
  );
});

// ═══ 11-bis. IL METRO SI TARA PRIMA DI USARLO ══════════════════════════════
//
// `legatoAllaChiamata` e `secondoArgomentoDi` decidono se una pagina e'
// davvero collegata. Se sbagliassero in senso permissivo, ogni prova che li usa
// sarebbe verde per il motivo sbagliato — che e' esattamente il difetto della
// voce 90 trasferito nelle prove. Qui si tarano su sorgenti scritti apposta.

const alberoDaTesto = (testo: string) =>
  ts.createSourceFile("finto.tsx", testo, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

test("METRO: dentro Promise.all il legame e' per INDICE, non per vicinanza", () => {
  // La forma di /modelli.
  const sf = alberoDaTesto(`
    const [all, categories, contenuto] = await Promise.all([
      getAllTemplates(),
      getNonEmptyCategories(),
      contenutoPubblicatoDiPagina("modelli"),
    ]);
  `);

  assert.equal(
    legatoAllaChiamata(sf, "contenuto", "contenutoPubblicatoDiPagina", "modelli"),
    true,
    "`contenuto` e' all'indice 2, come la lettura: deve passare",
  );
  // Il buco che questa taratura chiude: l'inizializzazione contiene la lettura
  // anche per gli altri due nomi, e prima passavano tutti.
  assert.equal(
    legatoAllaChiamata(sf, "all", "contenutoPubblicatoDiPagina", "modelli"),
    false,
    "`all` e' all'indice 0: NON viene dalla lettura",
  );
  assert.equal(
    legatoAllaChiamata(sf, "categories", "contenutoPubblicatoDiPagina", "modelli"),
    false,
    "`categories` e' all'indice 1: NON viene dalla lettura",
  );
});

test("METRO: l'indice giusto e' quello, non un altro", () => {
  const sf = alberoDaTesto(`
    const [contenuto, altro] = await Promise.all([
      getAllTemplates(),
      contenutoPubblicatoDiPagina("modelli"),
    ]);
  `);
  assert.equal(
    legatoAllaChiamata(sf, "contenuto", "contenutoPubblicatoDiPagina", "modelli"),
    false,
    "qui `contenuto` e' all'indice 0 e la lettura all'1: non deve passare",
  );
  assert.equal(
    legatoAllaChiamata(sf, "altro", "contenutoPubblicatoDiPagina", "modelli"),
    true,
  );
});

test("METRO: la dichiarazione semplice, e lo slug deve corrispondere", () => {
  const sf = alberoDaTesto(`const contenuto = await contenutoPubblicatoDiPagina("beta");`);
  assert.equal(legatoAllaChiamata(sf, "contenuto", "contenutoPubblicatoDiPagina", "beta"), true);
  assert.equal(
    legatoAllaChiamata(sf, "contenuto", "contenutoPubblicatoDiPagina", "prezzi"),
    false,
    "lo slug sbagliato non deve passare",
  );
  assert.equal(legatoAllaChiamata(sf, "altroNome", "contenutoPubblicatoDiPagina", "beta"), false);
});

test("METRO: una forma che non capisco e' rossa, non verde", () => {
  // Se un giorno la pagina si scrivesse in un modo che questi strumenti non
  // riconoscono, la prova deve fermarsi e farsi guardare da una persona.
  const sf = alberoDaTesto(`
    const [contenuto] = leggiTutto(contenutoPubblicatoDiPagina("modelli"));
  `);
  assert.equal(
    legatoAllaChiamata(sf, "contenuto", "contenutoPubblicatoDiPagina", "modelli"),
    false,
  );
});

test("METRO: il secondo argomento delle trasformazioni si legge davvero", () => {
  const buono = alberoDaTesto(`
    const [session, templates, published] = await Promise.all([
      auth(),
      getLandingTemplates(),
      getPublishedPageContent("home"),
    ]);
    html = applySectionOverrides(html, published);
  `);
  assert.equal(secondoArgomentoDi(buono, "applySectionOverrides"), "published");
  assert.equal(
    legatoAllaChiamata(buono, "published", "getPublishedPageContent", "home"),
    true,
  );

  // Controprova 1: secondo argomento `null` — la trasformazione c'e' e non fa
  // niente. Prima sarebbe passata.
  const conNull = alberoDaTesto(`
    const published = await getPublishedPageContent("home");
    html = applySectionOverrides(html, null);
  `);
  assert.equal(
    secondoArgomentoDi(conNull, "applySectionOverrides"),
    "<non-identificatore>",
    "`null` non e' il contenuto letto",
  );

  // Controprova 2: una variabile, ma quella sbagliata.
  const conAltra = alberoDaTesto(`
    const published = await getPublishedPageContent("home");
    const altro = null;
    html = applySectionOverrides(html, altro);
  `);
  assert.equal(secondoArgomentoDi(conAltra, "applySectionOverrides"), "altro");
  assert.equal(
    legatoAllaChiamata(conAltra, "altro", "getPublishedPageContent", "home"),
    false,
    "«altro» non viene dalla lettura: la prova sulla home deve cadere",
  );
});

test("METRO: la prop di BlocchiPagina si legge, e `null` si distingue", () => {
  const buono = alberoDaTesto(`export const P = () => <BlocchiPagina contenuto={contenuto} />;`);
  assert.equal(propContenutoDi(buono, "BlocchiPagina"), "contenuto");

  const nullo = alberoDaTesto(`export const P = () => <BlocchiPagina contenuto={null} />;`);
  assert.equal(propContenutoDi(nullo, "BlocchiPagina"), "<non-identificatore>");

  const assente = alberoDaTesto(`export const P = () => <div />;`);
  assert.equal(propContenutoDi(assente, "BlocchiPagina"), null);
});

// ═══ 12. LE GUARDIE DELLE ROTTE ════════════════════════════════════════════
//
// Qui si guarda il sorgente perche' senza Next non c'e' altro modo di vedere
// una guardia. Si usa comunque l'AST, cosi' un `allowSuper` nominato in un
// commento non basta a far passare la prova.

const ADMIN = albero("src/app/api/[[...route]]/admin.ts");

/** Il testo del sorgente senza i commenti, ricostruito dall'albero. */
const codiceAdmin = ADMIN.statements.map((s) => s.getText(ADMIN)).join("\n");

test("leggere e' da admin, scrivere e' da superuser", () => {
  const iGet = codiceAdmin.indexOf('.get("/pages/:page"');
  assert.ok(iGet > 0, "rotta GET delle pagine non trovata");
  const iPost = codiceAdmin.indexOf(".post(", iGet);
  assert.ok(iPost > iGet, "rotta POST delle pagine non trovata");
  const get = codiceAdmin.slice(iGet, iPost);
  const post = codiceAdmin.slice(iPost, iPost + 600);
  assert.ok(get.includes("if (!(await allow(c)))"), "la lettura non e' protetta");
  assert.equal(get.includes("allowSuper"), false, "la lettura non deve pretendere il superuser");
  assert.ok(post.includes("if (!(await allowSuper(c)))"), "la scrittura deve pretendere il superuser");
});

test("le rotte rifiutano uno slug non dichiarato", () => {
  // Una guardia **per gestore**: il numero non e' scritto a mano, si contano i
  // gestori `/pages/*`. Cosi' una rotta aggiunta domani senza la sua guardia fa
  // rosso da sola, invece di far rosso un numero da aggiornare a mano.
  //
  // ⚠️ Si contano le OCCORRENZE, non le stringhe distinte: `"/pages/:page"`
  // compare due volte perche' la stessa strada ha un GET e un POST, e sono due
  // gestori che devono avere due guardie.
  const gestori = (codiceAdmin.match(/"\/pages\/[^"]*"/g) ?? []).length;
  assert.equal(
    (codiceAdmin.match(/if \(!isEditablePage\(page\)\)/g) ?? []).length,
    gestori,
    "c'e' un gestore /pages senza il controllo dello slug",
  );
});

test("GET e POST dicono la stessa cosa su sezioni e tema", () => {
  // ⚠️ Queste due righe non stanno piu' in `admin.ts`: la voce 44 ha spostato
  // la composizione della risposta in `admin-pagine.ts`, perche' `admin.ts` ha
  // un tetto di righe in `check-quality-budgets.mjs` e le rotte nuove lo
  // sforavano. La prova segue il codice — il punto era «GET e POST dicono la
  // stessa cosa», non «lo dicono in questo file».
  const PAGINE = albero("src/lib/server/admin-pagine.ts");
  const codicePagine = PAGINE.statements.map((s) => s.getText(PAGINE)).join("\n");
  assert.ok(codicePagine.includes("sezioni: SEZIONI_PER_PAGINA[page] ?? []"));
  assert.ok(codicePagine.includes("tema: paginaUsaTema(page)"));
  assert.deepEqual(argomentiDi(PAGINE, "paginaUsaTema"), ["<page>"]);
  // La ripulitura della risposta conosce la pagina: senza, il pannello vedrebbe
  // confermate riscritture che il server ha scartato.
  assert.ok(codicePagine.includes("sanitizePageContent(contenuto, page)"));
});

test("sulle pagine il perimetro e' quello dichiarato, e non uno di piu'", () => {
  // ⚠️ Diceva «una sola rotta», ed elencava `bozza` e `versionId` fra i campi
  // vietati: era il perimetro di prima della voce 44, che main aveva lasciato
  // fuori «per voci separate». Adesso quelle voci sono arrivate, e la prova
  // torna a fare il suo mestiere — elencare cio' che c'e', per accorgersi di
  // cio' che spunta senza che nessuno l'abbia deciso.
  const rotte = [...codiceAdmin.matchAll(/"\/pages\/[^"]*"/g)].map((m) => m[0]);
  assert.deepEqual([...new Set(rotte)].sort(), [
    '"/pages/:page"',
    '"/pages/:page/lingua/:lingua"',
    '"/pages/:page/ripristina"',
  ]);
  // Scrivere resta da superuser, su OGNI rotta di scrittura **delle pagine**:
  // una sola sfuggita e' un'intera pagina pubblica che si cambia da un account
  // qualsiasi. Si guarda il pezzo che comincia a ogni `.post("/pages…`, non
  // tutti i `.post(` di `admin.ts`, che sono un'altra tredicina di rotte.
  const scritture = [
    ...codiceAdmin.matchAll(/\.post\(\s*"(\/pages\/[^"]*)"/g),
  ];
  assert.equal(scritture.length, 2, "le rotte di scrittura sulle pagine sono due");
  for (const trovata of scritture) {
    const corpo = codiceAdmin.slice(trovata.index ?? 0, (trovata.index ?? 0) + 900);
    assert.ok(
      corpo.includes("if (!(await allowSuper(c)))"),
      `${trovata[1]} non pretende il superuser`,
    );
  }
  // Il ripristino nomina una versione e basta: non accetta un contenuto, cosi'
  // non diventa una seconda via per pubblicare aggirando la ripulitura.
  const ripristina = codiceAdmin.slice(codiceAdmin.indexOf('"/pages/:page/ripristina"'));
  assert.ok(
    ripristina.slice(0, 300).includes("z.object({ versionId: z.string().min(1).max(80) })"),
  );
  assert.equal(ripristina.slice(0, 300).includes("content"), false);
});
