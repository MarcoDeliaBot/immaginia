#!/usr/bin/env node
// ==========================================================================
// IL CANCELLO DELLA GRAFICA - in SOLA SEGNALAZIONE
// ==========================================================================
// Conta i numeri scritti a mano nelle schermate (misure del testo a pixel
// fissi, mezzi pixel, colori fuori dal tema, bottoni grezzi, raggi e ombre
// arbitrari), li confronta con il riferimento e dice se sono saliti.
//
// NON FA FALLIRE NIENTE: esce sempre con 0. Finche' e' in sola segnalazione
// non deve poter bloccare una pubblicazione. Serve a mostrare il verso in
// cui si muovono i numeri, non a sbarrare la strada.
//
// Si legge con:  npm run check:grafica
// Il riferimento sta in scripts/grafica-riferimento.json e nasce da solo
// alla prima corsa.
// ==========================================================================
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative, basename, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RADICE = fileURLToPath(new URL('..', import.meta.url));
const SORGENTE = join(RADICE, 'src');
const RIFERIMENTO = join(RADICE, 'scripts', 'grafica-riferimento.json');

// -- I file che contengono DATI, non interfaccia ---------------------------
// I cataloghi dei prodotti sono elenchi di roba da vendere: i colori scritti
// dentro sono il PRODOTTO, non lo stile della pagina. Non sono difetti.
// Vale SOLO per la misura dei colori scritti a mano.
// NOTA: qr-sidebar NON e' in questo elenco, ed e' voluto: e' interfaccia.
const CARTELLE_DATI = ['src/features/editor/catalogs/'];
const NOMI_DATI = [
  'text-presets', 'decor', 'product-mockups', 'text-effects',
  'editor-shape-factories', 'buttons', 'planner-style', 'progetto-completo',
];

function eDati(rel) {
  const r = rel.split('\\').join('/');
  if (CARTELLE_DATI.some((c) => r.includes(c))) return true;
  return NOMI_DATI.includes(basename(r, extname(r)));
}

function raccogli(cartella, trovati) {
  let voci;
  try { voci = readdirSync(cartella, { withFileTypes: true }); }
  catch { return trovati; }
  for (const v of voci) {
    if (v.name === 'node_modules' || v.name.startsWith('.')) continue;
    const pieno = join(cartella, v.name);
    if (v.isDirectory()) raccogli(pieno, trovati);
    else if (v.name.endsWith('.tsx')) trovati.push(pieno);
  }
  return trovati;
}

// -- Le sette misure -------------------------------------------------------
// Ogni misura ha: come si cerca, se raccoglie i VALORI distinti o conta le
// occorrenze, e se salta i file di dati.
const TESTO_PX   = /\btext-\[(-?[0-9]*\.?[0-9]+)px\]/g;
const ESADECIMALE= /#[0-9a-fA-F]{3,8}\b/g;
const RGB        = /\brgba?\s*\(/g;
const BOTTONE    = /<button\b/g;
const FUORI_TEMA = [
  ['bg-white',  /\bbg-white\b/g],
  ['bg-black',  /\bbg-black\b/g],
  ['bg-grigi',  /\bbg-(?:gray|slate|zinc|neutral|stone)-\d{2,3}\b/g],
  ['text-white',/\btext-white\b/g],
  ['text-black',/\btext-black\b/g],
  ['text-grigi',/\btext-(?:gray|slate|zinc|neutral|stone)-\d{2,3}\b/g],
];
const RAGGIO_ARB = /\brounded-\[([^\]]+)\]/g;
const OMBRA_ARB  = /\bshadow-\[([^\]]+)\]/g;

function conta(testo, regex) {
  regex.lastIndex = 0;
  let n = 0;
  while (regex.exec(testo) !== null) n += 1;
  return n;
}

function valori(testo, regex, dentro) {
  regex.lastIndex = 0;
  let m;
  let n = 0;
  while ((m = regex.exec(testo)) !== null) { dentro.add(m[1]); n += 1; }
  return n;
}

