// Prove del PROGETTO COMPLETO IN UNA CHIAMATA (31/7, richiesta di Marco).
//
// Il difetto che queste prove esistono per impedire non e' un errore: e' un
// foglio storto. Un campo sbagliato nel JSON di Fabric non fa fallire niente —
// il progetto si salva, si apre, e il testo e' fuori pagina o l'immagine e'
// stirata. Si scopre guardando, cioe' tardi e per caso.
//
// Per questo il compilatore e' puro: la geometria di una grafica si verifica
// contando, non guardando.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  FONT_AMMESSI,
  MAX_ASSET_BYTE,
  MAX_LIVELLI,
  compilaProgetto,
  decodificaAsset,
  progettoCompletoSchema,
  type ProgettoCompleto,
} from "@/features/mcp/progetto-completo";

// Un livello c'e' sempre: dal 31/7 lo schema rifiuta un progetto vuoto, perche'
// «un progetto senza contenuto non e' un progetto» — creare un foglio bianco e
// chiamarlo fatto e' esattamente il buco che questa rotta esiste per chiudere.
const base: ProgettoCompleto = {
  nome: "Post estate",
  larghezza: 1080,
  altezza: 1350,
  livelli: [{ tipo: "forma", forma: "rettangolo", x: 0, y: 0, larghezza: 10, altezza: 10 }],
};

/** Il canvas compilato, gia' riaperto: si guarda il documento, non la stringa. */
const canvasDi = (
  spec: ProgettoCompleto,
  asset: { id: string; url: string; larghezza?: number; altezza?: number }[] = [],
) => {
  const esito = compilaProgetto(spec, asset, "pagina-1");
  const busta = JSON.parse(esito.json);
  return { busta, canvas: JSON.parse(busta.pages[0].json), esito };
};

describe("le immagini caricate", () => {
  it("usa la misura intrinseca e scala il bitmap fino al riquadro richiesto", () => {
    const { canvas } = canvasDi(
      {
        ...base,
        livelli: [
          {
            tipo: "immagine",
            asset: "gelato",
            x: 90,
            y: 90,
            larghezza: 900,
            altezza: 900,
          },
        ],
      },
      [{ id: "gelato", url: "https://example.test/gelato.png", larghezza: 1254, altezza: 1254 }],
    );
    const immagine = canvas.objects[1];
    assert.equal(immagine.width, 1254);
    assert.equal(immagine.height, 1254);
    assert.equal(immagine.scaleX, 900 / 1254);
    assert.equal(immagine.scaleY, 900 / 1254);
    assert.equal(immagine.width * immagine.scaleX, 900);
    assert.equal(immagine.height * immagine.scaleY, 900);
  });
});

describe("la busta del progetto e' quella che l'editor sa rileggere", () => {
  it("e' multipagina `v: 2`, con una pagina sola e la sua pagina attiva", () => {
    const { busta } = canvasDi(base);
    assert.equal(busta.v, 2);
    assert.equal(busta.pages.length, 1);
    assert.equal(busta.activePageId, "pagina-1");
    assert.equal(busta.pages[0].id, "pagina-1");
    // Nome vuoto = automatico e localizzato al render: una stringa tradotta
    // cotta nel JSON tornerebbe in italiano anche a chi usa l'inglese.
    assert.equal(busta.pages[0].name, "");
  });

  it("il foglio `clip` c'e', ed e' della misura chiesta", () => {
    // Senza, l'editor apre su una tela infinita e `ensureWorkspace` ricrea un
    // foglio di misura predefinita: il progetto nasce della grandezza sbagliata.
    const { canvas } = canvasDi({ ...base, larghezza: 1600, altezza: 500 });
    const clip = canvas.objects.find((o: any) => o.name === "clip");
    assert.ok(clip, "manca il rettangolo `clip`");
    assert.equal(clip.width, 1600);
    assert.equal(clip.height, 500);
    assert.equal(clip.selectable, false);
  });

  it("il foglio e' il PRIMO oggetto: tutto il resto gli sta sopra", () => {
    const { canvas } = canvasDi({
      ...base,
      livelli: [{ tipo: "forma", forma: "rettangolo", x: 0, y: 0, larghezza: 10, altezza: 10 }],
    });
    assert.equal(canvas.objects[0].name, "clip");
  });
});

