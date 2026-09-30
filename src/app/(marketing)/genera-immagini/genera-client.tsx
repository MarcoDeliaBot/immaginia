"use client";

/* Pagina d'atterraggio a fondo scuro fisso: questo guscio resta scuro di giorno
 * e di notte, per scelta. I colori chiari qui dentro NON passano dai token
 * apposta: se prendessero il tema, di giorno diventerebbero scuri su scuro. */

// ─────────────────────────────────────────────────────────────────────────────
// GENERATORE DI IMMAGINI — la pagina pubblica dello strumento.
//
// Tre scelte che il codice qui sotto dà per scontate:
//
// · **Le proporzioni ci sono davvero.** Non sono un ritaglio dopo: la misura
//   viene passata al modello, perché un 16:9 generato è composto diversamente
//   da un quadrato tagliato.
//
// · **I limiti sono scritti in pagina, non nascosti in un aiuto.** Un servizio
//   gratuito che tace sulla coda fa sembrare un guasto ogni attesa lunga.
//
// · **Le immagini di questa sessione vivono nella pagina** e muoiono con lei;
//   quelle conservate sul server sono un elenco a parte, e lo si dice prima —
//   non dopo che qualcuno ha chiuso la finestra.
// ─────────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Download,
  History,
  ImageIcon,
  Loader2,
  PencilRuler,
  RotateCcw,
  Sparkles,
  Trash2,
  ZoomIn,
} from "lucide-react";

// ⚠️ Il visore è QUELLO DELL'EDITOR, non una seconda copia (voce 111, 13/8).
// Un motore di zoom si scrive una volta: la rotella ancorata al cursore, il
// pizzico, la trappola del fuoco e il ripristino dello sfondo sono difficili
// da fare bene, e due copie divergono al primo difetto corretto in una sola.
// Il prezzo è un import che esce da `features/editor` verso una pagina
// pubblica; il guadagno è che questa pagina eredita anche le correzioni che
// arriveranno lì.
//
// ── PERCHÉ DIFFERITO, E COL NUMERO MISURATO ──
// Con l'import normale il pacchetto iniziale di /genera-immagini passava da
// **128 kB a 142 kB** (misurato per differenza, ricostruendo la stessa
// macchina senza queste modifiche): +14 kB su una pagina PUBBLICA, che è la
// prima cosa che scarica chi arriva da una ricerca. Quasi tutti non sono il
// visore — sono `@/lib/i18n`, che questa pagina non usava e che il visore si
// porta dietro per le etichette dei suoi pulsanti.
// Il visore serve solo DOPO un clic: differirlo rimette il pacchetto a 128 kB
// e sposta quei byte su chi decide di ingrandire.
// ⚠️ `ssr: false` non è decorazione: `AnteprimaGrande` vive in un portale su
// `document.body`, che sul server non esiste.
const AnteprimaGrande = dynamic(
  () =>
    import("@/features/editor/components/anteprima-grande").then(
      (m) => m.AnteprimaGrande,
    ),
  { ssr: false },
);

import {
  HISTORY_KEY,
  addGeneration,
  parseHistory,
  timeAgo,
  type GenerationEntry,
} from "@/lib/generation-history";
import { GIORNI_RIPRISTINO } from "@/lib/rimozione-raccolta";
import {
  esitoRimozione,
  esitoRipristino,
  indirizzoImmagine,
  reinserisci,
  senzaChiave,
} from "@/lib/raccolta-elenco";
import {
  buildImageProject,
  costruNotaGenerazione,
} from "@/lib/image-to-project";
import { SPACE } from "@/lib/fornitori-immagine";
// La mappa motivo -> frase, condivisa con la barra AI dell'editor.
import { fraseDiAttesa, spiegaRisposta, type FaseAttesa } from "@/lib/frasi-generazione";
// Voce 61, tranche 2: anche la generazione passa dal condotto — la POST col
// corpo letto come TESTO, la tassonomia dei rifiuti, la telemetria. Restano
// qui le frasi (frasi-generazione) e la gestione delle due fasi.
import { interpretaPromptItaliano, postaAi, type EsitoAi } from "@/features/ai/ingresso";
// Il tetto si legge da dove e' definito: scriverlo «100» qui sarebbe la
// seconda copia di un numero, e la prima a diventare falsa.
import { TETTO_IMMAGINI_PRO } from "@/lib/immagini-tenute";
import { ThumbImg } from "@/app/(dashboard)/thumb-img";

import {
  IMAGE_LIMITS,
  IMAGE_RATIOS,
  IMAGE_STYLES,
  buildImagePrompt,
  canGenerate,
  promptAdvice,
  RITMO_GENERAZIONE,
  ratioSize,
} from "@/lib/image-prompt";
// Il confronto fra proporzione chiesta e ricevuta: lo stesso modulo puro che
// gira sul server, così le due risposte non possono divergere.
import {
  confrontaProporzioni,
  spiegaProporzioneSbagliata,
} from "@/lib/proporzioni-immagine";
import { cn } from "@/lib/utils";

interface Generated {
  id: string;
  url: string;
  prompt: string;
  ratio: string;
  // Voce 242: la ricetta della generazione, per la nota del progetto.
  stile?: string;
  modello?: string;
  tempoMs?: number;
  // ⚠️ Le misure VERE dell'immagine, non quelle del preset: `ratio` resta la
  // ricetta — ciò che si è chiesto, e che «rigenera» rimanda — ma le misure le
  // manda il server dopo averle lette sul file.
  width: number;
  height: number;
}

/** Un'immagine conservata sul server: l'URL è nostro, non del bucket. */
interface Tenuta {
  chiave: string;
  url: string;
  prompt: string;
  width: number;
  height: number;
  createdAt: string;
}

/**
 * Le misure di un'immagine lette dal browser, sul file vero.
 *
 * Rete di sicurezza: le misure buone arrivano dal server, che le ha lette sul
 * file. Se mancassero — un server più vecchio, una risposta a metà — la
 * risposta giusta non è tornare al preset: è misurare l'immagine che abbiamo
 * già in mano.
 */
const misuraDalBrowser = (url: string) =>
  new Promise<{ width: number; height: number } | null>((resolve) => {
    const img = document.createElement("img");
    img.onload = () =>
      resolve(
        img.naturalWidth > 0 && img.naturalHeight > 0
          ? { width: img.naturalWidth, height: img.naturalHeight }
          : null,
      );
    img.onerror = () => resolve(null);
    img.src = url;
  });

/**
 * Un numero di pixel utilizzabile: **intero**, positivo, non inventato.
 *
 * ⚠️ `Number.isInteger` e non `Number.isFinite`: larghezza e altezza di una
 * pagina sono pixel e non ammettono virgole. Una misura frazionaria non si
 * aggiusta con un arrotondamento nostro — su un lato solo cambierebbe il
 * rapporto — si scarta e si rimisura il file.
 */