function misura() {
  const file = raccogli(SORGENTE, []);
  const esito = {
    fileLetti: file.length,
    fileSaltatiPerColori: 0,
    testoPx: { occorrenze: 0, file: new Set(), valori: new Set() },
    mezziPx: { occorrenze: 0, valori: new Set() },
    coloriAMano: { occorrenze: 0, file: new Set() },
    bottoni: { occorrenze: 0, file: new Set() },
    fuoriTema: { occorrenze: 0, file: new Set(), voci: {} },
    raggi: { occorrenze: 0, valori: new Set() },
    ombre: { occorrenze: 0, valori: new Set() },
  };
  for (const [nome] of FUORI_TEMA) esito.fuoriTema.voci[nome] = 0;

  for (const percorso of file) {
    const rel = relative(RADICE, percorso).split('\\').join('/');
    let testo;
    try { testo = readFileSync(percorso, 'utf8'); } catch { continue; }

    // 1 e 2 - le misure del testo a pixel fissi, e i mezzi pixel
    const trovatiPx = new Set();
    const n1 = valori(testo, TESTO_PX, trovatiPx);
    if (n1 > 0) {
      esito.testoPx.occorrenze += n1;
      esito.testoPx.file.add(rel);
      for (const v of trovatiPx) {
        esito.testoPx.valori.add(v);
        if (v.includes('.')) esito.mezziPx.valori.add(v);
      }
      TESTO_PX.lastIndex = 0;
      let m;
      while ((m = TESTO_PX.exec(testo)) !== null) {
        if (m[1].includes('.')) esito.mezziPx.occorrenze += 1;
      }
    }

    // 3 - i colori scritti a mano, ma solo nell'interfaccia
    if (eDati(rel)) {
      esito.fileSaltatiPerColori += 1;
    } else {
      let n3 = 0;
      ESADECIMALE.lastIndex = 0;
      let m;
      while ((m = ESADECIMALE.exec(testo)) !== null) {
        const cifre = m[0].length - 1;
        if (cifre === 3 || cifre === 4 || cifre === 6 || cifre === 8) n3 += 1;
      }
      n3 += conta(testo, RGB);
      if (n3 > 0) { esito.coloriAMano.occorrenze += n3; esito.coloriAMano.file.add(rel); }
    }

    // 4 - i bottoni grezzi
    const n4 = conta(testo, BOTTONE);
    if (n4 > 0) { esito.bottoni.occorrenze += n4; esito.bottoni.file.add(rel); }

    // 5 - i colori che non seguono il tema
    let n5 = 0;
    for (const [nome, regex] of FUORI_TEMA) {
      const q = conta(testo, regex);
      esito.fuoriTema.voci[nome] += q;
      n5 += q;
    }
    if (n5 > 0) { esito.fuoriTema.occorrenze += n5; esito.fuoriTema.file.add(rel); }

    // 6 e 7 - raggi e ombre arbitrari
    esito.raggi.occorrenze += valori(testo, RAGGIO_ARB, esito.raggi.valori);
    esito.ombre.occorrenze += valori(testo, OMBRA_ARB, esito.ombre.valori);
  }
  return esito;
}

// -- I numeri che si confrontano col riferimento ---------------------------
const ETICHETTE = {
  testo_pixel_fissi:        'misure del testo a pixel fisso  text-[..px]',
  testo_pixel_fissi_valori: '  di cui misure DIVERSE fra loro',
  mezzi_pixel:              'mezzi pixel  text-[..,5px]',
  mezzi_pixel_valori:       '  di cui misure DIVERSE fra loro',
  colori_a_mano:            'colori scritti a mano  #rrggbb / rgb()  (senza i cataloghi)',
  bottoni_grezzi:           'bottoni grezzi  <button',
  colori_fuori_tema:        'colori che non seguono il tema  bg-white, text-gray-...',
  raggi_arbitrari_valori:   'raggi arbitrari DIVERSI in pixel  rounded-[..px]',
  raggi_arbitrari_altre_unita: '  piu\' altri raggi arbitrari NON in pixel (rem, %, inherit)',
  ombre_arbitrarie_valori:  'ombre arbitrarie DIVERSE  shadow-[..]',
};

function numeri(e) {
  return {
    testo_pixel_fissi: e.testoPx.occorrenze,
    testo_pixel_fissi_valori: e.testoPx.valori.size,
    mezzi_pixel: e.mezziPx.occorrenze,
    mezzi_pixel_valori: e.mezziPx.valori.size,
    colori_a_mano: e.coloriAMano.occorrenze,
    bottoni_grezzi: e.bottoni.occorrenze,
    colori_fuori_tema: e.fuoriTema.occorrenze,
    raggi_arbitrari_valori: [...e.raggi.valori].filter((v) => /px$/.test(v.trim())).length,
    raggi_arbitrari_altre_unita: [...e.raggi.valori].filter((v) => !/px$/.test(v.trim())).length,
    ombre_arbitrarie_valori: e.ombre.valori.size,
  };
}

function ordinati(insieme) {
  return [...insieme].sort((a, b) => Number(a) - Number(b) || String(a).localeCompare(String(b)));
}

