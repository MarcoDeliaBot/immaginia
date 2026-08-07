// ─────────────────────────────────────────────────────────────────────────────
// UNA PROVA NON SI AGGANCIA A UNA PAROLA TRADOTTA (voce 80, 7/8)
//
// ── PERCHE' ESISTE, E PERCHE' UNA REGOLA SCRITTA NON BASTAVA ──
// La regola sta in `CLAUDE.md` dal 27 luglio, quando `aria-label="menu"` fu
// tradotto e quattro suite caddero in CI un'ora dopo. E' stata ripagata il
// 29/7 (una prova cercava un link col testo «cestino» mentre il runner
// mostrava «Trash»). Ed e' stata pagata una TERZA volta il **7 agosto**: il
// conto alla rovescia del cestino cercava «si cancella fra N giorni», verde in
// locale e rosso in CI, dove la scheda diceva «Deleted in 60 days». Chi
// scriveva quella prova aveva letto la regola quella stessa mattina.
//
// Tre volte vuol dire che il problema non e' la disattenzione: e' che la
// regola non era controllata da nessuno. Questo file la controlla.
//
// ── COME FUNZIONA ──
// Prende i valori del dizionario **italiano** — cioe' le stringhe che
// CAMBIANO con la lingua del browser — e cerca i loro prefissi letterali nei
// file di `e2e/`. Un prefisso e non la stringa intera perche' il difetto del
// 7/8 stava dentro un'espressione regolare (`si cancella (fra \d+ giorni|…)`),
// che la stringa intera non avrebbe mai trovato.
//
// ── LE TRE ESCLUSIONI, E PERCHE' NON SONO SCORCIATOIE ──
// 1. **Il messaggio del `check`.** `check(x === 3, "«Togli i filtri» le rimette
//    tutte")` non dipende dalla lingua: quella frase la legge un umano nel
//    registro, non il browser. Si toglie l'ultima stringa della riga.
// 2. **Le suite che FORZANO la lingua** con `immaginia.lang`: si difendono da
//    sole, ed e' la soluzione giusta quando serve provare proprio il testo.
// 3. **L'elenco `AMMESSE`**, con il motivo scritto accanto a ognuna. Sono i
//    casi in cui la stessa frase italiana esiste sia nel dizionario sia
//    **scritta a mano** in una superficie che l'italiano non lo cambia mai.
//
// ⚠️ IL PUNTO 3 E' LA PARTE ONESTA DI QUESTO FILE. Un controllo puramente
// testuale non puo' sapere se una schermata usa `t()` o ha la frase dentro:
// puo' solo dire «questa frase e' anche nel dizionario». Invece di fingere una
// precisione che non ha, chiede che ogni eccezione porti una **ragione
// verificata**. Aggiungerne una senza motivo e' possibile — ma si vede.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const RADICE = process.cwd();
const CARTELLA = join(RADICE, "e2e");

// ── LE ECCEZIONI, UNA PER RIGA, COL MOTIVO ──────────────────────────────────
// `file` + `frase` (in minuscolo, come compare nel prefisso del dizionario).
const AMMESSE = [
  {
    file: "test-roadmap.mjs",
    frase: "immaginia quest",
    motivo:
      "la roadmap pubblica NON usa il dizionario: zero `t()` in `roadmap/page.tsx`, le frasi sono scritte dentro la pagina. Verificato il 7/8.",
  },
  {
    file: "test-roadmap.mjs",
    frase: "sfide della settimana",
    motivo:
      "stessa pagina e stessa verifica: `/roadmap` non chiama mai `t()`, quindi il testo non cambia con la lingua del browser.",
  },
  {
    file: "test-roadmap.mjs",
    frase: "attestati verificabili",
    motivo:
      "stessa pagina e stessa verifica: la frase e' un letterale dentro `roadmap/page.tsx`, non una chiave del dizionario.",
  },
  {
    file: "test-roadmap.mjs",
    frase: "pannello di controllo",
    motivo:
      "stessa pagina: la frase compare dentro il racconto di due voci della roadmap pubblica, scritte a mano in italiano e mai tradotte.",
  },
  {
    file: "test-analytics.mjs",
    frase: "presentazione 16:9",
    motivo:
      "il pannello Admin ha la sua mappa italiana scritta a mano (`admin-types.ts:225`, «1920x1080»), non passa dal dizionario. Verificato il 7/8.",
  },
];

const fallite = [];
let totale = 0;
const check = (ok, messaggio) => {
  totale += 1;
  console.log(ok ? "  OK" : "  FAIL", messaggio);
  if (!ok) fallite.push(messaggio);
};

