import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import test, { describe } from "node:test";
import { fileURLToPath } from "node:url";

import { en } from "@/lib/i18n/en";
import { testoExtra } from "@/lib/i18n/extra";
import { CODICI_LINGUA } from "@/lib/i18n/lingue";

// ─────────────────────────────────────────────────────────────────────────────
// LE 48 CHIAVI DELLA COMMUNITY NON DEVONO PESARE SU CHI NON LE VEDE (voce 125)
//
// ── IL NUMERO CHE HA APERTO QUESTO FILE ──
// `en.ts` è l'unico dizionario dentro il pacchetto iniziale: lo scarica ogni
// pagina, e `t()` lo usa come ripiego SINCRONO. Le 48 chiavi della Community ci
// sono entrate e il tetto «Peso totale per aprire l'editor» è passato da
// 1.676.774 B a 1.679.575 B — 2.275 B sopra il limite, mentre il JavaScript
// INIZIALE della rotta editor non è cresciuto di un byte (401.701 B prima e
// dopo). Cioè: non è codice dell'editor, è dizionario che viaggia con tutti.
//
// ── PERCHÉ L'ESTRAZIONE È SICURA QUI, E LA PROVA CHE LO TIENE VERO ──
// `en-critique.ts` avverte che un pezzo differito che REGISTRA il frammento se
// lo riporta dentro al conteggio. Qui non può succedere: la Community ha un
// solo punto d'ingresso, `dynamic(import("planner-studio-dialog"))` dal
// cockpit, e la rotta editor non la nomina. Ma «non la nomina» è una frase che
// invecchia: la prova §4 cammina davvero il grafo degli import dalla pagina
// dell'editor e fallisce il giorno in cui qualcuno la collega.
//
// ── E IL RISCHIO OPPOSTO ──
// Togliere una chiave da `en.ts` senza registrarla la farebbe cadere sul
// proprio NOME GREZZO (`translate()`, terzo gradino). Perciò §3 non guarda il
// sorgente: importa la superficie e chiede il testo.
// ─────────────────────────────────────────────────────────────────────────────

const RADICE = path.resolve(fileURLToPath(new URL("../", import.meta.url)));
const I18N = path.join(RADICE, "src/lib/i18n");
const leggi = (p: string) => readFileSync(path.join(RADICE, p), "utf8");

const CHIAVI_ATTESE = 48;
const PREFISSO = "planner.community.";

/** Le chiavi della voce, prese dal dizionario italiano: è tradotto a mano. */
const chiaviCommunity = (): string[] => {
  const it = leggi("src/lib/i18n/it.ts");
  const trovate = [...it.matchAll(/"(planner\.community\.[a-zA-Z.]+)":/g)].map((m) => m[1]);
  return [...new Set(trovate)].sort();
};

// ── 1. FUORI DAL PACCHETTO INIZIALE ────────────────────────────────────────

describe("le chiavi della Community non stanno piu' in en.ts", () => {
  test("en.ts non contiene nessuna chiave della Community", () => {
    const dentro = Object.keys(en).filter((k) => k.startsWith(PREFISSO));
    assert.deepEqual(dentro, [], `en.ts porta ancora ${dentro.length} chiavi della Community`);
  });

  test("il sorgente di en.ts non le nomina nemmeno", () => {
    // Controllo di cablaggio: `en.ts` è l'unico dizionario importato in modo
    // statico da `index.ts`, quindi ciò che è scritto lì è byte spediti.
    assert.equal(leggi("src/lib/i18n/en.ts").includes(PREFISSO), false);
  });

  test("controllo positivo: la sonda sa vedere una chiave in en.ts", () => {
    // Se `en` fosse vuoto o il prefisso sbagliato, la prova sopra sarebbe verde
    // per il motivo sbagliato.
    assert.ok(Object.keys(en).length > 200, "en.ts sembra vuoto: la sonda non misura niente");
    // ⚠️ La sonda usava `settings.*`, estratto in en-settings.ts (voce 32, 2/9):
    // il gruppo di controllo diventa `toast.*`, che in en.ts resta legittimamente.
    assert.ok(Object.keys(en).some((k) => k.startsWith("toast.")), "nessuna chiave dell'editor: prefisso di controllo assente: la sonda non misura niente");
  });
});

