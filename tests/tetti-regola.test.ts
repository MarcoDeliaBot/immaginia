// LA PROVA DELLA REGOLA DEI TETTI (incarico 49, 1/9/2026).
//
// ── PERCHÉ ESISTE ──
// Il 41 l'ha misurato: i tetti del cancello non seguono tutti la stessa
// regola. Il tetto raw del peso d'apertura è fermo dal 9/8 mentre il gzip
// dello stesso identico pacchetto è stato alzato cinque volte in due giorni;
// la discesa del cricchetto di social.ts (1.094 → 1.082, voce 272) è avvenuta
// su un ramo mai fuso e main non l'ha incassata. Il problema non sono i
// numeri: è che la regola non era scritta da nessuna parte, e chi cambia un
// tetto non sa che forma deve avere la sua motivazione.
//
// La regola ora sta scritta IN CANCELLO, sopra il primo tetto di
// `scripts/check-quality-budgets.mjs`. Questa prova la tiene viva: diventa
// rossa se un tetto viene cambiato SENZA la motivazione nella forma che la
// regola pretende, nei due posti dove la motivazione vive già da sempre:
//   · il commento accanto al numero (`perché:` + voce/commit) — per la
//     modifica ancora non committata;
//   · la riga `tetto: <etichetta> <da> → <a> — <perché> (voce …)` nel
//     messaggio di commit — per ogni commit che muove un tetto dopo la nascita
//     di questa prova;
//   · per le COPPIE sulla stessa cosa (raw/gzip del peso d'apertura), la riga
//     `tetto:` nomina ENTRAMBI anche quando uno resta fermo.
//
// ── CONTROPROVA NEI DUE SENSI (fatta in sede, incarico 49) ──
// 1. si cambia un tetto nell'albero senza commento → rossa sul criterio
//    giusto («senza la motivazione accanto al numero»);
// 2. si aggiunge il `perché:` accanto al numero → verde;
// 3. si committa il cambio con messaggio senza la riga `tetto:` → rossa
//    («senza la riga tetto: nel messaggio»);
// 4. si riscrive il messaggio con la riga `tetto:` completa → verde.
// Alla fine della controprova il tetto è tornato al valore di partenza:
// l'incarico non muove nessun numero.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import assert from "node:assert/strict";
import { describe, it } from "node:test";

const RADICE = join(dirname(fileURLToPath(import.meta.url)), "..");
const CANCELLO = join("scripts", "check-quality-budgets.mjs");
const PROVA = join("tests", "tetti-regola.test.ts");
// ⚠️ git vuole le barre normali anche su Windows: un percorso con backslash
// nel pathspec non matcha niente, il log esce vuoto e la prova che guarda la
// storia diventa sorda restando verde — preso dalla controprova stessa.
const CANCELLO_GIT = CANCELLO.replace(/\\/g, "/");
const PROVA_GIT = PROVA.replace(/\\/g, "/");

