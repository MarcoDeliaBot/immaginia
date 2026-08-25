// ─────────────────────────────────────────────────────────────────────────────
// I LINK CORTI (voce 221, 25/8: «quando condividiamo il link e' enorme e
// brutto» — 64 caratteri, 36 dei quali UUID).
//
// La strada non passa da nessun servizio esterno: una tabella codice →
// percorso, una rotta che reindirizza, e un alfabeto senza caratteri ambigui
// — niente 0/O e niente 1/l, cosi' un codice si detta al telefono.
//
// ⚠️ SOLO INDIRIZZI NOSTRI. Un abbreviatore generico sul nostro dominio, in
// tre settimane, finisce a servire phishing e il dominio nelle liste nere:
// e' lo stesso difetto della release 54 in forma nuova. La rotta reindirizza
// solo verso percorsi che iniziano coi prefissi di sotto, e chi li crea e'
// autenticato.
// ─────────────────────────────────────────────────────────────────────────────

/** I percorsi che un link corto puo' servire. Tutti nostri, tutti interni. */
export const PERCORSO_CORTO = /^\/(?:d|review|gallery|u)\/[A-Za-z0-9_-]{1,64}$/;

/** L'alfabeto senza ambigui: senza 0/O/1/l/I. 56 simboli, 8 caratteri =
    ~46 bit: collisioni improbabili e dettabili al telefono. */
export const ALFABETO_CORTO =
  "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";

export const generaCodiceCorto = (
  n = 8,
  casuale: () => number = Math.random,
): string => {
  let fuori = "";
  for (let i = 0; i < n; i += 1) {
    fuori += ALFABETO_CORTO[Math.floor(casuale() * ALFABETO_CORTO.length)];
  }
  return fuori;
};

/** Il codice che arriva dalla rotta: forma giusta prima di toccare il db. */
export const CODICE_CORTO = new RegExp(`^[${ALFABETO_CORTO}]{4,12}$`);

import { revalidateTag } from "next/cache";

/** Invalida la cache delle destinazioni: la creazione di un codice la chiama,
    cosi' un link appena creato non resta mai fermo su un 404 in cache. */
export const invalidaShortLink = () => revalidateTag("short-link");
