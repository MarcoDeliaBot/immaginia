"use client";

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

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Download,
  History,
  ImageIcon,
  Loader2,
  PencilRuler,
  RotateCcw,
  Save,
  Sparkles,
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
import { buildImageProject } from "@/lib/image-to-project";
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
import {
  creaGestoreRiprove,
  creaScattoRiprove,
  type GestoreRiprove,
  type ScattoRiprove,
} from "@/lib/riprova-tenuta-client";
import {
  applicaFaseARicevuta,
  creaGeneratoreId,
  mostraAvvisoTenuta,
  mostraRiprovaTenuta,
  tenutaDaConservazione,
  type StatoTenuta,
} from "@/lib/tenuta-immagini-client";
import { cn } from "@/lib/utils";

/**
 * Che fine ha fatto la copia conservata di UNA immagine (voce 131, 13/8).
 *
 * ⚠️ **Solo tre di questi stati si vedono**, e non è una svista: «conservata» e
 * «non prevista» non mostrano niente. La prima perché è andato tutto bene, la
 * seconda perché il piano gratuito non ha mai comprato la conservazione —
 * mettere un cartello lì racconterebbe un guasto dove c'è solo un piano diverso,
 * e manderebbe a riprovare una persona che non ha niente da riprovare.
 */
// ⚠️ `StatoTenuta` vive ora in `@/lib/tenuta-immagini-client`, condiviso con
// la barra dell'editor: stessa decisione su avviso e pulsante, in un posto solo.

interface Generated {
  id: string;
  url: string;
  prompt: string;
  ratio: string;
  // ⚠️ Le misure VERE dell'immagine, non quelle del preset: `ratio` resta la
  // ricetta — ciò che si è chiesto, e che «rigenera» rimanda — ma le misure le
  // manda il server dopo averle lette sul file.
  width: number;
  height: number;
  /** Voce 131: se il salvataggio non è riuscito, qui c'è di che riprovare. */
  tenuta: StatoTenuta;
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
      className="pointer-events-none absolute right-2 top-2 rounded-full bg-black/55 p-2 text-white shadow-sm backdrop-blur-sm"
    >
      <ZoomIn className="size-4" />
    </span>
  </button>
);