const git = (args: string[]): string =>
  execFileSync("git", args, { cwd: RADICE, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

/** Legge un argomento `check( … )` rispettando stringhe, template, profondità
 * di parentesi E COMMENTI. I commenti vanno saltati esplicitamente: un
 * `perché:` scritto fra gli argomenti — la forma stessa che la regola pretende
 * — contiene apostrofi, virgolette e parentesi che altrimenti corrompono il
 * riconoscimento e fanno sparire il tetto dalla mappa (preso in controprova). */
const argomentiDiCheck = (sorgente: string, da: number): string[] | null => {
  const args: string[] = [];
  let profondità = 1;
  let i = da;
  let inizioArg = i;
  let aperta: string | null = null;
  while (i < sorgente.length && profondità > 0) {
    const c = sorgente[i] as string;
    if (aperta) {
      if (c === "\\") {
        i += 2;
        continue;
      }
      if (c === aperta) aperta = null;
      i += 1;
      continue;
    }
    if (c === "/" && sorgente[i + 1] === "/") {
      const rigaDopo = sorgente.indexOf("\n", i);
      i = rigaDopo === -1 ? sorgente.length : rigaDopo + 1;
      inizioArg = i;
      continue;
    }
    if (c === "/" && sorgente[i + 1] === "*") {
      const fine = sorgente.indexOf("*/", i + 2);
      i = fine === -1 ? sorgente.length : fine + 2;
      continue;
    }
    if (c === '"' || c === "'" || c === "`") {
      aperta = c;
      i += 1;
      continue;
    }
    if (c === "(" || c === "[" || c === "{") profondità += 1;
    else if (c === ")" || c === "]" || c === "}") {
      profondità -= 1;
      if (profondità === 0) {
        // l'ultimo argomento, prima della chiusura, va EMESSO: senza di lui
        // i tetti scritti in linea (`check(…, 238)`) sparivano dalla mappa
        args.push(sorgente.slice(inizioArg, i));
        break;
      }
    } else if (c === "," && profondità === 1) {
      args.push(sorgente.slice(inizioArg, i));
      inizioArg = i + 1;
    }
    i += 1;
  }
  return profondità === 0 ? args : null;
};

/** I TETTI del cancello: le etichette e i massimi numerici delle chiamate
 * `check(etichetta, misura, massimo)`. I controlli strutturali (massimo non
 * numerico) non sono tetti e restano fuori. */
export const estraiTetti = (sorgente: string): Map<string, number> => {
  const tetti = new Map<string, number>();
  const re = /(^|[^\w])check\(/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(sorgente))) {
    const args = argomentiDiCheck(sorgente, m.index + m[0].length);
    if (!args || args.length < 3) continue;
    const etichetta = args[0]?.trim().replace(/^["'`]|["'`]$/g, "");
    const massimo = args[2]?.trim();
    if (!etichetta || !massimo || !/^\d[\d_]*$/.test(massimo)) continue;
    tetti.set(etichetta, Number(massimo.replace(/_/g, "")));
  }
  return tetti;
};

/** La finestra di sorgente che sta DAVANTI a un tetto: è lì che la regola
 * pretende il commento `perché:` quando il numero cambia senza essere
 * committato. Si prende dalla chiamata `check(` precedente (o da 45 righe
 * indietro, quando è la prima) fino alla fine della chiamata. */
/** La finestra di sorgente che sta DAVANTI a un tetto: è lì che la regola
 * pretende il commento `perché:` quando il numero cambia senza essere
 * committato. L'apertura della chiamata sta DIETRO l'etichetta (lastIndexOf):
 * cercarla in avanti prendeva il tetto SUCCESSIVO e il suo commento — il falso
 * rosso preso in controprova. */
const finestraDelTetto = (sorgente: string, etichetta: string): string => {
  let dove = sorgente.indexOf(`"${etichetta}"`);
  if (dove === -1) dove = sorgente.indexOf(`\`${etichetta}\``);
  if (dove === -1) return "";
  const apri = sorgente.lastIndexOf("check(", dove);
  if (apri === -1) return "";
  const precedente = sorgente.lastIndexOf("check(", apri - 1);
  const inizio = precedente === -1 ? Math.max(0, apri - 45 * 80) : precedente;
  const seguente = sorgente.indexOf("check(", apri + 6);
  const fine = seguente === -1 ? apri + 600 : seguente;
  return sorgente.slice(inizio, fine);
};

// ⚠️ ANCORATA ALL'INIZIO RIGA (162): la regola dice «la riga `tetto: …»» —
// una riga che COMINCIA con `tetto:`. La forma larga (\btetto\b ovunque)
// beccava la riga OGGETTO di un commit che nominava il tetto per strada
// (ba1cf00e: «…, tetto gzip editor 518.000 → 520.000, igiene …») e la dava
// per la dichiarazione, facendo rossa una ricevuta che la riga vera ce
// l'aveva — con entrambe le parole della coppia. Il cannone resta: la riga
// dichiarata deve avere la freccia e, per le coppie, entrambe le misure.
const FORMA_MESSAGGIO = /^\s*tetto:[^\n]*(→|->)/m;
const COPIA: readonly string[] = [
  "Peso totale per aprire l'editor (raw)",
  "Peso totale per aprire l'editor (gzip)",
];

describe("la regola dei tetti è viva", () => {
  it("il cancello espone i tetti numerici, compresa la coppia raw/gzip", () => {
    const tetti = estraiTetti(readFileSync(join(RADICE, CANCELLO), "utf8"));
    assert.ok(tetti.size >= 14, `tetti numerici trovati: ${tetti.size}, attesi almeno 14`);
    for (const etichetta of COPIA) {
      assert.ok(tetti.has(etichetta), `manca il tetto «${etichetta}»: il parser è rotto, non il cancello`);
    }
  });

  it("un tetto cambiato nell'albero senza `perché:` accanto al numero è rosso", () => {
    const albero = estraiTetti(readFileSync(join(RADICE, CANCELLO), "utf8"));
    let testa: Map<string, number>;
    try {
      testa = estraiTetti(git(["show", `HEAD:${CANCELLO_GIT}`]));
    } catch {
      // nessuna storia (repo fresco): nulla da confrontare
      return;
    }
    const cambiati: string[] = [];
    for (const [etichetta, valore] of albero) {
      if (testa.has(etichetta) && testa.get(etichetta) !== valore) cambiati.push(etichetta);
    }
    const sorgente = readFileSync(join(RADICE, CANCELLO), "utf8");
    for (const etichetta of cambiati) {
      const finestra = finestraDelTetto(sorgente, etichetta);
      const haPerche = /perch[eé]\s*:/i.test(finestra);
      const haRiferimento = /\bvoce\s+\d+|\bcommit\s+[0-9a-f]{7,}/i.test(finestra);
      assert.ok(
        haPerche && haRiferimento,
        `il tetto «${etichetta}» è cambiato nell'albero senza la motivazione ` +
          `accanto al numero: serve un commento \`perché: … (voce …)\` prima del tetto ` +
          `(regola 2a del cancello)`,
      );
    }
  });

  it("un commit che muove un tetto senza la riga `tetto:` nel messaggio è rosso", () => {
    let nascita: string;
    try {
      const log = git(["log", "--format=%H", "--diff-filter=A", "--", PROVA_GIT]).trim();
      nascita = log.split("\n").pop()?.trim() ?? "";
    } catch {
      return;
    }
    if (!nascita) return; // prova non ancora committata: la storia non ha nulla da rispettare
    const daCommittare = git(["rev-list", "--reverse", `${nascita}..HEAD`, "--", CANCELLO_GIT])
      .trim()
      .split("\n")
      .filter(Boolean);
    for (const commit of daCommittare) {
      const messaggio = git(["log", "-1", "--format=%B", commit]);
      const prima = estraiTetti(git(["show", `${commit}~1:${CANCELLO_GIT}`]));
      const dopo = estraiTetti(git(["show", `${commit}:${CANCELLO_GIT}`]));
      const mossi = [...dopo].filter(([e, v]) => prima.has(e) && prima.get(e) !== v);
      if (!mossi.length) continue; // il commit tocca il cancello ma non muove tetti
      const rigaTetto = messaggio.split("\n").find((r) => FORMA_MESSAGGIO.test(r));
      assert.ok(
        rigaTetto,
        `il commit ${commit.slice(0, 7)} muove il tetto «${mossi[0]?.[0]}» senza la riga ` +
          `\`tetto: <etichetta> <da> → <a> — <perché> (voce …)\` nel messaggio (regola 2b)`,
      );
      // regola 4: la coppia sulla stessa cosa si dichiara insieme
      for (const [etichetta] of mossi) {
        if (!COPIA.includes(etichetta)) continue;
        const altro = COPIA.find((c) => c !== etichetta);
        if (!altro) continue;
        const ancheAltro = mossi.some(([e]) => e === altro);
        if (ancheAltro) continue;
        assert.ok(
          /raw/i.test(rigaTetto) && /gzip/i.test(rigaTetto),
          `il commit ${commit.slice(0, 7)} muove «${etichetta}» senza nominare il gemello ` +
            `«${altro}» nella riga tetto: le due misure della stessa cosa si dichiarano ` +
            `insieme, anche quando una resta ferma (regola 4)`,
        );
      }
    }
  });
});
