// Voce 198 — la gerarchia del testo appiattita su cinque pagine di marketing
export const voce = 198;
export const titolo = "La gerarchia del testo appiattita su cinque pagine di marketing";
export const criterio =
  "sulle cinque pagine (/changelog, /genera-immagini, /attestato, /invito, landing strumenti) secondario e terziario non sono piu' lo stesso text-su-palcoscenico preso in prestito dallo Studio Video — e non tornano nemmeno i text-slate-300/200 a mano";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const pagine = [
    "src/app/(marketing)/changelog/page.tsx",
    "src/app/(marketing)/genera-immagini/page.tsx",
    "src/app/(marketing)/genera-immagini/genera-client.tsx",
    "src/app/attestato/[token]/page.tsx",
    "src/app/invito/[token]/accetta-invito.tsx",
    "src/features/marketing/tool-landing.tsx",
  ];
  let prestito = 0;
  let slateAMano = 0;
  const dove = [];
  for (const f of pagine) {
    const src = await readFile(f, "utf8");
    const n = (src.match(/text-su-palcoscenico/g) ?? []).length;
    prestito += n;
    if (n) dove.push(`${f} (${n})`);
    slateAMano += (src.match(/text-slate-[23]00/g) ?? []).length;
  }
  if (prestito === 0 && slateAMano === 0) {
    return {
      esito: "verde",
      prova: "sulle sei superfici delle cinque pagine: zero text-su-palcoscenico e zero text-slate-300/200 — il livello secondario e terziario hanno un token col proprio nome; resta da guardare a occhio che i due grigi si distinguano",
    };
  }
  if (slateAMano > 0) {
    return { esito: "rosso", prova: `la strada vietata dalla voce: ${slateAMano} text-slate-300/200 rimessi a mano (tornerebbero colori fuori tema, check:grafica li riconta)` };
  }
  return {
    esito: "rosso",
    prova: `${prestito} usi di text-su-palcoscenico sulle cinque pagine — ${dove.join(", ")} — secondario e terziario restano lo stesso grigio #94A3B8 (misura del 22/8: 12,73 e 15,33 → tutti e due 7,37 su #0f1115), col nome preso in prestito dallo Studio Video (globals.css lo riserva «SOLO all'area attorno al filmato»)`,
  };
};
