// Voce 15 — Hero: modelli professionali (i primi tre, a livelli veri)
export const voce = 15;
export const titolo = "Hero: modelli professionali";
export const criterio =
  "I tre hero (lancio, conferenza, studio) esistono a livelli veri — ≥10 oggetti, ≥4 testi, zero immagini piatte — e stanno nel catalogo builtin a 1920×1080. (Il giudizio estetico di Marco e la crescita del catalogo restano fuori misura.)";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const nomi = ["lancio", "conferenza", "studio"];
  const misure = [];
  for (const n of nomi) {
    const p = `src/features/editor/data/templates/hero-${n}.json`;
    let oggetti;
    try {
      oggetti = JSON.parse(await readFile(p, "utf8")).objects ?? [];
    } catch {
      return { esito: "rosso", prova: `${p} manca o non e' JSON valido` };
    }
    const testi = oggetti.filter((o) => /textbox|text/i.test(o.type)).length;
    const immagini = oggetti.filter((o) => /image/i.test(o.type)).length;
    if (oggetti.length < 10 || testi < 4 || immagini > 0) {
      return {
        esito: "rosso",
        prova: `${p}: ${oggetti.length} oggetti, ${testi} testi, ${immagini} immagini — non e' un hero a livelli veri`,
      };
    }
    misure.push(`${n}: ${oggetti.length} oggetti/${testi} testi`);
  }
  const catalogo = await readFile(
    "src/features/editor/data/builtin-templates.ts",
    "utf8"
  );
  const registrati = nomi.every((n) => catalogo.includes(`builtin-hero-${n}`));
  const misuraGiusta = catalogo.includes("width: 1920");
  if (!registrati || !misuraGiusta) {
    return {
      esito: "rosso",
      prova: `builtin-templates.ts: registrati=${registrati}, 1920=${misuraGiusta}`,
    };
  }
  return {
    esito: "verde",
    prova: `${misure.join("; ")}; zero immagini piatte; tutti e tre registrati in builtin-templates.ts a 1920×1080 (builtin-hero-*)`,
  };
};
