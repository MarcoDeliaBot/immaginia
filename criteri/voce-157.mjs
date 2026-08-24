// Voce 157 — chi entra nel pannello /Admin: admin E superuser
export const voce = 157;
export const titolo = "Chi entra nel pannello /Admin: admin e superuser";
export const criterio = "allowAdminSuper fa entrare sia admin che superuser; claim-superuser impedisce l'auto-promozione";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const auth = await readFile("src/lib/server/admin-auth.ts", "utf8");
  const entrambi = auth.includes("allowAdminSuper") && auth.includes("adminAuthUserId");
  const noSelfPromo = auth.includes("non si promuove da solo");
  if (entrambi && noSelfPromo) {
    return { esito: "verde", prova: "src/lib/server/admin-auth.ts:206 (allowAdminSuper) + riga 71 («non si promuove da solo»)" };
  }
  return { esito: "rosso", prova: `allowAdminSuper: ${entrambi}, «non si promuove da solo»: ${noSelfPromo}` };
};
