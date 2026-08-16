import {
  QUERY_SCURO,
  applicaTemaAllaRadice,
  type SceltaTema,
  type TemaRisolto,
} from "@/lib/tema/nucleo";
import {
  leggiSceltaDalBrowser,
  salvaSceltaNelBrowser,
  type DepositoBrowser,
} from "@/lib/tema/deposito";

// ─────────────────────────────────────────────────────────────────────────────
// IL MOTORE DEL TEMA — UNO PER DOCUMENTO, E VIVO (voce 132)
//
// ── PERCHÉ IL COMPORTAMENTO STA QUI E NON DENTRO UN `useEffect` ──
// La parte difficile di questa voce non è disegnare un interruttore: è che
// «Sistema» resti VIVO. Chi sceglie Sistema deve vedere la pagina passare al
// buio da sola quando il sistema operativo lo fa, senza ricaricare; e chi ha
// scelto Giorno deve NON vederla passare, mai. Sono due comportamenti opposti
// sullo stesso evento, ed è la regressione più probabile dell'intera voce.
//
// Chiusi dentro un componente si potrebbero misurare solo montando React in un
// browser finto — una prova lenta, fragile, e che non sopravvive a un
// aggiornamento di React. Qui sono codice normale: si accende il motore, si
// cambia idea al sistema operativo, e si guarda che cosa è finito sul
// documento. `FornitoreTema` è una fascetta sottile sopra questo e non ha
// logica propria da sbagliare.
//
// ── ⚠️ UNO SOLO PER DOCUMENTO ──
// L'App Router rimonta i layout a ogni navigazione, e una pagina può contenere
// più comandi del tema. Se ogni montaggio accendesse un motore nuovo, gli
// ascoltatori di `matchMedia` crescerebbero a ogni pagina e ogni tramonto
// costerebbe N volte lo stesso lavoro. La `WeakMap` tiene un motore per
// finestra; è debole perché una finestra chiusa non deve restare viva per colpa
// nostra.
// ─────────────────────────────────────────────────────────────────────────────

export interface FinestraTema extends DepositoBrowser {
  matchMedia(query: string): MediaQueryList;
}

export interface StatoTema {
  /** Che cosa ha chiesto la persona. */
  scelta: SceltaTema;
  /** Di che colore è la pagina adesso. */
  tema: TemaRisolto;
}

export interface MotoreTema {
  stato(): StatoTema;
  imposta(scelta: SceltaTema): void;
  /** Torna la funzione che disiscrive. */
  sottoscrivi(avviso: () => void): () => void;
  ferma(): void;
}

const MOTORI = new WeakMap<FinestraTema, MotoreTema>();

export const avviaMotoreTema = (finestra: FinestraTema): MotoreTema => {
  const gia = MOTORI.get(finestra);
  if (gia) return gia;

  const radice = finestra.document.documentElement;
  const sistema = finestra.matchMedia(QUERY_SCURO);

  let scelta = leggiSceltaDalBrowser(finestra);
  let tema = applicaTemaAllaRadice(radice, scelta, sistema.matches);

  const iscritti = new Set<() => void>();
  // La copia dell'insieme serve: un iscritto può disiscriversi mentre lo si
  // avvisa, e modificare un `Set` durante la sua stessa iterazione salta voci.
  const avvisaTutti = () => {
    for (const avviso of [...iscritti]) avviso();
  };

  const alCambioDelSistema = () => {
    // ⚠️ Questa riga è il requisito scritto nella voce: una scelta esplicita è
    // un ordine, non un suggerimento. Chi ha detto «Giorno» non deve ritrovarsi
    // al buio perché il portatile è passato in modalità notte alle 19.
    if (scelta !== "sistema") return;
    const nuovo = applicaTemaAllaRadice(radice, scelta, sistema.matches);
    if (nuovo === tema) return;
    tema = nuovo;
    avvisaTutti();
  };

  // `addEventListener` e basta: `addListener` serviva a Safari fino alla 13, che
  // non è fra i browser che il progetto supporta.
  sistema.addEventListener("change", alCambioDelSistema);

  const motore: MotoreTema = {
    stato: () => ({ scelta, tema }),
    imposta(nuova) {
      scelta = nuova;
      salvaSceltaNelBrowser(nuova, finestra);
      // Si rilegge `sistema.matches` adesso: tornando da «Giorno» a «Sistema»
      // il colore giusto è quello che il sistema operativo ha IN QUESTO
      // momento, non quello che aveva all'accensione del motore.
      tema = applicaTemaAllaRadice(radice, nuova, sistema.matches);
      avvisaTutti();
    },
    sottoscrivi(avviso) {
      iscritti.add(avviso);
      return () => {
        iscritti.delete(avviso);
      };
    },
    ferma() {
      sistema.removeEventListener("change", alCambioDelSistema);
      iscritti.clear();
      MOTORI.delete(finestra);
    },
  };

  MOTORI.set(finestra, motore);
  return motore;
};
