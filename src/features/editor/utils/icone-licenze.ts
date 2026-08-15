// ─────────────────────────────────────────────────────────────────────────────
// CHI HA DISEGNATO LE 12.294 ICONE, E CON QUALE LICENZA (#138, correzione)
//
// ── PERCHE' QUESTI DATI STANNO IN UN FILE E NON IN UNA FRASE ──
// Fino a oggi il pannello scriveva a schermo, letterale e in italiano, «Tabler
// e Bootstrap: MIT · Material: Apache 2.0». Due difetti in una riga sola: la
// leggevano in italiano anche le altre 35 lingue, e accorpava due famiglie
// sotto una licenza sola per far stare la frase piu' corta.
//
// Un obbligo di attribuzione non e' una frase: e' un ELENCO. La frase intorno
// si traduce, questi valori no — sono nomi propri e token SPDX.
//
// ── DA DOVE VENGONO I VALORI (letti nei pacchetti INSTALLATI, non sul web) ──
// `node_modules/react-icons@5.2.1`:
//   · `package.json` riga 9 → il PACCHETTO e' MIT;
//   · `LICENSE` righe 12-13 → «Icons are taken from the other projects so
//     please check each project licences accordingly»: la licenza del pacchetto
//     NON e' la licenza delle icone, ed e' il pacchetto stesso a dirlo;
//   · `LICENSE` righe 91-92 → Tabler Icons, MIT;
//   · `LICENSE` righe 55-56 → Bootstrap Icons, MIT;
//   · `LICENSE` righe 28-29 → Material Design icons, Apache License Version 2.0;
//   · `README.md` righe 76, 85, 97 → le versioni e i conteggi qui sotto.
//
// 5.237 + 2.716 + 4.341 = 12.294, che e' il numero gia' scritto nel pannello e
// gia' provato da `e2e/smoke-icone-libreria.mjs`.
// ─────────────────────────────────────────────────────────────────────────────

export type FamigliaIcone = {
  /** Il prefisso dei nomi in `react-icons` (`TbCloud`, `BsCloud`, `MdCloud`). */
  prefisso: string;
  /** Il sottomodulo importato a richiesta dal pannello. */
  modulo: string;
  /** Il nome del progetto a monte, come lo scrive il progetto stesso. */
  nome: string;
  /** Token SPDX, ESATTO: si mostra cosi', non si traduce e non si abbrevia. */
  licenza: string;
  /** Quante icone porta, dal README del pacchetto installato. */
  icone: number;
};

/** Chi ridistribuisce: la sua licenza copre il CODICE, non i disegni. */
export const PACCHETTO_ICONE = { nome: "react-icons", licenza: "MIT" } as const;

export const FAMIGLIE_ICONE: readonly FamigliaIcone[] = [
  { prefisso: "Tb", modulo: "react-icons/tb", nome: "Tabler Icons", licenza: "MIT", icone: 5237 },
  { prefisso: "Bs", modulo: "react-icons/bs", nome: "Bootstrap Icons", licenza: "MIT", icone: 2716 },
  {
    prefisso: "Md",
    modulo: "react-icons/md",
    nome: "Material Design Icons",
    licenza: "Apache-2.0",
    icone: 4341,
  },
];

/**
 * L'elenco che va dentro la frase tradotta, al posto di `{famiglie}`.
 *
 * ⚠️ NON si accorpano due famiglie che hanno la stessa licenza. «Tabler e
 * Bootstrap: MIT» era piu' corto e diceva una cosa diversa: che le due licenze
 * sono la stessa cosa. Sono due licenze distinte, di due progetti distinti, che
 * oggi hanno lo stesso nome.
 */
export const ELENCO_LICENZE_ICONE = FAMIGLIE_ICONE.map(
  (famiglia) => famiglia.nome + ": " + famiglia.licenza,
).join(" · ");

/** Il totale dichiarato dal pannello, derivato invece che riscritto a mano. */
export const TOTALE_ICONE = FAMIGLIE_ICONE.reduce((somma, f) => somma + f.icone, 0);
