// Voce 163 — la scala dei ruoli e la moderazione dei contenuti pubblici (Marco, 17/8)
export const voce = 163;
export const titolo = "La scala dei ruoli e la moderazione dei contenuti pubblici";
export const criterio =
  "esistono i ruoli revisore e moderatore (separati da chi tocca i soldi) e gli obblighi europei: motivazione scritta, ricorso e registro non riscrivibile — oggi i ruoli riconosciuti dal codice sono solo admin e superuser";
export const esegui = async () => {
  const { readFile, readdir } = await import("node:fs/promises");

  const auth = await readFile("src/lib/server/admin-auth.ts", "utf8");

  // 1. i ruoli nuovi: il codice che decide chi entra conosce revisore/moderatore?
  const ruoliNuovi = /revisore|moderatore/.test(auth);

  // 2. il ricorso: una rotta API che accetta l'appello dell'utente su una decisione
  const apiDir = "src/app/api/[[...route]]";
  const rotteRicorso = [];
  for (const f of await readdir(apiDir)) {
    if (!f.endsWith(".ts")) continue;
    const testo = await readFile(`${apiDir}/${f}`, "utf8");
    if (/ricorso|appello|riesame/i.test(testo)) rotteRicorso.push(f);
  }

  // 3. il pezzo che c'e' gia': il registro append-only della moderazione
  const moderazione = await readFile("src/lib/server/moderazione.ts", "utf8");
  const registro = moderazione.includes("registro che si aggiunge e non si tocca");

  if (ruoliNuovi && rotteRicorso.length > 0 && registro) {
    return {
      esito: "verde",
      prova: `admin-auth.ts riconosce revisore/moderatore + rotta del ricorso in ${rotteRicorso[0]} + registro non riscrivibile (moderazione.ts)`,
    };
  }
  return {
    esito: "rosso",
    prova:
      `i ruoli che il codice riconosce sono due piu' la base: ruoloApreIlPannello = admin|superuser (admin-auth.ts:66) e ruoloCambiaIRuoli = superuser (riga 77) — revisore e moderatore non esistono (${ruoliNuovi}); ` +
      `nessuna rotta API accetta un ricorso/appello (${rotteRicorso.length} hit su ${apiDir}); ` +
      `il pezzo buono c'e' gia': il registro di moderazione append-only con autore e reversibilita' (moderazione.ts:12, «registro che si aggiunge e non si tocca»: ${registro}), ma senza il ruolo che lo usa e senza il ricorso la promessa della pagina roadmap (motivazione scritta, riesame di una persona diversa) resta solo annunciata`,
  };
};
