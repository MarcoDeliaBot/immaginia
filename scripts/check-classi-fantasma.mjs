#!/usr/bin/env node
// ==========================================================================
// IL CANCELLO DELLE CLASSI FANTASMA
// ==========================================================================
// Cerca le classi che il sorgente SCRIVE e che il foglio di stile costruito
// NON contiene: si leggono bene, passano il lint, passano `tsc` — e non
// dipingono niente.
//
// Perche' esiste. Il 23/8 `quest-panel.tsx` scriveva `bg-palcoscenico/15` in
// nove punti, e nel CSS quella regola non c'era. Il motivo sta nella FORMA
// del token: `--palcoscenico` e' dichiarato come colore INTERO e in
// `tailwind.config.ts` si consuma con `var(--palcoscenico)`. Misurato con
// Tailwind 3.4.19, un token di quella forma PERDE tutte le classi con
// l'alfa — `bg-X/10`, `border-X/40`, `text-X/[0.03]` non vengono emesse
// affatto, in silenzio. Con la terna HSL, o con la forma `<alpha-value>`,
// vengono emesse.
//
// I fratelli erano 31 su due token (`palcoscenico` 28, `adm-fg` 3), sparsi
// su 13 file: nessuno si vedeva, perche' una velatura che non c'e' non
// rompe niente — lascia solo il fondo di sotto. E' il difetto peggiore che
// esista in un foglio di stile.
//
// Si lancia con:   npm run test:classi-fantasma
// Esce 1 se trova una classe senza regola. E' un cancello vero, non una
// segnalazione: il difetto che cerca e' invisibile finche' non lo si misura.
//
// ⚠️ Guarda SOLO le classi costruite sui token del progetto (quelli
// dichiarati in `theme.extend.colors`). La tavolozza di serie di Tailwind
// (`slate`, `violet`, `white`) non la tocca: quella l'alfa la regge sempre,
// e includerla riempirebbe il cancello di rumore senza aggiungere una
// riga di verita'.
//
// ⚠️ NON conta niente che contino gia' `check-grafica.mjs` (i colori
// scritti a mano) o `check-ruoli-colore.mjs` (il token giusto nel posto
// sbagliato). Li' il colore esiste e si vede; qui NON ESISTE. Tre famiglie
// diverse, tre numeri che non si toccano.
// ==========================================================================
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
import resolveConfig from 'tailwindcss/resolveConfig.js';

const RADICE = fileURLToPath(new URL('..', import.meta.url));
const SORGENTE = join(RADICE, 'src');

// ── I posti in cui una classe porta un colore ─────────────────────────────
const PREFISSI = [
  'bg', 'text', 'border', 'ring', 'divide', 'outline', 'shadow',
  'fill', 'stroke', 'from', 'via', 'to', 'decoration', 'accent',
  'caret', 'placeholder',
];

// ==========================================================================
// 1. I token del progetto, letti dalla CONFIGURAZIONE VERA
// ==========================================================================
// Non riscritti a mano qui: cosi' un token nuovo entra nel cancello da solo,
// il giorno stesso in cui qualcuno lo dichiara.
const { default: configGrezza } = await import(join(RADICE, 'tailwind.config.ts'));
const config = resolveConfig(configGrezza);

const estesi = configGrezza?.theme?.extend?.colors ?? {};
function appiattisci(oggetto, prefisso = '') {
  const fuori = new Map();
  for (const [chiave, valore] of Object.entries(oggetto)) {
    const nome = chiave === 'DEFAULT' ? prefisso : (prefisso ? `${prefisso}-${chiave}` : chiave);
    if (valore && typeof valore === 'object') {
      for (const [k, v] of appiattisci(valore, nome)) fuori.set(k, v);
    } else if (typeof valore === 'string' && nome) {
      fuori.set(nome, valore);
    }
  }
  return fuori;
}
const TOKEN = appiattisci(estesi);
if (TOKEN.size === 0) {
  console.error('CANCELLO ROTTO: nessun token letto da tailwind.config.ts.');
  process.exit(2);
}

