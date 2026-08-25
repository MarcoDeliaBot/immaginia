// Voce 10 — adapter distribuito del rate-limit (la giuntura c'e' dal 24/7)
export const voce = 10;
export const titolo = "Adapter distribuito del rate-limit";
export const criterio =
  "oltre al contratto RateLimitStore esiste uno store CONDIVISO fra le istanze (distributed: true, o una dipendenza redis/upstash)";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const store = await readFile("src/lib/rate-limit-store.ts", "utf8");
  const giuntura =
    store.includes("readonly distributed: boolean") &&
    store.includes("export const createMemoryRateLimitStore");
  const condiviso = store.includes("distributed: true");
  const pkg = await readFile("package.json", "utf8");
  const dipendenza = /"(?:io)?redis"|"@upstash\//.test(pkg);
  if (condiviso || dipendenza) {
    return {
      esito: "verde",
      prova: `rate-limit-store.ts: store condiviso ${condiviso}, dipendenza redis/upstash ${dipendenza}`,
    };
  }
  return {
    esito: "rosso",
    prova: `la giuntura e' pronta (${giuntura}: rate-limit-store.ts:24 dichiara \`distributed\`, :37 lo store in memoria) ma l'unico store e' quello in memoria con distributed:false (riga 55), active a riga 81 e' la memoria, e package.json non ha redis/upstash: l'adapter condiviso non esiste`,
  };
};