const misuraValida = (valore: unknown): valore is number =>
  typeof valore === "number" && Number.isInteger(valore) && valore > 0;

const ESEMPI = [
  "un faro sulla scogliera al tramonto, mare mosso, luce dorata",
  "scrivania di legno vista dall'alto con caffè, quaderno e piante",
  "volpe rossa addormentata nella neve, bosco sfocato sullo sfondo",
  "città futuristica di notte vista dall'alto, luci al neon, pioggia",
];

/** Ciò che il visore sta mostrando, o `null` se è chiuso. */
interface Ingrandita {
  url: string;
  larghezza: number;
  altezza: number;
}

/**
 * IL RIQUADRO CHE SI APRE (voce 111, 13/8).
 *
 * ── Perché è un `<button>` e non un `<div onClick>` ──
 * Gratis, e sono tre cose che a mano si sbagliano: il Invio e la barra
 * spaziatrice funzionano, l'anello del fuoco compare navigando da tastiera, e
 * un lettore di schermo lo annuncia come comando invece di leggerlo come
 * un'immagine qualunque.
 *
 * ── ⚠️ AVVOLGE SOLO L'IMMAGINE ──
 * Non la didascalia. Sotto ci sono «Scarica» e «Apri nell'editor», e un
 * pulsante che li contenesse sarebbe HTML non valido (comandi annidati) **e**
 * farebbe partire un download a ogni tentativo di ingrandire. È il confine
 * scritto nella voce: guardare l'immagine non deve avviare niente.
 *
 * ── La lente è decorativa, di proposito ──
 * `aria-hidden` e `pointer-events-none`: è l'indizio VISIVO che qui si può
 * ingrandire — indispensabile su telefono, dove non esiste il passaggio del
 * cursore a suggerirlo. Ma il comando è uno solo, questo pulsante: farne due
 * che fanno la stessa cosa costringerebbe un lettore di schermo ad annunciare
 * ogni immagine due volte.
 */
const Ingrandibile = ({
  etichetta,
  testid,
  onApri,
  children,
}: {
  etichetta: string;
  testid: string;
  onApri: () => void;
  children: ReactNode;
}) => (
  <button
    type="button"
    data-testid={testid}
    aria-label={etichetta}
    title={etichetta}
    onClick={(e) => {
      // ⚠️ Il fuoco si prende A MANO. Il visore, per riportarlo dove stava,
      // legge `document.activeElement` quando si apre — e un `<button>`
      // cliccato col mouse NON riceve il fuoco su Safari (né su Firefox
      // macOS). Lì «torna all'origine» avrebbe rimesso il fuoco sul `body`,
      // cioè in cima alla pagina: il difetto che il ripristino esiste per
      // evitare, presente solo su metà dei browser.
      e.currentTarget.focus();
      onApri();
    }}
    className="relative block w-full cursor-zoom-in"
  >
    {children}
    <span
      aria-hidden="true"
      className="pointer-events-none absolute right-2 top-2 rounded-full bg-palcoscenico/55 p-2 text-primary-foreground shadow-sm backdrop-blur-sm"
    >
      <ZoomIn className="size-4" />
    </span>
  </button>
);

