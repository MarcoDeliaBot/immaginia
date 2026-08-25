// Voce 186 — tradurre tutto in tutte le lingue (ordinato da Marco il 19/8)
export const voce = 186;
export const titolo = "Tradurre tutto in tutte le lingue";
export const criterio =
  "La roadmap pubblica ha contenuti tradotti per (quasi) tutti i locale della landing, non 2; è la prima pagina del percorso «ogni pagina, funzione ed elemento»";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const contenuti = await readFile("src/app/(marketing)/roadmap/contenuti.ts", "utf8");
  const locales = await readFile("src/lib/landing-locales.ts", "utf8");
  // Le lingue con contenuto vero: le costanti «const xx: ContenutiRoadmap».
  const tradotte = [...contenuti.matchAll(/const ([a-z]{2}): ContenutiRoadmap/g)].map((m) => m[1]);
  // I locale che la landing dichiara di parlare.
  const attesi = new Set(
    [...locales.matchAll(/^\s{2}([a-z]{2})_[a-z]{2}:/gm)].map((m) => m[1]),
  );
  if (tradotte.length >= attesi.size - 2) {
    return {
      esito: "verde",
      prova: `contenuti.ts: ${tradotte.length} lingue tradotte (${tradotte.join(", ")}) su ${attesi.size} lingue della landing`,
    };
  }
  return {
    esito: "rosso",
    prova:
      `contenuti.ts:270 — CONTENUTI = { en, it }: la roadmap parla ${tradotte.length} lingue (${tradotte.join(", ")}) ` +
      `contro le ${attesi.size} lingue dei locale della landing (landing-locales.ts); le altre appoggiano l'inglese (LINGUA_BASE, contenuti.ts:273) — ` +
      "il fallback previsto c'è, la traduzione ordinata da Marco no, e le altre pagine non hanno nemmeno il percorso /{locale}/ (voce 183)",
  };
};
