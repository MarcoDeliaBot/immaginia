// ─────────────────────────────────────────────────────────────────────────────
// VOCE 165, tranche 3 (277) — IL CESTINO DELL'AUDIO.
//
// La D3 della 244 era la specifica: «removeMusic non è annullabile perché i
// byte muoiono (revokeObjectURL + deleteAsset); serve un cestino per
// assetId». Qui sta il cestino: una memoria di SESSIONE — vive finché vive
// la pagina, muore con lei (la «scadenza» richiesta; il File resta in ramo,
// l'URL dei byte non viene revocato).
//
// Il cestino NON decide niente: è solo il pool dei candidati. Quando un
// documento della cronologia nomina una traccia, `riattaccaAudio` la cerca
// fra i vivi E fra le cestinate — se la trova, i byte tornano e con loro
// l'<audio>; se non la trova, la traccia cade come sempre.
//
// Puro e generico: nessun Fabric, nessun React — la forma minima del vivo è
// quella che `riattaccaAudio` già consuma.
// ─────────────────────────────────────────────────────────────────────────────

export interface VivoCestinabile {
  traccia: { assetId: string; id: string };
  url: string;
}

export const creaCestinoAudio = () => {
  const cestinate: unknown[] = [];
  return {
    /** La rimozione mette il vivo INTERO nel cestino: traccia, file, url. */
    metti: <T>(vivo: T): void => {
      cestinate.push(vivo);
    },
    /** Il pool dei candidati per il ritorno dalla cronologia, in ordine di
     *  rimozione (il primo rimosso vince in caso di assetId gemelli). */
    lista: <T>(): T[] => [...cestinate] as T[],
    conta: (): number => cestinate.length,
  };
};