// ── Il controllo POSITIVO del cancello ────────────────────────────────────
// Un cancello che non sa piu' leggere il CSS direbbe «tutto a posto» su
// qualunque cosa. Prima di fidarsi della risposta, gli si fa vedere una
// classe che DEVE esserci e una che NON PUO' esserci.
// La seconda sonda viva ha l'alfa ARBITRARIA fra parentesi quadre, e non e'
// un doppione: nel CSS diventa `.bg-primary\\/\\[0\\.07\\]`, cioe' l'unico caso in
// cui il nome della classe porta dentro di se' delle barre rovesce. La prima
// stesura di questo cancello le leggeva male e dichiarava fantasma una classe
// viva. Una sonda che non attraversa quella strada non la sorveglia.
const SONDE_VIVE = ['bg-primary/10', 'bg-primary/[0.07]'];
const SONDA_MORTA = 'bg-token-che-non-esiste-mai/15';

// ==========================================================================
// 2. Le classi scritte nel sorgente
// ==========================================================================
function raccogli(cartella, trovati = []) {
  for (const v of readdirSync(cartella, { withFileTypes: true })) {
    if (v.name === 'node_modules' || v.name.startsWith('.')) continue;
    const pieno = join(cartella, v.name);
    if (v.isDirectory()) raccogli(pieno, trovati);
    else if (/\.(ts|tsx)$/.test(v.name)) trovati.push(pieno);
  }
  return trovati;
}

// Il nome del token puo' contenere trattini (`adm-ok-bordo`, `rm-corso-2`),
// quindi non si spezza sul trattino: si prova il token piu' LUNGO che
// combacia. Altrimenti `bg-adm-ok-bordo/40` verrebbe letto come token
// `adm` — che non esiste — e il cancello starebbe zitto.
const NOMI = [...TOKEN.keys()].sort((a, b) => b.length - a.length);
const RE = new RegExp(
  `(?:^|[^a-zA-Z0-9_:-])((?:${PREFISSI.join('|')})-([a-zA-Z0-9-]+))(\\/(?:\\[[^\\]\\s]+\\]|[0-9.]+))?(?![a-zA-Z0-9_-])`,
  'g',
);

const scritte = new Map(); // classe base -> [ "file:riga", ... ]
for (const file of raccogli(SORGENTE)) {
  const rel = relative(RADICE, file).split('\\').join('/');
  readFileSync(file, 'utf8').split('\n').forEach((riga, i) => {
    for (const m of riga.matchAll(RE)) {
      const [, senzaAlfa, coda] = m;
      const alfa = m[3] ?? '';
      const prefisso = PREFISSI.find((p) => senzaAlfa.startsWith(`${p}-`));
      if (!prefisso) continue;
      const resto = senzaAlfa.slice(prefisso.length + 1);
      const token = NOMI.find((n) => n === resto);
      if (!token) continue;
      const classe = `${prefisso}-${token}${alfa}`;
      if (!scritte.has(classe)) scritte.set(classe, []);
      scritte.get(classe).push(`${rel}:${i + 1}`);
    }
  });
}

// ==========================================================================
// 3. Il CSS COSTRUITO — con la configurazione vera, non con una finta
// ==========================================================================
// Si costruisce sul contenuto vero del progetto: e' il foglio che parte
// online, non una riproduzione. Alle sue classi si aggiungono le due sonde,
// perche' il controllo positivo deve passare per la stessa strada.
const sonde = [...SONDE_VIVE, SONDA_MORTA].join(' ');
const contenuto = [
  ...(config.content?.files ?? config.content ?? []),
  { raw: sonde, extension: 'html' },
];

const css = await postcss([
  tailwindcss({ ...configGrezza, content: contenuto }),
]).process('@tailwind base;@tailwind components;@tailwind utilities;', { from: undefined });

// Ogni nome di classe che compare in un selettore, ripulito dagli scudi.
const NEL_CSS = new Set();
css.root.walkRules((regola) => {
  for (const sel of regola.selectors) {
    // ⚠️ `\\.` PRIMA della classe negata, e la barra rovescia esclusa da
    // quest'ultima. Al contrario, in `.bg-su-scuro\\/\\[0\\.03\\]` la barra
    // rovescia verrebbe mangiata come carattere qualunque e il nome si
    // troncherebbe a `bg-su-scuro/`: il cancello griderebbe al fantasma su una
    // classe che nel CSS c'e' eccome. Preso con un controllo sui byte grezzi.
    for (const m of sel.matchAll(/\.((?:\\.|[^\s.,{}()[\]:>+~\\])+)/g)) {
      NEL_CSS.add(m[1].replace(/\\/g, ''));
    }
  }
});

