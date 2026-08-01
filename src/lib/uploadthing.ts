import {
  generateUploadButton,
  generateUploadDropzone,
} from "@uploadthing/react";
 
import type { OurFileRouter } from "@/app/api/uploadthing/core";
 
export const UploadButton = generateUploadButton<OurFileRouter>();
export const UploadDropzone = generateUploadDropzone<OurFileRouter>();

// ─────────────────────────────────────────────────────────────────────────────
// DOVE STA L'INDIRIZZO DI UN FILE APPENA CARICATO (1/8, passaggio alla v7).
//
// La v7 serve i file da `<app>.ufs.sh` e mette l'indirizzo in `ufsUrl`. Il
// vecchio `url` esiste ancora ma e' **deprecato**: sparira', e il giorno che
// sparisce il caricamento smetterebbe di funzionare in tre punti diversi,
// ognuno con il suo `res[0].url` scritto a mano.
//
// Quindi la scelta di quale campo leggere sta in UN posto solo. Il ripiego su
// `url` non e' pigrizia: i file caricati PRIMA del passaggio hanno solo quello,
// e un logo che sparisce da un Brand Kit perche' abbiamo cambiato libreria
// sarebbe un danno fatto a mano.
// ─────────────────────────────────────────────────────────────────────────────
export const indirizzoDelFile = (
  file: { ufsUrl?: string; url?: string } | null | undefined,
): string | null => file?.ufsUrl || file?.url || null;
