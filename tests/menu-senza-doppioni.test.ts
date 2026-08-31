import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";

// ─────────────────────────────────────────────────────────────────────────────
// LA GUARDIA ANTI-DOPPIONI NEI MENU (debito 31/8, lezione della voce 276)
//
// ── IL DIFETTO CHE LA CHIUDE ──
// La voce 276 ha trovato DUE righe PSD nello stesso menu Scarica: due strade
// per la stessa azione, una delle quali un relitto senza toast né motore.
// Nessun cancello l'ha vista arrivare — i gate contano byte, chiavi i18n e
// tetti, ma nessuno conta le ETICHETTE di un menu. Due righe con lo stesso
// titolo nello stesso menu sono o un doppione dimenticato o due nomi che
// litigano: entrambe le cose le vede chi usa il menu, non chi legge il codice.
//
// ── COSA GUARDA ──
// Statica, alla stregua di `storage-tre-difetti.test.ts`: scandisce il
// SORGENTE dei menu a lista (navbar: File, Inserisci, Condividi, Scarica;
// il menu contestuale della tela; il menu «opzioni pagina» dello strip) e
// pretende che, DENTRO LO STESSO MENU, nessuna chiave di titolo compaia due
// volte. Non dipende da nessuna parola tradotta: solo da chiavi.
//
// ── LE VOCI DI UN MENU ──
// Tre idiomi nel repository: `MenuRow title={t(...)}` (navbar), `Row
// label={t(...)}` (contesto) e il figlio nudo `{t(...)}` di un
// `DropdownMenuItem` (strip pagine — dove gli attributi stanno su più righe,
// quindi il blocco si taglia PER VOCE e si legge la prima chiave di ciascuna).
// `aria-label` e i toast NON sono voci: nominano la stessa azione da posti
// diversi, e contarli darebbe falsi doppioni — un cancello che accusa codice
// giusto si impara a ignorare.
// ─────────────────────────────────────────────────────────────────────────────

const leggi = (rel: string) =>
  readFileSync(fileURLToPath(new URL(`../${rel}`, import.meta.url)), "utf8").replace(
    /\r\n/g,
    "\n",
  );

const senzaCommenti = (s: string) =>
  s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

/** I blocchi-menu di un file che usa `DropdownMenuContent`. */
export const blocchiDi = (src: string): string[] => {
  const out: string[] = [];
  let ricerca = 0;
  let i = src.indexOf("<DropdownMenuContent", ricerca);
  while (i > -1) {
    const fine = src.indexOf("</DropdownMenuContent>", i);
    if (fine < 0) break;
    out.push(src.slice(i, fine));
    ricerca = fine + 1;
    i = src.indexOf("<DropdownMenuContent", ricerca);
  }
  return out;
};