// ── 2. IL FRAMMENTO DEDICATO, TIPATO ───────────────────────────────────────

describe("il frammento en-community esiste, e' tipato e completo", () => {
  test("esporta esattamente le 48 chiavi della voce, una volta ciascuna", async () => {
    const modulo = (await import("@/lib/i18n/en-community")) as { enCommunity: Record<string, string> };
    const chiavi = Object.keys(modulo.enCommunity);
    assert.equal(chiavi.length, CHIAVI_ATTESE, `il frammento ha ${chiavi.length} chiavi invece di ${CHIAVI_ATTESE}`);
    assert.deepEqual([...chiavi].sort(), chiaviCommunity());
    assert.equal(new Set(chiavi).size, chiavi.length, "una chiave compare due volte");
    for (const [chiave, valore] of Object.entries(modulo.enCommunity)) {
      assert.equal(typeof valore, "string", `${chiave} non e' una stringa`);
      assert.ok(valore.trim().length > 0, `${chiave} e' vuota`);
    }
  });

  test("il frammento e' dichiarato `as const`, non `Record<string, string>`", () => {
    // Il tipo largo spegnerebbe `chiavi.ts`: `TranslationKey` si deriva da
    // `keyof typeof`, e con un indice di stringhe diventerebbe `string`.
    const sorgente = leggi("src/lib/i18n/en-community.ts");
    assert.ok(/as const;?\s*$/m.test(sorgente), "manca `as const`: il tipo delle chiavi si perde");
    assert.equal(sorgente.includes("Record<string, string>"), false, "tipo largo nel frammento");
  });

  test("chiavi.ts lo mette nell'unione dei tipi", () => {
    const chiavi = leggi("src/lib/i18n/chiavi.ts");
    assert.ok(chiavi.includes('from "./en-community"'), "il frammento non e' importato in chiavi.ts");
    assert.ok(/\|\s*keyof typeof enCommunity/.test(chiavi), "il frammento non e' nell'unione TranslationKey");
  });
});

// ── 3. NESSUN ISTANTE SENZA TESTO ──────────────────────────────────────────

