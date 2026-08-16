"use client";

import { ChromePicker, CirclePicker } from "react-color";

import { rgbaObjectToString } from "@/features/editor/utils";

interface ColorPickerControlsProps {
  value: string;
  onChange: (value: string) => void;
  /** Palette del progetto risolta in letterali (catalogs/colors), passata dal
   *  chiamante: cosi color-picker.tsx mantiene lo split del catalogo che il
   *  suo test strutturale sorveglia, e la foglia non ne dipende staticamente. */
  colors: string[];
}

// ---------------------------------------------------------------------------
// FOGLIA DEI CONTROLLI PESANTI DEL SELETTORE COLORE (peso editor).
//
// ChromePicker e CirclePicker sono gli unici due componenti che tirano dentro
// react-color e, tramite Circle/Swatches, la palette INTERA di material-colors
// (decine di sfumature di cui il selettore non mostra nemmeno un valore). Prima
// venivano importati STATICAMENTE in color-picker.tsx e finivano nel chunk 4488,
// contato dal budget di apertura dell editor.
//
// Vivono QUI, in un modulo caricato solo con import() (React.lazy) da
// color-picker.tsx: il bundler li isola in un chunk async con chiave propria nel
// react-loadable-manifest, FUORI dall insieme contato. Stessa tecnica gia in uso
// per il barcode artistico, la libreria creativa e il testo-nella-forma.
//
// La logica e IDENTICA a prima: stessa formattazione rgba (rgbaObjectToString) e
// stessa palette del progetto (colors, passata come prop). E cambiato solo
// QUANDO il codice arriva, non COSA fa. Nessuna sostituzione di react-color.
// ---------------------------------------------------------------------------
export const ColorPickerControls = ({
  value,
  onChange,
  colors,
}: ColorPickerControlsProps) => {
  return (
    <>
      <ChromePicker
        color={value}
        onChange={(color) => {
          const formattedValue = rgbaObjectToString(color.rgb);
          onChange(formattedValue);
        }}
        className="border rounded-lg"
      />
      <CirclePicker
        color={value}
        colors={colors}
        onChangeComplete={(color) => {
          const formattedValue = rgbaObjectToString(color.rgb);
          onChange(formattedValue);
        }}
      />
    </>
  );
};
