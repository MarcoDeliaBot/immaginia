// ─────────────────────────────────────────────────────────────────────────────
// IL CORPO DI UNA RICHIESTA ALLA FABBRICA TEMPLATE (4/8, voce 9).
//
// ── PERCHÉ ESISTE ──
// `POST /api/templates/ingest` è la porta per n8n **dal 22 luglio**, e in dodici
// giorni non ci è passato niente: nel repository n8n era «solo una parola in due
// file», come diceva la voce 9. Il pezzo che mancava non era la porta — era
// quello che ci si infila dentro: un JSON Fabric valido, con le misure giuste e
// un nome stabile.
//
// ── ⚠️ PERCHÉ UN MODULO E NON DEL CODICE DENTRO n8n ──
// La tentazione era scrivere queste righe in un nodo «Code» del workflow e
// finirla lì. Sarebbe stato codice **che nessuno può provare**: vive dentro un
// JSON, su una macchina in casa, e si scopre rotto quando il template esce
// storto. Qui invece è un modulo **puro** — nessuna rete, nessun orologio — con
// i suoi unitari; e `scripts/build-n8n-workflow.mjs` **genera** il workflow
// infilandoci dentro questa funzione, invece di lasciarne una copia scritta a
// mano che diverge al primo cambiamento. È la stessa regola dei due cataloghi
// di icone (3/8): la stessa cosa in due posti si separa, sempre.
//
// ── IL CONFINE, E VA DETTO ──
// Questo modulo fa **un** template: un fondo colorato e due scritte. Non è una
// fabbrica di grafica bella, è la **giuntura** che dimostra che il giro
// funziona da capo a fondo — n8n chiama, Immaginia riceve, il modello compare
// in galleria. La qualità dei modelli è la voce 15, ed è un altro lavoro.
// Prometterla qui sarebbe la solita funzione che sembra pronta e non lo è.
// ─────────────────────────────────────────────────────────────────────────────

/** Le misure che la fabbrica accetta: le stesse dello schema Zod della rotta. */
export const MISURA_MIN = 50;
export const MISURA_MAX = 8000;

export interface SemeTemplate {
  /** Il nome che si vede in galleria. Con `upsertByName` è anche la chiave. */
  nome: string;
  larghezza: number;
  altezza: number;
  /** Il titolo grande. */
  titolo: string;
  /** La riga sotto. Facoltativa: un template può avere solo il titolo. */
  sottotitolo?: string;
  /** Colore di fondo, `#rrggbb`. */
  sfondo: string;
  /** Colore del testo, `#rrggbb`. */
  testo: string;
}

const COLORE = /^#[0-9a-fA-F]{6}$/;

/**
 * Il seme è utilizzabile? Restituisce il motivo, non un booleano.
 *
 * ⚠️ Il motivo serve **a n8n**: un workflow che fallisce senza dire perché
 * manda a guardare i log di Immaginia per un errore che sta nel foglio di
 * calcolo da cui arrivano i dati.
 */
export const controllaSeme = (s: SemeTemplate): string | null => {
  if (!s.nome?.trim()) return "manca il nome";
  if (!s.titolo?.trim()) return "manca il titolo";
  for (const [campo, v] of [
    ["larghezza", s.larghezza],
    ["altezza", s.altezza],
  ] as const) {
    if (!Number.isInteger(v) || v < MISURA_MIN || v > MISURA_MAX) {
      return `${campo} fuori dai limiti (${MISURA_MIN}-${MISURA_MAX}): ${v}`;
    }
  }
  if (!COLORE.test(s.sfondo)) return `sfondo non è un colore #rrggbb: ${s.sfondo}`;
  if (!COLORE.test(s.testo)) return `testo non è un colore #rrggbb: ${s.testo}`;
  return null;
};

/**
 * Il JSON Fabric del foglio.
 *
 * ⚠️ `styles: {}` sui Textbox non è decorativo: senza, Fabric non li rilegge —
 * è un gotcha già pagato e scritto in `CLAUDE.md`. Un template che si crea e
 * non si apre è peggio di un template che manca.
 */
export const fabricDelSeme = (s: SemeTemplate): string => {
  const margine = Math.round(s.larghezza * 0.08);
  const larghezzaTesto = s.larghezza - margine * 2;
  const oggetti: unknown[] = [
    {
      type: "textbox",
      version: "5.3.0",
      left: margine,
      top: Math.round(s.altezza * 0.34),
      width: larghezzaTesto,
      fontSize: Math.max(18, Math.round(s.altezza * 0.09)),
      fontWeight: "bold",
      fill: s.testo,
      textAlign: "center",
      text: s.titolo,
      styles: {},
    },
  ];
  if (s.sottotitolo?.trim()) {
    oggetti.push({
      type: "textbox",
      version: "5.3.0",
      left: margine,
      top: Math.round(s.altezza * 0.52),
      width: larghezzaTesto,
      fontSize: Math.max(14, Math.round(s.altezza * 0.045)),
      fill: s.testo,
      textAlign: "center",
      text: s.sottotitolo.trim(),
      styles: {},
    });
  }
  return JSON.stringify({
    version: "5.3.0",
    background: s.sfondo,
    objects: oggetti,
  });
};

/**
 * Il corpo completo da mandare a `POST /api/templates/ingest`.
 *
 * ⚠️ `upsertByName: true` **sempre**, e non è una preferenza: n8n riprova da
 * solo quando una chiamata non risponde. Senza, ogni ritentativo lascerebbe un
 * doppione in galleria — e i doppioni non li vede chi guarda i log, li vede chi
 * cerca un modello.
 */
export const corpoIngest = (s: SemeTemplate) => {
  const motivo = controllaSeme(s);
  if (motivo) throw new Error(`seme non valido: ${motivo}`);
  return {
    name: s.nome.trim(),
    width: s.larghezza,
    height: s.altezza,
    json: fabricDelSeme(s),
    upsertByName: true,
  };
};
