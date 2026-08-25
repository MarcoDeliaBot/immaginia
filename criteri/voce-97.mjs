// Voce 97 — la collezione «poster che dicono qualcosa»
export const voce = 97;
export const titolo = "I poster che dicono qualcosa";
export const criterio =
  "Le idee creative di Marco (la foca con la pelliccia, il post del cieco) sono modelli veri in una collezione riconoscibile, e gli articoli del blog offrono il modello scaricabile di cui parlano";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const { execFile } = await import("node:child_process");
  const { promisify } = await import("node:util");
  const run = promisify(execFile);
  const builtin = await readFile("src/features/editor/data/builtin-templates.ts", "utf8");
  // (a) la collezione d'autore fra i modelli incorporati: si cercano le idee
  // dettate (foca, cieco) o un marcatore di collezione, non la parola «poster»
  // da sola — «Summer Fest — poster» e' un modello generico, non questa voce
  const collezione = /foca|cieco|dicono qualcosa/i.test(builtin);
  const posterGenerici = (builtin.match(/— poster"/g) ?? []).length;
  // (b) il blog che chiude con il modello scaricabile
  const blog = (
    await run("grep", [
      "-rlniE",
      "template|modello",
      "src/app/(marketing)/blog",
      "src/lib/server/blog-store.ts",
    ]).catch((e) => ({ stdout: e.stdout ?? "" }))
  ).stdout
    .trim()
    .split("\n")
    .filter(Boolean);
  if (collezione && blog.length) {
    return {
      esito: "verde",
      prova: `la collezione e' in builtin-templates.ts e il blog la offre (${blog[0]})`,
    };
  }
  return {
    esito: "rosso",
    prova:
      `builtin-templates.ts: zero occorrenze di foca/cieco/«dicono qualcosa»; gli unici «poster» sono ${posterGenerici} modelli generici (Summer Fest, Flash Sale, Travel…); ` +
      `blog (pagine + blog-store.ts): ${blog.length} riferimenti a un template/modello — nessun articolo chiude col modello scaricabile. Le idee del 29/7 non sono mai diventate modelli`,
  };
};
