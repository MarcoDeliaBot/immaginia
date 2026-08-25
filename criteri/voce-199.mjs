// Voce 199 — la carta del marketing non si spegne di notte
export const voce = 199;
export const titolo = "La carta del marketing non si spegne di notte";
export const criterio =
  "in immaginia-landing.css il fondo delle pagine pubbliche ha un corrispettivo scuro: o --bg viene ridefinita per il tema notte, o body non impone piu' background:var(--bg) fuori da @layer sopra globals.css";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile("src/app/(marketing)/immaginia-landing.css", "utf8");
  const bodyImpone = /body\s*\{[^}]*background:\s*var\(--bg\)/.test(css);
  const fuoriLayer = !css.includes("@layer");
  // Un corrispettivo scuro = --bg riassegnata dentro un selettore notte.
  const notte = /(prefers-color-scheme:\s*dark|\.dark\b|data-theme="?dark)[^{]*\{[^}]*--bg\s*:/s.test(css);
  if (bodyImpone && fuoriLayer && !notte) {
    return {
      esito: "rosso",
      prova:
        "src/app/(marketing)/immaginia-landing.css — body{background:var(--bg)} (righe 58-61) fuori da qualunque @layer (zero occorrenze nel file), con --bg definita una volta sola (riga 19, var(--carta)) e nessun selettore notte che la ridefinisca: la regola batte globals.css e sulle pagine pubbliche il tema scuro arriva ai testi ma non al fondo (12 firme notturne su 13 con sotto la carta del giorno, misura del 22/8)",
    };
  }
  return {
    esito: "verde",
    prova: `il fondo ha preso una strada: body-impone=${bodyImpone}, fuori-layer=${fuoriLayer}, corrispettivo-notte=${notte} — verificare a occhio una pagina pubblica di notte`,
  };
};
