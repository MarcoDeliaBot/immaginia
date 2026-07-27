// ─────────────────────────────────────────────────────────────────────────────
// BLOCCHI DI CONTENUTO E «I MIEI BLOCCHI» (27/7, voci C2 e C3).
//
// Un modello è una pagina intera: o ti va bene o non ti serve. Un blocco è un
// **pezzo** mezzo disegnato — un'intestazione, un invito all'azione, una
// statistica con la sua didascalia — da lasciar cadere dove serve. È il modo in
// cui Visme fa comporre una pagina a chi non sa comporre: non gli chiede di
// disegnare, gli chiede di scegliere.
//
// «I miei blocchi» è la stessa idea rovesciata: si salva un pezzo proprio —
// l'intestazione col logo, il piè di pagina coi contatti — e lo si ritrova in
// ogni progetto. Per chi lavora tutti i giorni vale più di mille modelli, e
// nessun catalogo può indovinarlo al posto suo.
//
// ── PERCHÉ I MIEI BLOCCHI STANNO NEL BROWSER E NON NEL DATABASE ──
// Un blocco salvato è il JSON di qualche oggetto: pochi kilobyte, ma letti e
// riletti. Metterli nel database vorrebbe dire una tabella nuova da migrare,
// una rotta nuova da proteggere, e — proprio adesso che la quota Neon è
// esaurita — altro traffico per un dato che riguarda una persona sola.
//
// `localStorage` li tiene sul computer di chi li ha salvati, che è dove
// servono. Il limite è dichiarato: cambiando browser non ci sono più. È un
// compromesso vero, e va detto invece che scoperto.
//
// ── LA COSA CHE SI SBAGLIA LEGGENDO DA `localStorage` ──
// Quello che c'è dentro **non è dato nostro**: è una stringa che qualcuno può
// aver modificato, che può venire da una versione vecchia, o che può essere
// mezza scritta perché il browser si è chiuso durante il salvataggio. Va
// validata voce per voce, e le voci rotte vanno **scartate in silenzio** invece
// di far fallire il caricamento: un blocco corrotto non deve impedire di
// aprire gli altri nove.
// ─────────────────────────────────────────────────────────────────────────────

export interface BlockDef {
  id: string;
  /** Come si chiama nel pannello. */
  label: string;
  /** Una riga che dice a cosa serve: senza, sono tutti «un rettangolo grigio». */
  hint: string;
  /** Larghezza naturale, in unità del foglio. */
  width: number;
  height: number;
  /** Gli oggetti Fabric che lo compongono, come descrittori. */
  objects: Record<string, unknown>[];
}

const testo = (
  text: string,
  top: number,
  opts: Record<string, unknown> = {},
): Record<string, unknown> => ({
  type: "textbox",
  text,
  left: 0,
  top,
  width: 600,
  fontFamily: "Inter",
  fill: "#0f172a",
  // Fabric pretende `styles` presente sui Textbox, o al ricaricamento il
  // progetto si rompe: è la prima riga dei gotcha di CLAUDE.md.
  styles: {},
  ...opts,
});

/**
 * I blocchi pronti.
 *
 * Pochi e scelti: davanti a quaranta si prova il primo e si chiude. Ognuno
 * risponde a una domanda che ci si pone davvero — «come apro?», «come chiedo
 * di agire?», «come dico un numero?», «come chiudo?».
 */
export const CONTENT_BLOCKS: BlockDef[] = [
  {
    id: "header",
    label: "Intestazione",
    hint: "Titolo grande e una riga sotto",
    width: 600,
    height: 150,
    objects: [
      testo("Il titolo che conta", 0, { fontSize: 52, fontWeight: 700 }),
      testo("La riga che spiega di cosa si tratta", 74, {
        fontSize: 22,
        fill: "#475569",
      }),
    ],
  },
  {
    id: "cta",
    label: "Invito all'azione",
    hint: "Una frase e un pulsante",
    width: 600,
    height: 170,
    objects: [
      testo("Pronto a cominciare?", 0, { fontSize: 38, fontWeight: 700 }),
      {
        type: "rect",
        left: 0,
        top: 66,
        width: 260,
        height: 62,
        rx: 31,
        ry: 31,
        fill: "#7c3aed",
      },
      testo("Comincia adesso", 84, {
        left: 0,
        width: 260,
        fontSize: 22,
        fontWeight: 600,
        fill: "#ffffff",
        textAlign: "center",
      }),
    ],
  },
  {
    id: "quote",
    label: "Citazione",
    hint: "Una frase riportata e chi l'ha detta",
    width: 600,
    height: 180,
    objects: [
      {
        type: "rect",
        left: 0,
        top: 0,
        width: 6,
        height: 120,
        fill: "#7c3aed",
      },
      testo("«La frase che vuoi far leggere per prima.»", 0, {
        left: 28,
        width: 560,
        fontSize: 28,
        fontStyle: "italic",
      }),
      testo("— Chi l'ha detta", 128, { left: 28, fontSize: 20, fill: "#475569" }),
    ],
  },
  {
    id: "footer",
    label: "Piè di pagina",
    hint: "Contatti su una riga sola",
    width: 600,
    height: 90,
    objects: [
      { type: "rect", left: 0, top: 0, width: 600, height: 2, fill: "#e2e8f0" },
      testo("nome@esempio.it · +39 000 000 0000 · esempio.it", 20, {
        fontSize: 20,
        fill: "#475569",
      }),
    ],
  },
];