describe("i testi", () => {
  const conTesto = (extra: Record<string, unknown> = {}) =>
    canvasDi({
      ...base,
      livelli: [
        {
          tipo: "testo",
          testo: "Saldi di fine estate",
          x: 80,
          y: 120,
          larghezza: 900,
          dimensione: 64,
          ...extra,
        } as never,
      ],
    }).canvas.objects[1];

  it("«styles: {}» c'e' SEMPRE: senza, Fabric esplode al caricamento", () => {
    // E' un difetto gia' pagato una volta, scritto in CLAUDE.md. Un progetto
    // che non si apre e' peggio di un progetto brutto.
    assert.deepEqual(conTesto().styles, {});
  });

  it("posizione e misura sono quelle chieste, non ricalcolate", () => {
    const t = conTesto();
    assert.equal(t.left, 80);
    assert.equal(t.top, 120);
    assert.equal(t.width, 900);
    assert.equal(t.fontSize, 64);
  });

  it("l'etichetta finisce in `label`, non in `name`", () => {
    // `name` e' riservato da Fabric (clip/guide/group): scrivendoci il nome
    // dell'utente, il pannello Livelli e certi strumenti si confondono.
    const t = conTesto({ etichetta: "Titolo" });
    assert.equal(t.label, "Titolo");
    assert.notEqual(t.name, "Titolo");
  });

  it("i valori di riposo esistono: un testo minimo e' comunque leggibile", () => {
    const t = conTesto();
    assert.equal(t.fontFamily, "Inter");
    assert.equal(t.fill, "#1a1533");
    assert.equal(t.textAlign, "left");
    assert.equal(t.opacity, 1);
  });
});

describe("le forme", () => {
  const forma = (f: string, extra: Record<string, unknown> = {}) =>
    canvasDi({
      ...base,
      livelli: [
        { tipo: "forma", forma: f, x: 10, y: 20, larghezza: 200, altezza: 100, ...extra } as never,
      ],
    }).canvas.objects[1];

  it("ogni forma diventa il tipo Fabric giusto", () => {
    assert.equal(forma("rettangolo").type, "rect");
    assert.equal(forma("ellisse").type, "ellipse");
    assert.equal(forma("triangolo").type, "triangle");
    assert.equal(forma("linea").type, "line");
    assert.equal(forma("stella").type, "polygon");
  });

  it("l'ellisse porta i raggi, o Fabric la disegna di misura sbagliata", () => {
    const e = forma("ellisse");
    assert.equal(e.rx, 100);
    assert.equal(e.ry, 50);
  });

  it("la stella ha dieci punti dentro il riquadro chiesto", () => {
    const s = forma("stella");
    assert.equal(s.points.length, 10);
    for (const p of s.points) {
      assert.ok(p.x >= 0 && p.x <= 200, `x fuori dal riquadro: ${p.x}`);
      assert.ok(p.y >= 0 && p.y <= 100, `y fuori dal riquadro: ${p.y}`);
    }
  });

  it("una linea senza spessore non nasce invisibile", () => {
    // `strokeWidth: 0` su una linea vuol dire una linea che non si vede: e'
    // una grafica consegnata vuota, senza nessun errore.
    assert.ok(forma("linea").strokeWidth > 0);
  });

  it("il raggio arrotonda il rettangolo su tutti e due gli assi", () => {
    const r = forma("rettangolo", { raggio: 24 });
    assert.equal(r.rx, 24);
    assert.equal(r.ry, 24);
  });
});