// Una classe scritta senza varianti puo' comparire nel CSS solo dentro una
// variante (`hover:bg-X/10` emette `.hover\:bg-X\/10:hover` e basta): vale
// lo stesso, la regola esiste.
const BASI = new Set();
for (const nome of NEL_CSS) {
  BASI.add(nome);
  const taglio = nome.lastIndexOf(':');
  if (taglio > -1) BASI.add(nome.slice(taglio + 1));
}

// ── Il controllo positivo, prima di credere a qualunque risposta ──────────
const viveMancanti = SONDE_VIVE.filter((c) => !BASI.has(c));
if (viveMancanti.length > 0 || BASI.has(SONDA_MORTA)) {
  console.error('*** CANCELLO ROTTO: la misura non vale. ***');
  for (const c of SONDE_VIVE) {
    console.error(`  sonda VIVA  «${c}»  attesa presente -> ${BASI.has(c) ? 'presente' : 'ASSENTE'}`);
  }
  console.error(`  sonda MORTA «${SONDA_MORTA}» attesa assente  -> ${BASI.has(SONDA_MORTA) ? 'PRESENTE' : 'assente'}`);
  console.error('  Se la sonda viva e\' assente, il CSS non e\' stato costruito o i selettori');
  console.error('  non si leggono piu\' come prima: aggiusta il cancello, non il sorgente.');
  process.exit(2);
}

// ==========================================================================
// 4. Il verdetto
// ==========================================================================
const fantasmi = [...scritte.entries()]
  .filter(([classe]) => !BASI.has(classe))
  .sort((a, b) => b[1].length - a[1].length);

console.log(`Token del progetto: ${TOKEN.size}`);
console.log(`Classi sui token scritte nel sorgente: ${scritte.size}`);
console.log(`Controllo positivo: ${SONDE_VIVE.map((c) => `«${c}»`).join(' e ')} presenti, «${SONDA_MORTA}» assente — lo strumento legge.`);

if (fantasmi.length === 0) {
  console.log('\nOK: ogni classe scritta sui token del progetto ha la sua regola nel CSS.');
  process.exit(0);
}

const punti = fantasmi.reduce((n, [, dove]) => n + dove.length, 0);
console.error(`\n*** ${fantasmi.length} CLASSI FANTASMA, in ${punti} punti ***`);
console.error('Queste classi sono scritte nel sorgente e NON hanno nessuna regola nel CSS');
console.error('costruito: si leggono bene, passano il lint e passano tsc — e non dipingono\nniente.\n');

for (const [classe, dove] of fantasmi) {
  const prefisso = PREFISSI.find((p) => classe.startsWith(`${p}-`));
  const token = classe.slice(prefisso.length + 1).replace(/\/.*$/, '');
  const forma = TOKEN.get(token);
  console.error(`  ${classe}   (${dove.length} punti)`);
  console.error(`     il token «${token}» e' dichiarato:  ${forma}`);
  for (const d of dove.slice(0, 10)) console.error(`     ${d}`);
  if (dove.length > 10) console.error(`     ...e altri ${dove.length - 10}`);
  console.error('');
}

console.error('COME SI RIPARA — due strade, e la scelta non e\' di gusto:');
console.error('  (a) si da\' al TOKEN una forma che regge l\'alfa, in tailwind.config.ts:');
console.error('        "hsl(var(--x))"  se --x e\' una terna HSL;');
console.error('        "color-mix(in srgb, var(--x) calc(<alpha-value> * 100%), transparent)"');
console.error('        se --x e\' un colore intero e deve restarlo.');
console.error('      ⚠️ Cambia OGNI posto in cui quel token e\' usato: misura i pixel prima');
console.error('      e dopo, giorno e notte, e dimostra che nient\'altro si e\' mosso.');
console.error('  (b) oppure si scrive la velatura in un modo che esiste davvero.');
process.exit(1);
