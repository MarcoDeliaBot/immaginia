// ─────────────────────────────────────────────────────────────────────────────
// IL SORVEGLIANTE DELL'INGEST (voce 296 t2, lettere 255+291).
//
// La 255 portò il traduttore (Elementor → Fabric) e dichiarò il residuo:
// «chi entra passa da un controllo di licenza registrato». Finora il controllo
// era un `if` inline nella rotta e la registrazione viveva solo nel registro
// attività: qui sta in UN posto, in due fasi, così la fonte dopo Elementor
// (.yft, Gutenberg, il catalogo di mercato) si aggancia senza copiare la regola.
//
// ── FASE 1: LA PORTA ── chi entra da FUORI senza dichiararne i diritti non
// passa (422 `licenza-richiesta`, com'era dalla 255: la prova la vuole verde
// lì). Fabric non cambia: il template della casa è la licenza della casa.
// ⚠️ La lista è fatta PER CRESCERE (389: entra .yft; 390: entra Gutenberg):
// una nuova sorgente si scrive qui, non un nuovo if nella rotta.
const SORGENTI_CON_LICENZA: ReadonlySet<string> = new Set(["elementor", "yft", "gutenberg"]);
//
// ── FASE 2: IL REGISTRO ── la licenza dichiarata viene scritta DUE volte:
// nella colonna `project.licenza` (jsonb, migrazione 0016 — leggibile accanto
// al template, non solo nei log) e nel registro attività dalla rotta
// (`logActivity`, che la 255 già mise lì e la prova strutturale guarda).
//
// ⚠️ La validazione della forma resta al validatore della rotta
// (`LICENZE_AMMESSE` → 400): il sorvegliante decide CHI passa, non la forma.
// ─────────────────────────────────────────────────────────────────────────────
import type { LicenzaAmmessa } from "@/lib/server/importa-elementor";

export interface LicenzaIngest {
  spdx: LicenzaAmmessa;
  fonte?: string;
  url?: string;
}

export type EsitoPorta =
  | { passa: true; licenza: LicenzaIngest | null }
  | { passa: false; status: 422; error: "licenza-richiesta" };

/** FASE 1 — la porta. `null` come licenza significa «della casa»: Fabric e
 * n8n non dichiarano nulla e nessuna riga cambia per loro. */
export const laPorta = (corpo: {
  sorgente?: string;
  licenza?: LicenzaIngest;
}): EsitoPorta =>
  corpo.sorgente && SORGENTI_CON_LICENZA.has(corpo.sorgente)
    ? corpo.licenza
      ? { passa: true, licenza: corpo.licenza }
      : { passa: false, status: 422, error: "licenza-richiesta" }
    : { passa: true, licenza: null };

/** FASE 2 — la riga della colonna: solo i campi dichiarati, mai stringhe
 * vuote. `null` per i template della casa. */
export const licenzaColonna = (
  licenza: LicenzaIngest | null,
): { spdx: string; fonte?: string; url?: string } | null =>
  licenza
    ? {
        spdx: licenza.spdx,
        ...(licenza.fonte ? { fonte: licenza.fonte } : {}),
        ...(licenza.url ? { url: licenza.url } : {}),
      }
    : null;

/** La riga del registro attività, nella forma che la 255 consegnò
 * («MIT export-di-prova https://…»). */
export const metaLicenza = (licenza?: LicenzaIngest): string =>
  `${licenza?.spdx ?? ""} ${licenza?.fonte ?? ""} ${licenza?.url ?? ""}`.trim();
