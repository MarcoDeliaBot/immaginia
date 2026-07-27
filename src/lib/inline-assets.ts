// ─────────────────────────────────────────────────────────────────────────────
// IMMAGINI DENTRO IL PROGETTO — trovarle e tirarle fuori (26/7).
//
// Un progetto Immaginia sta in **una colonna di testo** del database. Ogni
// immagine incollata, ogni ritocco del timbro, ogni pagina creata in blocco
// finisce lì dentro come `data:image/png;base64,...` — cioè come testo, dentro
// la riga.
//
// Sembra comodo e per mesi non dà fastidio. Poi si scopre il conto: quel testo
// viaggia **per intero a ogni apertura del progetto e a ogni salvataggio
// automatico**. Un ritocco da 300 kB su un progetto aperto venti volte fa sei
// megabyte di traffico che non compaiono da nessuna parte — la riga sembra una
// riga. È così che si esauriscono cinque gigabyte al mese senza accorgersene.
//
// Questo modulo fa la parte che si può sbagliare in silenzio: trovare le
// immagini dentro un albero JSON di forma qualunque, e rimetterle a posto dopo
// che qualcun altro le ha caricate. Puro, senza rete e senza DOM.
//
// ── LE DUE COSE CHE VANNO FATTE BENE ──
//
// · **Trovare TUTTE le immagini, a qualunque profondità.** Un `src` può stare
//   in un oggetto in cima, dentro un gruppo, dentro il motivo di riempimento di
//   una cornice, dentro il `clipPath` di una maschera. Fermarsi al primo
//   livello vuol dire ripulire metà progetto e credere di aver finito.
//
// · **Non toccare quello che non è un'immagine caricabile.** Un `src` che è già
//   un URL va lasciato stare; un SVG minuscolo scritto in linea costa meno del
//   giro in rete che servirebbe a spostarlo. Si sposta ciò che pesa.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Sotto questa soglia non conviene spostare niente.
 *
 * Ottomila caratteri sono circa sei kilobyte: un'icona, un motivo, un segnaposto.
 * Spostarli significherebbe una richiesta di rete e un file nello storage per
 * risparmiare pochi kilobyte — e per l'utente un'immagine in più che può non
 * caricare. Il guadagno sta nelle foto, non nelle icone.
 */
export const SOGLIA_INLINE = 8_000;

/**
 * I campi che possono contenere un'immagine in linea.
 *
 * ── DUE CAMPI MANCAVANO, E SI E' VISTO DAI NUMERI (27/7) ──
 * C'erano solo `src` e `source`, cioe' i campi di Fabric. La bonifica dei
 * progetti esistenti ha riportato **16 progetti contenenti `data:image/` e UNA
 * SOLA immagine estratta**: un numero che non torna, ed e' stato quel numero a
 * far trovare il buco.
 *
 * `frameImageSrc` e' la foto dentro una cornice porta-foto; `logoDataUrl` e' il
 * logo della filigrana. Sono due campi NOSTRI, non di Fabric, e sono entrambi
 * in `JSON_KEYS` — quindi finiscono dritti nel progetto salvato.
 *
 * La conseguenza grossa non era la bonifica: era che lo spostamento su storage
 * al salvataggio **stava lasciando passare quegli stessi campi da ieri**. Ogni
 * foto messa in una cornice continuava ad andare dentro Postgres.
 *
 * Chi aggiunge un campo che puo' contenere un `data:` URL deve aggiungerlo qui,
 * o quel campo diventa peso invisibile nel database.
 */
const CAMPI_SORGENTE = ["src", "source", "frameImageSrc", "logoDataUrl"] as const;

const isDataUrl = (valore: unknown): valore is string =>
  typeof valore === "string" && valore.startsWith("data:image/");

/**
 * Una stringa che è a sua volta un documento JSON con immagini dentro?
 *
 * ── IL BUCO PIÙ GROSSO DEI TRE, TROVATO IL 27/7 ──
 * Un progetto multipagina non è un albero di oggetti: è
 * `{v:2, pages:[{ json: "…" }]}`, e quel `json` è una **stringa** — il disegno
 * di quella pagina, serializzato. Chi percorre l'albero degli oggetti dentro una
 * stringa non entra mai, quindi **tutte le immagini dei progetti multipagina
 * erano invisibili**: alla bonifica e, cosa peggiore, anche allo spostamento su
 * storage al salvataggio. E i multipagina sono esattamente i progetti pesanti —
 * i deck, le pagine create in blocco da CSV.
 *
 * Il controllo è deliberatamente stretto: si prova ad aprire solo ciò che
 * comincia come JSON **e** contiene già `data:image/`. Senza la seconda
 * condizione si tenterebbe di interpretare ogni stringa lunga del progetto, che
 * su un disegno con molto testo sarebbe lavoro sprecato a ogni salvataggio.
 */
