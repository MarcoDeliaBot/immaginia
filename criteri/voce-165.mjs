// Voce 165 — superare Canva sull'audio (17/8; non si apre prima che la 160 sia chiusa e pubblicata)
export const voce = 165;
export const titolo = "Superare Canva sull'audio";
export const criterio =
  "i tre punti deboli di Canva dichiarati dalle recensioni 2026 sono coperti: split dell'audio alla testina, piu' tracce insieme, audio fuori dai video — oggi c'e' una traccia sola, si taglia solo ai bordi (trim) e l'audio vive solo nello Studio Video";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");

  const pagina = await readFile("src/app/video/page.tsx", "utf8");
  const timeline = await readFile("src/features/video/timeline.tsx", "utf8");

  // 1. lo SPLIT dell'audio: oggi splitAtPlayhead lavora solo sulle clip video/immagine
  const splitAudio = /splitAudio|dividiAudio|tagliaAllaTestina.*audio/i.test(pagina) || /splitAudio|dividiAudio/i.test(timeline);
  const trimSolo = timeline.includes("onTrimAudio");

  // 2. PIU' tracce: oggi la riapertura legge audioTracks?.[0] e salva al massimo una
  const unaTracciaSola = pagina.includes("doc.audioTracks?.[0]") && pagina.includes("tracciaRiaperta ? [tracciaRiaperta] : []");

  // 3. audio FUORI dai video: l'editor grafico monta un modulo audio?
  const editor = await readFile("src/features/editor/hooks/use-editor.ts", "utf8");
  const audioNellEditor = /audio/i.test(editor);

  if (splitAudio && !unaTracciaSola && audioNellEditor) {
    return {
      esito: "verde",
      prova: "split dell'audio + tracce multiple + audio montato nell'editor grafico",
    };
  }
  return {
    esito: "rosso",
    prova:
      `lo split dell'audio non esiste (${splitAudio}): splitAtPlayhead taglia solo le clip video/immagine (video/page.tsx:1697) e l'audio ha solo il trim ai bordi della 160 (timeline.tsx:105 onTrimAudio, presente: ${trimSolo}); ` +
      `la traccia e' UNA: la riapertura legge doc.audioTracks?.[0] e il salvataggio scrive al massimo [tracciaRiaperta] (video/page.tsx:1360 e 1386, misurato: ${unaTracciaSola}); ` +
      `e fuori dallo Studio Video l'audio non esiste (use-editor.ts, menzione: ${audioNellEditor}) — ` +
      `la voce peraltro NON SI APRE finche' la 160 non e' chiusa e PUBBLICATA: sul ramo la 160 e' verde ma la pubblicazione la governa il pannello, quindi anche il cancello d'apertura resta da verificare in produzione`,
  };
};
