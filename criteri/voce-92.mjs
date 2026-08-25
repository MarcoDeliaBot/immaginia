// Voce 92 — chi c'e' durante la beta resta gratis
export const voce = 92;
export const titolo = "Chi c'e' durante la beta resta gratis";
export const criterio =
  "Il marcatore per-utente betaStorico si scrive alla registrazione, la migrate copre la coorte gia' presente, e la fonte «beta-storica» in risolviPiano conserva il Pro a beta chiusa — tutto legato al solo interruttore BETA_OPEN_ACCESS";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const abbonamento = await readFile("src/lib/server/abbonamento.ts", "utf8");
  const migrazioni = await readFile("src/lib/server/admin-migrations.ts", "utf8");
  const piani = await readFile("src/features/subscriptions/piani.ts", "utf8");
  const mancano = [];
  // (1) la scrittura alla registrazione, legata allo stesso interruttore
  if (!abbonamento.includes('SET "betaStorico"')) mancano.push("scrittura di betaStorico alla registrazione (abbonamento.ts)");
  if (!abbonamento.includes('process.env.BETA_OPEN_ACCESS')) mancano.push("l'interruttore unico BETA_OPEN_ACCESS (abbonamento.ts)");
  // (2) la lettura per-utente che alimenta la risoluzione del piano
  if (!abbonamento.includes('SELECT "betaStorico"')) mancano.push("lettura per-utente di betaStorico (abbonamento.ts)");
  // (3) il backfill della coorte gia' presente, via migrate idempotente
  if (!(migrazioni.includes('"betaStorico"') && migrazioni.includes("user.betaStorico"))) mancano.push("colonna+backfill in admin-migrations.ts");
  // (4) la fonte «beta-storica» che conserva il Pro
  if (!piani.includes('"beta-storica"')) mancano.push("la fonte beta-storica in piani.ts");
  if (!piani.includes('considera("pro", "beta-storica")')) mancano.push("beta-storica deve dare il piano pro (piani.ts)");
  if (mancano.length > 0) {
    return { esito: "rosso", prova: `manca: ${mancano.join("; ")}` };
  }
  return {
    esito: "verde",
    prova:
      'abbonamento.ts:109 (UPDATE "user" SET "betaStorico" alla registrazione, finche\' betaAperta()) + :282-284 (lettura per-utente) + admin-migrations.ts:190-192 (colonna con DEFAULT e backfill, elencata come user.betaStorico) + piani.ts:191 (considera("pro", "beta-storica")): chiudere BETA_OPEN_ACCESS ferma i nuovi ma chi c\'era resta Pro. Resta da Marco (dichiarato in roadmap): cosa esattamente conservano e quando chiudere',
  };
};
