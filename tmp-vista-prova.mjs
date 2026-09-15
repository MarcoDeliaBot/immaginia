import { renderToString } from "react-dom/server";
import { createElement } from "react";
import { PhotobookVista } from "../src/features/video/photobook-vista.tsx";
const foto = [{ id: "a", rapporto: 1 }, { id: "b", rapporto: 1 }, { id: "c", rapporto: 1 }, { id: "d", rapporto: 1 }, { id: "e", rapporto: 1 }];
try {
  const html = renderToString(createElement(PhotobookVista, { foto, formato: { larghezza: 1240, altezza: 1748 }, sovrascritti: { gestite: [] }, onGesto: () => {}, onAnnulla: () => {} }));
  console.log("OK lunghezza", html.length);
} catch (e) {
  console.log("ERRORE:", e.message.split("\n")[0]);
}
