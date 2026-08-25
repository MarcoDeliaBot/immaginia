// Voce 90 — l'editor delle pagine funziona solo per la home (era il difetto)
export const voce = 90;
export const titolo = "L'editor delle pagine statiche serve ogni pagina che dichiara";
export const criterio =
  "Ogni slug di EDITABLE_PAGES ha un consumer pubblico che legge il contenuto pubblicato: la home via getPublishedPageContent in localized-landing, le altre via contenutoPubblicatoDiPagina (diretta o con pagina=\"slug\" su tool-landing)";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const { execFile } = await import("node:child_process");
  const { promisify } = await import("node:util");
  const run = promisify(execFile);
  // Gli slug si leggono dal file, non si elencano a mano: se domani se ne
  // aggiunge uno senza consumer, questo criterio deve diventare rosso da solo.
  const sorgente = await readFile("src/lib/page-content.ts", "utf8");
  const blocco = sorgente.split("export const EDITABLE_PAGES = {")[1]?.split("} as const;")[0];
  if (!blocco) {
    return { esito: "rosso", prova: "EDITABLE_PAGES non trovato in src/lib/page-content.ts" };
  }
  const slugs = [...blocco.matchAll(/^\s+"?([a-z][a-z-]*)"?:\s*\{/gm)].map((m) => m[1]);
  if (slugs.length === 0) {
    return { esito: "rosso", prova: "zero slug estratti da EDITABLE_PAGES: formato cambiato?" };
  }
  const grepFile = async (pattern) =>
    (
      await run("grep", ["-rln", "-F", pattern, "src/app", "src/features"]).catch((e) => ({
        stdout: e.stdout ?? "",
      }))
    ).stdout
      .trim()
      .split("\n")
      .filter(Boolean)
      // i test e le pagine /dev non sono consumer pubblici
      .filter((f) => !f.includes("/dev/") && !f.includes(".test."));
  const senzaConsumer = [];
  const consumer = {};
  for (const slug of slugs) {
    let dove = [];
    if (slug === "home") {
      // Eccezione documentata in contenuto-pagina.ts: la home legge lo store
      // direttamente dentro localized-landing, dove fonde HTML e traduzioni.
      const landing = await readFile("src/app/(marketing)/localized-landing.tsx", "utf8");
      if (landing.includes('getPublishedPageContent("home")')) dove = ["src/app/(marketing)/localized-landing.tsx"];
    } else {
      dove = [
        ...(await grepFile(`contenutoPubblicatoDiPagina("${slug}")`)),
        // le pagine-strumento passano lo slug a tool-landing, che chiama lei
        ...(await grepFile(`pagina="${slug}"`)),
      ];
    }
    if (dove.length === 0) senzaConsumer.push(slug);
    else consumer[slug] = dove[0];
  }
  if (senzaConsumer.length > 0) {
    return {
      esito: "rosso",
      prova: `${senzaConsumer.length}/${slugs.length} slug di EDITABLE_PAGES si modificano e si pubblicano ma nessuna pagina li legge: ${senzaConsumer.join(", ")} — lo stesso difetto misurato l'8/8 (allora leggeva solo la home)`,
    };
  }
  return {
    esito: "verde",
    prova: `tutti gli ${slugs.length} slug hanno un consumer pubblico — home: localized-landing.tsx:133; diretti es. prezzi/page.tsx:170, modelli/page.tsx:54; via tool-landing.tsx:73 con pagina="slug": collage, diagrammi, sottotitoli. gallery e' stata TOLTA dall'elenco (la parte «oppure» della regola)`,
  };
};