export const GeneraClient = ({ isLoggedIn }: { isLoggedIn: boolean }) => {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");
  const [storico, setStorico] = useState<GenerationEntry[]>([]);
  const [apertura, setApertura] = useState<string | null>(null);
  const [style, setStyle] = useState<string>("nessuno");
  const [ratio, setRatio] = useState<string>("quadrato");
  const [busy, setBusy] = useState(false);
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
  const [images, setImages] = useState<Generated[]>([]);
  // ⚠️ Correzione C2: gli id delle card nascono da un generatore STABILE, creato
  // una volta sola, non da «lista.length + prompt» (che collide dopo una
  // rimozione o con prompt uguali, e fa riusare a React la card sbagliata).
  // Init pigra: `useRef(creaGeneratoreId())` rieseguirebbe il generatore a ogni
  // render, scartandolo — qui nasce una volta sola.
  const generaId = useRef<() => string>();
  if (!generaId.current) generaId.current = creaGeneratoreId();
  // Le immagini conservate sul server per chi ha il Pro: cosa DIVERSA da
  // `images`, che vive nella pagina e muore con lei. Queste esistono ancora
  // domani, ed e' tutto il punto.
  const [tenute, setTenute] = useState<Tenuta[]>([]);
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
      const response = await fetch("/api/ai/prompt-italiano", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: testo }),
      });
      if (!response.ok) throw new Error(String(response.status));
      const body: { preparato?: string; usatoOriginale?: boolean } =
        await response.json();
      setInterpretazione({
        preparato: String(body.preparato ?? testo),
        usatoOriginale: body.usatoOriginale !== false,
      });
    } catch {
      // Il ripiego del client è lo stesso del server: il testo dell'utente,
      // così com'è. Un'anteprima che non arriva non deve fermare la generazione.
      setInterpretazione({ preparato: testo, usatoOriginale: true });
    } finally {
      setInterpretando(false);
    }
  };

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
    setApertura(image.id);
    setError(null);
    try {
      // ⚠️ Le misure vere dell'immagine, non quelle del preset: con il preset
      // l'editor aprirebbe una pagina della forma sbagliata intorno
      // all'immagine, e Fabric la stirerebbe per farcela stare — senza errori e
      // senza avvisi.
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          buildImageProject({
            dataUrl: image.url,
            width: image.width,
            height: image.height,
            prompt: image.prompt,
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

  // ── RIPROVA IL SALVATAGGIO, E BASTA (voce 131, 13/8) ──────────────────────
  //
  // ⚠️ Non rigenera niente: rimanda al server **la stessa immagine** che il
  // server ci ha appena consegnato, insieme alla **ricevuta firmata** che il
  // server aveva emesso per lei. La chiave del file sta dentro la ricevuta e da
  // qui non si vede: due riprove non producono due immagini, non consumano una
  // seconda operazione e non aggiungono una seconda riga.
  //
  // ⚠️ IL MECCANISMO STA IN `lib/riprova-tenuta-client.ts`, NON QUI (15/8).
  // Era scritto due volte — la stessa riprova vive anche nella barra
  // dell'editor — e il commento che stava proprio qui avvertiva già che due
  // copie divergono al primo difetto corretto in una sola. L'annullamento era
  // quel difetto: il contatore dei tentativi scartava sì la risposta tardiva,
  // ma la richiesta precedente **restava in volo** — un data URL da megabyte
  // che continua a salire — e su una pagina lasciata non la fermava nessuno.
  // Adesso la sostituzione e l'uscita chiudono la connessione, il tentativo
  // superato non può più riscrivere lo schermo, e un annullamento nostro non si
  // traveste da guasto sotto gli occhi di chi guarda.
  //
  // ⚠️ E IL DOPPIO CLIC SI FERMA ANCORA QUI, NON CON `disabled` (13/8, tenuto
  // il 15/8). Il pulsante diventa `disabled` al render **successivo**: due
  // pressioni dentro lo stesso fotogramma leggono lo stesso `image`, vedono
  // tutte e due «da riprovare» e partirebbero tutte e due. L'annullamento non
  // basta a fermarle — chiude una richiesta che è già partita, e il server ne
  // ha comunque viste due. La guardia sincrona vive adesso in
  // `creaScattoRiprove`, insieme al resto, invece che riscritta qui.
  const caricaTenuteRef = useRef(caricaTenute);
  useEffect(() => {
    caricaTenuteRef.current = caricaTenute;
  }, [caricaTenute]);

  // ⚠️ IL GESTORE NASCE E MUORE COL MONTAGGIO, non al primo render. In
  // sviluppo React monta, smonta e rimonta apposta (`reactStrictMode`, acceso
  // per impostazione predefinita): un gestore creato una volta sola sarebbe
  // quello **già smontato** dal primo ciclo, e la riprova smetterebbe di
  // partire senza che nessun errore lo dica. Crearlo qui lo lega al ciclo di
  // vita vero, che è anche l'unico posto da cui si può chiudere davvero.
  const gestore = useRef<GestoreRiprove | null>(null);
  /** Il cancello del doppio clic: nasce da QUEL gestore, e muore con lui. */
  const scatto = useRef<ScattoRiprove | null>(null);
  useEffect(() => {
    const attuale = creaGestoreRiprove({
      invia: (richiesta, signal) =>
        fetch("/api/ai/immagini/riprova", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(richiesta),
          // ⚠️ È QUESTA RIGA. Senza, `abort()` chiuderebbe soltanto una
          // promessa nostra e la richiesta continuerebbe a viaggiare lo stesso.
          signal,
        }).then(async (response) => ({
          ok: response.ok,
          stato: response.status,
          corpo: (await response.json().catch(() => ({}))) as { ok?: boolean },
        })),
      // ⚠️ Correzione C: si applica alla SOLA immagine la cui tenuta mostra
      // ancora QUELLA ricevuta — non a un `image.id` derivato da lista+prompt,
      // che collide dopo una rimozione o con due prompt uguali. Una ricevuta
      // obsoleta (nessuna immagine la mostra più) non aggiorna niente.
      aggiorna: (ricevuta, fase) =>
        setImages((current) => applicaFaseARicevuta(current, ricevuta, fase)),
      // L'elenco si rilegge dal SERVER: è lui a sapere che cosa ha davvero, e
      // la striscia qui sotto deve dire quello, non quello che il browser crede
      // di aver mandato.
      suRecupero: () => void caricaTenuteRef.current(),
    });
    gestore.current = attuale;
    scatto.current = creaScattoRiprove(attuale);
    // ⚠️ L'USCITA DI SCENA. Senza, la richiesta sopravvive alla pagina che
    // l'ha chiesta e la sua risposta cerca uno stato che non c'è più.
    return () => {
      gestore.current?.smonta();
      gestore.current = null;
      scatto.current = null;
    };
  }, []);

  const riprovaSalvataggio = useCallback((image: Generated) => {
    if (image.tenuta.fase !== "da-riprovare") return;
    // ⚠️ `premi` e non `riprova`: il cancello si chiude adesso, nell'istante
    // del clic, e la seconda pressione dello stesso fotogramma non manda niente.
    scatto.current?.premi(image.tenuta.ricevuta, {
      ricevuta: image.tenuta.ricevuta,
      data: image.url,
      prompt: image.prompt,
    });
  }, []);

  const generate = async () => {
    setBusy(true);
    setError(null);
    // Le misure chieste si fissano adesso, non dopo la risposta: in mezzo
    // passano decine di secondi e la persona può aver premuto un'altra
    // proporzione. Confrontare con quella nuova direbbe «sbagliata» a
    // un'immagine giusta per ciò che era stato chiesto.
    const chiesta = ratioSize(ratio);
    try {
      const response = await fetch("/api/ai/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: buildImagePrompt(prompt, style), ratio }),
      });
      if (response.status === 401) {
        setError("Per generare serve un account: è gratuito e ci vuole un minuto.");
        return;
      }
      if (response.status === 429) {
        setError(
          `Hai raggiunto il limite di ${RITMO_GENERAZIONE.quante} immagini ogni ${RITMO_GENERAZIONE.ogniMinuti} minuti: la finestra si libera da sola, riprova tra poco.`,
        );
        return;
      }
      const body = (await response.json().catch(() => ({}))) as {
        data?: string;
        error?: string;
        messaggio?: string;
        width?: number;
        height?: number;
        tenuta?: string;
        conservazione?: {
          stato?: string;
          motivo?: string;
          ricevuta?: string;
        };
      };
      if (!body.data) {
        // Il messaggio del servizio, se c'è, vale più di un nostro generico:
        // «quota esaurita» e «modello occupato» richiedono risposte diverse.
        // ⚠️ `messaggio` viene prima di `error`: quando il rifiuto è nostro il
        // server manda una frase scritta per chi la legge, mentre `error` è la
        // parola in codice per i registri. Mostrare quella vorrebbe dire
        // scrivere «proporzione-sbagliata» in faccia a una persona.
        setError(
          body.messaggio
            ? `Non riuscita: ${body.messaggio}`
            : body.error
              ? `Non riuscita: ${body.error}`
              : "Non riuscita: il servizio gratuito è occupato. Riprova fra qualche secondo.",
        );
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
      // ⚠️ LA RIPROVA SI OFFRE **SOLO** SE IL SERVER MANDA LA RICEVUTA (131).
      // La sua presenza è l'offerta: senza ricevuta non c'è niente da ripetere,
      // e dedurla da uno stato vorrebbe dire poterla dedurre male — per esempio
      // mostrando un cartello di guasto a chi usa il piano gratuito, che la
      // conservazione non l'ha mai comprata. E manca anche quando il server non
      // ha potuto firmarla: allora si dice che non è stata messa via, e non si
      // offre una riprova che nessuno saprebbe verificare.
      // ⚠️ Correzione B: un fallimento SENZA ricevuta non è muto. La ricevuta
      // resta l'offerta della riprova, ma se manca e la conservazione è
      // «fallita» si dice comunque «generata ma non salvata» — senza pulsante.
      const id = generaId.current!();
      setImages((current) => [
        {
          id,
          url: body.data as string,
          prompt,
          ratio,
          width: misura.width,
          height: misura.height,
          tenuta: tenutaDaConservazione(body.conservazione),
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
      setError("Non riuscita: rete non raggiungibile.");
    } finally {
      setBusy(false);
    }
  };

  // VOCE 131 — la riprova non genera niente e non consuma niente: rimanda
  // al server gli stessi byte che ha gia' ricevuto, e la chiave li deriva.
  const riprovaTenuta = async () => {
    if (!tenutaAvviso || tenutaRiprova) return;
    setTenutaRiprova(true);
    try {
      const r = await fetch("/api/generate-image/conserva", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          immagine: tenutaAvviso.immagine,
          prompt: tenutaAvviso.prompt,
          width: tenutaAvviso.width,
          height: tenutaAvviso.height,
        }),
      });
      const body = (await r.json()) as { stato?: string };
      if (r.ok && body.stato === "conservata") {
        setTenutaAvviso(null);
        void caricaTenute();
      } else if (body.stato === "spazio") {
        setTenutaAvviso({ ...tenutaAvviso, stato: "spazio" });
      }
    } catch {
      // resta l'avviso: si puo' riprovare ancora, ogni tentativo e' gratis
    } finally {
      setTenutaRiprova(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-5 pb-24 sm:px-8">
      {/* ── Il modulo ── */}
      <section
        data-testid="genera-form"
        className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 sm:p-8"
      >
        <label className="block">
          <span className="text-[16px] font-semibold text-white">
            Descrivi l&apos;immagine che vuoi
          </span>
          <textarea
            value={prompt}
            rows={3}
            maxLength={2000}
            data-testid="genera-prompt"
            placeholder="Per esempio: un faro sulla scogliera al tramonto, mare mosso, luce dorata"
            onChange={(event) => setPrompt(event.target.value)}
            className="mt-2 w-full resize-y rounded-xl border border-white/15 bg-[#0f1115] px-4 py-3 text-[16px] leading-7 text-white placeholder:text-slate-500"
          />
        </label>

        <div className="mt-3 flex flex-wrap gap-2">
          <span className="self-center text-[14px] text-slate-400">Esempi:</span>
          {ESEMPI.map((esempio) => (
            <button
              key={esempio}
              type="button"
              onClick={() => setPrompt(esempio)}
              className="rounded-full border border-white/15 px-3 py-1.5 text-[14px] text-slate-300 transition hover:bg-white/10"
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
                className="rounded-lg border border-amber-800/60 bg-amber-950/40 px-4 py-2.5 text-[14.5px] leading-6 text-amber-200"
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
            className="rounded-full border border-white/15 px-3 py-1.5 text-[14px] text-slate-300 transition hover:bg-white/10 disabled:opacity-50"
          >
            {interpretando ? "Sto interpretando…" : "Come lo legge l'AI (in inglese)"}
          </button>
          {interpretazione ? (
            <div
              data-testid="genera-interpretazione"
              className="mt-2 rounded-lg border border-white/15 bg-[#0f1115] px-4 py-3"
            >
              <p className="text-[14px] font-semibold text-slate-300">
                {interpretazione.usatoOriginale
                  ? "Il passaggio linguistico non ha risposto: l'AI riceverà il tuo testo così com'è."
                  : "L'AI riceverà questa versione inglese (nomi, numeri e colori non cambiati):"}
              </p>
              <p className="mt-1 text-[15px] leading-6 text-white">
                {interpretazione.preparato}
              </p>
              {!interpretazione.usatoOriginale && (
                <button
                  type="button"
                  onClick={() => {
                    setPrompt(interpretazione.preparato);
                    setInterpretazione(null);
                  }}
                  className="mt-2 rounded-full border border-white/15 px-3 py-1.5 text-[14px] text-slate-300 transition hover:bg-white/10"
                >
                  Usa questa versione
                </button>
              )}
              <button
                type="button"
                onClick={() => setInterpretazione(null)}
                className="ml-2 mt-2 rounded-full border border-white/15 px-3 py-1.5 text-[14px] text-slate-300 transition hover:bg-white/10"
              >
                Chiudi
              </button>
            </div>
          ) : null}
        </div>

        {/* ── Stile e proporzioni ── */}
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <p className="text-[15px] font-semibold text-white">Stile</p>
            <p className="mt-0.5 text-[13.5px] leading-5 text-slate-400">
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
                    "rounded-full border px-4 py-2 text-[14.5px] font-medium transition",
                    style === entry.id
                      ? "border-violet-400 bg-violet-600 text-white"
                      : "border-white/15 text-slate-300 hover:bg-white/10",
                  )}
                >
                  {entry.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[15px] font-semibold text-white">Proporzioni</p>
            <p className="mt-0.5 text-[13.5px] leading-5 text-slate-400">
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
                    "rounded-full border px-4 py-2 text-[14.5px] font-medium transition",
                    ratio === entry.id
                      ? "border-violet-400 bg-violet-600 text-white"
                      : "border-white/15 text-slate-300 hover:bg-white/10",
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
              className="inline-flex h-13 items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-6 py-3.5 text-[16px] font-semibold text-white transition hover:brightness-110"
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
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-6 py-3.5 text-[16px] font-semibold text-white transition hover:brightness-110 disabled:opacity-40"
            >
              {busy ? (
                <Loader2 className="size-5 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="size-5" aria-hidden="true" />
              )}
              {busy ? "Sto generando…" : "Genera l'immagine"}
            </button>
          )}
          {busy && (
            <span className="text-[14.5px] text-slate-400">
              Di solito servono 10–30 secondi.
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
          </div>
        )}
      </section>

      {/* ── I risultati ── */}
      {images.length > 0 && (
        <section className="mt-10" data-testid="genera-results">
          <h2 className="text-[22px] font-bold text-white">
            Immagini generate in questa sessione
          </h2>
          <p className="mt-1 text-[14.5px] leading-6 text-slate-400">
            Non sono salvate da nessuna parte: scarica quelle che vuoi tenere
            prima di chiudere la pagina.
          </p>
          <div className="mt-5 grid gap-6 sm:grid-cols-2">
            {images.map((image) => (
              <figure
                key={image.id}
                data-testid="genera-result-item"
                className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]"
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
                    className="h-auto w-full bg-black object-contain"
                  />
                </Ingrandibile>
                <figcaption className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <span className="max-w-[60%] truncate text-[14px] text-slate-400">
                    {image.prompt}
                  </span>
                  <span className="flex flex-wrap items-center gap-2">
                    <a
                      href={image.url}
                      download={`immaginia-${image.ratio}.png`}
                      className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-[14.5px] font-medium text-slate-200 transition hover:bg-white/10"
                    >
                      <Download className="size-4" aria-hidden="true" />
                      Scarica
                    </a>
                    <button
                      type="button"
                      disabled={apertura === image.id}
                      data-testid="genera-apri-editor"
                      onClick={() => void apriNellEditor(image)}
                      className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-4 py-2 text-[14.5px] font-medium text-white transition hover:bg-white/20 disabled:opacity-50"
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

                {/* ── IL SALVATAGGIO NON È RIUSCITO (voce 131, 13/8) ────────
                    ⚠️ AMBRA E NON ROSSO, e non è una scelta di gusto: la
                    generazione **è riuscita** e l'immagine è lì sopra, intera
                    e scaricabile. Un riquadro rosso direbbe «è andata male» di
                    una cosa andata bene, e la prima reazione sarebbe
                    rigenerare — cioè pagare una seconda operazione per un
                    problema nostro.
                    ⚠️ E sta DENTRO la figura, sotto la sua immagine: con più
                    risultati in pagina un avviso in cima non direbbe di quale. */}
                {mostraAvvisoTenuta(image.tenuta) ? (
                  // ⚠️ `role="alert"`: l'immagine è generata ma NON salvata, e
                  // va annunciato anche a chi non guarda lo schermo — con o
                  // senza riprova (Correzione B). Il pulsante compare solo quando
                  // c'è una ricevuta e l'esito è ancora ripetibile (Correzione D):
                  // senza, una riprova fallirebbe comunque e non si offre.
                  <div
                    data-testid="genera-tenuta-avviso"
                    role="alert"
                    aria-live="assertive"
                    className="border-t border-amber-800/60 bg-amber-950/40 px-4 py-3.5"
                  >
                    <p className="text-[15px] font-semibold leading-6 text-amber-100">
                      Generata, ma non è finita fra le tue immagini.
                    </p>
                    {mostraRiprovaTenuta(image.tenuta) ? (
                      <>
                        <p className="mt-1 text-[14.5px] leading-6 text-amber-200/90">
                          Non l&apos;hai persa: è qui sopra e la puoi scaricare
                          adesso. Se ricarichi la pagina, però, sparisce. La
                          riprova rimette via{" "}
                          <strong className="font-semibold">questa</strong>{" "}
                          immagine: non ne genera un&apos;altra e non consuma una
                          seconda operazione.
                        </p>
                        <button
                          type="button"
                          data-testid="genera-tenuta-riprova"
                          disabled={image.tenuta.fase === "in-corso"}
                          aria-busy={image.tenuta.fase === "in-corso"}
                          onClick={() => void riprovaSalvataggio(image)}
                          className="mt-3 inline-flex items-center gap-2 rounded-lg border border-amber-500/60 bg-amber-500/15 px-4 py-2 text-[14.5px] font-semibold text-amber-100 transition hover:bg-amber-500/25 disabled:opacity-60"
                        >
                          {image.tenuta.fase === "in-corso" ? (
                            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <Save className="size-4" aria-hidden="true" />
                          )}
                          {image.tenuta.fase === "in-corso"
                            ? "Sto salvando…"
                            : "Riprova il salvataggio"}
                        </button>
                      </>
                    ) : (
                      // Senza ricevuta (o dopo un rifiuto definitivo) non si
                      // offre una riprova che il server rifiuterebbe comunque:
                      // si dice soltanto che l'immagine non è stata messa via.
                      <p className="mt-1 text-[14.5px] leading-6 text-amber-200/90">
                        Non l&apos;hai persa: è qui sopra e la puoi scaricare
                        adesso, ma se ricarichi la pagina sparisce.
                      </p>
                    )}
                  </div>
                ) : null}

                {image.tenuta.fase === "recuperata" && (
                  <p
                    data-testid="genera-tenuta-ok"
                    role="status"
                    aria-live="polite"
                    className="flex items-center gap-2 border-t border-emerald-800/60 bg-emerald-950/40 px-4 py-3 text-[14.5px] leading-6 text-emerald-200"
                  >
                    <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                    Salvata. La ritrovi qui sotto, fra le tue immagini.
                  </p>
                )}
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
          <h2 className="flex items-center gap-2 text-[20px] font-bold text-white">
            <History className="size-5 text-violet-300" aria-hidden="true" />
            Le tue ultime richieste
          </h2>
          <p className="mt-1 text-[14.5px] leading-6 text-slate-400">
            Restano su questo computer, non sui nostri server. Le immagini no:
            solo il testo con cui le hai chieste.
          </p>
          <ul className="mt-4 flex flex-col gap-2">
            {storico.map((voce) => (
              <li
                key={`${voce.at}-${voce.prompt}`}
                data-testid="genera-storico-voce"
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] text-slate-200">
                    {voce.prompt}
                  </span>
                  <span className="text-[13px] text-slate-500">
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
                  className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-[14.5px] font-medium text-slate-200 transition hover:bg-white/10"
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
          <h2 className="flex items-center gap-2 text-[20px] font-bold text-white">
            <ImageIcon className="size-5 text-violet-300" aria-hidden="true" />
            Le tue immagini
          </h2>
          <p className="mt-2 text-[15.5px] leading-7 text-slate-400">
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
                className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]"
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
                    className="h-auto w-full bg-black/30 object-contain"
                    style={
                      img.width > 0 && img.height > 0
                        ? { aspectRatio: `${img.width} / ${img.height}` }
                        : undefined
                    }
                  />
                </Ingrandibile>
                <p
                  className="px-3 py-2 text-[13.5px] leading-5 text-slate-400"
                  title={img.prompt}
                >
                  {img.prompt.slice(0, 60) || "senza descrizione"}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ── I limiti, dichiarati ── */}
      <section className="mt-12" data-testid="genera-limits">
        <h2 className="flex items-center gap-2 text-[20px] font-bold text-white">
          <ImageIcon className="size-5 text-violet-300" aria-hidden="true" />
          Che cosa aspettarsi, onestamente
        </h2>
        <ul className="mt-4 flex flex-col gap-3">
          {IMAGE_LIMITS.map((limit) => (
            <li
              key={limit}
              className="rounded-xl border border-white/10 bg-white/[0.03] px-5 py-4 text-[15.5px] leading-7 text-slate-300"
            >
              {limit}
            </li>
          ))}
        </ul>
        <p className="mt-6 text-[15.5px] leading-7 text-slate-400">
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
