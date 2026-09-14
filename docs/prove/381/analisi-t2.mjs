// L'analisi della tranche 2 (lettera 381): il correttore sul corpus
// dell'italiano del progetto, col dizionario corrente.
// Lancio: node --import tsx docs/prove/381/analisi-t2.mjs
import { readFileSync } from "fs";
import { paroleSconosciute, parseDizionario } from "../../../src/features/editor/utils/correttore.ts";
const dizionario = parseDizionario(readFileSync("public/dict/it.txt", "utf8"));
const corpus = readFileSync("docs/prove/381/corpus-italiano.txt", "utf8");
const sconosciute = paroleSconosciute(corpus, dizionario);
console.log("parole sconosciute sul corpus:", sconosciute.length);
console.log(JSON.stringify(sconosciute.map((s) => s.parola)));
