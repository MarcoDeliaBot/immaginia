// Dichiarazioni minime per `imagetracerjs` (1.2.6, Unlicense — pubblico
// dominio). Il modulo non porta tipi: qui c'e` solo la superficie che usiamo.
// Il modulo esporta un OGGETTO con metodi (typeof === "object"), non una
// classe: si chiama `imagedataToSVG(dati, opzioni)` senza `new`.
declare module "imagetracerjs" {
  export type OpzioniTracciato = Record<string, number | boolean | string>;

  export interface DatiImmagine {
    width: number;
    height: number;
    data: Uint8ClampedArray;
  }

  export function imagedataToSVG(
    dati: DatiImmagine,
    opzioni?: string | OpzioniTracciato,
  ): string;

  export function imagedataToTracedata(
    dati: DatiImmagine,
    opzioni?: string | OpzioniTracciato,
  ): { layers: unknown[]; palette: number[][]; width: number; height: number };
}