describe("la superficie registra il frammento al proprio caricamento", () => {
  test("prima di caricare la Community il testo non c'e', dopo si'", async () => {
    // ⚠️ È la prova che conta: `translate()` cade sul NOME GREZZO della chiave
    // se nessuno ha registrato il pezzo. Qui si misura la sequenza vera —
    // niente import statico della superficie in cima a questo file.
    const chiave = "planner.community.by";
    assert.equal(testoExtra(chiave), undefined, "qualcuno ha gia' registrato: la prova non misura la sequenza");

    await import("@/features/planner/planner-community-dictionary");

    const dopo = testoExtra(chiave);
    assert.equal(typeof dopo, "string", "la superficie non ha registrato il proprio dizionario");
    assert.equal(dopo, "by");
  });

  test("dopo il caricamento nessuna delle 48 cade sul nome grezzo", async () => {
    await import("@/features/planner/planner-community-dictionary");
    const mancanti = chiaviCommunity().filter((k) => testoExtra(k) === undefined);
    assert.deepEqual(mancanti, [], `${mancanti.length} chiavi senza testo inglese`);
  });

  test("la registrazione e' sincrona, in UN posto, e la presentazione resta pura", () => {
    // Un `import()` qui reintrodurrebbe un istante senza testo — esattamente
    // cio' che `extra.ts` dice di aver evitato.
    const registro = leggi("src/features/planner/planner-community-dictionary.ts");
    assert.ok(registro.includes('from "@/lib/i18n/extra"'), "il modulo non importa il registratore");
    assert.equal(/import\(\s*["']/.test(registro), false, "import dinamico nel modulo di registrazione");
    // A modulo, non dentro una funzione o un effetto: la riga non e' rientrata.
    assert.ok(/^registraDizionarioExtra\(/m.test(registro), "la registrazione non e' a livello di modulo");

    // ⚠️ UNA sola chiamata in tutto il prodotto: due erano un non-fare scritto
    // due volte, e il prossimo lettore avrebbe dovuto verificarlo.
    // ⚠️ L'UNICITA' vale per il FRAMMENTO community: il dialogo del planner
    // registra enPlanner dal 7/8 (voce 32 del main, altra superficie), e
    // chiedere «nessuna chiamata li'» vorrebbe cancellare quella.
    const conLaChiamata = ["src/features/planner/planner-community-dictionary.ts",
      "src/features/planner/planner-community-parts.tsx",
      "src/features/planner/planner-studio-dialog.tsx"]
      .filter((f) => /^registraDizionarioExtra\(enCommunity\)/m.test(leggi(f)));
    assert.deepEqual(conLaChiamata, ["src/features/planner/planner-community-dictionary.ts"]);

    // La presentazione non tocca il dizionario: riceve il testo da una prop.
    const parti = leggi("src/features/planner/planner-community-parts.tsx");
    assert.equal(parti.includes("registraDizionarioExtra"), false, "la presentazione non e' pura");
    assert.equal(parti.includes("en-community"), false, "la presentazione conosce ancora il frammento");

    // E la radice della superficie lo importa una volta sola.
    const dialogo = leggi("src/features/planner/planner-studio-dialog.tsx");
    const importi = [...dialogo.matchAll(/planner-community-dictionary/g)];
    assert.equal(importi.length, 1, `la radice lo importa ${importi.length} volte`);
  });
});

// ── 4. LA ROTTA EDITOR NON DEVE POTER RAGGIUNGERE LA COMMUNITY ─────────────

describe("nessun percorso di import dall'editor alla Community", () => {
  const risolvi = (dalFile: string, spec: string): string | null => {
    let base: string;
    if (spec.startsWith("@/")) base = path.join(RADICE, "src", spec.slice(2));
    else if (spec.startsWith(".")) base = path.resolve(path.dirname(dalFile), spec);
    else return null; // pacchetto esterno: non ci interessa
    for (const coda of ["", ".ts", ".tsx", "/index.ts", "/index.tsx"]) {
      const tentativo = base + coda;
      try {
        readFileSync(tentativo, "utf8");
        return tentativo;
      } catch {
        /* prova la prossima estensione */
      }
    }
    return null;
  };

  /**
   * Cammina gli import STATICI DI VALORE. Gli `import type` si saltano
   * perche' TypeScript li cancella: e' la stessa garanzia con cui
   * `chiavi.ts` tiene i frammenti fuori dal pacchetto iniziale.
   */
  const raggiungibili = (partenza: string) => {
    const visti = new Set<string>();
    const dinamici: { da: string; spec: string }[] = [];
    const coda = [partenza];
    while (coda.length) {
      const file = coda.pop()!;
      if (visti.has(file)) continue;
      visti.add(file);
      let sorgente: string;
      try {
        sorgente = readFileSync(file, "utf8");
      } catch {
        continue;
      }
      for (const m of sorgente.matchAll(/(?:^|\n)\s*(?:import|export)(?!\s+type\s)[^;'"]*from\s*["']([^"']+)["']/g)) {
        const risolto = risolvi(file, m[1]);
        if (risolto) coda.push(risolto);
      }
      for (const m of sorgente.matchAll(/\bimport\(\s*["']([^"']+)["']/g)) {
        dinamici.push({ da: file, spec: m[1] });
      }
    }
    return { visti, dinamici };
  };

  const eCommunity = (percorso: string) =>
    /planner-community-(parts|state|terms)|planner-studio-dialog/.test(percorso);

  // ⚠️ IL CAMMINATORE SOVRASTIMA, E VA BENE COSI'.
  // `src/lib/hono.ts` fa `import { AppType } from "…/route"`: il binding vive
  // solo in posizione di tipo (`hc<AppType>`), quindi SWC lo cancella e non
  // spedisce un byte. Misurato: aggiungendo `planner-community-terms.ts` il
  // JavaScript INIZIALE della rotta editor e' rimasto identico (401.701 B).
  // Il camminatore quell'arco lo segue lo stesso — distinguere tipo da valore
  // con una regex non si fa onestamente — e sovrastimare e' la direzione
  // sicura: il guardiano resta piu' severo della realta', mai piu' permissivo.
  //
  // Percio' l'invariante che difende il tetto e' scritta sul FRAMMENTO: le 48
  // stringhe non devono essere raggiungibili dalla rotta editor, in nessun modo.
  test("dalla pagina dell editor non si raggiunge il frammento en-community", () => {
    const partenza = path.join(RADICE, "src/app/editor/[projectId]/page.tsx");
    const { visti, dinamici } = raggiungibili(partenza);
    assert.ok(visti.size > 30, `grafo troppo piccolo (${visti.size}): il camminatore non cammina`);
    assert.deepEqual(
      [...visti].filter((p) => /en-community/.test(p)).map((p) => path.relative(RADICE, p)),
      [],
      "il dizionario Community e' tornato nel pacchetto dell editor",
    );
    assert.deepEqual(
      dinamici.filter((d) => /en-community/.test(d.spec)),
      [],
      "un modulo dell editor carica il frammento in differita",
    );
  });

  test("e nemmeno l interfaccia Community, ne subito ne in differita", () => {
    const partenza = path.join(RADICE, "src/app/editor/[projectId]/page.tsx");
    const { visti, dinamici } = raggiungibili(partenza);
    const ui = (p: string) => /planner-community-(parts|state)|planner-studio-dialog/.test(p);
    assert.deepEqual([...visti].filter(ui).map((p) => path.relative(RADICE, p)), []);
    assert.deepEqual(dinamici.filter((d) => ui(d.spec)), []);
  });

  test("controllo positivo: dal cockpit la Community SI raggiunge", () => {
    // Se il camminatore non trovasse niente da nessuna parte, le due prove
    // sopra sarebbero verdi per il motivo sbagliato.
    const cockpit = path.join(RADICE, "src/app/(dashboard)/cockpit/create-card.tsx");
    const { dinamici } = raggiungibili(cockpit);
    assert.ok(
      dinamici.some((d) => /planner-studio-dialog/.test(d.spec)),
      "il camminatore non vede nemmeno l'unico import() che esiste",
    );
  });
});

// ── 5. I 36 DIZIONARI RESTANO ESATTI ───────────────────────────────────────

describe("le 36 lingue continuano ad avere tutte e 48 le chiavi", () => {
  const dizionari = readdirSync(I18N)
    .filter((f) => f.endsWith(".ts"))
    .filter((f) => !["index.ts", "chiavi.ts", "lingue.ts", "extra.ts"].includes(f))
    .filter((f) => !f.startsWith("en-"))
    .filter((f) => f !== "en.ts");

  test("i file dei dizionari tradotti sono 35 piu' l'inglese", () => {
    assert.equal(dizionari.length, CODICI_LINGUA.length - 1, "manca o avanza un dizionario");
  });

  test("ogni lingua tradotta porta tutte e 48 le chiavi, con un valore vero", async () => {
    const attese = chiaviCommunity();
    assert.equal(attese.length, CHIAVI_ATTESE);
    for (const file of dizionari) {
      const lingua = file.replace(/\.ts$/, "");
      const modulo = (await import(`@/lib/i18n/${lingua}`)) as Record<string, Record<string, string>>;
      const dizionario = modulo[lingua];
      assert.ok(dizionario, `${file} non esporta \`${lingua}\``);
      const mancanti = attese.filter((k) => typeof dizionario[k] !== "string" || !dizionario[k].trim());
      assert.deepEqual(mancanti, [], `${lingua}: ${mancanti.length} chiavi assenti o vuote`);
    }
  });

  test("l'inglese completo e' en.ts PIU' il frammento, senza sovrapposizioni", async () => {
    const modulo = (await import("@/lib/i18n/en-community")) as { enCommunity: Record<string, string> };
    const doppie = Object.keys(modulo.enCommunity).filter((k) => k in en);
    assert.deepEqual(doppie, [], "una chiave sta in tutti e due: il frammento non ha alleggerito niente");
  });
});
