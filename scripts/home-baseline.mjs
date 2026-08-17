// ─────────────────────────────────────────────────────────────────────────────
// RIGENERA LA FOTOGRAFIA DELLA HOMEPAGE (voce 44).
//
//   node --import tsx scripts/home-baseline.mjs
//
// ⚠️ **Rigenerarla per far passare una prova rossa vuol dire benedire una
// regressione.** Questo strumento stampa PRIMA l'elenco di tutte le differenze
// rispetto alla fotografia attuale, lingua per lingua, e scrive il file solo
// con `--scrivi`. Chi lo lancia deve poter dire, per ogni riga stampata, da
// quale lavoro viene: se non lo sa, la risposta è che la home è cambiata senza
// che nessuno l'abbia chiesto.
//
// ⚠️ Esisteva il comando ma non lo strumento: `tests/home-baseline-13-8.json`
// citava questo file dal 13/8 e il file non c'era (scritto il 17/8). Una
// procedura che nomina un comando inesistente è peggio di una che non ne
// nomina nessuno: chi la legge crede di avere una via e la scopre chiusa nel
// momento in cui gli serve.
// ─────────────────────────────────────────────────────────────────────────────
import fs from "node:fs";
import path from "node:path";

const RADICE = process.cwd();
const DESTINAZIONE = path.join(RADICE, "tests/home-baseline-13-8.json");

const { LANDING_LOCALE_CODES, localizeLandingHtml } = await import(
  path.join(RADICE, "src/lib/landing-locales.ts")
);
const { applicaEditorialeCompleto } = await import(
  path.join(RADICE, "src/lib/landing-editorial.ts")
);
const { applicaSezioniHome } = await import(
  path.join(RADICE, "src/lib/home-sezioni-html.ts")
);

const GREZZA = fs.readFileSync(
  path.join(RADICE, "src/app/(marketing)/_landing.html"),
  "utf8",
);

/** Un carattere che nell'HTML non c'è: separa i pezzi fra un tag e l'altro. */
const SEPARATORE = String.fromCharCode(1);

const testoVisibile = (html) =>
  html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<svg[\s\S]*?<\/svg>/g, " ")
    .replace(/<[^>]+>/g, SEPARATORE)
    .split(SEPARATORE)
    .map((pezzo) => pezzo.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join(" | ");

const collegamenti = (html) =>
  [...html.matchAll(/<a\b[^>]*href="([^"]*)"/g)].map((m) => m[1]).join(" | ");

// Il modello vuoto: nessuna riscrittura. È il punto della fotografia — la home
// come la vede chi non ha mai toccato il pannello.
const VUOTO = { testi: {}, azioni: {}, immagini: {}, ordine: [], nascoste: [] };

const lingue = {};
for (const lingua of LANDING_LOCALE_CODES) {
  let html = GREZZA.replaceAll("4.000+ template", "10 template reali");
  html = localizeLandingHtml(html, lingua, 10);
  html = applicaEditorialeCompleto(html, lingua);
  html = applicaSezioniHome(html, VUOTO, lingua);
  lingue[lingua] = { testo: testoVisibile(html), href: collegamenti(html) };
}

// ── Che cosa cambierebbe ────────────────────────────────────────────────────
const precedente = fs.existsSync(DESTINAZIONE)
  ? JSON.parse(fs.readFileSync(DESTINAZIONE, "utf8"))
  : { lingue: {} };

let differenze = 0;
for (const lingua of Object.keys(lingue)) {
  for (const campo of ["testo", "href"]) {
    const prima = (precedente.lingue[lingua]?.[campo] ?? "").split(" | ");
    const ora = lingue[lingua][campo].split(" | ");
    for (let i = 0; i < Math.max(prima.length, ora.length); i += 1) {
      if (prima[i] === ora[i]) continue;
      differenze += 1;
      console.log(
        `${lingua}/${campo} pezzo ${i}\n   prima: ${JSON.stringify(prima[i])}\n   ora  : ${JSON.stringify(ora[i])}`,
      );
      break;
    }
  }
}
console.log(`\n${Object.keys(lingue).length} lingue · ${differenze} differenze`);

if (!process.argv.includes("--scrivi")) {
  console.log(
    differenze
      ? "\nNon ho scritto niente. Se ogni differenza qui sopra ha un padre noto, rilancia con --scrivi."
      : "\nNiente da aggiornare.",
  );
  process.exit(0);
}

fs.writeFileSync(
  DESTINAZIONE,
  `${JSON.stringify(
    {
      _avvertenza: precedente._avvertenza,
      _misura: precedente._misura,
      lingue,
    },
    null,
    1,
  )}\n`,
);
console.log(`\nScritto ${path.relative(RADICE, DESTINAZIONE)}.`);