describe("le immagini, e cosa succede quando l'asset non c'e'", () => {
  it("un asset inviato diventa l'indirizzo vero", () => {
    const { canvas, esito } = canvasDi(
      {
        ...base,
        livelli: [
          { tipo: "immagine", asset: "logo", x: 0, y: 0, larghezza: 300, altezza: 100 },
        ],
      },
      [{ id: "logo", url: "https://utfs.io/f/abc" }],
    );
    assert.equal(canvas.objects[1].src, "https://utfs.io/f/abc");
    assert.equal(esito.saltati.length, 0);
  });

  it("`crossOrigin` c'e', o l'esportazione sporca il canvas e il PNG non esce", () => {
    const { canvas } = canvasDi(
      { ...base, livelli: [{ tipo: "immagine", url: "https://utfs.io/f/x", x: 0, y: 0, larghezza: 10, altezza: 10 }] },
    );
    assert.equal(canvas.objects[1].crossOrigin, "anonymous");
  });

  it("un asset che non e' stato mandato NON diventa un rettangolo grigio: si salta e si DICE", () => {
    // Un segnaposto silenzioso e' una grafica sbagliata che sembra giusta:
    // l'assistente crede di aver finito e ha lasciato un buco.
    const { canvas, esito } = canvasDi({
      ...base,
      livelli: [
        { tipo: "immagine", asset: "mancante", x: 0, y: 0, larghezza: 10, altezza: 10 },
      ],
    });
    assert.equal(canvas.objects.length, 1, "sul foglio deve restare solo il clip");
    assert.equal(esito.saltati.length, 1);
    assert.equal(esito.saltati[0].indice, 0);
    assert.match(esito.saltati[0].motivo, /mancante/);
  });

  it("gli altri livelli sopravvivono a uno saltato", () => {
    const { esito, canvas } = canvasDi({
      ...base,
      livelli: [
        { tipo: "immagine", asset: "boh", x: 0, y: 0, larghezza: 10, altezza: 10 },
        { tipo: "testo", testo: "Ciao", x: 0, y: 0, larghezza: 100, dimensione: 20 },
      ],
    });
    assert.equal(esito.saltati.length, 1);
    assert.equal(esito.oggetti, 1);
    assert.equal(canvas.objects[1].type, "textbox");
  });
});

describe("lo schema rifiuta prima che il documento esista", () => {
  const rifiuta = (patch: Record<string, unknown>, perche: string) => {
    const r = progettoCompletoSchema.safeParse({ ...base, ...patch });
    assert.equal(r.success, false, perche);
  };

  it("un colore che non e' un colore", () => {
    // «red» e «rgb(255,0,0)» non danno errore in Fabric: danno un colore
    // diverso da quello chiesto, oppure nero.
    rifiuta({ sfondo: "red" }, "«red»");
    rifiuta({ sfondo: "rgb(255,0,0)" }, "rgb()");
    rifiuta({ sfondo: "#ggg" }, "esadecimale finto");
  });

  it("un colore vero passa, in tutte e tre le forme", () => {
    for (const s of ["#fff", "#7c3aed", "#7c3aed80", "transparent"]) {
      assert.equal(progettoCompletoSchema.safeParse({ ...base, sfondo: s }).success, true, s);
    }
  });

  it("un font inventato: il browser ripiegherebbe in silenzio su un altro", () => {
    rifiuta(
      { livelli: [{ tipo: "testo", testo: "x", x: 0, y: 0, larghezza: 10, dimensione: 12, font: "Comic Papyrus" }] },
      "font inesistente",
    );
    assert.equal(
      progettoCompletoSchema.safeParse({
        ...base,
        livelli: [{ tipo: "testo", testo: "x", x: 0, y: 0, larghezza: 10, dimensione: 12, font: FONT_AMMESSI[0] }],
      }).success,
      true,
    );
  });

  it("misure impossibili: zero, negative, infinite", () => {
    rifiuta({ larghezza: 0 }, "zero");
    rifiuta({ larghezza: -1080 }, "negativa");
    rifiuta({ larghezza: Number.POSITIVE_INFINITY }, "infinita");
    rifiuta({ larghezza: 12_000 }, "oltre il massimo");
  });

  it("piu' livelli del tetto", () => {
    const troppi = Array.from({ length: MAX_LIVELLI + 1 }, () => ({
      tipo: "forma" as const,
      forma: "rettangolo" as const,
      x: 0,
      y: 0,
      larghezza: 10,
      altezza: 10,
    }));
    rifiuta({ livelli: troppi }, `oltre ${MAX_LIVELLI} livelli`);
  });

  it("un campo inventato non passa in silenzio", () => {
    // `.strict()`: un assistente che inventa `ownerEmail` o `isAdmin` deve
    // vedere un errore, non vederlo ignorare.
    const r = progettoCompletoSchema.safeParse({ ...base, ownerEmail: "chiunque@example.com" });
    assert.equal(r.success, false);
  });

  it("ma una grafica professionale vera passa senza inciampi", () => {
    // Il controllo piu' importante di tutti: i limiti non devono impedire il
    // lavoro normale. Post 1080x1350 con sfondo, foto, logo, titolo,
    // sottotitolo, pulsante e una riga decorativa.
    const post: ProgettoCompleto = {
      nome: "Lancio collezione",
      larghezza: 1080,
      altezza: 1350,
      sfondo: "#0f0a1e",
      asset: [{ id: "foto", nome: "foto.jpg", tipo: "jpg", base64: "AAAA" }],
      livelli: [
        { tipo: "immagine", asset: "foto", x: 0, y: 0, larghezza: 1080, altezza: 700 },
        { tipo: "forma", forma: "rettangolo", x: 0, y: 640, larghezza: 1080, altezza: 710, colore: "#0f0a1e", opacita: 0.92 },
        { tipo: "testo", testo: "Nuova collezione", x: 80, y: 760, larghezza: 920, dimensione: 84, font: "Space Grotesk", colore: "#ffffff", grassetto: true, interlinea: 1.05 },
        { tipo: "testo", testo: "Disponibile da venerdì", x: 80, y: 980, larghezza: 920, dimensione: 36, colore: "#c4b5fd" },
        { tipo: "forma", forma: "rettangolo", x: 80, y: 1090, larghezza: 340, altezza: 96, colore: "#7c3aed", raggio: 48 },
        { tipo: "testo", testo: "Scopri ora", x: 80, y: 1118, larghezza: 340, dimensione: 34, colore: "#ffffff", allineamento: "center", grassetto: true },
        { tipo: "forma", forma: "linea", x: 80, y: 720, larghezza: 160, altezza: 2, bordo: "#7c3aed", spessoreBordo: 6 },
      ],
    };
    const r = progettoCompletoSchema.safeParse(post);
    assert.equal(r.success, true, JSON.stringify(r.success ? {} : r.error.issues.slice(0, 2)));
    const { canvas, esito } = canvasDi(post, [{ id: "foto", url: "https://utfs.io/f/foto" }]);
    assert.equal(esito.saltati.length, 0, "nessun livello saltato in una grafica normale");
    assert.equal(esito.oggetti, 7);
    assert.equal(canvas.objects.length, 8, "sette livelli piu' il foglio");
  });
});

