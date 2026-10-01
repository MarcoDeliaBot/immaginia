// ─────────────────────────────────────────────────────────────────────────────
// IL MODULO D'INGRESSO DELLA CARTA (voce 56, lettera 495).
//
// L'editor NON paga questo codice all'apertura: il pannello lo scarica con un
// solo `import("./carta")` quando il gesto arriva — un chunk solo con i
// generatori e la traduzione in Fabric.
// ─────────────────────────────────────────────────────────────────────────────
export {
  generaCarta,
  TIPI_CARTA,
  type TipoCarta,
  type ListaDiDisegno,
  type Primitiva,
  type ParametriCarta,
} from "./generatori-carta";
export { dlToFabric } from "./dl-to-fabric";