function principale() {
  const e = misura();
  const ora = numeri(e);

  console.log('');
  console.log('=========================================================');
  console.log(' I NUMERI DELLA GRAFICA - sola segnalazione, non blocca');
  console.log('=========================================================');
  console.log(' letti ' + e.fileLetti + ' file .tsx sotto src/');
  console.log(' saltati ' + e.fileSaltatiPerColori + ' file di catalogo nella misura dei colori');
  console.log('');
  for (const chiave of Object.keys(ETICHETTE)) {
    console.log('   ' + String(ora[chiave]).padStart(6) + '  ' + ETICHETTE[chiave]);
  }
  console.log('');
  console.log(' in quanti file:');
  console.log('   testo a pixel fisso ....... ' + e.testoPx.file.size);
  console.log('   colori scritti a mano ..... ' + e.coloriAMano.file.size);
  console.log('   bottoni grezzi ............ ' + e.bottoni.file.size);
  console.log('   colori fuori tema ......... ' + e.fuoriTema.file.size);
  console.log('');
  console.log(' i colori fuori tema, voce per voce:');
  for (const [nome, quanti] of Object.entries(e.fuoriTema.voci)) {
    console.log('   ' + String(quanti).padStart(6) + '  ' + nome);
  }
  console.log('');
  console.log(' i mezzi pixel, uno per uno:  ' + (ordinati(e.mezziPx.valori).join('  ') || 'nessuno'));
  console.log('');
  // -- il confronto col riferimento ----------------------------------------
  let prima = null;
  if (existsSync(RIFERIMENTO)) {
    try { prima = JSON.parse(readFileSync(RIFERIMENTO, 'utf8')); }
    catch { prima = null; console.log(' il riferimento non si legge: lo rifaccio da capo'); }
  }

  if (!prima || !prima.numeri) {
    const nuovo = {
      generato: new Date().toISOString().slice(0, 10),
      nota: 'Il punto di partenza della revisione grafica. Questi numeri devono SCENDERE. Chi li fa salire se ne accorge qui.',
      numeri: ora,
    };
    writeFileSync(RIFERIMENTO, JSON.stringify(nuovo, null, 2) + '\n');
    console.log(' PRIMA CORSA: ho appena creato il riferimento in');
    console.log('   scripts/grafica-riferimento.json');
    console.log(' Da adesso ogni corsa dira\' se un numero e\' salito o sceso.');
    console.log('');
    return;
  }

  let peggiorati = 0;
  let migliorati = 0;
  const righe = [];
  for (const chiave of Object.keys(ETICHETTE)) {
    const era = prima.numeri[chiave];
    const adesso = ora[chiave];
    if (typeof era !== 'number') { righe.push('   NUOVO       ' + chiave + ': ' + adesso + ' (non c\'era nel riferimento)'); continue; }
    const delta = adesso - era;
    if (delta > 0) { peggiorati += 1; righe.push('   PEGGIORATO  ' + chiave + ': da ' + era + ' a ' + adesso + '  (+' + delta + ')'); }
    else if (delta < 0) { migliorati += 1; righe.push('   MIGLIORATO  ' + chiave + ': da ' + era + ' a ' + adesso + '  (' + delta + ')'); }
  }

  console.log(' confronto con il riferimento del ' + (prima.generato || 'giorno ignoto') + ':');
  if (righe.length === 0) {
    console.log('   tutto fermo: nessun numero e\' cambiato');
  } else {
    for (const r of righe) console.log(r);
  }
  console.log('');
  if (peggiorati > 0) {
    console.log(' ATTENZIONE: ' + peggiorati + ' misura/e PEGGIORATA/E.');
    console.log(' Il cancello e\' in sola segnalazione e non blocca niente,');
    console.log(' ma questi numeri devono scendere, non salire.');
  } else if (migliorati > 0) {
    console.log(' Bene: ' + migliorati + ' misura/e MIGLIORATA/E, nessuna peggiorata.');
    console.log(' Quando il lavoro e\' fuso, si riscrive il riferimento con:');
    console.log('   node scripts/check-grafica.mjs --aggiorna-riferimento');
  }
  console.log('');
}

// -- avvio -----------------------------------------------------------------
// Qualunque cosa succeda, si esce con 0: in sola segnalazione questo
// controllo non deve poter fermare nessuno.
try {
  if (process.argv.includes('--aggiorna-riferimento') && existsSync(RIFERIMENTO)) {
    const e = misura();
    const vecchio = JSON.parse(readFileSync(RIFERIMENTO, 'utf8'));
    vecchio.generato = new Date().toISOString().slice(0, 10);
    vecchio.numeri = numeri(e);
    writeFileSync(RIFERIMENTO, JSON.stringify(vecchio, null, 2) + '\n');
    console.log('riferimento riscritto con i numeri di oggi');
  } else {
    principale();
  }
} catch (errore) {
  console.log('il cancello della grafica non e\' riuscito a contare: ' + (errore && errore.message));
  console.log('non blocca niente lo stesso.');
}
process.exitCode = 0;