describe("i bottoni si scelgono dal catalogo vero, non si inventano", () => {
  const bottone = (extra: Record<string, unknown> = {}) =>
    canvasDi({
      ...base,
      livelli: [{ tipo: "bottone", stile: "solid-blue", x: 100, y: 200, ...extra } as never],
    }).canvas.objects[1];

  it("nasce come gruppo, con la misura vera del catalogo (280×88)", () => {
    const b = bottone();
    assert.equal(b.type, "group");
    assert.equal(b.width, 280);
    assert.equal(b.height, 88);
    assert.equal(b.left, 100);
    assert.equal(b.top, 200);
  });

  it("i figli sono relativi al CENTRO del gruppo, non all'angolo", () => {
    // La trappola vera: Fabric serializza i figli relativi al centro. Con le
    // coordinate assolute il gruppo si apre SCOMPOSTO — e non da' errori.
    const b = bottone();
    assert.equal(b.objects[0].left, -140, "il rettangolo deve partire da -w/2");
    assert.equal(b.objects[0].top, -44, "e da -h/2");
  });

  it("il gradiente si serializza nella forma che Fabric rilegge", () => {
    // Un gradiente scritto male non da' errore: da' un pulsante nero.
    const g = canvasDi({
      ...base,
      livelli: [{ tipo: "bottone", stile: "gradient-purple", x: 0, y: 0 } as never],
    }).canvas.objects[1];
    assert.equal(g.objects[0].fill.type, "linear");
    assert.equal(g.objects[0].fill.colorStops.length, 2);
    assert.equal(g.objects[0].fill.colorStops[0].color, "#7c3aed");
  });

  it("il testo dentro il pulsante e' centrato, o esce dal bordo", () => {
    const b = bottone({ testo: "Scopri ora" });
    const t = b.objects.find((o: any) => o.type === "textbox");
    assert.ok(t, "manca il testo");
    assert.equal(t.textAlign, "center");
    assert.equal(t.width, 280, "il testo deve essere largo quanto il pulsante");
    assert.deepEqual(t.styles, {});
  });

  it("senza testo resta il pulsante nudo, non un testo vuoto", () => {
    assert.equal(bottone().objects.length, 1);
  });

  it("uno stile inventato si salta e si DICE", () => {
    const { esito, canvas } = canvasDi({
      ...base,
      livelli: [{ tipo: "bottone", stile: "solid-fucsia-arcobaleno", x: 0, y: 0 } as never],
    });
    assert.equal(canvas.objects.length, 1, "solo il foglio");
    assert.equal(esito.saltati.length, 1);
    assert.match(esito.saltati[0].motivo, /sconosciuto/);
  });

  it("lo schema rifiuta uno stile che non esiste, prima di compilare", () => {
    const r = progettoCompletoSchema.safeParse({
      ...base,
      livelli: [{ tipo: "bottone", stile: "inventato", x: 0, y: 0 }],
    });
    assert.equal(r.success, false);
  });
});