export const GeneraClient = ({
  isLoggedIn,
  email = "",
}: {
  isLoggedIn: boolean;
  // Voce 242: facoltativa — la pagina dev di anteprima non ce l'ha, e la
  // nota dice "non registrato" invece di rompere chi la apre.
  email?: string;
}) => {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");
  const [storico, setStorico] = useState<GenerationEntry[]>([]);
  const [apertura, setApertura] = useState<string | null>(null);
  const [style, setStyle] = useState<string>("nessuno");
  const [ratio, setRatio] = useState<string>("quadrato");
  const [busy, setBusy] = useState(false);
  // ── LE DUE FASI, VISTE DA CHI ASPETTA (23/8/2026) ────────────────────────
  // `fase` non è cosmetica: mentre si accoda e mentre si aspetta stanno
  // succedendo due cose diverse, e una sola scritta le confonderebbe. Le frasi
  // stanno in `lib/frasi-generazione.ts` — le stesse regole dei guasti: non si
  // indovina, non si promette, e i numeri arrivano da chi li conosce.
  const [fase, setFase] = useState<FaseAttesa | null>(null);
  // Quanto il servitore resta in ascolto. Lo dice LUI, derivandolo dalle sue
  // scadenze: `null` finché non l'ha detto, e allora la frase non lo nomina.
  const [ascoltoMs, setAscoltoMs] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  // VOCE 131: l'immagine e' arrivata ma la conservazione no. Non si perde
  // niente — il file e' gia' nelle mani di chi l'ha chiesta — ma il silenzio
  // sarebbe una promessa rotta («le ritrovi qui anche domani»).
  const [tenutaAvviso, setTenutaAvviso] = useState<{
    stato: "spazio" | "errore";
    motivo?: string;
    immagine: string;
    prompt: string;
    width: number;
    height: number;
  } | null>(null);
  const [tenutaRiprova, setTenutaRiprova] = useState(false);
  // VOCE 131, residuo: l'esito dell'ULTIMA riprova, detto a parole. Un clic
  // che non cambia niente nell'avviso è un clic che sembra non aver fatto
  // niente — e la persona ripreme a raffica.
  const [riprovaEsito, setRiprovaEsito] = useState<string | null>(null);
  const [images, setImages] = useState<Generated[]>([]);
  // Le immagini conservate sul server per chi ha il Pro: cosa DIVERSA da
  // `images`, che vive nella pagina e muore con lei. Queste esistono ancora
  // domani, ed e' tutto il punto.
  const [tenute, setTenute] = useState<Tenuta[]>([]);
  // VOCE 135, tranche 1 (245): la rimozione in corso spegne il pulsante della
  // SUA barra soltanto — niente doppio DELETE, il resto della pagina respira.
  const [rimozioneInCorso, setRimozioneInCorso] = useState<string | null>(null);
  // L'immagine aperta a tutto schermo (voce 111). `null` = visore chiuso.
  const [ingrandita, setIngrandita] = useState<Ingrandita | null>(null);

  /**
   * Apre il visore su un'immagine.
   *
   * ⚠️ Le misure sono OBBLIGATORIE: il visore disegna `larghezza × scala`, e
   * con uno zero l'immagine sarebbe alta un pixel. Di norma arrivano dal
   * server, che le ha lette sul file; per le righe più vecchie di `tenute`,
   * salvate prima che le misure esistessero, si misura il file nel browser —
   * la stessa rete di sicurezza già usata dalla generazione, non un preset
   * indovinato.
   */
  const apriVisore = useCallback(
    async (url: string, larghezza: number, altezza: number) => {
      if (larghezza > 0 && altezza > 0) {
        setIngrandita({ url, larghezza, altezza });
        return;
      }
      const misura = await misuraDalBrowser(url);
      if (misura) {
        setIngrandita({ url, larghezza: misura.width, altezza: misura.height });
      }
    },
    [],
  );

  const advice = useMemo(() => promptAdvice(prompt), [prompt]);

  // L'anteprima del prompt interpretato (#107): il server prepara l'inglese
  // visivo conservando l'originale, e la persona vede — e può correggere —
  // prima di spenderci una generazione. Se il passaggio linguistico non
  // risponde, il server risponde «usatoOriginale»: si dice, non si finge.
  const [interpretazione, setInterpretazione] = useState<{
    preparato: string;
    usatoOriginale: boolean;
  } | null>(null);
  const [interpretando, setInterpretando] = useState(false);

  const interpreta = async () => {
    const testo = prompt.trim();
    if (testo.length < 2 || interpretando) return;
    setInterpretando(true);
    try {
      // VOCE 61-t1: il condotto porta il ripiego dentro (testo com'è, se il
      // passaggio linguistico non risponde) — era scritto identico qui e nel
      // pannello AI.
      setInterpretazione(await interpretaPromptItaliano(testo));
    } finally {
      setInterpretando(false);
    }
  };

  // Voce 242: il modello si legge dal contratto dei fornitori — se un giorno
// cambia, la nota cambia con lui senza toccare questo file.
const MODELLO_GENERAZIONE = SPACE.modello.split("/").pop() ?? SPACE.modello;

const size = ratioSize(ratio);
  const ready = canGenerate(prompt) && !busy;

  // La cronologia vive nel browser: si legge una volta al montaggio. Se non è
  // leggibile (navigazione privata, spazio pieno) si va avanti senza — una
  // cronologia è un aiuto, non un requisito.
  useEffect(() => {
    try {
      setStorico(parseHistory(window.localStorage.getItem(HISTORY_KEY)));
    } catch {
      setStorico([]);
    }
  }, []);

  // Le immagini conservate si chiedono al server, una volta, all'apertura.
  // ⚠️ E' QUESTA la riga che rende vera la promessa: senza, «restano tue»
  // varrebbe finche' non chiudi la scheda — cioe' esattamente quello che
  // succedeva prima. Chi non ha il Pro riceve un elenco vuoto e non vede
  // niente: nessun cartello, nessuna offerta in faccia a chi sta lavorando.
  const caricaTenute = useCallback(async () => {
    if (!isLoggedIn) return;
    try {
      const r = await fetch("/api/ai/immagini");
      if (!r.ok) return;
      const b = (await r.json()) as { immagini?: Tenuta[] };
      setTenute(Array.isArray(b.immagini) ? b.immagini : []);
    } catch {
      /* offline o rotta assente: la pagina resta usabile senza */
    }
  }, [isLoggedIn]);

  /**
   * VOCE 135, tranche 1 (245): il ripristino dell'«Annulla».
   *
   * La voce torna al posto di prima (reinserisci), non in coda. Il 410 del
   * server porta i giorni di finestra nel corpo: se mancano, vale la
   * costante pubblica della 227. Per non-trovata ed errore l'elenco NON si
   * tocca: resta quello che il server dice di avere.
   */
  const ripristinaTenuta = async (voce: Tenuta, indiceDiPrima: number) => {
    // ⚠️ sonner arriva QUI, non negli import in cima (voce 111, la lezione del
    // visore): il pacchetto iniziale di questa pagina pubblica è sorvegliato,
    // e il toast serve solo DOPO un clic — i suoi ~9 kB non devono pagarlo
    // chi arriva dalla ricerca.
    const { toast } = await import("sonner");
    try {
      const r = await fetch(`${indirizzoImmagine(voce.chiave)}/ripristina`, {
        method: "POST",
      });
      const esito = esitoRipristino(r.status);
      if (esito === "fatto") {
        setTenute((precedenti) => reinserisci(precedenti, voce, indiceDiPrima));
        toast("Immagine ripristinata");
      } else if (esito === "scaduto") {
        const corpo = (await r.json().catch(() => ({}))) as { giorni?: number };
        toast.error(
          `Il tempo per ripristinare è finito: erano ${corpo.giorni ?? GIORNI_RIPRISTINO} giorni`,
        );
      } else {
        toast.error("Questa immagine non è più nella tua raccolta");
      }
    } catch {
      toast.error("Non sono riuscito a ripristinarla: riprova");
    }
  };

  /**
   * VOCE 135, tranche 1 (245): «Rimuovi dalla mia raccolta».
   *
   * La conferma è l'idioma delle pagine che chiedono prima
   * (`window.confirm`): `useConfirm` porterebbe `useI18n` in una pagina che
   * non lo ha. I testi sono italiani letterali come tutto il file (D4).
   * Il toast offre dieci secondi di pentimento (D3): il server tiene la
   * finestra di ripristino per 7 giorni — l'elenco «Rimosse di recente»
   * che la sfrutta è tranche 2.
   */
  const rimuoviTenuta = async (voce: Tenuta) => {
    if (
      !window.confirm(
        "Togliere questa immagine dalla tua raccolta? Potrai annullare per qualche secondo.",
      )
    )
      return;
    // sonner differito come sopra: il primo uso è qui, mai al caricamento.
    const { toast } = await import("sonner");
    setRimozioneInCorso(voce.chiave);
    const indiceDiPrima = tenute.findIndex((t) => t.chiave === voce.chiave);
    try {
      const r = await fetch(indirizzoImmagine(voce.chiave), { method: "DELETE" });
      const esito = esitoRimozione(r.status);
      if (esito === "fatto") {
        setTenute((precedenti) => senzaChiave(precedenti, voce.chiave));
        toast("Immagine tolta dalla raccolta", {
          action: {
            label: "Annulla",
            onClick: () => void ripristinaTenuta(voce, indiceDiPrima),
          },
          duration: 10_000,
        });
      } else if (esito === "non-trovata") {
        toast.error("Questa immagine non è più nella tua raccolta");
        // l'elenco si riallinea a quello che il server dichiara
        void caricaTenute();
      } else {
        toast.error("Non sono riuscito a toglierla: riprova");
      }
    } catch {
      toast.error("Non sono riuscito a toglierla: riprova");
    } finally {
      setRimozioneInCorso(null);
    }
  };

  useEffect(() => {
    void caricaTenute();
  }, [caricaTenute]);

  const ricorda = useCallback((entry: GenerationEntry) => {
    setStorico((current) => {
      const dopo = addGeneration(current, entry);
      try {
        window.localStorage.setItem(HISTORY_KEY, JSON.stringify(dopo));
      } catch {
        /* spazio esaurito o browser che non lo concede: non è un errore */
      }
      return dopo;
    });
  }, []);

  /**
   * «Apri nell'editor»: crea un progetto con l'immagine dentro e ci porta.
   *
   * Prima bisognava scaricare il file, creare un progetto e ricaricarlo a mano:
   * tre gesti per una sola intenzione.
   */
  const apriNellEditor = async (image: Generated) => {
    // Voce 242: il progetto nasce legato all'account (la nota con la ricetta
    // della generazione viaggia con lui) — senza sessione si chiede il login
    // PRIMA, invece di far partire la creazione per vederla fallire.
    if (!isLoggedIn) {
      router.push("/sign-up");
      return;
    }
    setApertura(image.id);
    setError(null);
    try {
      // ⚠️ Le misure vere dell'immagine, non quelle del preset: con il preset
      // l'editor aprirebbe una pagina della forma sbagliata intorno
      // all'immagine, e Fabric la stirerebbe per farcela stare — senza errori e
      // senza avvisi.
      // Voce 242: il progetto nasce con la ricetta leggibile della
      // generazione — chi riapre il progetto tra un mese trova il prompt,
      // il formato, lo stile, il modello e i tempi.
      const nota = costruNotaGenerazione({
        prompt: image.prompt,
        formato:
          IMAGE_RATIOS.find((r) => r.id === image.ratio)?.label ?? image.ratio,
        stile: image.stile,
        modello: image.modello,
        tempoMs: image.tempoMs,
        utente: email,
        data: new Date().toLocaleString("it-IT"),
      });
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          buildImageProject({
            dataUrl: image.url,
            width: image.width,
            height: image.height,
            prompt: image.prompt,
            note: nota,
          }),
        ),
      });
      const body = await response.json().catch(() => ({}));
      const id = body?.data?.id;
      if (!response.ok || !id) {
        setError(
          "Non riesco a creare il progetto. Puoi comunque scaricare l'immagine qui sotto.",
        );
        return;
      }
      router.push(`/editor/${id}`);
    } catch {
      setError("Non riesco a creare il progetto: rete non raggiungibile.");
    } finally {
      setApertura(null);
    }
  };

  // ⚠️ IL CORPO SI LEGGE COME TESTO, POI SI PROVA A CAPIRLO (22/8/2026) —
  // e dal 30/9/2026 lo legge il CONDOTTO (`postaAi`), una volta per tutte le
  // porte: qui c'era una copia locale (`leggiCorpo`) nata dalla stessa lezione.
  // La pagina ha perso il trasporto, non la cura.

  /** La coppia (codice, corpo) che `nonRiuscita` sa leggere, ricavata dallo
   *  stato del condotto.
   *
   * ⚠️ Su 403 e 429 la tassonomia non porta il corpo. Le frasi condivise su
   * quei codici non lo leggono (il 429 prende il suo numero dal contesto, non
   * dalla risposta; il 401 passa prima), e le rotte generate-image non
   * emettono 403: nessuna frase può cambiare per un corpo che manca. */
  const dalCondotto = (
    esito: EsitoAi<Record<string, unknown> | null>,
  ): { codice: number; corpo: Record<string, unknown> | null } => {
    switch (esito.stato) {
      case "ok":
        // Un 2xx ne vale un altro: la mappa dei motivi non distingue fra i
        // successi, e qui un successo senza immagine arriva comunque a
        // `nonRiuscita` con il suo corpo.
        return { codice: 200, corpo: esito.corpo };
      case "guasto":
        return { codice: esito.statoHttp, corpo: esito.corpo };
      case "paywall":
        return { codice: 403, corpo: null };
      case "quota":
      case "freno":
        return { codice: 429, corpo: null };
    }
  };

  /** La frase giusta per una risposta senza immagine. Una sola volta, qui. */
  const nonRiuscita = (
    codice: number,
    corpo: Record<string, unknown> | null,
  ): string =>
    spiegaRisposta(
      {
        codice,
        nostro: corpo !== null,
        messaggio: typeof corpo?.messaggio === "string" ? corpo.messaggio : undefined,
        error: typeof corpo?.error === "string" ? corpo.error : undefined,
      },
      {
        limite:
          `${RITMO_GENERAZIONE.quante} immagini ogni ` +
          `${RITMO_GENERAZIONE.ogniMinuti} minuti`,
      },
    );

  // ────────────────────────────────────────────────────────────────────────
  // LA GENERAZIONE IN DUE TEMPI (23/8/2026).
  //
  // ── PERCHÉ ──
  // Fin qui era una chiamata sola, e quella chiamata doveva finire entro i 60
  // secondi che la piattaforma concede a una funzione. Il 22 agosto ha fallito
  // dieci volte su dieci proprio lì: 62,8 · 63,1 · 63,3 · 64,2 · 69,5 secondi,
  // sempre contro lo stesso muro. Una risposta che deve arrivare entro sessanta
  // secondi non arriverà mai, se il lavoro dietro ne dura di più.
  //
  // ── COME ──
  //   1. `/avvia` mette il disegno in coda dal generatore e torna **subito** un
  //      biglietto firmato. È un invio: risponde in un attimo.
  //   2. `/ritira` aspetta il risultato. È un'altra richiesta HTTP, quindi ha i
  //      suoi sessanta secondi interi, e l'attesa vera ne guadagna dieci.
  //
  // ── ⚠️ E PERCHÉ IL RITIRO SI CHIAMA UNA VOLTA SOLA ──
  // Verrebbe naturale interrogarlo finché non è pronto. Non si può: quando
  // smettiamo di ascoltare il flusso, il generatore **chiude il lavoro** — è
  // scritto nel codice di Gradio, e il perché per esteso sta in cima alle due
  // fasi di `lib/server/flux-space.ts`. Un secondo giro non aspetterebbe di
  // più: farebbe aspettare per niente, e la frase che mostrerebbe alla fine
  // sarebbe una speranza, non una notizia.
  // ────────────────────────────────────────────────────────────────────────
  const generate = async () => {
    setBusy(true);
    setError(null);
    setFase("accodo");
    setAscoltoMs(null);
    // Voce 242: il tempo di resa si misura dal primo gesto della persona,
    // non dalla risposta del server — è questo che lei ha aspettato.
    const avvioGenerazione = Date.now();
    // Le misure chieste si fissano adesso, non dopo la risposta: in mezzo
    // passano decine di secondi e la persona può aver premuto un'altra
    // proporzione. Confrontare con quella nuova direbbe «sbagliata» a
    // un'immagine giusta per ciò che era stato chiesto.
    const chiesta = ratioSize(ratio);
    try {
      // ── FASE 1: si accoda ──────────────────────────────────────────────
      // La POST è del condotto (voce 61, tranche 2). Se la rete cade, `postaAi`
      // solleva come faceva `fetch`, e il `catch` in fondo scrive la stessa
      // frase di sempre.
      const avvio = dalCondotto(
        await postaAi<Record<string, unknown> | null>(
          "/api/ai/generate-image/avvia",
          { prompt: buildImagePrompt(prompt, style), ratio, stile: style },
        ),
      );
      const corpoAvvio = avvio.corpo;
      const lavoro =
        typeof corpoAvvio?.lavoro === "string" ? corpoAvvio.lavoro : "";
      if (!lavoro) {
        setError(nonRiuscita(avvio.codice, corpoAvvio));
        return;
      }
      // ⚠️ Il numero viene da chi lo conosce. Al suo posto c'era «di solito
      // servono 10–30 secondi», scritto a mano in questo file: il 22 agosto
      // era falso dieci volte su dieci, e nessuna prova poteva accorgersene.
      if (typeof corpoAvvio?.attesaMassimaMs === "number") {
        setAscoltoMs(corpoAvvio.attesaMassimaMs);
      }
      setFase("in-attesa");

      // ── FASE 2: si ritira ──────────────────────────────────────────────
      // Il corpo si legge come TESTO e poi si prova a capirlo: il perché — e il
      // difetto del 22/8 da cui nasce — sta nel condotto, che è l'unico
      // lettore rimasto.
      const ritiro = dalCondotto(
        await postaAi<Record<string, unknown> | null>(
          "/api/ai/generate-image/ritira",
          { lavoro },
        ),
      );
      const corpo = ritiro.corpo;
      const body = corpo as {
        data?: string;
        error?: string;
        messaggio?: string;
        width?: number;
        height?: number;
      } | null;
      if (!body?.data) {
        // ⚠️ La mappa motivo → frase sta in `lib/frasi-generazione.ts`, ed è la
        // STESSA che usa la barra dell'editor: due superfici che raccontano lo
        // stesso guasto in due modi diversi erano metà del difetto del 22/8.
        // Le sue prove stanno in `tests/frasi-generazione.test.ts`.
        setError(nonRiuscita(ritiro.codice, corpo));
        return;
      }
      // Le misure vere: dal server, che le ha lette sul file. Se mancassero si
      // misura l'immagine qui — mai dal preset (vedi `misuraDalBrowser`).
      const misura =
        misuraValida(body.width) && misuraValida(body.height)
          ? { width: body.width, height: body.height }
          : await misuraDalBrowser(body.data);
      if (!misura) {
        setError(
          "Non riuscita: l'immagine è arrivata ma non siamo riusciti a misurarla. Riprova fra qualche secondo.",
        );
        return;
      }
      // ⚠️ Lo stesso confronto del server, con la stessa funzione pura, la
      // stessa tolleranza e la stessa frase. Il ramo qui sopra esiste per la
      // risposta che non porta le misure — un server più vecchio — ed è proprio
      // il caso in cui nessuno ha ancora controllato niente: misurare e poi
      // accettare qualunque cosa sarebbe mezzo lavoro.
      const esito = confrontaProporzioni(chiesta, misura);
      if (!esito.ok) {
        setError(`Non riuscita: ${spiegaProporzioneSbagliata(chiesta, misura)}`);
        return;
      }
      setImages((current) => [
        {
          id: `${current.length}-${prompt.slice(0, 12)}`,
          url: body.data as string,
          prompt,
          ratio,
          width: misura.width,
          height: misura.height,
          stile: IMAGE_STYLES.find((s) => s.id === style)?.label ?? style,
          modello: MODELLO_GENERAZIONE,
          tempoMs: Date.now() - avvioGenerazione,
        },
        ...current,
      ]);
      // La ricetta si ricorda solo quando la generazione è riuscita: una
      // cronologia piena di tentativi falliti non aiuta a ritrovare un'idea.
      ricorda({ prompt, style, ratio, at: Date.now() });
      // Se il server l'ha conservata, l'elenco si rilegge: cosi' la striscia
      // qui sotto e' gia' aggiornata prima che qualcuno chiuda la pagina, e
      // soprattutto e' aggiornata con quello che il SERVER dice di avere — non
      // con quello che il browser crede di aver mandato.
      const tenutaCorpo = body as {
        tenuta?: string;
        tenutaErrore?: { stato: "spazio" | "errore"; motivo?: string };
      };
      if (tenutaCorpo.tenuta) {
        void caricaTenute();
        setTenutaAvviso(null);
      } else if (tenutaCorpo.tenutaErrore) {
        setTenutaAvviso({
          ...tenutaCorpo.tenutaErrore,
          immagine: body.data as string,
          prompt,
          width: misura.width,
          height: misura.height,
        });
      }
    } catch {
      // `0` = la richiesta non è tornata affatto. La frase esce dalla stessa
      // mappa delle altre, quindi non può divergere da sola.
      setError(spiegaRisposta({ codice: 0, nostro: false }));
    } finally {
      setBusy(false);
      setFase(null);
    }
  };

  // VOCE 131 — la riprova non genera niente e non consuma niente: rimanda
  // al server gli stessi byte che ha gia' ricevuto, e la chiave li deriva.
  const riprovaTenuta = async () => {
    if (!tenutaAvviso || tenutaRiprova) return;
    setTenutaRiprova(true);
    try {
      // La POST è del condotto (voce 61, tranche 2). Le frasi qui sotto sono
      // quelle di prima, una per una — la matrice conta anche i casi in cui la
      // risposta ESISTE ma non porta `stato`:
      //  · corpo presente senza `conservata`/`spazio` (un 5xx JSON, o un 429
      //    del freno: la tassonomia non porta il corpo, ma una risposta nostra
      //    c'è stata) → «il servizio non ha risposto», come prima;
      //  · corpo ASSENTE (la pagina non-JSON della piattaforma, che il vecchio
      //    `.json()` mandava nel `catch`) → «rete non raggiungibile», come
      //    prima; la rete davvero caduta esce dal `catch` qui sotto.
      const esitoConserva = await postaAi<Record<string, unknown> | null>(
        "/api/ai/generate-image/conserva",
        {
          immagine: tenutaAvviso.immagine,
          prompt: tenutaAvviso.prompt,
          width: tenutaAvviso.width,
          height: tenutaAvviso.height,
        },
      );
      const body =
        esitoConserva.stato === "ok" || esitoConserva.stato === "guasto"
          ? (esitoConserva.corpo as { stato?: string } | null)
          : null;
      const rifiutoSenzaCorpo =
        esitoConserva.stato === "paywall" ||
        esitoConserva.stato === "quota" ||
        esitoConserva.stato === "freno";
      if (esitoConserva.stato === "ok" && body?.stato === "conservata") {
        setTenutaAvviso(null);
        setRiprovaEsito(null);
        void caricaTenute();
      } else if (body?.stato === "spazio") {
        setTenutaAvviso({ ...tenutaAvviso, stato: "spazio" });
        setRiprovaEsito("Ci ho riprovato: lo spazio del piano è ancora pieno.");
      } else if (body === null && !rifiutoSenzaCorpo) {
        setRiprovaEsito(
          "Ci ho riprovato e non è andata: rete non raggiungibile. Puoi riprovare ancora quando vuoi.",
        );
      } else {
        setRiprovaEsito(
          "Ci ho riprovato e non è andata: il servizio non ha risposto. Puoi riprovare ancora quando vuoi.",
        );
      }
    } catch {
      setRiprovaEsito(
        "Ci ho riprovato e non è andata: rete non raggiungibile. Puoi riprovare ancora quando vuoi.",
      );
    } finally {
      setTenutaRiprova(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-5 pb-24 sm:px-8">
      {/* ── Il modulo ── */}
      <section
        data-testid="genera-form"
        className="rounded-2xl border border-white/10 bg-su-scuro/[0.03] p-6 sm:p-8"
      >
        <label className="block">
          <span className="text-[16px] font-semibold text-primary-foreground">
            Descrivi l&apos;immagine che vuoi
          </span>
          <textarea
            value={prompt}
            rows={3}
            maxLength={2000}
            data-testid="genera-prompt"
            placeholder="Per esempio: un faro sulla scogliera al tramonto, mare mosso, luce dorata"
            onChange={(event) => setPrompt(event.target.value)}
            className="mt-2 w-full resize-y rounded-xl border border-white/15 bg-[#0f1115] px-4 py-3 text-[16px] leading-7 text-primary-foreground placeholder:text-su-scuro-servizio"
          />
        </label>

        <div className="mt-3 flex flex-wrap gap-2">
          <span className="self-center text-[14px] text-su-scuro-servizio">Esempi:</span>
          {ESEMPI.map((esempio) => (
            <button
              key={esempio}
              type="button"
              onClick={() => setPrompt(esempio)}
              className="rounded-full border border-white/15 px-3 py-1.5 text-[14px] text-su-scuro-servizio transition hover:bg-su-scuro/10"
            >
              {esempio.split(",")[0]}
            </button>
          ))}
        </div>

        {advice.length > 0 && (
          <ul data-testid="genera-advice" className="mt-4 space-y-2">
            {advice.map((line) => (
              <li
                key={line}
                className="rounded-lg border border-amber-800/60 bg-amber-950/40 px-4 py-2.5 text-nota leading-6 text-amber-200"
              >
                {line}
              </li>
            ))}
          </ul>
        )}

        {/* L'anteprima di #107: si chiede prima di spendere la generazione. */}
        <div className="mt-3">
          <button
            type="button"
            onClick={() => void interpreta()}
            disabled={prompt.trim().length < 2 || interpretando}
            data-testid="genera-interpreta"
            className="rounded-full border border-white/15 px-3 py-1.5 text-[14px] text-su-scuro-servizio transition hover:bg-su-scuro/10 disabled:opacity-50"
          >
            {interpretando ? "Sto interpretando…" : "Come lo legge l'AI (in inglese)"}
          </button>
          {interpretazione ? (
            <div
              data-testid="genera-interpretazione"
              className="mt-2 rounded-lg border border-white/15 bg-[#0f1115] px-4 py-3"
            >
              <p className="text-[14px] font-semibold text-su-scuro-servizio">
                {interpretazione.usatoOriginale
                  ? "Il passaggio linguistico non ha risposto: l'AI riceverà il tuo testo così com'è."
                  : "L'AI riceverà questa versione inglese (nomi, numeri e colori non cambiati):"}
              </p>
              <p className="mt-1 text-[15px] leading-6 text-primary-foreground">
                {interpretazione.preparato}
              </p>
              {!interpretazione.usatoOriginale && (
                <button
                  type="button"
                  onClick={() => {
                    setPrompt(interpretazione.preparato);
                    setInterpretazione(null);
                  }}
                  className="mt-2 rounded-full border border-white/15 px-3 py-1.5 text-[14px] text-su-scuro-servizio transition hover:bg-su-scuro/10"
                >
                  Usa questa versione
                </button>
              )}
              <button
                type="button"
                onClick={() => setInterpretazione(null)}
                className="ml-2 mt-2 rounded-full border border-white/15 px-3 py-1.5 text-[14px] text-su-scuro-servizio transition hover:bg-su-scuro/10"
              >
                Chiudi
              </button>
            </div>
          ) : null}
        </div>

        {/* ── Stile e proporzioni ── */}
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <p className="text-[15px] font-semibold text-primary-foreground">Stile</p>
            <p className="mt-0.5 text-min leading-5 text-su-scuro-servizio">
              È un suggerimento aggiunto alla descrizione, non un filtro
              applicato dopo.
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {IMAGE_STYLES.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  aria-pressed={style === entry.id}
                  data-testid={`genera-style-${entry.id}`}
                  onClick={() => setStyle(entry.id)}
                  className={cn(
                    "rounded-full border px-4 py-2 text-nota font-medium transition",
                    style === entry.id
                      ? "border-violet-400 bg-violet-600 text-primary-foreground"
                      : "border-white/15 text-su-scuro-servizio hover:bg-su-scuro/10",
                  )}
                >
                  {entry.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[15px] font-semibold text-primary-foreground">Proporzioni</p>
            <p className="mt-0.5 text-min leading-5 text-su-scuro-servizio">
              {size.width}×{size.height} pixel — la misura arriva al modello,
              non è un ritaglio successivo.
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {IMAGE_RATIOS.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  aria-pressed={ratio === entry.id}
                  data-testid={`genera-ratio-${entry.id}`}
                  onClick={() => setRatio(entry.id)}
                  className={cn(
                    "rounded-full border px-4 py-2 text-nota font-medium transition",
                    ratio === entry.id
                      ? "border-violet-400 bg-violet-600 text-primary-foreground"
                      : "border-white/15 text-su-scuro-servizio hover:bg-su-scuro/10",
                  )}
                >
                  {entry.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── Azione ── */}
        <div className="mt-7 flex flex-wrap items-center gap-4">
          {!isLoggedIn ? (
            <Link
              href="/sign-up"
              data-testid="genera-signup"
              className="inline-flex h-13 items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-6 py-3.5 text-[16px] font-semibold text-primary-foreground transition hover:brightness-110"
            >
              <Sparkles className="size-5" aria-hidden="true" />
              Crea un account gratuito per generare
            </Link>
          ) : (
            <button
              type="button"
              disabled={!ready}
              onClick={() => void generate()}
              data-testid="genera-send"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-6 py-3.5 text-[16px] font-semibold text-primary-foreground transition hover:brightness-110 disabled:opacity-40"
            >
              {busy ? (
                <Loader2 className="size-5 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="size-5" aria-hidden="true" />
              )}
              {busy ? "Sto generando…" : "Genera l'immagine"}
            </button>
          )}
          {/* ⚠️ QUI C'ERA «Di solito servono 10–30 secondi.» Era un numero
              scritto a mano, e il 22 agosto era falso dieci volte su dieci: le
              generazioni morivano a 62,8 · 63,1 · 63,3 · 64,2 · 69,5 secondi.
              Adesso la frase la scrive `lib/frasi-generazione.ts` e il numero
              che contiene — per quanto restiamo in ascolto — lo manda il
              servitore, che lo deriva dalle proprie scadenze. */}
          {busy && fase && (
            <span
              data-testid="genera-attesa"
              // ⚠️ LA FASE E' SCRITTA NEL DOM APPOSTA (23/8, alla fusione).
              // Senza, l'unico modo di sapere in quale delle due fasi siamo e'
              // LEGGERE LA FRASE — e una prova che aspetta un elemento che
              // esiste gia' nella fase 1 legge la frase sbagliata appena la
              // macchina e' carica. E' successo davvero: `test-genera-immagini`
              // dava 72/72 a macchina scarica e 70/72 dentro `npm run staging`,
              // con tredici suite in parallelo. Lo stato non e' cambiato: e'
              // diventato osservabile.
              data-fase={fase}
              className="max-w-md text-[14px] leading-6 text-su-scuro-testo"
            >
              {fraseDiAttesa(
                fase,
                ascoltoMs ? Math.round(ascoltoMs / 1000) : undefined,
              )}
            </span>
          )}
        </div>

        {error && (
          <p
            data-testid="genera-error"
            className="mt-4 rounded-lg border border-rose-800 bg-rose-950/50 px-4 py-3 text-[15px] leading-6 text-rose-200"
          >
            {error}
          </p>
        )}

        {tenutaAvviso && (
          <div
            data-testid="genera-tenuta-errore"
            className="mt-4 rounded-lg border border-amber-700 bg-amber-950/40 px-4 py-3 text-[15px] leading-6 text-amber-200"
          >
            {tenutaAvviso.stato === "spazio"
              ? "L'immagine e' tua e resta qui sotto da scaricare, ma lo spazio del piano e' pieno: per ritrovarla domani libera spazio o passa a Ultra."
              : "L'immagine e' tua e resta qui sotto da scaricare, ma stavolta non sono riuscito a conservarla fra le tue immagini."}
            <button
              type="button"
              data-testid="genera-tenuta-riprova"
              onClick={riprovaTenuta}
              disabled={tenutaRiprova}
              className="ml-3 rounded-lg border border-amber-500 px-3 py-1 text-[14px] font-semibold text-amber-100 disabled:opacity-50"
            >
              {tenutaRiprova ? "Riprovo…" : "Riprova a conservarla"}
            </button>
            {riprovaEsito && (
              <p data-testid="genera-tenuta-riprova-esito" className="mt-2 text-[14px] text-amber-300">
                {riprovaEsito}
              </p>
            )}
          </div>
        )}
      </section>

      {/* ── I risultati ── */}
      {images.length > 0 && (
        <section className="mt-10" data-testid="genera-results">
          <h2 className="text-[22px] font-bold text-primary-foreground">
            Immagini generate in questa sessione
          </h2>
          <p className="mt-1 text-nota leading-6 text-su-scuro-servizio">
            Non sono salvate da nessuna parte: scarica quelle che vuoi tenere
            prima di chiudere la pagina.
          </p>
          <div className="mt-5 grid gap-6 sm:grid-cols-2">
            {images.map((image) => (
              <figure
                key={image.id}
                data-testid="genera-result-item"
                className="overflow-hidden rounded-2xl border border-white/10 bg-su-scuro/[0.03]"
              >
                {/* `unoptimized`: l'immagine è un data URL già pronto, non un
                    file su disco — passarla all'ottimizzatore di Next non
                    avrebbe nulla da ottimizzare.
                    ⚠️ Le misure sono quelle vere dell'immagine e non quelle del
                    preset: sono il posto che la pagina tiene occupato mentre
                    l'immagine arriva, e dichiararlo della forma sbagliata fa
                    saltare il testo sotto al primo fotogramma. */}
                <Ingrandibile
                  testid="genera-ingrandisci"
                  etichetta={`Ingrandisci l'immagine: ${image.prompt}`}
                  onApri={() =>
                    void apriVisore(image.url, image.width, image.height)
                  }
                >
                  <Image
                    src={image.url}
                    alt={image.prompt}
                    width={image.width}
                    height={image.height}
                    unoptimized
                    className="h-auto w-full bg-palcoscenico object-contain"
                  />
                </Ingrandibile>
                <figcaption className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <span className="max-w-[60%] truncate text-[14px] text-su-scuro-servizio">
                    {image.prompt}
                  </span>
                  <span className="flex flex-wrap items-center gap-2">
                    <a
                      href={image.url}
                      download={`immaginia-${image.ratio}.png`}
                      className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-nota font-medium text-su-scuro-servizio transition hover:bg-su-scuro/10"
                    >
                      <Download className="size-4" aria-hidden="true" />
                      Scarica
                    </a>
                    <button
                      type="button"
                      disabled={apertura === image.id}
                      data-testid="genera-apri-editor"
                      onClick={() => void apriNellEditor(image)}
                      className="inline-flex items-center gap-2 rounded-lg bg-su-scuro/10 px-4 py-2 text-nota font-medium text-primary-foreground transition hover:bg-su-scuro/20 disabled:opacity-50"
                    >
                      {apertura === image.id ? (
                        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <PencilRuler className="size-4" aria-hidden="true" />
                      )}
                      {apertura === image.id ? "Apro…" : "Apri nell'editor"}
                    </button>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* ── Cronologia delle idee ──
          Si conservano le RICETTE, non le immagini: un data URL da un megabyte
          riempirebbe lo spazio del browser in due generazioni. Ed è quasi
          sempre la ricetta che serve: si riprova la stessa idea cambiando una
          parola, o si rigenera perché il primo risultato era sfortunato. */}
      {storico.length > 0 && (
        <section className="mt-10" data-testid="genera-storico">
          <h2 className="flex items-center gap-2 text-[20px] font-bold text-primary-foreground">
            <History className="size-5 text-violet-300" aria-hidden="true" />
            Le tue ultime richieste
          </h2>
          <p className="mt-1 text-nota leading-6 text-su-scuro-servizio">
            Restano su questo computer, non sui nostri server. Le immagini no:
            solo il testo con cui le hai chieste.
          </p>
          <ul className="mt-4 flex flex-col gap-2">
            {storico.map((voce) => (
              <li
                key={`${voce.at}-${voce.prompt}`}
                data-testid="genera-storico-voce"
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-su-scuro/[0.03] px-4 py-3"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] text-su-scuro-testo">
                    {voce.prompt}
                  </span>
                  <span className="text-[13px] text-su-scuro-servizio">
                    {IMAGE_STYLES.find((s) => s.id === voce.style)?.label ??
                      voce.style}{" "}
                    · {ratioSize(voce.ratio).label} · {timeAgo(voce.at, Date.now())}
                  </span>
                </span>
                <button
                  type="button"
                  data-testid="genera-rigenera"
                  onClick={() => {
                    setPrompt(voce.prompt);
                    setStyle(voce.style);
                    setRatio(voce.ratio);
                    if (isLoggedIn) void generate();
                  }}
                  className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-nota font-medium text-su-scuro-servizio transition hover:bg-su-scuro/10"
                >
                  <RotateCcw className="size-4" aria-hidden="true" />
                  Rigenera
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ── Le tue immagini conservate ──
          Compare SOLO se ce n'e' almeno una. Chi non ha il Pro riceve un
          elenco vuoto e non vede nessuna sezione: niente cartello «questa
          roba e' per chi paga» davanti a chi sta lavorando gratis. La
          promessa la fa /prezzi; questa pagina la mantiene e basta. */}
      {tenute.length > 0 && (
        <section className="mt-12" data-testid="genera-tenute">
          <h2 className="flex items-center gap-2 text-[20px] font-bold text-primary-foreground">
            <ImageIcon className="size-5 text-violet-300" aria-hidden="true" />
            Le tue immagini
          </h2>
          <p className="mt-2 text-base leading-7 text-su-scuro-testo">
            Conservate per te: le ritrovi qui anche domani. Teniamo le ultime{" "}
            {TETTO_IMMAGINI_PRO} — quando ne generi una nuova, esce la più vecchia.
          </p>
          {/* `items-start`: senza, la griglia allunga ogni riquadro fino
              all'altezza del piu' alto della riga, e con miniature di rapporti
              diversi si vedrebbe un bordo vuoto sotto le piu' basse. */}
          <ul className="mt-5 grid grid-cols-2 items-start gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {tenute.map((img) => (
              <li
                key={img.chiave}
                className="overflow-hidden rounded-xl border border-white/10 bg-su-scuro/[0.03]"
              >
                {/* `ThumbImg` e non un `<img>` qui: sono file nostri serviti
                    da /api/files, di misure arbitrarie, quindi `next/image`
                    non va — ma la disattivazione della regola sta in UN posto
                    solo, che e' il motivo per cui quel componente esiste.

                    ⚠️ NIENTE `aspect-square` e niente `object-cover`: insieme
                    costringono la miniatura in un quadrato e le dicono di
                    riempirlo, cioe' di TAGLIARE ai lati. Il contenitore prende
                    il rapporto vero misurato sul file, e l'immagine ci sta
                    dentro intera. Se le misure mancano — righe piu' vecchie —
                    non se ne inventa una: decide l'immagine. */}
                {/* Anche queste si ingrandiscono: sono «i risultati» della
                    pagina esattamente come quelle appena generate, e una
                    miniatura da 160 px conservata per domani è proprio il caso
                    in cui serve guardarla davvero. */}
                <Ingrandibile
                  testid="genera-tenuta-ingrandisci"
                  etichetta={`Ingrandisci l'immagine: ${img.prompt || "senza descrizione"}`}
                  onApri={() => void apriVisore(img.url, img.width, img.height)}
                >
                  <ThumbImg
                    src={img.url}
                    alt={img.prompt || "Immagine generata"}
                    className="h-auto w-full bg-palcoscenico/30 object-contain"
                    style={
                      img.width > 0 && img.height > 0
                        ? { aspectRatio: `${img.width} / ${img.height}` }
                        : undefined
                    }
                  />
                </Ingrandibile>
                <p
                  className="px-3 py-2 text-min leading-5 text-su-scuro-servizio"
                  title={img.prompt}
                >
                  {img.prompt.slice(0, 60) || "senza descrizione"}
                </p>
                <div className="flex justify-end px-2 pb-2">
                  <button
                    type="button"
                    data-testid="genera-tenuta-rimuovi"
                    aria-label="Rimuovi dalla mia raccolta"
                    disabled={rimozioneInCorso === img.chiave}
                    onClick={() => void rimuoviTenuta(img)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-min text-su-scuro-servizio transition-colors hover:bg-white/10 hover:text-su-scuro-testo disabled:opacity-50"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    Rimuovi
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ── I limiti, dichiarati ── */}
      <section className="mt-12" data-testid="genera-limits">
        <h2 className="flex items-center gap-2 text-[20px] font-bold text-primary-foreground">
          <ImageIcon className="size-5 text-violet-300" aria-hidden="true" />
          Che cosa aspettarsi, onestamente
        </h2>
        <ul className="mt-4 flex flex-col gap-3">
          {IMAGE_LIMITS.map((limit) => (
            <li
              key={limit}
              className="rounded-xl border border-white/10 bg-su-scuro/[0.03] px-5 py-4 text-base leading-7 text-su-scuro-testo"
            >
              {limit}
            </li>
          ))}
        </ul>
        <p className="mt-6 text-base leading-7 text-su-scuro-testo">
          Vuoi ritoccare, ritagliare o comporre quello che hai generato?{" "}
          <Link href="/editor" className="font-semibold text-violet-300 underline">
            Apri l&apos;editor
          </Link>{" "}
          — è lo stesso strumento, con tutto il resto intorno.
        </p>
      </section>

      {/* Il visore sta FUORI dalle due griglie, e ce n'è uno solo: si apre su
          qualunque immagine della pagina. Montarne uno per riquadro
          significherebbe tenere in piedi decine di finestre chiuse.
          Il montaggio condizionale non è un dettaglio: `AnteprimaGrande` vive
          in un portale su `document.body`, che durante il render sul server
          non esiste. */}
      {ingrandita && (
        <AnteprimaGrande
          src={ingrandita.url}
          larghezza={ingrandita.larghezza}
          altezza={ingrandita.altezza}
          onChiudi={() => setIngrandita(null)}
        />
      )}
    </div>
  );
};
