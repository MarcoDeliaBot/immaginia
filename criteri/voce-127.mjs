// Voce 127 — far crescere il catalogo Planner
export const voce = 127;
export const titolo = "Far crescere il catalogo Planner";
export const criterio =
  "dei quattro residui (gestione Admin/versionata, traduzioni, ricerca, nuove collezioni) tutti e quattro sono nel codice: ricerca nel drawer, collezioni nuove nel seed, una rotta Admin che gestisce il catalogo, e il drawer che parla dal dizionario i18n invece dei ternari it/en";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const { readdir } = await import("node:fs/promises");

  const drawer = await readFile("src/features/planner/planner-catalog-drawer.tsx", "utf8");
  const catalog = await readFile("src/features/planner/planner-catalog.ts", "utf8");

  // 1) ricerca nel drawer (fatta il 17/8, commento «voce 127»)
  const ricerca = drawer.includes('id="planner-catalog-search"');
  // 2) nuove collezioni nel seed (fatte il 17/8)
  const collezioni = ["planner-review", "planner-seasonal", "planner-goals"]
    .every((id) => catalog.includes(`"${id}"`));
  // 3) gestione Admin del catalogo: una rotta admin che tocca il catalogo Planner
  const apiDir = "src/app/api/[[...route]]";
  const adminFiles = (await readdir(apiDir)).filter((f) => f.startsWith("admin"));
  let adminGestione = false;
  for (const f of adminFiles) {
    const testo = await readFile(`${apiDir}/${f}`, "utf8");
    if (/planner.?catalog|PLANNER_CATALOG/i.test(testo)) adminGestione = true;
  }
  // 4) traduzioni: il drawer importa dal dizionario e non parla a ternari it/en
  const ternari = (drawer.match(/\bit \?/g) ?? []).length;
  const importaI18n = /from "@\/lib\/i18n/.test(drawer);
  const tradotto = importaI18n && ternari === 0;

  if (ricerca && collezioni && adminGestione && tradotto) {
    return { esito: "verde", prova: "ricerca, collezioni, gestione Admin e traduzioni tutte presenti" };
  }
  return {
    esito: "rosso",
    prova:
      `fatti il 17/8: ricerca (planner-catalog-drawer.tsx:62, ${ricerca}) e 3 collezioni nuove (planner-catalog.ts:126-128, ${collezioni}); ` +
      `mancano la gestione Admin (${adminFiles.length} rotte admin*, nessuna tocca il catalogo: ${adminGestione}) ` +
      `e le traduzioni (il drawer ha ${ternari} ternari «it ?» e import i18n: ${importaI18n} — 2 lingue su 32, i titoli del seed sono stringhe italiane fisse)`,
  };
};