describe("le tabelle rispecchiano quelle dell'editor", () => {
  const tab = () =>
    canvasDi({
      ...base,
      livelli: [
        {
          tipo: "tabella",
          x: 40,
          y: 60,
          righe: [
            ["Prodotto", "Prezzo"],
            ["Caffè", "1,20 €"],
            ["Cornetto", "1,50 €"],
          ],
        } as never,
      ],
    }).canvas.objects[1];

  it("porta `name: \"table\"`, o l'editor non la riconosce piu'", () => {
    // Senza quel marchio il doppio clic non la separa in celle: resta un
    // gruppo qualsiasi, e la tabella smette di essere una tabella.
    assert.equal(tab().name, "table");
  });

  it("ha un rettangolo e un testo per cella", () => {
    // 3 righe × 2 colonne = 6 celle = 12 oggetti.
    assert.equal(tab().objects.length, 12);
  });

  it("l'altezza segue il numero di righe (58 px l'una, come nell'editor)", () => {
    assert.equal(tab().height, 3 * 58);
  });

  it("il contenuto finisce nelle celle giuste, nell'ordine giusto", () => {
    const testi = tab()
      .objects.filter((o: any) => o.type === "textbox")
      .map((o: any) => o.text);
    assert.deepEqual(testi, ["Prodotto", "Prezzo", "Caffè", "1,20 €", "Cornetto", "1,50 €"]);
  });

  it("la prima riga e' l'intestazione: viola e in grassetto", () => {
    const t = tab();
    const primaCella = t.objects[0];
    const primoTesto = t.objects[1];
    assert.equal(primaCella.fill, "#7C3AED");
    assert.equal(primoTesto.fontWeight, 700);
    assert.equal(primoTesto.fill, "#FFFFFF");
  });

  it("una riga piu' corta non lascia una cella senza rettangolo", () => {
    // Righe di lunghezza diversa capitano: la tabella deve restare una griglia,
    // non diventare una scala.
    const t = canvasDi({
      ...base,
      livelli: [
        { tipo: "tabella", x: 0, y: 0, righe: [["A", "B", "C"], ["1"]] } as never,
      ],
    }).canvas.objects[1];
    assert.equal(t.objects.length, 12, "2 righe × 3 colonne × 2 oggetti");
  });
});

describe("le pagine multiple", () => {
  it("tre pagine diventano tre fogli, ognuno col suo id", () => {
    const { busta } = canvasDi(
      {
        ...base,
        livelli: undefined,
        pagine: [
          { livelli: [{ tipo: "testo", testo: "Uno", x: 0, y: 0, larghezza: 100, dimensione: 40 }] },
          { livelli: [{ tipo: "testo", testo: "Due", x: 0, y: 0, larghezza: 100, dimensione: 40 }] },
          { nome: "Finale", livelli: [{ tipo: "testo", testo: "Tre", x: 0, y: 0, larghezza: 100, dimensione: 40 }] },
        ],
      } as never,
      [],
    );
    assert.equal(busta.pages.length, 3);
    assert.equal(new Set(busta.pages.map((p: any) => p.id)).size, 3, "id tutti diversi");
    assert.equal(busta.activePageId, busta.pages[0].id);
    assert.equal(busta.pages[2].name, "Finale");
    assert.equal(busta.pages[0].name, "", "senza nome resta automatico e localizzato");
  });

  it("ogni pagina ha il suo foglio `clip`, della misura del progetto", () => {
    const { busta } = canvasDi({
      ...base,
      livelli: undefined,
      pagine: [{ livelli: [] }, { livelli: [] }],
    } as never);
    for (const p of busta.pages) {
      const canvas = JSON.parse(p.json);
      assert.equal(canvas.objects[0].name, "clip");
      assert.equal(canvas.objects[0].width, 1080);
    }
  });

  it("il conteggio degli oggetti somma tutte le pagine", () => {
    const { esito } = canvasDi({
      ...base,
      livelli: undefined,
      pagine: [
        { livelli: [{ tipo: "forma", forma: "rettangolo", x: 0, y: 0, larghezza: 5, altezza: 5 }] },
        {
          livelli: [
            { tipo: "forma", forma: "rettangolo", x: 0, y: 0, larghezza: 5, altezza: 5 },
            { tipo: "forma", forma: "ellisse", x: 0, y: 0, larghezza: 5, altezza: 5 },
          ],
        },
      ],
    } as never);
    assert.equal(esito.oggetti, 3);
  });

  it("un progetto vuoto si rifiuta: un foglio bianco non e' un progetto", () => {
    const r = progettoCompletoSchema.safeParse({ ...base, livelli: [] });
    assert.equal(r.success, false);
  });

  it("`livelli` e `pagine` insieme si rifiutano: sarebbe ambiguo", () => {
    const r = progettoCompletoSchema.safeParse({
      ...base,
      pagine: [{ livelli: [{ tipo: "testo", testo: "x", x: 0, y: 0, larghezza: 10, dimensione: 12 }] }],
    });
    assert.equal(r.success, false);
  });
});