/** Le chiavi-voci di UN blocco, nei tre idiomi del repository. */
export const vociDi = (blocco: string): string[] => {
  const voci: string[] = [];
  // 1. attributi di riga: `MenuRow title=`, `Row label=`, `description=`
  //    (⚠️ il lookbehind esclude `aria-label=`, che non è una voce).
  for (const m of blocco.matchAll(
    /(?<![-\w])(?:title|label|description)=\{t\("([^"]+)"\)/g,
  )) {
    voci.push(m[1]);
  }
  // 2. il figlio nudo `{t(...)}` di un `DropdownMenuItem`: il blocco si taglia
  //    PER VOCE (gli attributi multi-riga romperebbero una regex dal primo `>`),
  //    e ogni voce porta la PRIMA chiave del suo pezzo.
  const pezzi = blocco.split(/<DropdownMenuItem\b/);
  for (const pezzo of pezzi.slice(1)) {
    const m = pezzo.match(/\{\s*t\("([^"]+)"\)\s*\}/);
    if (m) voci.push(m[1]);
  }
  return voci;
};

/** I doppioni di un blocco: la chiave, quante volte. */
export const doppioniDi = (voci: string[]): Map<string, number> => {
  const dopp = new Map<string, number>();
  for (const k of voci) {
    const n = voci.filter((v) => v === k).length;
    if (n > 1) dopp.set(k, n);
  }
  return dopp;
};

/** La forma intera: file → lista di menu, ognuno col nome e i suoi doppioni. */
export const scandisciFile = (
  srcPuro: string,
  nome: string,
): Array<{ menu: string; doppioni: Map<string, number> }> => {
  const src = senzaCommenti(srcPuro);
  const blocchi = blocchiDi(src);
  if (blocchi.length > 0) {
    return blocchi.map((blocco, n) => ({
      menu: `${nome} · menu ${n + 1}`,
      doppioni: doppioniDi(vociDi(blocco)),
    }));
  }
  // Un file-menu senza `DropdownMenuContent` (il contestuale): la superficie
  // INTERA è un menu.
  return [{ menu: nome, doppioni: doppioniDi(vociDi(src)) }];
};

// ── I MENU SORVEGLIATI ───────────────────────────────────────────────────────
const MENU: Array<{ file: string; nome: string }> = [
  { file: "src/features/editor/components/navbar.tsx", nome: "navbar" },
  {
    file: "src/features/editor/components/editor-context-menu.tsx",
    nome: "menu contestuale della tela",
  },
  { file: "src/features/editor/components/page-strip.tsx", nome: "opzioni pagina" },
];

// ── LA TOLLERANZA CHE SI Dichiara MARCIA ────────────────────────────────────
// ⚠️ QUESTA RIGA È UNA CONSEGNA IN ATTESA, NON UN PERMESSO.
// Il doppio PSD nel menu Scarica è un relitto della fusione 240 (riga A senza
// toast né motore accanto alla riga B vera): la cura ESISTE e sta sul ramo
// `gemello/276-psd-pro` (56c3dd97), che tiene la sola riga B. Finché quella
// fusione non arriva, il doppio è reale e questa tolleranza lo aggancia; la
// prova sotto lo dichiara MARCIA DI PROPOSITO: il giorno dopo la fusione il
// doppio sparisce, l'aggancio resta a vuoto, e «le tolleranze non marciscono»
// diventa rossa chiedendo di togliere questa riga. Nessun doppione dorme
// sotto un permesso.
const TOLLERANZE: Record<string, string> = {
  "navbar.download.psd":
    "voce 276: riga A doppia (relitto fusione 240) — la cura è sul ramo\n     gemello/276-psd-pro (56c3dd97); fusa la 276, questa riga resta senza\n     aggancio e va TOLTA (la prova «le tolleranze non marciscono» lo chiede)",
  "navbar.download.psd.desc":
    "stesso relitto della riga sopra: la descrizione è doppia perché le DUE righe\n     PSD lo sono — stessa cura, stessa fusione in attesa, stesso da togliere",
};

// ── LE PROVE ─────────────────────────────────────────────────────────────────

test("⚠️ nessun menu ha due voci con la stessa chiave (fuori tolleranza)", () => {
  const scoperti: string[] = [];
  for (const { file, nome } of MENU) {
    for (const { menu, doppioni } of scandisciFile(leggi(file), nome)) {
      for (const [chiave, n] of doppioni) {
        if (chiave in TOLLERANZE) continue;
        scoperti.push(`${menu}: «${chiave}» compare ${n} volte`);
      }
    }
  }
  assert.deepEqual(
    scoperti,
    [],
    "riga doppia nello stesso menu — la lezione della voce 276: decidi quale " +
      "dei due resta e togli l'altra, oppure (solo se la cura è già altrove) " +
      "dichiara una tolleranza col perché",
  );
});

test("⚠️ le tolleranze non marciscono: ognuna aggancia un doppio VERO di oggi", () => {
  // Il permesso dormiente è un errore anche qui: se la 276 è fusa e il doppio
  // PSD è sparito, questa prova diventa rossa e chiede di togliere la riga —
  // così la guardia torna piena invece di tenere per sempre una toppa.
  const attivi = new Set<string>();
  for (const { file, nome } of MENU) {
    for (const { doppioni } of scandisciFile(leggi(file), nome)) {
      for (const chiave of doppioni.keys()) attivi.add(chiave);
    }
  }
  const marcio = Object.keys(TOLLERANZE).filter((k) => !attivi.has(k));
  assert.deepEqual(
    marcio,
    [],
    "queste tolleranze non agganciano più nessun doppione (la cura è fusa): " +
      "toglile da TOLLERANZE e lascia la guardia piena",
  );
});

// ── IL CONTROLLO POSITIVO: LA GUARDIA DEVE SAPERE VEDERE ────────────────────
// Una fixture, non il codice vero: un menu finto con una riga doppia. Qui si
// dimostra che la macchina vede il doppio NEL MOMENTO in cui nasce — e che,
// indebolita a ignorare i doppioni, non lo vedrebbe più (controprova).

const FIXTURE_MENU = `
<DropdownMenuContent>
  <MenuRow title={t("menu.exporta.pdf")} description={t("menu.exporta.pdf.desc")} />
  <MenuRow title={t("menu.exporta.png")} description={t("menu.exporta.png.desc")} />
  <MenuRow title={t("menu.exporta.pdf")} description={t("menu.exporta.pdf2.desc")} />
</DropdownMenuContent>
`;

test("controllo positivo: il doppio INTRODOTTO ORA viene visto (fixture)", () => {
  const [{ doppioni }] = scandisciFile(FIXTURE_MENU, "fixture");
  assert.equal(
    doppioni.get("menu.exporta.pdf"),
    2,
    "la guardia vede la riga doppia appena introdotta: è il difetto della 276",
  );
  assert.equal(
    doppioni.size,
    1,
    "e vede SOLO lui: le voci sane non producono falsi allarmi",
  );
});

test("CONTROPROVA: una guardia acritica sui doppioni resta cieca sulla fixture", () => {
  // Se qualcuno «semplicasse» doppioniDi restituendo sempre mappa vuota, la
  // prova principale diverrebbe verde per costruzione — il comportamento che
  // NON deve accadere. La controfigura qui sotto dimostra il buco, e la
  // disuguaglianza inchioda doppioniDi al suo mestiere: contare, non tacere.
  const cieca = new Map<string, number>();
  const vero = doppioniDi(vociDi(blocchiDi(FIXTURE_MENU)[0]!));
  assert.notDeepEqual(vero, cieca, "doppioniDi deve vedere il doppio della fixture");
});

test("la forma della scansione regge: i tre idiomi producono voci", () => {
  // Ogni file sorvegliato deve produrre ALMENO una voce: se un idioma cambia
  // (un nuovo componente-riga, un nuovo attributo), questa prova diventa rossa
  // prima che la guardia dorma su un menu che non legge più.
  for (const { file, nome } of MENU) {
    const src = senzaCommenti(leggi(file));
    const blocchi = blocchiDi(src);
    const conteggio =
      blocchi.length > 0
        ? blocchi.reduce((s, b) => s + vociDi(b).length, 0)
        : vociDi(src).length;
    assert.ok(
      conteggio > 0,
      `${nome}: zero voci lette — l'idioma del menu è cambiato e la guardia non legge più niente`,
    );
  }
});
