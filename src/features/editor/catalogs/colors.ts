// Palette di swatch del color-picker. Prima nasceva da import * as material da
// material-colors dentro editor/types.ts: quell import portava nel bundle l
// OGGETTO INTERO della palette (tutte le sfumature), in un chunk contato, pur
// usandone solo 18 valori 500. Qui i 18 valori sono RISOLTI in letterali,
// identici byte-per-byte a material.<nome>[500], cosi la dipendenza
// material-colors esce dal grafo. Ordine e valori invariati.

export const colors = [
  "#f44336", // material.red["500"]
  "#e91e63", // material.pink["500"]
  "#9c27b0", // material.purple["500"]
  "#673ab7", // material.deepPurple["500"]
  "#3f51b5", // material.indigo["500"]
  "#2196f3", // material.blue["500"]
  "#03a9f4", // material.lightBlue["500"]
  "#00bcd4", // material.cyan["500"]
  "#009688", // material.teal["500"]
  "#4caf50", // material.green["500"]
  "#8bc34a", // material.lightGreen["500"]
  "#cddc39", // material.lime["500"]
  "#ffeb3b", // material.yellow["500"]
  "#ffc107", // material.amber["500"]
  "#ff9800", // material.orange["500"]
  "#ff5722", // material.deepOrange["500"]
  "#795548", // material.brown["500"]
  "#607d8b", // material.blueGrey["500"]
  "transparent",
];