describe("icone, adesivi, cornici e grafici (voce 18)", () => {
  // Un'icona finta: il compilatore resta puro, e la prova non dipende da React.
  const iconaFinta = { path: "M 0 0 L 512 0 L 512 512 Z", lato: 512 };
  const conIcona = (spec: ProgettoCompleto) =>
    compilaProgetto(spec, [], "p1", () => iconaFinta);

  it("un'icona diventa un TRACCIATO, non un'immagine", () => {
    // Incollata come immagine non si ricolora e sgrana: sarebbe un'icona morta.
    const c = JSON.parse(
      JSON.parse(
        conIcona({
          ...base,
          livelli: [{ tipo: "icona", nome: "instagram", x: 40, y: 40, misura: 64 } as never],
        }).json,
      ).pages[0].json,
    );
    const i = c.objects[1];
    assert.equal(i.type, "path");
    assert.equal(i.path, iconaFinta.path);
  });

  it("l'icona si scala dal suo riquadro nativo alla misura chiesta", () => {
    // Senza, un tracciato da 512 messo in un riquadro da 64 esce otto volte
    // troppo grande — e non da' nessun errore.
    const c = JSON.parse(
      JSON.parse(
        conIcona({
          ...base,
          livelli: [{ tipo: "icona", nome: "instagram", x: 0, y: 0, misura: 64 } as never],
        }).json,
      ).pages[0].json,
    );
    assert.equal(c.objects[1].scaleX, 64 / 512);
    assert.equal(c.objects[1].scaleY, 64 / 512);
  });

  it("un'icona che non si disegna si salta e si DICE", () => {
    const esito = compilaProgetto(
      { ...base, livelli: [{ tipo: "icona", nome: "instagram", x: 0, y: 0, misura: 10 } as never] },
      [],
      "p1",
      () => null,
    );
    assert.equal(esito.saltati.length, 1);
    assert.match(esito.saltati[0].motivo, /non disegnabile/);
  });

  it("un adesivo punta al file del NOSTRO dominio, non a un sito esterno", () => {
    const a = canvasDi({
      ...base,
      livelli: [
        { tipo: "adesivo", file: "day1-ipod.svg", x: 0, y: 0, larghezza: 200, altezza: 200 } as never,
      ],
    }).canvas.objects[1];
    assert.equal(a.type, "image");
    assert.equal(a.src, "/stickers/day1-ipod.svg");
    assert.equal(a.crossOrigin, "anonymous");
  });

  it("un nome di adesivo malformato non passa lo schema", () => {
    for (const f of ["../secret", "day1-ipod.png", "http://altro.it/x.svg", "DAY1.svg"]) {
      const r = progettoCompletoSchema.safeParse({
        ...base,
        livelli: [{ tipo: "adesivo", file: f, x: 0, y: 0, larghezza: 10, altezza: 10 }],
      });
      assert.equal(r.success, false, f);
    }
  });

  it("una cornice porta il tracciato vero e il marchio `isFrame`", () => {
    // Senza `isFrame` resta un tracciato colorato: trascinarci una foto non fa
    // niente, e la cornice smette di essere una cornice.
    const c = canvasDi({
      ...base,
      livelli: [
        { tipo: "cornice", forma: "circle", x: 10, y: 10, larghezza: 300, altezza: 300 } as never,
      ],
    }).canvas.objects[1];
    assert.equal(c.type, "path");
    assert.equal(c.isFrame, true);
    assert.equal(c.frameId, "circle");
    assert.ok(String(c.path).startsWith("M "), "manca il tracciato");
    assert.equal(c.fill, "#dbe1e6", "il grigio segnaposto dell'editor");
  });

  it("la cornice si scala dalla sua misura nativa a quella chiesta", () => {
    const c = canvasDi({
      ...base,
      livelli: [
        { tipo: "cornice", forma: "circle", x: 0, y: 0, larghezza: 200, altezza: 200 } as never,
      ],
    }).canvas.objects[1];
    assert.equal(c.scaleX, 0.5, "il cerchio nativo e' 400");
  });

  it("un grafico a barre porta il marchio `chart` e una barra per dato", () => {
    const g = canvasDi({
      ...base,
      livelli: [
        {
          tipo: "grafico",
          x: 0,
          y: 0,
          larghezza: 400,
          altezza: 200,
          dati: [
            { etichetta: "Gen", valore: 10 },
            { etichetta: "Feb", valore: 20 },
            { etichetta: "Mar", valore: 0 },
          ],
        } as never,
      ],
    }).canvas.objects[1];
    assert.equal(g.name, "chart");
    // Tre barre + tre etichette.
    assert.equal(g.objects.length, 6);
  });

  it("la barra piu' alta usa tutta l'altezza, e quella a zero resta visibile", () => {
    // Una barra a zero invisibile sembra un dato mancante: e' un'informazione
    // persa, non un dettaglio grafico.
    const g = canvasDi({
      ...base,
      livelli: [
        {
          tipo: "grafico",
          x: 0,
          y: 0,
          larghezza: 400,
          altezza: 200,
          dati: [
            { etichetta: "A", valore: 100 },
            { etichetta: "B", valore: 0 },
          ],
        } as never,
      ],
    }).canvas.objects[1];
    const barre = g.objects.filter((o: any) => o.type === "rect");
    assert.equal(barre[0].height, 200 - 28, "la massima riempie l'altezza meno le etichette");
    assert.ok(barre[1].height >= 2, "quella a zero resta visibile");
  });
});