export const getContentBlock = (id: string): BlockDef | undefined =>
  CONTENT_BLOCKS.find((b) => b.id === id);

// ─────────────────────────────────────────────────────────────────────────────
// I MIEI BLOCCHI
// ─────────────────────────────────────────────────────────────────────────────

export interface SavedBlock {
  id: string;
  name: string;
  /** Il JSON degli oggetti salvati, già serializzato. */
  json: string;
  /** Quando è stato salvato, in millisecondi. */
  savedAt: number;
}

export const MY_BLOCKS_KEY = "immaginia.my-blocks.v1";

/**
 * Quanti se ne tengono.
 *
 * Non è un limite tecnico: è che oltre una ventina non si trova più quello che
 * si cerca, e `localStorage` ha comunque un tetto complessivo che conviene non
 * sfiorare con un dato solo.
 */
export const MY_BLOCKS_MAX = 20;

const nomePulito = (nome: string): string =>
  nome.replace(/\s+/g, " ").trim().slice(0, 60);

/**
 * Una voce letta da `localStorage` è valida?
 *
 * Severa di proposito: quello che c'è dentro non è dato nostro. Manca un campo,
 * il JSON è vuoto, la data non è un numero → si scarta.
 */
export const isValidSavedBlock = (valore: unknown): valore is SavedBlock => {
  if (!valore || typeof valore !== "object") return false;
  const b = valore as Record<string, unknown>;
  return (
    typeof b.id === "string" &&
    b.id.length > 0 &&
    typeof b.name === "string" &&
    b.name.trim().length > 0 &&
    typeof b.json === "string" &&
    b.json.length > 2 &&
    typeof b.savedAt === "number" &&
    Number.isFinite(b.savedAt)
  );
};

/**
 * Legge l'elenco, scartando in silenzio quello che non torna.
 *
 * Un blocco corrotto non deve impedire di aprire gli altri nove: chi ha salvato
 * dieci pezzi in sei mesi non deve perderli perché uno si è scritto male.
 */
export const parseMyBlocks = (grezzo: string | null): SavedBlock[] => {
  if (!grezzo) return [];
  try {
    const letto = JSON.parse(grezzo);
    if (!Array.isArray(letto)) return [];
    return letto.filter(isValidSavedBlock).slice(0, MY_BLOCKS_MAX);
  } catch {
    return [];
  }
};

/**
 * Aggiunge un blocco all'elenco, in cima.
 *
 * In cima e non in fondo: l'ultimo salvato è quasi sempre quello che si sta per
 * riusare. E un nome già usato **sostituisce** invece di aggiungere: chi salva
 * due volte «Intestazione» sta correggendo la prima, non creandone una seconda
 * identica da distinguere a occhio.
 */
export const addMyBlock = (
  elenco: readonly SavedBlock[],
  nuovo: { id: string; name: string; json: string; savedAt: number },
): SavedBlock[] => {
  const nome = nomePulito(nuovo.name);
  if (!nome || !nuovo.json || nuovo.json.length <= 2) return [...elenco];
  const senzaOmonimi = elenco.filter(
    (b) => b.name.toLowerCase() !== nome.toLowerCase(),
  );
  return [{ ...nuovo, name: nome }, ...senzaOmonimi].slice(0, MY_BLOCKS_MAX);
};

export const removeMyBlock = (
  elenco: readonly SavedBlock[],
  id: string,
): SavedBlock[] => elenco.filter((b) => b.id !== id);