// ── I prefissi delle stringhe italiane ──
// Si taglia al primo segnaposto: «Si cancella fra {n} giorni» diventa
// «Si cancella fra», che e' quello che una prova puo' aver scritto a mano.
const dizionario = readFileSync(join(RADICE, "src/lib/i18n/it.ts"), "utf8");
const prefissi = new Map();
for (const riga of dizionario.split(/\r?\n/)) {
  const m = /^\s*"([^"]+)":\s*"(.+)",?\s*$/.exec(riga);
  if (!m) continue;
  const valore = m[2].replace(/",?\s*$/, "").replace(/\\"/g, '"').trim();
  const prefisso = valore.split("{")[0].trim();
  // ⚠️ DUE SOGLIE, E LA SECONDA CONTA PIU' DELLA PRIMA. Con la sola lunghezza
  // il controllo pescava parole italiane singole e comunissime —
  // «dimensione», «pubblicato», «ripristina», «impostazioni» — che compaiono
  // ovunque per caso: diciassette segnalazioni, nessuna vera. Pretendere
  // **almeno tre parole** toglie il rumore e tiene il bersaglio: il difetto
  // del 7/8 era «Si cancella fra», che di parole ne ha tre.
  const parole = prefisso.split(/\s+/).length;
  if (prefisso.length >= 14 && parole >= 3 && !prefisso.includes("<")) {
    prefissi.set(prefisso.toLowerCase(), m[1]);
  }
}

/**
 * Toglie l'ultima stringa della riga: nel `check` e nel `console.log` e' il
 * messaggio, cioe' una frase per gli umani che nessun browser legge.
 *
 * ⚠️ ANCHE GLI APICI INVERSI. La prima versione toglieva solo le virgolette
 * doppie, e i messaggi con un valore dentro — `«specchia in orizzontale»
 * specchia davvero (flipX=${x})`, che sono la maggioranza in queste suite —
 * restavano dentro: tre segnalazioni su cinque erano quelle.
 */
const soloCodice = (riga) => {
  if (!riga.includes("check(") && !riga.includes("console.log")) return riga;
  let ultima = -1;
  let fine = -1;
  const re = /"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`/g;
  let m;
  while ((m = re.exec(riga)) !== null) {
    ultima = m.index;
    fine = re.lastIndex;
  }
  return ultima === -1 ? riga : riga.slice(0, ultima) + riga.slice(fine);
};

const ammessa = (file, prefisso) =>
  AMMESSE.some((a) => a.file === file && prefisso.includes(a.frase));

const trovate = [];
for (const file of readdirSync(CARTELLA)) {
  if (!/\.(mjs|ts)$/.test(file)) continue;
  const sorgente = readFileSync(join(CARTELLA, file), "utf8");
  // Chi forza la lingua si difende da solo.
  if (sorgente.includes("immaginia.lang")) continue;

  sorgente.split(/\r?\n/).forEach((riga, i) => {
    const nuda = riga.trim();
    if (nuda.startsWith("//") || nuda.startsWith("*")) return;
    // ⚠️ UNA RIGA CHE E' SOLO UNA STRINGA e' il messaggio di un `check` scritto
    // su piu' righe — la forma piu' comune in queste suite. Senza questa
    // riga il controllo segnalava `test-roles.mjs:145`, che e' esattamente
    // una frase per gli umani dentro un `check` la cui asserzione, una riga
    // sopra, usa gia' un `data-testid`.
    if (/^["`].*["`],?$/.test(nuda)) return;
    const codice = soloCodice(riga).toLowerCase();
    for (const [prefisso, chiave] of prefissi) {
      if (codice.includes(prefisso) && !ammessa(file, prefisso)) {
        trovate.push({ file, riga: i + 1, chiave, prefisso });
        break;
      }
    }
  });
}

console.log("\n▶ Prove agganciate a parole tradotte\n");
check(
  prefissi.size > 100,
  `il dizionario italiano si legge (${prefissi.size} frasi sorvegliate)`,
);
check(
  trovate.length === 0,
  trovate.length === 0
    ? "nessuna prova dipende da una parola tradotta"
    : `${trovate.length} prove dipendono da una parola tradotta:\n` +
      trovate
        .map((t) => `      · ${t.file}:${t.riga} — «${t.prefisso}» (${t.chiave})`)
        .join("\n") +
      "\n      Rimedio: agganciarsi a un `data-testid` o a un attributo col dato" +
      "\n      (come `data-giorni` sul conto del cestino), oppure forzare la" +
      "\n      lingua con `immaginia.lang` se e' proprio il testo che si prova." +
      "\n      Se la frase vive in una superficie italiana scritta a mano," +
      "\n      aggiungila ad `AMMESSE` in questo file, CON IL MOTIVO.",
);
// ⚠️ Un'eccezione senza motivo e' un'eccezione che nessuno potra' rivedere.
check(
  AMMESSE.every((a) => a.motivo && a.motivo.length > 30),
  `ogni eccezione porta il suo motivo (${AMMESSE.length} eccezioni)`,
);

if (fallite.length) {
  console.log(`\n✗ prove tradotte: ${totale - fallite.length}/${totale}`);
  process.exit(1);
}
console.log(`\n✓ prove tradotte: ${totale}/${totale}`);