describe("gli asset in base64", () => {
  const png = Buffer.from("89504e470d0a1a0a", "hex").toString("base64");

  it("un asset buono si decodifica", () => {
    const r = decodificaAsset([{ id: "a", nome: "a.png", tipo: "png", base64: png }]);
    assert.equal(r.ok, true);
    if (r.ok) {
      assert.equal(r.file.length, 1);
      assert.equal(r.file[0].mime, "image/png");
    }
  });

  it("il prefisso `data:` si tollera: e' come lo manda mezzo mondo", () => {
    const r = decodificaAsset([
      { id: "a", nome: "a.png", tipo: "png", base64: `data:image/png;base64,${png}` },
    ]);
    assert.equal(r.ok, true);
  });

  it("un id ripetuto si rifiuta: due asset con lo stesso nome sono ambigui", () => {
    const r = decodificaAsset([
      { id: "x", nome: "1.png", tipo: "png", base64: png },
      { id: "x", nome: "2.png", tipo: "png", base64: png },
    ]);
    assert.equal(r.ok, false);
    if (!r.ok) assert.match(r.errore, /ripetuto/);
  });

  it("un file troppo grande si rifiuta DICENDO quanto pesa", () => {
    // «richiesta non valida» non spiega a un assistente cosa cambiare, e lo fa
    // riprovare identico.
    const grosso = Buffer.alloc(MAX_ASSET_BYTE + 1024).toString("base64");
    const r = decodificaAsset([{ id: "g", nome: "g.png", tipo: "png", base64: grosso }]);
    assert.equal(r.ok, false);
    if (!r.ok) {
      assert.match(r.errore, /«g»/);
      assert.match(r.errore, /kB/);
    }
  });

  it("il tipo decide il mime, anche per l'SVG", () => {
    const r = decodificaAsset([{ id: "s", nome: "s.svg", tipo: "svg", base64: png }]);
    assert.equal(r.ok, true);
    if (r.ok) assert.equal(r.file[0].mime, "image/svg+xml");
  });

  it("nessun asset: non e' un errore, e' il caso normale", () => {
    const r = decodificaAsset(undefined);
    assert.equal(r.ok, true);
    if (r.ok) assert.equal(r.file.length, 0);
  });
});