const forseDocumento = (valore: unknown): valore is string =>
  typeof valore === "string" &&
  valore.length > 2 &&
  (valore[0] === "{" || valore[0] === "[") &&
  valore.includes("data:image/");

/**
 * Tutte le immagini in linea presenti nell'albero, senza ripetizioni.
 *
 * Le ripetizioni contano davvero: una pagina creata in blocco duplica lo stesso
 * disegno duecento volte, e con esso la stessa foto. Caricarla una volta sola e
 * riusare l'URL è la differenza fra due megabyte e quattrocento.
 */
export const findInlineImages = (
  albero: unknown,
  soglia: number = SOGLIA_INLINE,
): string[] => {
  const trovate = new Set<string>();
  const visita = (nodo: unknown) => {
    if (Array.isArray(nodo)) {
      for (const figlio of nodo) visita(figlio);
      return;
    }
    if (!nodo || typeof nodo !== "object") return;
    const record = nodo as Record<string, unknown>;
    for (const campo of CAMPI_SORGENTE) {
      const valore = record[campo];
      if (isDataUrl(valore) && valore.length >= soglia) trovate.add(valore);
    }
    for (const valore of Object.values(record)) {
      if (valore && typeof valore === "object") visita(valore);
      else if (forseDocumento(valore)) {
        // Una pagina di un progetto multipagina: si apre e si guarda dentro.
        try {
          visita(JSON.parse(valore));
        } catch {
          // Non era JSON dopo tutto: era una stringa che ci somigliava.
        }
      }
    }
  };
  visita(albero);
  return [...trovate];
};

/**
 * Sostituisce le immagini in linea con gli URL corrispondenti.
 *
 * Quello che non è nella mappa **resta com'è**. È la scelta prudente: se un
 * caricamento è fallito, meglio un progetto pesante che un progetto con un buco
 * al posto della foto. Il peso si recupera al salvataggio dopo; un'immagine
 * persa non torna.
 */
export const replaceInlineImages = (
  albero: unknown,
  mappa: Readonly<Record<string, string>>,
): number => {
  let sostituite = 0;
  const visita = (nodo: unknown) => {
    if (Array.isArray(nodo)) {
      for (const figlio of nodo) visita(figlio);
      return;
    }
    if (!nodo || typeof nodo !== "object") return;
    const record = nodo as Record<string, unknown>;
    for (const campo of CAMPI_SORGENTE) {
      const valore = record[campo];
      if (isDataUrl(valore) && mappa[valore]) {
        record[campo] = mappa[valore];
        sostituite++;
      }
    }
    for (const [chiave, valore] of Object.entries(record)) {
      if (valore && typeof valore === "object") {
        visita(valore);
        continue;
      }
      if (!forseDocumento(valore)) continue;
      // Il documento annidato va aperto, modificato e RIscritto al suo posto:
      // sostituire dentro una copia e non rimetterla indietro sarebbe il modo
      // piu' silenzioso di non fare niente.
      try {
        const prima = sostituite;
        const dentro: unknown = JSON.parse(valore);
        visita(dentro);
        if (sostituite > prima) record[chiave] = JSON.stringify(dentro);
      } catch {
        // Non era JSON: si lascia com'e'.
      }
    }
  };
  visita(albero);
  return sostituite;
};

/** Quanto pesa in byte il testo di un `data:` URL, al netto dell'intestazione. */
export const inlineWeight = (dataUrl: string): number => {
  const virgola = dataUrl.indexOf(",");
  if (virgola < 0) return 0;
  // base64: quattro caratteri per tre byte, meno il riempimento finale.
  const base64 = dataUrl.length - virgola - 1;
  const padding = dataUrl.endsWith("==") ? 2 : dataUrl.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((base64 * 3) / 4) - padding);
};

/** Il tipo dichiarato dal `data:` URL, se c'è ed è un'immagine. */
export const inlineMime = (dataUrl: string): string | null => {
  const m = dataUrl.match(/^data:(image\/[a-z0-9.+-]+);base64,/i);
  return m ? m[1].toLowerCase() : null;
};

/**
 * Quanto traffico si risparmia a ogni apertura, e quante immagini sono in ballo.
 *
 * Serve a dirlo all'utente con un numero invece che con un aggettivo: «questo
 * progetto porta con sé 4,2 MB di immagini» si capisce, «il progetto è pesante»
 * no.
 */
export const inlineReport = (
  albero: unknown,
  soglia: number = SOGLIA_INLINE,
): { immagini: number; byte: number } => {
  const trovate = findInlineImages(albero, soglia);
  return {
    immagini: trovate.length,
    byte: trovate.reduce((somma, url) => somma + inlineWeight(url), 0),
  };
};
