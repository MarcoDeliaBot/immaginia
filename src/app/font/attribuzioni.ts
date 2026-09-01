// ─────────────────────────────────────────────────────────────────────────────
// LE ATTRIBUZIONI DEI FONT (voce 37, TRANCHE 0).
//
// La licenza OFL pretende che copyright e licenza accompagnino la
// distribuzione: questa funzione costruisce l'elenco completo delle famiglie
// del catalogo con licenza e autori letti DAI PACCHETTI @fontsource (ognuno
// porta package.json con SPDX e autori, più il file LICENSE). Le famiglie di
// SISTEMA (Arial, Georgia…) non distribuiscono nessun file: la loro "licenza"
// dice esattamente questo, e resta non vuota come le altre.
//
// La LETTURA dei metadati è iniettata: la pagina la collega a node_modules
// (build time), la prova a una mappa finta — niente fs nei test.
// ─────────────────────────────────────────────────────────────────────────────

export interface AttribuzioneFont {
  /** Il nome della famiglia così com'è nel catalogo dell'editor. */
  famiglia: string;
  /** Chi distribuisce il file: "@fontsource/<slug>" oppure "sistema". */
  fonte: string;
  /** Licenza SPDX del pacchetto, mai vuota. */
  licenza: string;
  /** Autori/copyright come dichiarati nel pacchetto, mai vuoti. */
  autori: string;
  /** Versione del pacchetto installato. */
  versione: string | null;
}

export interface MetadatiPacchetto {
  licenza: string;
  autori: string;
  versione: string | null;
}

/** slug di pacchetto @fontsource dal nome della famiglia. */
export const slugDi = (famiglia: string): string =>
  famiglia.toLowerCase().replace(/\s+/g, "-");

const SISTEMA = {
  fonte: "sistema",
  licenza: "Font di sistema del client — nessun file distribuito dal sito",
  autori: "Il sistema operativo dell'utente",
  versione: null as string | null,
};

/**
 * L'elenco completo, nello STESSO ordine del catalogo. Una famiglia senza
 * pacchetto è un font di sistema (non distribuito): non è un errore, è un
 * fatto che la pagina dice.
 */
export const attribuzioniFont = (
  catalogo: readonly string[],
  leggiMetadati: (slug: string) => MetadatiPacchetto | null,
): AttribuzioneFont[] =>
  catalogo.map((famiglia) => {
    const slug = slugDi(famiglia);
    const meta = leggiMetadati(slug);
    if (!meta) {
      return {
        famiglia,
        fonte: SISTEMA.fonte,
        licenza: SISTEMA.licenza,
        autori: SISTEMA.autori,
        versione: SISTEMA.versione,
      };
    }
    return {
      famiglia,
      fonte: `@fontsource/${slug}`,
      licenza: meta.licenza || "licenza non dichiarata",
      autori: meta.autori || "Autore non dichiarato",
      versione: meta.versione || null,
    };
  });
