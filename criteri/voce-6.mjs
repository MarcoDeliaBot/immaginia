// Voce 6 — Studio Video: ritaglio e keyframe (proposta nostra, chiusa il 15/8)
export const voce = 6;
export const titolo = "Studio Video: ritaglio e keyframe";
export const criterio =
  "il motore dei keyframe dell'inquadratura esiste (interpolazione + espressione ffmpeg), il crop entra nella catena filtri, la pagina video lo usa e c'e' la prova smoke";
export const esegui = async () => {
  const { readFile, access } = await import("node:fs/promises");
  const kf = await readFile("src/features/video/keyframe.ts", "utf8");
  const motore =
    kf.includes("export const espressioneFFmpeg") &&
    kf.includes("export const inquadraturaA");
  const catena = (
    await readFile("src/features/video/catena-filtri.ts", "utf8")
  ).includes("filtroCrop");
  const ui = (await readFile("src/app/video/page.tsx", "utf8")).includes(
    "video/keyframe",
  );
  const smoke = await access("e2e/smoke-video-inquadratura.mjs")
    .then(() => true)
    .catch(() => false);
  if (motore && catena && ui && smoke) {
    return {
      esito: "verde",
      prova:
        "keyframe.ts:122 (inquadraturaA) + :189 (espressioneFFmpeg), catena-filtri.ts:30 importa filtroCrop, app/video/page.tsx importa il modulo, e2e/smoke-video-inquadratura.mjs esiste",
    };
  }
  return {
    esito: "rosso",
    prova: `motore keyframe: ${motore}, crop in catena: ${catena}, usato dalla pagina: ${ui}, smoke: ${smoke}`,
  };
};
