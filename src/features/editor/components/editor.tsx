"use client";

import { fabric } from "fabric";
// La guardia del text-path (feedback 10/8) va montata PRIMA di qualunque
// serializzazione: è side-effect al suo import, come il setup dei font.
import "@/features/editor/utils/guardia-textpath";
import { caricaFontFamiglie } from "@/features/editor/utils/carica-font";
import debounce from "lodash.debounce";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";

import {
  decidiSulConflitto,
  eAnnullato,
  eConflitto,
  riferimentoInMillisecondi,
} from "@/features/editor/utils/salvataggio-concorrente";
import { AvvisoDueSchede, chiediAvvisoDueSchede } from "@/features/editor/components/avviso-due-schede";
import {
  decidiSuIndietro,
  eSporcoInsieme,
  esitoComplessivo,
  passiIndietro,
} from "@/features/editor/utils/uscita-sicura";
import { cursoreCollaborazioneSalvato } from "@/features/editor/utils/pages";
import type { EsitoAttesa } from "@/features/editor/utils/uscita-sicura";
import { useUscitaSicura } from "@/features/editor/hooks/use-uscita-sicura";
import {
  accendiBloccoDemo,
  spegniBloccoDemo,
} from "@/features/editor/utils/demo-blocco";
import type { AzioneDemo } from "@/lib/demo";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { SlidersHorizontal } from "lucide-react";
import { zoomAlPunto, zoomDopoRotella } from "@/features/editor/utils/zoom-barra";

import { ResponseType } from "@/features/projects/api/use-get-project";
import { useUpdateProject } from "@/features/projects/api/use-update-project";
import { useBrandColors } from "@/features/brand/api/use-brand-colors";

import { ActiveTool } from "@/features/editor/types";
import type { Editor as EditorType } from "@/features/editor/types";
import { useWindowEvents } from "@/features/editor/hooks/use-window-events";
import { useMcpCommandBridge } from "@/features/editor/hooks/use-mcp-command-bridge";
import { Navbar } from "@/features/editor/components/navbar";
import { ShortcutsHelp } from "@/features/editor/help/shortcuts-help";
import { Footer } from "@/features/editor/components/footer";
import { PageStrip } from "@/features/editor/components/page-strip";
import {
  toggleEditorPanel,
  useEditorPanels,
} from "@/features/editor/hooks/use-editor-panels";
import { HelpAssistant } from "@/features/editor/help/help-assistant";
import { EditorOnboarding } from "@/features/editor/help/editor-onboarding";
import { setActiveProject } from "@/lib/activity-client";
import { useEditor } from "@/features/editor/hooks/use-editor";
import { applicaCursoriTool } from "@/features/editor/utils/cursori-tool";
import { isLinkableTool } from "@/features/editor/plugins/editor-tool-link";
import { Sidebar } from "@/features/editor/components/sidebar";
import { Toolbar } from "@/features/editor/components/toolbar";
// LETTERA 462 (dieta): il sistema dei pannelli-strumento passa a caricamento
// differito DI SECONDA ONDATA — il modulo (e i 22 chunk dei pannelli che
// trascina) arriva solo quando apri un pannello, non quando apri l'editor.
// Con nessuno strumento attivo il componente rende `null`: la prima schermata
// non cambia di un pixel (prova in docs/prove/462/). `loading: () => null`:
// nessuno scheletro alla prima apertura — il pannello vero ha già il suo.
const EditorToolPanels = dynamic(
  () => import("@/features/editor/plugins/editor-tool-panels").then((m) => m.EditorToolPanels),
  { ssr: false, loading: () => null },
);
import {
  editorPluginRequiresSelection,
  getEditorPlugin,
} from "@/features/editor/plugins/editor-plugin-manifest";
import { PropertiesPanel } from "@/features/editor/components/properties-panel";
import { FloatingToolbar } from "@/features/editor/components/floating-toolbar";
import { Rulers } from "@/features/editor/components/rulers";
import { EditorContextMenu } from "@/features/editor/components/editor-context-menu";
import {
  attesaIncollaInCorso,
  consegnaIncolla,
} from "@/features/editor/utils/editor-riempi-sorgenti";
import { INTERNAL_CLIP_MARKER } from "@/features/editor/hooks/use-clipboard";
import { CommandPaletteHost } from "@/features/editor/components/command-palette-host";
import { useI18n } from "@/lib/i18n";
import { annunciaDopoInserimento } from "@/features/editor/utils/editor-annuncio";
import {
  cellaSotto,
  depositaTrascinata,
  formaSotto,
  sorgenteTrascinata,
  trascinaUnImmagine,
} from "@/features/editor/utils/editor-drop";
import { CellaAccesa } from "@/features/editor/components/cella-accesa";
// ⚠️ Solo il confronto: lo stato di elaborazione nel main e' quello DIFFERITO
// (StatoElaborazioneAllaBisogna), che il ramo non conosceva.
import { ConfrontoPrimaDopo } from "@/features/editor/components/confronto-prima-dopo";
import { enEditor } from "@/lib/i18n/en-editor";
import { PX_PER_MM } from "@/lib/unita-misura";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

// ── ⚠️ LE STRINGHE DEI PANNELLI VIVONO FUORI DAL DIZIONARIO BASE (voce 82) ───
// Le 860 chiavi dei pannelli — barcode, maschere, timbro, diagrammi, filigrana,
// penna, livelli, barra in alto… — stavano in `en.ts`, che è il fallback
// SINCRONO di `t()`. E `en.ts` **non lo scarica l'editor**: lo scaricano le
// altre pagine. Misurato il 7/8: la rotta /editor non contiene affatto il
// dizionario nel suo pacchetto iniziale, la Dashboard sì — 76.948 byte, il suo
// pacchetto più grosso. Cioè chi apriva la Dashboard per guardare i propri
// progetti scaricava le parole del pannello del codice a barre.
//
// Qui è il posto giusto per registrarle: `Editor` è la radice sempre montata, e
// arriva già per caricamento differito. Registrazione **sincrona** all'import,
// quindi quando un pannello si apre le sue parole ci sono già — nessun istante
// con le chiavi grezze sullo schermo, che sarebbe il difetto peggiore.
registraDizionarioExtra(enEditor);

// ── LA FINESTRA DELL'USCITA ARRIVA DOPO (voce 108) ──────────────────────────
// La vede solo chi se ne va con del lavoro non salvato. Tenerla nel pacchetto
// iniziale vorrebbe dire farla scaricare a chiunque apra un progetto per
// spostare un testo — e il tetto dell'editor non si alza per una finestra.
// -- STATO DI ELABORAZIONE: FUORI DAL PACCHETTO INIZIALE, PREFETCH A RUNTIME (voce 95) --
// Il pannello resta ESCLUSO dal manifesto iniziale/app: e' un import() a runtime,
// non un import statico, e con lui restano DIFFERITI il core `editor-elaborazione`
// e il kernel/worker dei filtri. Non e' montato all'apertura: si MONTA al primo
// evento emesso da `avvisa`. Il suo chunk pero' viene PREFETCHato a runtime subito
// dopo il mount (vedi useLayoutEffect sotto), cosi' e' gia' in cache quando
// l'evento arriva. Un fallimento del caricamento non abbatte l'editor: si logga e
// non si mostra nulla (l'operazione prosegue comunque).
// ⚠️ UN SOLO loader, riusato da `dynamic()` E dal prefetch (voce 95): il chunk
// del pannello è lo stesso, e `import()` lo restituisce dalla cache dopo la prima
// volta — resta un import() a runtime, fuori dal manifesto iniziale/app.
const caricaStatoElaborazione = () =>
  import("@/features/editor/components/stato-elaborazione")
    .then((m) => m.StatoElaborazione)
    .catch((errore) => {
      console.error("[elaborazione] pannello di stato non caricato", errore);
      return (_props: { canvas: fabric.Canvas | null | undefined }) => null;
    });

const StatoElaborazioneDinamico = dynamic(caricaStatoElaborazione, {
  ssr: false,
  loading: () => null,
});

function StatoElaborazioneAllaBisogna({
  canvas,
}: {
  canvas: fabric.Canvas | null | undefined;
}) {
  const [attivo, setAttivo] = useState(false);
  // useLayoutEffect: il listener di risveglio va agganciato PRIMA del paint, cosi'
  // e' gia' in ascolto quando la prima operazione emette `immaginia:elaborazione`.
  useLayoutEffect(() => {
    if (attivo) return;
    // ⚠️ PREFETCH del chunk del pannello (voce 95), PRIMA di registrare
    // l'ascoltatore del primo evento: senza, sul PRIMO filtro lento il pannello
    // si caricava solo DOPO l'evento e si montava a lavoro già «completata»,
    // perdendo «in corso». Prefetchandolo qui (lo STESSO `import()` differito del
    // `dynamic()`: il pannello resta comunque FUORI dal manifesto iniziale/app e
    // non tira dentro worker/kernel) il chunk è già in cache quando l'evento
    // arriva, così il pannello può montarsi subito e cogliere la finestra «in
    // corso». Affronta la gara di primo uso OSSERVATA; la prova definitiva sta al
    // browser.
    void caricaStatoElaborazione();
    const alPrimoStato = () => setAttivo(true);
    window.addEventListener("immaginia:elaborazione", alPrimoStato);
    return () =>
      window.removeEventListener("immaginia:elaborazione", alPrimoStato);
  }, [attivo]);
  return attivo ? <StatoElaborazioneDinamico canvas={canvas} /> : null;
}

const UscitaSicuraDialog = dynamic(
  () =>
    import("@/features/editor/components/uscita-sicura-dialog").then(
      (m) => m.UscitaSicuraDialog,
    ),
  { ssr: false },
);

// ── ⚠️ E SI SCALDA ALLA PRIMA MODIFICA, NON AL PRIMO ERRORE ─────────────────
// Il motivo più comune per cui un salvataggio fallisce è che la rete non c'è.
// Se la finestra la chiedessimo in quel momento, il browser proverebbe a
// scaricare il suo pezzo di codice **sulla stessa rete che è appena caduta**:
// niente finestra, nessuna scelta, e la persona davanti a un comando Home che
// sembra non fare niente. Sarebbe il difetto peggiore di tutti — quello che
// compare solo quando serve.
// Qui il pezzo si chiede appena il progetto diventa sporco, cioè finché la
// rete c'è ancora. Chi apre l'editor e non tocca niente non lo scarica mai.
const scaldaFinestraUscita = () => {
  void import("@/features/editor/components/uscita-sicura-dialog");
};

// ── LA FINESTRA DEL DIVIETO IN DEMO (voce 105) ──────────────────────────────
// Stessa regola delle altre due: la vede solo chi, senza account, prova a
// salvare, condividere, pubblicare o esportare. Chi ha un account non la
// scarica mai.
const RegistrazioneDemoDialog = dynamic(
  () =>
    import("@/features/editor/components/registrazione-demo-dialog").then(
      (m) => m.RegistrazioneDemoDialog,
    ),
  { ssr: false },
);

/**
 * VOCE 248 — l'editor aperto da un OSPITE con un link modificabile: le
 * operazioni viaggiano sulla rotta del gettone (`via`), l'identita' la
 * scrive il server, e l'editor NON salva (non ha un account: il PATCH del
 * progetto risponderebbe 401 — il lavoro arriva al proprietario come
 * operazioni, e lo salva lui). Al primo rifiuto del server il sondaggio
 * chiama `onSolaLettura`: e' la cortesia del banner, non la sicurezza.
 */
export interface OspiteEditor {
  via: string;
  nome: string;
  onSolaLettura: (motivo: "expired" | "forbidden") => void;
}

interface EditorProps {
  initialData: ResponseType["data"];
  demo?: boolean;
  ospite?: OspiteEditor;
  /**
   * Strumento da aprire all'avvio, da `?strumento=` (27/7). Lo valida chi legge
   * la URL — qui arriva già filtrato o `null`. Vedi `editor-tool-link.ts`.
   */
  initialTool?: ActiveTool | null;
  /**
   * LETTERA 462 (dieta): il parametro GREZZO di `?strumento=`, quando la
   * pagina che ci apre non vuole pagare il manifesto dei plugin nel suo
   * grafico iniziale (la validazione la fa qui, dentro il caricamento
   * differito — il manifesto è già nostro). Se c'è, vince su `initialTool`.
   */
  strumentoDaLink?: string | null;
};

// ── ANTI-"Save failed" (18/7): le immagini incollate come data: URL giganti
// (screenshot 4K, bitmap da Canva) gonfiano il JSON del progetto oltre il
// limite di ~4.5MB del body su Vercel → il salvataggio fallisce. Qui le
// ridimensioniamo a max 1600px di lato e le ricomprimiamo PRIMA di metterle
// sul foglio. PNG resta PNG (trasparenza salva); se anche ridotto supera i
// ~2MB passa a JPEG 0.85 — meglio perdere la trasparenza che il progetto.
const PASTE_MAX_SIDE = 1600;
const shrinkDataUrl = (src: string): Promise<string> =>
  new Promise((resolve) => {
    if (!src.startsWith("data:image/")) return resolve(src);
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      const scale = Math.min(1, PASTE_MAX_SIDE / Math.max(w, h, 1));
      // piccola e già leggera → non toccarla
      if (scale === 1 && src.length < 1_500_000) return resolve(src);
      const cv = document.createElement("canvas");
      cv.width = Math.max(1, Math.round(w * scale));
      cv.height = Math.max(1, Math.round(h * scale));
      const ctx = cv.getContext("2d");
      if (!ctx) return resolve(src);
      ctx.drawImage(img, 0, 0, cv.width, cv.height);
      const isPng = src.startsWith("data:image/png");
      let out = isPng
        ? cv.toDataURL("image/png")
        : cv.toDataURL("image/jpeg", 0.85);
      if (out.length > 2_000_000) out = cv.toDataURL("image/jpeg", 0.85);
      resolve(out.length < src.length ? out : src);
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });

// ─────────────────────────────────────────────────────────────────────────────
// IL VELO DEL BLEED (voce 267, modalità stampa) — la zona che la stampante
// taglia, attorno al foglio. Velo HTML e non oggetto fabric: per costruzione
// non entra in nessun toDataURL/PDF, che è il capitolato («il bleed non è
// incluso nell'export standard»). Il valore in mm arriva dal pannello
// Ridimensiona (localStorage + evento «immaginia.bleed»).
// ─────────────────────────────────────────────────────────────────────────────
const BleedOverlay = ({ editor }: { editor: EditorType | undefined }) => {
  const [mm, setMm] = useState(0);
  const [rettangolo, setRettangolo] = useState<{ left: number; top: number; width: number; height: number } | null>(null);

  // ── VOCE 37, TRANCHE 1: i font CITATI dal documento partono a richiesta ──
  // All'avvio (json caricato) e a ogni nuovo oggetto di testo, la famiglia
  // citata entra con il suo <link>. Niente caricamento preventivo di tutto.
  useEffect(() => {
    const canvas = editor?.canvas;
    if (!canvas) return;
    const caricaDaTela = () => {
      const nomi = canvas
        .getObjects()
        .filter((o) => ["textbox", "i-text", "text"].includes(String(o.type)))
        .flatMap((o) => (o as { fontFamily?: string }).fontFamily
          ? [(o as { fontFamily?: string }).fontFamily as string]
          : []);
      void caricaFontFamiglie(nomi);
    };
    caricaDaTela();
    canvas.on("object:added", caricaDaTela);
    canvas.on("object:modified", caricaDaTela);
    return () => {
      canvas.off("object:added", caricaDaTela);
      canvas.off("object:modified", caricaDaTela);
    };
  }, [editor]);

  useEffect(() => {
    try { setMm(Number(localStorage.getItem("immaginia.bleedMm")) || 0); } catch {}
    const rileggi = (e: Event) => {
      const dettaglio = (e as CustomEvent).detail;
      setMm(typeof dettaglio === "number" ? dettaglio : 0);
    };
    window.addEventListener("immaginia.bleed", rileggi);
    return () => window.removeEventListener("immaginia.bleed", rileggi);
  }, []);

  useEffect(() => {
    const canvas = editor?.canvas;
    if (!canvas) return;
    const aggiorna = () => {
      const ws = editor?.getWorkspace();
      if (!ws) return;
      const zoom = canvas.getZoom() || 1;
      const vp = canvas.viewportTransform ?? [1, 0, 0, 1, 0, 0];
      setRettangolo({
        left: vp[4] + (ws.left ?? 0) * zoom,
        top: vp[5] + (ws.top ?? 0) * zoom,
        width: ws.getScaledWidth() * zoom,
        height: ws.getScaledHeight() * zoom,
      });
    };
    aggiorna();
    canvas.on("after:render", aggiorna);
    return () => { canvas.off("after:render", aggiorna); };
  }, [editor]);

  if (!mm || mm <= 0 || !rettangolo) return null;
  return (
    <div
      data-testid="stampa-bleed-overlay"
      className="pointer-events-none absolute z-10"
      style={{
        left: rettangolo.left,
        top: rettangolo.top,
        width: rettangolo.width,
        height: rettangolo.height,
        boxShadow: `0 0 0 ${mm * PX_PER_MM * 1.2}px rgba(234, 88, 12, 0.12)`,
        outline: "2px dashed rgba(234, 88, 12, 0.85)",
        outlineOffset: `-${Math.min(12, mm * PX_PER_MM * 0.35)}px`,
      }}
    />
  );
};

export const Editor = ({ initialData, demo, initialTool, strumentoDaLink, ospite }: EditorProps) => {
  // LETTERA 462 (dieta): se la pagina ci passa il parametro grezzo di
  // `?strumento=`, la validazione avviene qui (il manifesto dei plugin è già
  // nel grafico dell'editor, non costa niente); `undefined` = la pagina usa
  // il canale vecchio (`initialTool` già filtrato), come fa /demo.
  const toolIniziale =
    strumentoDaLink === undefined
      ? (initialTool ?? null)
      : isLinkableTool(strumentoDaLink)
        ? strumentoDaLink
        : null;
  // Il riferimento evita di rismontare il sondaggio a ogni render della
  // pagina ospite (l'oggetto cambia identita', il suo contenuto no).
  const ospiteRef = useRef(ospite);
  ospiteRef.current = ospite;
  const eOspite = Boolean(ospite);
  const { t } = useI18n();
  // ── ⚠️ DUE CANALI, NON UNO (revisione severa del 14/8) ──────────────────
  // Il disegno e il nome hanno **due istanze di mutazione separate**, e non e'
  // prudenza generica: `MutationObserver` ne tiene una sola in volo per
  // istanza — `mutate` fa `removeObserver` sulla precedente e sovrascrive i
  // callback (`@tanstack/query-core@5.51.1`, righe 56-59 e 77-85). Con
  // un'istanza sola, rinominare mentre il disegno era per strada **rompeva il
  // salvataggio del disegno**: il suo esito non tornava piu' a nessuno.
  // Le promesse di `mutateAsync` sono per-esecuzione e bastano a non perdere
  // gli esiti; le due istanze servono al resto — stati indipendenti, e nessuna
  // delle due che si porta via l'osservatore dell'altra.
  const salvataggioDisegno = useUpdateProject(initialData.id);
  const salvataggioNome = useUpdateProject(initialData.id);
  // ── ⚠️ L'IDENTITA' DELLA MUTAZIONE NON DEVE PROPAGARSI (14/8, misurato) ──
  // `useMutation` torna un OGGETTO NUOVO a ogni render. Mettendolo fra le
  // dipendenze, `spedisciNome` cambiava identita' di continuo e con lui il
  // debounce della rinomina, che veniva **ricreato a ogni battuta di tasto**:
  // ogni carattere si portava dietro il proprio timer, il primo scadeva da
  // solo e spediva «T» invece del titolo intero, e due rinomine serie
  // finivano al server nell'ordine sbagliato. Misurato nello smoke del 14/8
  // («il nome spedito e' quello digitato (T)»).
  // Con il riferimento, la funzione e' stabile per costruzione e non dipende
  // da come react-query decide di ricostruire i suoi oggetti.
  const mutateNomeRef = useRef(salvataggioNome.mutateAsync);
  mutateNomeRef.current = salvataggioNome.mutateAsync;
  const mutateAsync = salvataggioDisegno.mutateAsync;
  // Le richieste ancora per strada, per poterle davvero interrompere quando
  // qualcuno sceglie «esci senza salvare» (voce 108, P1-3).
  const inVoloRef = useRef<Set<AbortController>>(new Set());

  // ── IL BLOCCO DELLA DEMO SI ACCENDE QUI (voce 105) ─────────────────────
  // È la pagina che monta l'editor a sapere se è la demo, quindi è lei ad
  // accendere l'interruttore che tutte le vie d'uscita interrogano.
  //
  // ⚠️ E LO SPEGNE ALLO SMONTAGGIO. Da `/demo` si arriva a `/editor/<id>`
  // senza ricaricare il browser: un interruttore rimasto acceso murerebbe
  // l'esportazione di un progetto VERO, e nessuno collegherebbe mai quel
  // guasto alla demo visitata cinque minuti prima. Il ritorno di
  // `attivaBloccoDemo` è esattamente quella funzione: usarla come cleanup
  // è il modo per non poterselo dimenticare.
  const [azioneVietata, setAzioneVietata] = useState<AzioneDemo | null>(null);
  // ── ⚠️ `useLayoutEffect`, E ACCENSIONE E SPEGNIMENTO INSIEME ────────────
  // Due stesure sbagliate prima di questa, e vale la pena scriverle:
  //
  // 1. `useEffect` — gli effetti normali girano DOPO che il browser ha
  //    disegnato la pagina. Fra il disegno e l'effetto i pulsanti sono
  //    sullo schermo e cliccabili, e il blocco non c'e' ancora: piccola,
  //    ma e' una finestra vera, e si allarga su un telefono lento.
  //    `useLayoutEffect` gira PRIMA del disegno — quindi non esiste un
  //    istante in cui qualcosa e' visibile e non e' ancora protetto.
  //
  // 2. Accensione nel corpo del componente — chiudeva la finestra ma
  //    apriva un guaio peggiore: e' una scrittura su stato globale fatta
  //    durante il render, cioe' in una funzione che React puo' eseguire
  //    piu' volte, interrompere e buttare via. E soprattutto separava
  //    l'accensione dallo spegnimento, che stava in un altro effetto: due
  //    meta' che React puo' far girare in ordini diversi, ed e' esattamente
  //    cosi' che il blocco della demo finisce ereditato da un progetto
  //    vero — o non applicato affatto.
  //
  // Qui accensione e cleanup sono la stessa riga di codice, come devono
  // essere: se una gira, gira anche l'altra.
  //
  // ⚠️ Nessun problema di render sul server: `Editor` arriva con
  // `ssr: false`, quindi questo effetto non esiste mai fuori dal browser.
  // La controprova statica — che nessuno rimetta la chiamata nel corpo del
  // componente — sta in `tests/demo-policy.test.ts`.
  useLayoutEffect(() => {
    // ── ⚠️ IL PROGETTO ATTIVO SI SPOSTA QUI, INSIEME AL GATE ─────────────
    // Stava in un `useEffect` a parte, e quella separazione era una corsa:
    // passando da `/editor/<id>` a `/demo` senza ricaricare il browser, il
    // vecchio `activeProjectId` sopravviveva fino all'esecuzione
    // dell'effetto passivo. Un gesto immediato nella demo — applicare un
    // modello, importare un PSD — registrava sul progetto **precedente**:
    // una riga di cronologia scritta sul lavoro di qualcun altro, dalla
    // superficie che promette di non scrivere niente.
    // Qui i due stati si muovono insieme, prima del disegno della pagina, e
    // in ordine esplicito: prima si toglie il bersaglio, poi si accende il
    // divieto.
    setActiveProject(demo ? null : initialData.id);
    if (!demo) return () => setActiveProject(null);
    accendiBloccoDemo(setAzioneVietata);
    return () => {
      setActiveProject(null);
      spegniBloccoDemo();
    };
  }, [demo, initialData.id]);

  // ── ⚠️ UNA CODA SOLA PER TUTTE LE SCRITTURE (P0, 14/8) ──────────────────
  // Il disegno e il nome hanno due canali indipendenti — giusto, perché i
  // loro esiti non si coprono a vicenda — ma NON possono scrivere insieme.
  // Il motivo e' il controllo di concorrenza: il salvataggio del disegno
  // manda `attesoUpdatedAt`, e ha UN SOLO ritentativo dopo un 409. Se fra il
  // rifiuto e il ritentativo atterra una rinomina, `updatedAt` sul server si
  // sposta di nuovo: il ritentativo prende un secondo 409 — definitivo — e il
  // disegno risulta fallito per un conflitto **che ci siamo prodotti da
  // soli**, senza che nessun altro utente abbia toccato niente.
  //
  // ⚠️ NON BASTAVA LEGGERE IL RIFERIMENTO PIU' FRESCO, e la prima correzione
  // faceva solo quello: fra la lettura e l'arrivo della richiesta al server
  // resta una finestra: piccola, ma reale, e su una rete lenta non cosi'
  // piccola. Una finestra stretta non e' una finestra chiusa.
  //
  // Qui le richieste si mettono in fila: quella dopo parte quando la
  // precedente ha finito. L'intero ciclo conflitto+ritentativo del disegno e'
  // una sezione sola, quindi nessuna rinomina puo' infilarsi in mezzo — e il
  // riferimento si legge DENTRO la fila, cioe' quando e' ancora vero.
  // Costa la sovrapposizione fra le due scritture: e' un prezzo che si paga
  // volentieri per non avere conflitti inventati.
  // ── ⚠️ L'EPOCA DELL'ABBANDONO (P0, 14/8) ────────────────────────────────
  // Abortire le richieste in volo non basta: un salvataggio **in coda dietro
  // un altro** non ha ancora un `AbortController`, quindi non sta in
  // `inVoloRef` e nessun `abort()` lo raggiunge. Chi sceglie «esci senza
  // salvare» mentre una rinomina lenta occupa la fila se ne andrebbe, e mezzo
  // secondo dopo partirebbe comunque la PATCH del disegno — dalla pagina che
  // ha appena lasciato, con il lavoro che ha appena rifiutato di salvare.
  // Ogni lavoro si porta dietro l'epoca in cui e' stato messo in fila: se
  // quando tocca a lui l'epoca e' cambiata, non parte affatto.
  const epocaRef = useRef(0);
  // LETTERA 425: quando il 409 apre l'avviso delle due schede, la scelta è
  // pendente e NESSUN altro salvataggio può partire (né l'autosalvataggio né
  // un secondo Ctrl+S): partirebbero col riferimento aggiornato dal gestore
  // del conflitto e vincerebbero in silenzio, che è il difetto chiuso.
  const sceltaDueSchedeRef = useRef(false);
  const catenaRef = useRef<Promise<unknown>>(Promise.resolve());
  const inCatena = useCallback(<T,>(lavoro: () => Promise<T>): Promise<T> => {
    // `then(lavoro, lavoro)`: la fila prosegue anche se chi c'era prima ha
    // fallito. Un errore non deve fermare le scritture successive per sempre.
    const prossimo = catenaRef.current.then(lavoro, lavoro);
    catenaRef.current = prossimo.then(
      () => undefined,
      () => undefined,
    );
    return prossimo;
  }, []);
  // L'ultimo documento SANO che abbiamo visto: serve al confronto qui sotto.
  // Parte da quello caricato dal server, cioè da com'era il progetto prima che
  // questa sessione lo toccasse.
  const ultimoJsonBuono = useRef<string>(initialData.json ?? "");

  // ── IL RIFERIMENTO ALLA VERSIONE CHE ABBIAMO IN MANO (2/8) ──────────────
  // Parte da quello che il server ci ha consegnato aprendo, e si aggiorna a
  // ogni salvataggio riuscito. Viaggia con ogni PATCH: e' l'unico modo che ha
  // il server di accorgersi che stiamo scrivendo sopra a qualcun altro.
  //
  // ⚠️ SI AGGIORNA ANCHE DOPO UN CONFLITTO. Se restasse fermo, ogni
  // salvataggio successivo fallirebbe allo stesso modo e il progetto
  // diventerebbe di sola lettura — la cicatrice del 29/7, che qui non si
  // ripete.
  const riferimentoNoto = useRef<number | null>(
    riferimentoInMillisecondi((initialData as { updatedAt?: string }).updatedAt),
  );
  // Il PRIMO salvataggio dopo l'apertura e' l'unico momento in cui una
  // differenza si puo' attribuire con certezza: l'utente non ha ancora fatto
  // niente. Dopo, un'immagine in meno puo' essere una cancellazione voluta.
  const primoSalvataggio = useRef(true);
  /**
   * Il riferimento alla versione in mano NON torna mai indietro.
   *
   * ⚠️ Due risposte che si sorpassano — e con due canali succede — potrebbero
   * farci scrivere addosso un `updatedAt` piu' vecchio di quello che abbiamo
   * gia'. Il salvataggio dopo partirebbe con un riferimento superato e si
   * prenderebbe un conflitto inventato da noi.
   */
  const aggiornaRiferimento = (nuovo: number | null) => {
    if (nuovo === null) return;
    const attuale = riferimentoNoto.current;
    if (attuale === null || nuovo > attuale) riferimentoNoto.current = nuovo;
  };
  // I colori del brand servono al controllo «Brand applicato»: senza kit quel
  // controllo NON viene prodotto, e a valle resta «Non verificato».
  const brandColors = useBrandColors();
  const brandColorsRef = useRef<string[]>([]);
  brandColorsRef.current = brandColors;
  // L'ultimo verdetto spedito: si riscrive solo quando CAMBIA. Un disegno si
  // salva ogni mezzo secondo mentre si lavora, e mandare lo stesso verdetto
  // duecento volte sarebbe duecento scritture inutili sul database.
  const ultimoAudit = useRef<string>("");

  // Dashboard V2: a ogni salvataggio va anche l'ANTEPRIMA (pagina 1) del
  // progetto. editorRef evita la closure stantia dentro il debounce.
  //
  // ── ⚠️ TIPIZZATO, NON `any` (13/8) ─────────────────────────────────────
  // Era `useRef<any>`, e su `any` l'optional chaining diventa un tappeto:
  // `editorRef.current?.save?.(true)` compilava, girava, e non faceva niente
  // perche' `save` sull'oggetto non c'era. Nessun errore, nessun avviso,
  // «Riprova» muto — trovato solo dal browser. Con il tipo vero, una chiamata
  // a un metodo che non esiste e' un rosso di `tsc`: e' quello che deve fare
  // un typecheck.
  const editorRef = useRef<EditorType | undefined>(undefined);

  // ── Modifiche "sporche" a sequenza (21/7, segnalazione Marco) ───────────
  // Ogni modifica incrementa saveSeq; quando il server CONFERMA un
  // salvataggio, savedSeq raggiunge la sequenza spedita. Sporco = le due
  // divergono (salvataggio in coda, in volo o fallito). Serve all'avviso di
  // uscita: niente più "modifiche non salvate" a lavoro già salvato.
  const saveSeqRef = useRef(0);
  const savedSeqRef = useRef(0);
  // ── LA RINOMINA È UNA SCRITTURA A SÉ (revisione severa del 14/8) ────────
  // Ha le sue tre sequenze, separate da quelle del disegno, e per due motivi
  // che non si sovrappongono:
  //  · **correttezza** — le due scritture si sorpassano, quindi un unico
  //    massimo dichiarerebbe salvato il disegno solo perché è tornato il nome;
  //  · **completezza** — finché il nome è per strada il progetto è sporco, e
  //    Home non deve uscire. Prima la rinomina non entrava affatto nel conto:
  //    si poteva rinominare e uscire nello stesso secondo, e il nome restava
  //    nel browser che si stava chiudendo.
  const nomeSeqRef = useRef(0);
  // Una rinomina per volta, e la piu' recente vince: vedi `spedisciNome`.
  const nomeInVoloRef = useRef(false);
  const nomeInCodaRef = useRef<{ nome: string; seq: number } | null>(null);
  const nomeOkRef = useRef(0);
  const nomeFallitoRef = useRef(0);
  // ── LA TERZA SEQUENZA (voce 108) ────────────────────────────────────────
  // Fin dove il salvataggio ha SMESSO di provarci: errore di rete, conflitto
  // abbandonato, o guardia delle immagini che ha fermato la scrittura.
  // ⚠️ Senza di lei «non ancora salvato» e «non si salverà» hanno lo stesso
  // aspetto, e chi aspetta l'esito non può fare altro che contare fino a
  // quindici secondi prima di dire qualcosa. Vedi `utils/uscita-sicura.ts`.
  const falliteSeqRef = useRef(0);
  const rinuncia = (seq: number) => {
    falliteSeqRef.current = Math.max(falliteSeqRef.current, seq);
  };
  // Il nome con cui si scarica la copia di soccorso. Parte da quello aperto e
  // segue le rinomine, che l'editor già intercetta qui sotto per il PATCH.
  const nomeProgetto = useRef<string>(initialData.name ?? "");
  // La finestra dell'uscita si chiede una volta sola, alla prima modifica.
  const finestraScaldata = useRef(false);
  // La voce in più messa in cronologia per intercettare il tasto Indietro, e
  // il permesso che ci diamo quando siamo NOI a muoverla (P0-2).
  const sentinellaRef = useRef(false);
  const uscitaAutorizzataRef = useRef(false);

  /**
   * Da qui in poi c'è qualcosa da difendere.
   *
   * ── ⚠️ IDEMPOTENTE E CHIAMATA DA PIÙ PORTE (revisione live del 14/8) ──
   * Stava dentro `queueSave`, cioè si armava solo quando cambiava il DISEGNO.
   * Chi apriva un progetto e cambiava soltanto il titolo restava senza
   * sentinella: il tasto Indietro non incontrava niente e il nome appena
   * scritto se ne andava con la pagina. Adesso la chiamano tutte e due le
   * scritture, e chiamarla due volte non fa niente — la voce in cronologia si
   * mette una volta sola, o si finirebbe per impilarne una per carattere.
   */
  const armaProtezione = useCallback(() => {
    if (!finestraScaldata.current) {
      finestraScaldata.current = true;
      scaldaFinestraUscita();
    }
    if (!sentinellaRef.current) {
      sentinellaRef.current = true;
      window.history.pushState(null, "", window.location.href);
    }
  }, []);

// eslint-disable-next-line react-hooks/exhaustive-deps
  const debouncedSave = useCallback(
    debounce(
      async (carico: {
        json: string,
        height: number,
        width: number,
        /** La sequenza DI QUESTO contenuto: la attacca `queueSave`. */
        seq: number,
      }) => {
        // ── ⚠️ LA SEQUENZA VIAGGIA COL CONTENUTO, NON SI LEGGE QUI ─────────
        // Prima veniva letta da `saveSeqRef` **dentro** questa funzione, dopo
        // l'`await` del modulo di guardia. In mezzo a quell'attesa può
        // arrivare un'altra modifica: il contatore avanza, e il salvataggio
        // che sta partendo — che porta il documento di PRIMA — si prende il
        // numero di quello DOPO. Quando il server conferma, l'editor segna
        // come salvata anche la modifica che non ha mai spedito, si dichiara
        // pulito, e l'uscita porta via del lavoro senza dire niente.
        // Legata al carico, la sequenza descrive per costruzione il documento
        // che sta partendo. La prova sta in `e2e/smoke-uscita-editor.mjs`
        // («A in volo, B scritta dopo»).
        const seq = carico.seq;
        let values = {
          json: carico.json,
          height: carico.height,
          width: carico.width,
        };

        // ── ⚠️ LA DEMO NON SCRIVE, E NON CI PROVA NEMMENO ──────────────────
        // In /demo non esiste nessun progetto: il PATCH andava comunque a
        // `/api/projects/demo`, che risponde 401 perché non c'è un account.
        // Cioè a ogni mezzo secondo di disegno partiva una richiesta che non
        // poteva riuscire, e chi provava il prodotto senza registrarsi si
        // vedeva comparire «salvataggio fallito» — un allarme su un divieto.
        // Il divieto di salvare, se c'è, si rispetta qui: non si chiede.
        // Le sequenze restano indietro apposta, ed è la verità: in demo il
        // lavoro NON è salvato. È da lì che l'uscita capisce di dover
        // chiedere invece di far finta di salvare.
        if (demo || eOspite) return;
        // ── UN SALVATAGGIO NON PUÒ CANCELLARE UN'IMMAGINE (28/7) ─────────
        // Se il caricamento di un'immagine fallisce anche una volta sola,
        // Fabric serializza quell'oggetto con `src` vuoto e il riferimento si
        // perde per sempre: il file resta sano su R2, ma il progetto non sa
        // più dove sia. È il guasto segnalato da Marco — nei livelli resta un
        // riquadro vuoto dove c'era una foto.
        // Meglio non salvare una modifica, che l'utente può rifare, che
        // salvare la perdita di un lavoro, che nessuno può rifare.
        // Caricata a richiesta: serve mezzo secondo DOPO una modifica, non
        // all'apertura dell'editor, e nel pacchetto iniziale costava 753 byte
        // sul budget bloccante. Il posto giusto è «più tardi», non «più
        // grande» — il tetto non si alza.
        const { caricamentoHaPersoImmagini, rimettiImmaginiPerse, salvataggioSicuro } = await import(
          "@/features/editor/utils/save-guard-images"
        );
        // IL CASO CHE LA PRIMA VERSIONE NON COPRIVA (28/7): quando Fabric non
        // riesce a caricare un'immagine, l'oggetto puo' SPARIRE dal foglio
        // invece di restare con l'indirizzo vuoto. Contare gli indirizzi vuoti
        // dava zero, e lo zero era giusto: era la domanda a essere sbagliata.
        // Qui si confronta il NUMERO di immagini col documento aperto — e solo
        // al primo salvataggio, quando la differenza non puo' essere colpa di
        // chi disegna.
        if (
          primoSalvataggio.current &&
          caricamentoHaPersoImmagini(ultimoJsonBuono.current, values.json)
        ) {
          // NON si rifiuta piu' il salvataggio (29/7): si rimette l'immagine
          // persa dentro al documento e si salva. Rifiutare bloccava OGNI
          // salvataggio successivo, non solo quello — Marco si e' ritrovato il
          // progetto di sola lettura. Proteggere il lavoro impedendo di
          // lavorare non e' protezione.
          const riparato = rimettiImmaginiPerse(ultimoJsonBuono.current, values.json);
          if (riparato) values = { ...values, json: riparato };
        }
        // ⚠️ «NIENTE DA ANNULLARE» = «L'UTENTE NON HA CAMBIATO NIENTE».
        //
        // La prima stesura usava `primoSalvataggio`, cioe' «il primo
        // salvataggio della sessione». La prova in browser l'ha smentita: se
        // l'apertura non produce nessun salvataggio — e in demo e' cosi' — il
        // primo che parte e' gia' il disegno di una persona, e veniva
        // scambiato per l'eco del caricamento. Il suo conflitto sarebbe stato
        // abbandonato: la prima modifica di chi disegna, persa.
        //
        // `canUndo()` risponde alla domanda giusta: la cronologia nasce con una
        // sola voce (lo stato caricato), e diventa annullabile solo quando
        // qualcuno cambia qualcosa. E si pretende un `false` ESPLICITO — se non
        // riusciamo a saperlo, si assume che ci sia lavoro da difendere.
        const nienteDaAnnullare = editorRef.current?.canUndo?.() === false;
        primoSalvataggio.current = false;
        if (!salvataggioSicuro(values.json, ultimoJsonBuono.current)) {
          // Non si è scritto niente: per chi sta uscendo è un fallimento, e
          // deve saperlo subito invece di guardare una clessidra.
          rinuncia(seq);
          const { toast } = await import("sonner");
          toast.error(t("editor.saveGuardImages"));
          return;
        }
        ultimoJsonBuono.current = values.json;

        const thumbnailUrl = await editorRef.current
          ?.getThumbnail?.()
          .catch(() => "");
        // ── ⚠️ PROMESSE, NON CALLBACK PER-CHIAMATA (14/8, misurato) ───────
        // `mutate(valori, { onSuccess })` sembra legare quei callback a QUELLA
        // chiamata. Non è così: `MutationObserver` ne tiene UNO SOLO
        // (`#mutateOptions`, sovrascritto a ogni `mutate`) e, peggio, la
        // chiamata nuova fa `removeObserver` su quella in volo. Letto nel
        // sorgente di `@tanstack/query-core@5.51.1`, righe 56-59 e 77-85.
        // Conseguenza concreta: bastava rinominare il progetto mentre un
        // salvataggio era per strada perché il suo `onSuccess` **non venisse
        // mai chiamato**. `savedSeq` restava indietro per sempre, l'editor si
        // credeva sporco a vita, e premendo Home si aspettavano quindici
        // secondi per poi vedersi offrire «riprova / scarica / esci» su un
        // salvataggio che era andato benissimo.
        // La promessa di `mutateAsync` è invece di quella singola esecuzione:
        // nessuno può togliergliela.
        const epocaRitentativo = epocaRef.current;
        const spedisci = async (
          riferimento: number | null,
          giaRiprovato: boolean,
        ): Promise<void> => {
          const controllore = new AbortController();
          inVoloRef.current.add(controllore);
          try {
            const risposta = await mutateAsync({
              ...values,
              ...(thumbnailUrl ? { thumbnailUrl } : {}),
              ...(riferimento !== null ? { attesoUpdatedAt: riferimento } : {}),
              segnale: controllore.signal,
            });
            savedSeqRef.current = Math.max(savedSeqRef.current, seq);
            aggiornaRiferimento(
              riferimentoInMillisecondi(
                (risposta as { data?: { updatedAt?: string } })?.data?.updatedAt,
              ),
            );
          } catch (errore) {
            // Annullato da chi sta uscendo senza salvare: non è un guasto, ma
            // per chi aspetta resta una scrittura che non c'è stata.
            if (eAnnullato(errore)) {
              rinuncia(seq);
              return;
            }
            if (!eConflitto(errore)) {
              // Rete caduta, 500, sessione scaduta: questo salvataggio non
              // arriverà mai. ⚠️ Si segna PRIMA di qualunque `await`: chi sta
              // uscendo legge queste sequenze cento volte al secondo, e un
              // carico di modulo in mezzo sarebbe ritardo puro.
              rinuncia(seq);
              return;
            }
            // Il riferimento si aggiorna SEMPRE: e' cio' che impedisce al
            // conflitto di ripetersi all'infinito. Monotono, perche' nel
            // frattempo puo' essere tornata una rinomina piu' avanti.
            aggiornaRiferimento(errore.updatedAt);
            const abbandona =
              giaRiprovato ||
              decidiSulConflitto(nienteDaAnnullare) === "abbandona";
            // Un conflitto abbandonato è un salvataggio che non c'è stato:
            // vale come fallimento per chi aspetta di uscire. Un conflitto
            // che riprova invece no — decideranno le sue risposte.
            if (abbandona) rinuncia(seq);
            const { toast } = await import("sonner");
            if (abbandona) {
              // Nessun lavoro da difendere (o abbiamo gia' insistito una
              // volta): non si sovrascrive, si dice come stanno le cose.
              toast.warning(t("editor.saveConflict"));
              return;
            }
            // LETTERA 425 (voce 120): il ritentativo SILENZIOSO muore. C'è il
            // disegno di una persona: la scelta non la fa più l'automazione
            // ricostrando il riferimento e riscrivendo — la fa chi ci ha
            // lavorato, davanti a un avviso che dice le due strade.
            sceltaDueSchedeRef.current = true;
            console.error("[425-conflitto] 409 con lavoro da difendere: apro l'avviso");
            const scelta = await chiediAvvisoDueSchede();
            if (scelta === "ricarica") {
              // «Ricarica»: la pagina torna dal server — quello che c'era in
              // questa scheda si perde, e l'avviso lo dice chiaro.
              window.location.reload();
              return;
            }
            // «Salva comunque»: il ritentativo riparte UNA volta, voluto.
            // Vince questa scheda; l'altra lo scoprirà al suo prossimo
            // salvataggio, col suo 409 e il suo avviso. La strada è di nuovo
            // libera per i salvataggi che vengono dopo.
            sceltaDueSchedeRef.current = false;
            // ── ⚠️ IL RITENTATIVO PARTE CON IL RIFERIMENTO DI ADESSO ───────
            // Non con quello che il 409 ci aveva dato: fra il rifiuto e il
            // ritentativo puo' essere atterrata una RINOMINA, che sposta
            // `updatedAt` sul server. Ripartendo dal valore vecchio il
            // secondo tentativo si prende un altro 409 — questa volta
            // definitivo, perche' l'unico giro concesso l'ha gia' speso — e
            // il salvataggio del disegno risulta fallito **per colpa
            // nostra**, non del conflitto. `riferimentoNoto` e' monotono,
            // quindi qui c'e' sempre il valore piu' avanti che conosciamo.
            if (epocaRitentativo !== epocaRef.current) {
              rinuncia(seq);
              return;
            }
            await spedisci(riferimentoNoto.current, true);
          } finally {
            inVoloRef.current.delete(controllore);
          }
        };
        // ⚠️ Il riferimento si legge QUANDO la fila arriva a noi, non adesso:
        // prima di allora puo' essere partita e tornata una rinomina.
        // E l'epoca si fotografa ADESSO: se nel frattempo qualcuno esce senza
        // salvare, questo lavoro non deve partire piu'.
        const epoca = epocaRef.current;
        void inCatena(async () => {
          // LETTERA 425: l'avviso delle due schede aspetta una scelta — questo
          // salvataggio non parte (chi decide deciderà per tutti).
          if (sceltaDueSchedeRef.current) {
            rinuncia(seq);
            return;
          }
          if (epoca !== epocaRef.current) {
            rinuncia(seq);
            return;
          }
          return spedisci(riferimentoNoto.current, false);
        });

        // ── IL CONTROLLO QUALITÀ, CALCOLATO QUI (28/7, blocco 1b) ──────────
        // Gira dove il canvas è già in memoria e spedisce solo il VERDETTO:
        // poche decine di byte. Farlo sul server vorrebbe dire caricare il
        // disegno di ogni progetto a ogni apertura della Dashboard, che è il
        // modo in cui il 26/7 la quota del database è finita davvero.
        // È volutamente fuori dalla `mutate`: se il controllo fallisce, il
        // disegno resta salvato lo stesso. Un giudizio non vale un lavoro.
        if (!demo && !eOspite) {
          try {
            // CARICATO A RICHIESTA (28/7): il motore pesa ~3KB e serve mezzo
            // secondo DOPO una modifica, non all'apertura dell'editor. Messo
            // fra gli import statici faceva superare il budget bloccante del
            // pacchetto iniziale — e la regola del progetto è che una funzione
            // paga il suo posto invece di far alzare il tetto. Qui il posto
            // giusto è «più tardi», non «più grande».
            const { auditDisegno, serializzaAudit } = await import(
              "@/features/quality/design-audit"
            );
            const audit = serializzaAudit(
              auditDisegno(values.json, {
                larghezza: values.width,
                altezza: values.height,
                coloriBrand: brandColorsRef.current,
              }),
            );
            if (audit !== ultimoAudit.current) {
              ultimoAudit.current = audit;
              void fetch(`/api/quality/${initialData.id}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ audit }),
              }).catch(() => {});
            }
          } catch {
            /* un verdetto mancato non deve mai disturbare chi sta disegnando */
          }
        }
    },
    500
  ), [inCatena, mutateAsync, demo, initialData.id]);

  // marca la modifica PRIMA del debounce: così l'avviso di uscita è vero
  // anche nella finestra dei 500ms in cui il salvataggio è solo in coda
  const queueSave = useCallback(
    (values: { json: string; height: number; width: number }) => {
      armaProtezione();
      saveSeqRef.current += 1;
      debouncedSave({ ...values, seq: saveSeqRef.current });
    },
    [armaProtezione, debouncedSave],
  );

  // ── L'ATTESA ORA SA ANCHE DIRE DI NO (voce 108) ──────────────────────────
  // Prima usciva `false` solo allo scadere dei quindici secondi: un errore di
  // rete istantaneo si travestiva da attesa lunga. Adesso legge le tre
  // sequenze e risponde appena c'è una risposta — riuscito o rinunciato.
  // ⚠️ Il contratto verso l'esterno non cambia (`Promise<boolean>`), quindi il
  // ponte dei comandi MCP continua a funzionare come prima: smette solo di
  // aspettare quindici secondi per sentirsi dire una cosa già decisa.
  /** Le due scritture indipendenti, lette insieme: disegno e nome. */
  const pipeline = useCallback(
    (attesoDisegno: number, attesoNome: number) => [
      {
        atteso: attesoDisegno,
        confermato: savedSeqRef.current,
        fallito: falliteSeqRef.current,
      },
      {
        atteso: attesoNome,
        confermato: nomeOkRef.current,
        fallito: nomeFallitoRef.current,
      },
    ],
    [],
  );

  const eSporco = useCallback(
    () =>
      eSporcoInsieme(pipeline(saveSeqRef.current, nomeSeqRef.current)),
    [pipeline],
  );

  /**
   * Aspetta che le due scritture abbiano un esito, e lo dice per intero.
   *
   * ⚠️ ALLO SCADERE NON SI DICE «FALLITO». Una richiesta ancora in volo non è
   * una richiesta fallita: dirlo autorizzerebbe «Riprova» a spedirne una
   * seconda mentre la prima è ancora viva. Si dice «ambiguo», che è la
   * verità, e chi mostra la finestra si comporta di conseguenza.
   */
  const attendiEsito = useCallback(async (): Promise<EsitoAttesa> => {
    const attesoDisegno = saveSeqRef.current;
    const attesoNome = nomeSeqRef.current;
    const scadenza = Date.now() + 15_000;
    for (;;) {
      const esito = esitoComplessivo(pipeline(attesoDisegno, attesoNome));
      if (esito !== "in-corso") return esito;
      if (Date.now() >= scadenza) return "ambiguo";
      await new Promise((resolve) => window.setTimeout(resolve, 100));
    }
  }, [pipeline]);

  // Il ponte dei comandi MCP vuole un sì/no: l'ambiguo, per lui, non è un sì.
  const waitForPersistence = useCallback(
    async () => (await attendiEsito()) === "salvato",
    [attendiEsito],
  );

  useWindowEvents({
    isDirty: eSporco,
    flush: () => {
      // ⚠️ ANCHE IL NOME. Il conto dello sporco comprende la rinomina, quindi
      // chiudere o ricaricare con un titolo ancora nel debounce lo perdeva:
      // l'avviso del browser compariva — giustamente — ma il mezzo secondo di
      // attesa non veniva scaricato, e il titolo restava nella scheda che si
      // stava chiudendo.
      debouncedSave.flush();
      rinominaDebounced.flush();
    },
  });

  // ── I QUATTRO PEZZI CHE L'USCITA CHIEDE ALL'EDITOR ───────────────────────
  // Nessuno di loro inventa una persistenza nuova: sono la stessa strada del
  // salvataggio automatico, percorsa quando lo chiede una persona invece del
  // debounce.
  const router = useRouter();

  /**
   * La rinomina, che è una scrittura come le altre e da oggi si conta come
   * tale (P1-4).
   *
   * ⚠️ Prima passava da `mutate({name})` senza nessun callback: non entrava
   * nel conto dello sporco, quindi Home usciva mentre il nome era ancora per
   * strada — e chi rinominava e usciva subito ritrovava il vecchio nome. E,
   * peggio, quella `mutate` **staccava l'osservatore** del salvataggio in
   * volo (vedi il commento sopra `spedisci`): rinominare rompeva il
   * salvataggio del disegno.
   */
  const spedisciNomeRef = useRef<
    ((nome: string, seq: number) => Promise<void>) | null
  >(null);

  /**
   * Spedisce il nome, UNA RICHIESTA PER VOLTA.
   *
   * ── ⚠️ IL DIFETTO CHE CHIUDE (revisione severa del 14/8) ──
   * Con due rinomine in volo insieme, l'ordine di arrivo al server lo decide
   * la rete: la lenta «A» puo' atterrare DOPO la veloce «B» e rimettere il
   * nome vecchio. E il client, che conta solo le conferme, si dichiarerebbe
   * pulito con il titolo sbagliato sul server — il tipo di bugia che si
   * scopre il giorno dopo, riaprendo il progetto.
   *
   * Qui ne parte una sola: se ne arriva un'altra mentre la prima e' per
   * strada, si tiene da parte **l'ultima** e si spedisce quando la prima ha
   * finito. Serializzato cosi', «vince la piu' recente» e' una proprieta' del
   * codice, non una speranza sui tempi di rete.
   */
  const spedisciNome = useCallback(
    async (nome: string, seq: number) => {
      if (nomeInVoloRef.current) {
        // Sempre e solo l'ultima: le intermedie non servono a nessuno, e la
        // sequenza alta le copre gia' nel conto dello sporco.
        nomeInCodaRef.current = { nome, seq };
        return;
      }
      nomeInVoloRef.current = true;
      const epoca = epocaRef.current;
      const controllore = new AbortController();
      inVoloRef.current.add(controllore);
      try {
        if (epoca !== epocaRef.current) {
          nomeFallitoRef.current = Math.max(nomeFallitoRef.current, seq);
          return;
        }
        // Stessa fila del disegno: se il disegno sta gestendo un conflitto,
        // questa rinomina aspetta che abbia finito invece di spostargli il
        // riferimento sotto i piedi.
        const risposta = await inCatena(() => {
          // Stessa guardia, letta quando la fila arriva a noi: fra
          // l'accodamento e adesso puo' essere passata un'uscita.
          if (epoca !== epocaRef.current) throw new Error("abbandonata");
          return mutateNomeRef.current({
            name: nome,
            segnale: controllore.signal,
          });
        });
        nomeOkRef.current = Math.max(nomeOkRef.current, seq);
        // Il nome cambia `updatedAt` sul server: senza questa riga il
        // salvataggio successivo del disegno arriverebbe con un riferimento
        // vecchio e si prenderebbe un conflitto che abbiamo creato noi.
        aggiornaRiferimento(
          riferimentoInMillisecondi(
            (risposta as { data?: { updatedAt?: string } })?.data?.updatedAt,
          ),
        );
      } catch {
        // Vale sia per un guasto sia per un annullamento di chi sta uscendo:
        // in entrambi i casi questo nome non risulta scritto da noi. La
        // differenza la fa il messaggio, e quello lo mostra `useUpdateProject`,
        // che tace sugli annullamenti.
        nomeFallitoRef.current = Math.max(nomeFallitoRef.current, seq);
      } finally {
        inVoloRef.current.delete(controllore);
        nomeInVoloRef.current = false;
        const inCoda = nomeInCodaRef.current;
        nomeInCodaRef.current = null;
        if (inCoda) void spedisciNomeRef.current?.(inCoda.nome, inCoda.seq);
      }
    },
    [inCatena],
  );
  spedisciNomeRef.current = spedisciNome;

  // ⚠️ UNO SOLO, PER TUTTA LA VITA DEL COMPONENTE. Legge la funzione dal
  // riferimento, quindi non ha dipendenze e non si ricrea mai: il timer che
  // parte con il primo carattere e' lo stesso che si spegne con l'ultimo.
  const rinominaDebounced = useMemo(
    () =>
      debounce((nome: string, seq: number) => {
        void spedisciNomeRef.current?.(nome, seq);
      }, 500),
    [],
  );
  // Smontando l'editor un timer in sospeso spedirebbe un nome da una pagina
  // che non c'e' piu'.
  useEffect(() => () => rinominaDebounced.cancel(), [rinominaDebounced]);

  /**
   * Il titolo mentre lo si scrive.
   *
   * ⚠️ SPORCO SUBITO, NON AL PRIMO INVIO (revisione severa del 14/8). Prima la
   * rinomina partiva solo quando il campo perdeva il fuoco: chi scriveva un
   * nome e premeva Home nello stesso momento usciva con il nome vecchio, e
   * nessuno glielo diceva. Adesso la sequenza avanza al primo carattere — da
   * quell'istante il progetto e' sporco — e la spedizione aspetta mezzo
   * secondo come fa il disegno, cosi' non parte una PATCH per lettera.
   */
  const bozzaNome = useCallback(
    (nome: string) => {
      // ⚠️ IL VUOTO NON È UN NOME, E NON SI IGNORA IN SILENZIO.
      // Svuotando il campo, prima non partiva niente: sullo schermo il titolo
      // spariva, sul server e nella copia di soccorso restava quello vecchio,
      // e le due cose divergevano senza che nessuno lo dicesse. Qui si sceglie
      // esplicitamente: il vuoto NON si spedisce, e il campo torna all'ultimo
      // titolo valido quando si esce da lì (vedi `rinomina`). Un progetto
      // senza nome non è una funzione richiesta da nessuno.
      if (!nome.trim()) return;
      armaProtezione();
      nomeProgetto.current = nome.trim();
      if (demo || eOspite) return;
      nomeSeqRef.current += 1;
      rinominaDebounced(nomeProgetto.current, nomeSeqRef.current);
    },
    [armaProtezione, demo, eOspite, rinominaDebounced],
  );

  /**
   * Invio o uscita dal campo: si spedisce adesso, senza aspettare.
   * Torna il titolo da rimettere nel campo — l'ultimo valido — così chi ha
   * cancellato tutto non resta con una casella vuota che non corrisponde a
   * niente.
   */
  const rinomina = useCallback(
    (nome: string) => {
      const pulito = nome.trim();
      // ⚠️ SI REGISTRA SOLO SE E' DAVVERO CAMBIATO. `onChange` ha gia'
      // allocato la sequenza per questo testo: rifarlo qui ne creava una
      // seconda per la STESSA scrittura, e quella in piu' non veniva mai
      // confermata da nessuno — il progetto restava sporco per sempre.
      if (pulito && pulito !== nomeProgetto.current) bozzaNome(pulito);
      rinominaDebounced.flush();
      return nomeProgetto.current;
    },
    [bozzaNome, rinominaDebounced],
  );

  /**
   * «Riprova». `save(true)` rifà passare il documento di ADESSO da
   * `queueSave`, quindi la sequenza avanza e l'attesa ha un bersaglio nuovo;
   * `flush` lo spedisce senza aspettare il mezzo secondo. Il `true` dice che
   * non è una modifica: un tentativo di rete non deve creare un passo di
   * Annulla.
   */
  const riprovaSalvataggio = useCallback(() => {
    // ⚠️ Niente `?.save?.(…)`: con l'optional chiamare un metodo che non esiste
    // non e' un errore, e «Riprova» diventerebbe un pulsante che non fa NIENTE
    // senza dirlo. È successo davvero — `save` era dichiarato nel tipo ma non
    // stava nell'oggetto. Se l'editor non c'e' si esce di qui e basta:
    // l'attesa non vedra' nessuna sequenza nuova e mostrera' di nuovo la
    // scelta, che e' la verita'.
    const salva = editorRef.current?.save;
    if (typeof salva === "function") {
      salva(true);
      debouncedSave.flush();
    }
    // ⚠️ E si rimanda anche il NOME, se è lui a essere rimasto indietro.
    // Senza, un progetto con la rinomina fallita non si sarebbe più potuto
    // salvare: «Riprova» avrebbe rispedito il disegno, la sequenza del nome
    // sarebbe rimasta fallita, e l'attesa avrebbe risposto «fallito» per
    // sempre — un editor da cui si esce solo perdendo qualcosa.
    if (nomeOkRef.current < nomeSeqRef.current && nomeProgetto.current) {
      rinomina(nomeProgetto.current);
    }
  }, [debouncedSave, rinomina]);

  /**
   * «Scarica una copia»: il PROGETTO intero, tutte le pagine, nella stessa
   * busta che il server riceve a ogni salvataggio — e che «File → Apri»
   * rilegge. Nessun secondo formato e nessun secondo posto dove mettere i
   * progetti.
   *
   * ⚠️ NON È `saveJson`. Quello esporta il foglio aperto, e come copia di
   * sicurezza di un progetto a più pagine sarebbe stato peggio di niente: un
   * file che sembra un salvataggio e ne contiene una fetta.
   *
   * ⚠️ L'avviso di riuscita esce DOPO, e solo se non è stato sollevato niente:
   * un «scaricato» stampato prima del file sarebbe la falsa conferma che
   * questa funzione esiste per non dare.
   */
  const scaricaCopia = useCallback(async () => {
    // ── ⚠️ IN DEMO LA COPIA DI SOCCORSO NON È UNA SCAPPATOIA (voce 105) ──
    // La voce 108 offre «Scarica una copia» a chi non riesce a salvare un
    // progetto VERO: è una rete di sicurezza sul lavoro di un abbonato. In
    // demo sarebbe stata l'ennesima via per portare fuori il risultato senza
    // registrarsi — cioè proprio quello che la voce 105 chiude, riaperto
    // dalla porta di servizio, e per giunta nel punto in cui la persona è
    // più disposta a cliccare qualunque cosa pur di non perdere il lavoro.
    //
    // ⚠️ E SERVE ANCHE SE LA FINESTRA NON OFFRE PIÙ QUELLA RIGA. Senza
    // questa guardia il file non uscirebbe comunque — lo ferma
    // `downloadFile` — ma `esporta()` non solleva niente, quindi qui sotto
    // sarebbe comparso «Copia scaricata»: una conferma falsa, che è peggio
    // di un divieto.
    const { toast } = await import("sonner");
    try {
      const esporta = editorRef.current?.esportaProgetto;
      if (!esporta) throw new Error("editor-non-pronto");
      esporta(nomeProgetto.current);
      toast.success(t("editor.exit.downloaded"));
    } catch {
      toast.error(t("editor.exit.downloadFailed"));
    }
  }, [t]);

  const uscita = useUscitaSicura({
    demo,
    preparaRegistrazione: () => import("../utils/trial-draft").then((m) => m.prepareTrialRegistration(editorRef.current, nomeProgetto.current)),
    eSporco,
    avviaSalvataggio: () => {
      debouncedSave.flush();
      rinominaDebounced.flush();
    },
    riprovaSalvataggio,
    attendiSalvataggio: attendiEsito,
    /**
     * Butta via ciò che non è ancora partito e smette di aspettare ciò che è
     * già in volo.
     *
     * ⚠️ NON GARANTISCE CHE IL SERVER NON ABBIA SCRITTO, e il commento
     * precedente diceva il contrario: «interrompe davvero». Falso. `abort()`
     * chiude la richiesta **dal lato del browser**; se i byte erano già
     * arrivati, il server la esegue lo stesso e noi non lo sapremo mai. È
     * comunque meglio del solo `cancel()` di prima — quello lasciava partire
     * anche ciò che era ancora in coda — ma il limite va scritto qui e detto
     * all'utente: per questo il testo dell'uscita è `leaveMaybe`, «non
     * possiamo promettere né che siano salvate né che siano perse», e non
     * «andranno perse».
     */
    abbandonaSalvataggio: () => {
      // ⚠️ PRIMA DI TUTTO l'epoca: da questo istante nessun lavoro gia' in
      // coda parte piu', nemmeno quello che aspetta dietro a un altro.
      epocaRef.current += 1;
      debouncedSave.cancel();
      rinominaDebounced.cancel();
      nomeInCodaRef.current = null;
      for (const controllore of inVoloRef.current) controllore.abort();
      inVoloRef.current.clear();
    },
    scaricaCopia,
    vaiA: (destinazione) => router.push(destinazione),
  });

  // ── LA GUARDIA SUL TASTO INDIETRO (P0-2) ─────────────────────────────────
  // Vedi la spiegazione lunga in `utils/uscita-sicura.ts`. Qui c'è solo il
  // cablaggio: si arma alla prima modifica, e a ogni `popstate` rimette la
  // sentinella e passa la parola al cancello.
  const uscitaRef = useRef(uscita);
  uscitaRef.current = uscita;

  useEffect(() => {
    const suIndietro = () => {
      if (
        decidiSuIndietro({
          sentinellaArmata: sentinellaRef.current,
          uscitaAutorizzata: uscitaAutorizzataRef.current,
        }) === "lascia-passare"
      ) {
        // ⚠️ Senza il controllo sulla sentinella, un Indietro legittimo su un
        // progetto mai modificato veniva trattenuto e rimesso: la persona
        // restava chiusa nell'editor. Difetto scritto e tolto il 14/8.
        return;
      }
      // Si rimette la voce consumata: la pagina non si muove finché il
      // cancello non ha deciso.
      window.history.pushState(null, "", window.location.href);
      uscitaRef.current.chiediUscita(async () => {
        uscitaAutorizzataRef.current = true;
        window.history.go(passiIndietro(true));
      });
    };
    window.addEventListener("popstate", suIndietro);
    return () => window.removeEventListener("popstate", suIndietro);
  }, []);

  const [activeTool, setActiveTool] = useState<ActiveTool>("select");
  const [mobilePropertiesOpen, setMobilePropertiesOpen] = useState(false);
  // Menu tasto destro (Fase 3)
  // VOCE 226: la visibilita' dei tre pannelli (pagine, dock, barra), scelta
  // ricordata e condivisa fra i componenti.
  const { panels } = useEditorPanels();
  const [ctxMenu, setCtxMenu] = useState<{
    x: number;
    y: number;
    hasTarget: boolean;
    targetIsImage: boolean;
  } | null>(null);

  // VOCE 224: la cornice sotto il puntatore mentre si trascina una foto — il
  // velo che dice «finira' qui». E' stato React, MAI un campo sugli oggetti:
  // il sondaggio fotografa il canvas a ogni giro e lo spedirebbe come gesto.
  const [cellaTrascinata, setCellaTrascinata] = useState<fabric.Object | null>(null);

  // ⚠️ Il progetto attivo NON si imposta più qui: vive nello stesso
  // `useLayoutEffect` che accende il divieto della demo. Il perché — una
  // corsa vera fra progetto reale e demo — è scritto lassù.

  const onClearSelection = useCallback(() => {
    if (editorPluginRequiresSelection(activeTool)) {
      setActiveTool("select");
    }
  }, [activeTool]);

  // ── VOCE 229: il cursore della collaborazione viaggia col salvataggio ────
  // Parte da quello scritto nella busta caricata (0 per le buste vecchie) e
  // avanza SOLO quando il sondaggio dichiara la tela consolidata: così ogni
  // json salvato dice il vero su quanta storia riflette, e chi riapre non si
  // fa contraddire dalla storia vecchia (la foto cancellata che tornava).
  // useState con inizializzatore: il parse della busta si paga una volta.
  const [cursoreCollabIniziale] = useState(() =>
    cursoreCollaborazioneSalvato(initialData.json),
  );
  const cursoreCollabRef = useRef(cursoreCollabIniziale);
  const leggiCursoreCollab = useCallback(() => cursoreCollabRef.current, []);

  const { init, editor } = useEditor({
    defaultState: initialData.json,
    defaultWidth: initialData.width,
    defaultHeight: initialData.height,
    clearSelectionCallback: onClearSelection,
    saveCallback: queueSave,
    collabCursore: leggiCursoreCollab,
  });

  // ── 144-C: IL CURSORE DICE COSA FA IL PROSSIMO CLIC ──
  // A ogni cambio di tool la mappa in `cursori-tool.ts` scrive
  // `defaultCursor`/`hoverCursor`/`freeDrawingCursor` sulla tela, e al ritorno
  // a «select» rimette quelli di riposo. La logica è in un modulo puro e
  // provato; qui resta solo il cablaggio sul tool attivo.
  useEffect(() => {
    if (!editor) return;
    applicaCursoriTool(editor.canvas, activeTool);
  }, [editor, activeTool]);
  useMcpCommandBridge({
    editor,
    projectId: initialData.id,
    enabled: !demo,
    waitForPersistence,
  });
  editorRef.current = editor;

  const onChangeActiveTool = useCallback((tool: ActiveTool) => {
    const nextPlugin = getEditorPlugin(tool);
    const currentPlugin = getEditorPlugin(activeTool);
    if (nextPlugin?.canvasMode === "draw") {
      editor?.enableDrawingMode();
    }

    if (currentPlugin?.canvasMode === "draw") {
      editor?.disableDrawingMode();
    }

    if (tool === activeTool) {
      return setActiveTool("select");
    }

    setActiveTool(tool);
  }, [activeTool, editor]);

  // ── Strumento richiesto dalla URL (27/7, `?strumento=`) ──────────────────
  // Passa da `onChangeActiveTool`, non da `setActiveTool`: è la stessa strada
  // del clic, quindi la modalità disegno si accende come deve invece di
  // mostrare un pannello su un foglio che non disegna.
  //
  // Aspetta che `editor` esista — prima di allora quella strada non potrebbe
  // accendere niente — e si disarma dopo il primo colpo: `onChangeActiveTool`
  // cambia identità a ogni cambio di strumento, e senza il fermo l'effetto
  // riaprirebbe il pannello che l'utente ha appena chiuso.
  const toolFromUrlDone = useRef(false);
  useEffect(() => {
    if (toolFromUrlDone.current || !toolIniziale || !editor) return;
    toolFromUrlDone.current = true;
    onChangeActiveTool(toolIniziale);
  }, [editor, toolIniziale, onChangeActiveTool]);

  // ── Scorciatoie da tastiera per strumenti/pannelli (Marco 19/7) ──────────
  // Le combinazioni con Ctrl (annulla, copia, ordine livelli…) vivono in
  // use-hotkeys. Qui stanno i tasti "strumento" a lettera singola stile
  // Canva/Photoshop, con le stesse difese: mai mentre si digita in un campo
  // o si edita un testo sul foglio. Alt+1 apre i Livelli (come nel menu destro).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) return; // le combo Ctrl le gestisce use-hotkeys
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (["INPUT", "TEXTAREA"].includes(target.tagName) ||
          target.isContentEditable)
      ) {
        return;
      }
      // non intromettersi mentre si scrive dentro un testo del foglio
      const active = editor?.canvas?.getActiveObject() as any;
      if (active?.isEditing) return;

      // Alt+1 → pannello Livelli
      if (e.altKey && e.key === "1") {
        e.preventDefault();
        onChangeActiveTool("layers");
        return;
      }
      // VOCE 226: i pannelli si nascondono anche da tastiera
      if (e.altKey && (e.key === "p" || e.key === "P")) {
        e.preventDefault();
        toggleEditorPanel("pagine");
        return;
      }
      if (e.altKey && (e.key === "n" || e.key === "N")) {
        e.preventDefault();
        toggleEditorPanel("dock");
        return;
      }
      if (e.altKey && (e.key === "b" || e.key === "B")) {
        e.preventDefault();
        toggleEditorPanel("barra");
        return;
      }
      if (e.altKey) return; // altre combinazioni Alt: non nostre

      switch (e.key.toLowerCase()) {
        case "v": // strumento selezione (sposta)
          onChangeActiveTool("select");
          break;
        case "t": // testo
          onChangeActiveTool("text");
          break;
        case "r": // rettangolo
          editor?.addRectangle();
          break;
        case "c": // cerchio
          editor?.addCircle();
          break;
        case "l": // linea
          editor?.addLine();
          break;
        default:
          return;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editor, onChangeActiveTool]);

  // ── Incolla di SISTEMA (Ctrl+V come Canva): immagini e testo copiati
  // ovunque finiscono sul foglio; il marcatore riconosce le copie interne.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (!editor) return;
      const target = e.target as HTMLElement | null;
      // non intrometterti mentre si scrive (input, textarea, testo in modifica)
      if (
        target &&
        (["INPUT", "TEXTAREA"].includes(target.tagName) ||
          target.isContentEditable)
      ) {
        return;
      }
      const dt = e.clipboardData;
      if (!dt) return;

      // ── ⚠️ L'INCOLLA ASPETTATO VIENE PRIMA, E SOLO SE QUALCUNO L'HA CHIESTO ──
      // Chi ha scelto «Riempi con immagine… → Dagli appunti» in un browser che
      // non concede il permesso di lettura sta aspettando proprio questo tasto:
      // qui la foto entra DENTRO la forma invece di finirci sopra.
      //
      // ⚠️ E CTRL+V DA SOLO NON CAMBIA. `attesaIncollaInCorso()` e' falso in
      // ogni altro istante — l'attesa si accende solo dal menu, dura trenta
      // secondi e si spegne con Esc — quindi sotto questo blocco resta intatto
      // il comportamento che la gente conosce: una foto NUOVA sul foglio.
      // Dirottare una scorciatoia conosciuta sarebbe stato il modo piu' veloce
      // e il piu' sbagliato di aggiungere una sorgente.
      if (attesaIncollaInCorso()) {
        e.preventDefault();
        const aspettati = Array.from(dt.items ?? []);
        const elemento = aspettati.find((i) => i.type.startsWith("image/"));
        const foto =
          elemento?.getAsFile() ??
          Array.from(dt.files ?? []).find((f) => f.type.startsWith("image/"));
        if (foto) {
          const lettore = new FileReader();
          lettore.onload = () =>
            consegnaIncolla(
              typeof lettore.result === "string" ? lettore.result : null,
            );
          lettore.onerror = () => consegnaIncolla(null);
          lettore.readAsDataURL(foto);
          return;
        }
        // Stessa cortesia del ramo normale: certi programmi mettono la foto
        // solo dentro un `text/html`. Un `blob:` di un'altra pagina invece non
        // si carica mai, e vale come «niente foto».
        const marcato = dt.getData("text/html");
        const trovato = marcato?.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1];
        consegnaIncolla(trovato && !trovato.startsWith("blob:") ? trovato : null);
        return;
      }

      // 1) immagine copiata (screenshot, "copia immagine" dal web, file)
      const items = Array.from(dt.items ?? []);
      const imgItem = items.find((i) => i.type.startsWith("image/"));
      const file =
        imgItem?.getAsFile() ??
        Array.from(dt.files ?? []).find((f) => f.type.startsWith("image/"));
      if (file) {
        e.preventDefault();
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === "string") {
            // Voce 180: il file trascinato non puo' entrare in silenzio — lo
            // stesso corridoio dell'incolla remoto, toast solo al fallimento.
            void shrinkDataUrl(reader.result).then((s) =>
              annunciaDopoInserimento({
                inserisci: () => editor.addImage(s),
                riuscito: () => {},
                fallito: async (errore) => {
                  console.error("[trascina-file]", errore);
                  const { toast } = await import("sonner");
                  toast.error(t("toast.errorRetry"));
                },
              }),
            );
          }
        };
        reader.readAsDataURL(file);
        return;
      }

      // 1b) HTML negli appunti (Canva & co.: alcuni elementi arrivano solo
      // come text/html con dentro un <img>): estrai il src e aggiungilo
      const html = dt.getData("text/html");
      if (html) {
        const m = html.match(/<img[^>]+src=["']([^"']+)["']/i);
        if (m && m[1] && !m[1].startsWith("blob:")) {
          e.preventDefault();
          const src = m[1];
          if (src.startsWith("data:image/")) {
            // Voce 180: anche l'HTML incollato con dentro un data URL passa
            // dal corridoio — niente piu' inserimenti muti in questo blocco.
            void shrinkDataUrl(src).then((s) =>
              annunciaDopoInserimento({
                inserisci: () => editor.addImage(s),
                riuscito: () => {},
                fallito: async (errore) => {
                  console.error("[incolla-html]", errore);
                  const { toast } = await import("sonner");
                  toast.error(t("toast.errorRetry"));
                },
              }),
            );
          } else {
            // ⚠️ Sorgente REMOTA: e' un caricamento vero, non un dato che sta
            // gia' negli appunti, e un fallimento non lo diceva nessuno
            // (voce 95). Dal 18/8 anche i due rami locali accanto passano dal
            // corridoio (voce 180): il silenzio andava bene finche' un
            // trascinamento poteva sparire senza spiegazione.
            void annunciaDopoInserimento({
              inserisci: () => editor.addImage(src),
              riuscito: () => {},
              fallito: async (errore) => {
                console.error("[incolla]", errore);
                const { toast } = await import("sonner");
                // Non c'è stato nessun caricamento sul nostro spazio: a fallire
                // è il piazzamento, e il messaggio deve dire quello.
                toast.error(t("toast.errorRetry"));
              },
            });
          }
          return;
        }
      }

      const text = dt.getData("text/plain");
      // 2) copia INTERNA (elemento dell'editor)
      if (text === INTERNAL_CLIP_MARKER) {
        e.preventDefault();
        editor.onPaste();
        return;
      }
      // 3) testo copiato da fuori → casella di testo. MULTI-RIGA (es. un
      // progetto Canva copiato: arriva solo il testo, senza layout): ogni
      // riga diventa un TEXTBOX SEPARATO impilato, ricomponibile — molto
      // meglio di un blocco unico (segnalazione Marco 18/7).
      if (text && text.trim()) {
        e.preventDefault();
        const lines = text
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean);
        if (lines.length >= 3 && lines.length <= 14) {
          const ws = editor.getWorkspace();
          const baseTop = (ws?.top ?? 0) + 80;
          const baseLeft = (ws?.left ?? 0) + 60;
          lines.forEach((ln, i) => {
            editor.addText(ln.slice(0, 200), {
              fontSize: i === 0 ? 54 : 34,
              width: 560,
            });
            const o = editor.canvas.getActiveObject();
            if (o) {
              o.set({ top: baseTop + i * 78, left: baseLeft });
              o.setCoords();
            }
          });
          editor.canvas.discardActiveObject();
          editor.canvas.requestRenderAll();
        } else {
          editor.addText(text.trim().slice(0, 2000), { fontSize: 40, width: 480 });
        }
      }
    };

    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
    // `t` entra fra le dipendenze da quando l'incolla di una sorgente
    // remota puo' dire che non e' arrivata (voce 95): e' memoizzato su
    // lingua+dizionario, quindi l'ascoltatore si riaggancia solo li'.
  }, [editor, t]);

  // Controllo ortografico (18/7, priorità Marco): motore lazy in chunk
  // separato, dizionari self-hostati. Onde rosse + correzioni nel menu.
  useEffect(() => {
    if (!editor?.canvas) return;
    import("@/lib/spell-engine")
      .then((m) => m.attachSpellcheck(editor.canvas))
      .catch(() => {});
  }, [editor?.canvas]);

  // ── VOCE 134: il sondaggio della collaborazione simultanea (tappa A) ─────
  // Motore lazy come lo spellcheck: chunk separato, niente peso sul bundle
  // iniziale. Dipendenze [canvas, id, demo] e NON [editor]: l'editor viene
  // ricostruito a ogni salvataggio e il ciclo non deve rismontarsi (gotcha
  // del 26/7 sui pannelli agganciati a `editor`).
  const [presenti, setPresenti] = useState<Array<{ userId: string; nome: string }>>([]);
  const canvasPerSondaggio = editor?.canvas;
  useEffect(() => {
    if (!canvasPerSondaggio || demo) return;
    let stacca: (() => void) | undefined;
    let vivo = true;
    import("@/features/editor/utils/sondaggio-progetto")
      .then((m) => {
        if (!vivo) return;
        // Il passo si può accorciare SOLO in sviluppo/E2E (stesso cancello
        // dell'esposizione di `__ed`): le prove non aspettano 2,5 s a giro.
        const passoDiProva =
          (process.env.NODE_ENV === "development" ||
            process.env.NEXT_PUBLIC_E2E === "true") &&
          typeof (window as unknown as { __SONDAGGIO_MS__?: unknown }).__SONDAGGIO_MS__ === "number"
            ? (window as unknown as { __SONDAGGIO_MS__: number }).__SONDAGGIO_MS__
            : undefined;
        stacca = m.attaccaSondaggio(canvasPerSondaggio, initialData.id, {
          onPresenti: setPresenti,
          // VOCE 248: l'ospite parla con la rotta del suo gettone.
          via: ospiteRef.current?.via,
          nome: ospiteRef.current?.nome,
          onSolaLettura: (motivo) => ospiteRef.current?.onSolaLettura(motivo),
          intervalloMs: passoDiProva,
          // VOCE 229: le due memorie si riconciliano all'apertura, e il
          // cursore consolidato torna qui per finire nella busta salvata.
          cursoreSalvato: cursoreCollabRef.current,
          onCursoreConsolidato: (cursore) => {
            cursoreCollabRef.current = cursore;
          },
          // VOCE 229 (seconda metà): la tela mostra UNA pagina, e il
          // sondaggio deve saperlo — via ref, non via `editor` (che cambia
          // identità a ogni salvataggio e rismonterebbe il ciclo).
          pagina: () => editorRef.current?.paginaSondaggio() ?? null,
        });
      })
      .catch(() => {});
    return () => {
      vivo = false;
      stacca?.();
    };
  }, [canvasPerSondaggio, demo, initialData.id, ospite?.via, ospite?.nome]);

  // Hook di test: disponibile in sviluppo e nel build isolato di GitHub
  // Actions. Vercel non imposta NEXT_PUBLIC_E2E, quindi nel prodotto il ramo
  // resta morto e l'editor non viene esposto su window.
  useEffect(() => {
    if (
      (process.env.NODE_ENV === "development" ||
        process.env.NEXT_PUBLIC_E2E === "true") &&
      editor
    ) {
      window.__ed = editor;
      window.__fabric = fabric;
      // ⚠️ SOLO E2E/dev: la diagnostica del video sulla tela (voce 159).
      // Serve alle prove in browser, che altrimenti non possono leggere lo
      // stato interno del battito di rendering.
      import("@/features/editor/utils/editor-video")
        .then((m) => (window.__video159 = m.diagnosticaVideo))
        .catch(() => {});
      window.__shrink = shrinkDataUrl;
      // hook di test OCR (motore self-hostato, verificabile offline)
      import("@/lib/ocr-engine")
        .then((m) => (window.__ocr = m.ocrRecognize))
        .catch(() => {});
      // hook di test inpaint/grab (Gomma Magica e Magic Grab)
      import("@/lib/inpaint")
        .then((m) => (window.__inpaint = m))
        .catch(() => {});
      // hook di test scontorno (guardia di regressione del fix "could not be
      // decoded": il flusso UI ora degrada con grazia e non mostra più
      // l'errore grezzo del motore)
      import("@/lib/remove-bg")
        .then((m) => (window.__removeBg = m.removeBackground))
        .catch(() => {});
      // hook di test cancello qualità OCR (fix "poster spalmato" 21/7)
      import("@/lib/magic-layers")
        .then((m) => {
          window.__mlGate = m.filterOcrBlocks;
          // motore testo completo (OCR+gate+sfondo): per le prove con
          // immagini realistiche — "fai le prove prima" (Marco, 21/7)
          window.__decompose = m.decomposeFlatImage;
        })
        .catch(() => {});
    }
  }, [editor]);

  const canvasRef = useRef(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = new fabric.Canvas(canvasRef.current, {
      controlsAboveOverlay: true,
      preserveObjectStacking: true,
    });

    // `init` ora installa il testo-nella-forma in modo differito e restituisce
    // il suo smontaggio: si chiama PRIMA di `canvas.dispose()` così i gestori
    // (e la transazione del canvas) si staccano sul canvas ancora vivo, e
    // l'installazione si annulla se il modulo arriva dopo lo smontaggio.
    const smontaShapeText = init({
      initialCanvas: canvas,
      initialContainer: containerRef.current!,
    });

    return () => {
      smontaShapeText?.();
      canvas.dispose();
    };
  }, [init]);

  // Bug 3 (Marco 23/7): ZOOM A DUE DITA (pinch) su mobile. Il contenitore ha
  // `touch-none`, quindi gestiamo noi il gesto: due dita → zoom del canvas verso
  // il punto medio delle dita, con limiti 0.2×–5×. Con un dito lasciamo fare a
  // fabric (spostare/selezionare).
  useEffect(() => {
    const el = containerRef.current;
    const canvas = editor?.canvas;
    if (!el || !canvas) return;

    let lastDist = 0;
    const distance = (t: TouchList) =>
      Math.hypot(
        t[0].clientX - t[1].clientX,
        t[0].clientY - t[1].clientY,
      );

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        lastDist = distance(e.touches);
        canvas.selection = false; // niente selezione a rettangolo durante il pinch
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 2) return;
      e.preventDefault();
      const d = distance(e.touches);
      if (!lastDist) {
        lastDist = d;
        return;
      }
      const ratio = d / lastDist;
      lastDist = d;
      let zoom = canvas.getZoom() * ratio;
      zoom = Math.min(Math.max(zoom, 0.2), 5);
      const rect = el.getBoundingClientRect();
      const cx = (e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left;
      const cy = (e.touches[0].clientY + e.touches[1].clientY) / 2 - rect.top;
      canvas.zoomToPoint(new fabric.Point(cx, cy), zoom);
      canvas.requestRenderAll();
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) {
        lastDist = 0;
        canvas.selection = true;
      }
    };

    // ── VOCE 309, tranche 2 (incarico 243): CTRL/⌘+ROTELLA zooma attorno al
    // puntatore, come Canva e come il pizzico. ⚠️ D2: la rotella NUDA resta
    // com'è oggi (niente): il pan a rotella è fuori territorio. ⚠️ La guardia
    // __patShift: la foto dentro la forma possiede la rotella
    // (editor-shape-image) e il suo stopPropagation non fa arrivare l'evento
    // fin qui: la guardia è la cintura. ⚠️ preventDefault: senza, Ctrl+rotella
    // ingrandisce la PAGINA.
    const onWheelZoom = (evento: WheelEvent) => {
      if (!(evento.ctrlKey || evento.metaKey)) return;
      if ((canvas as unknown as { __patShift?: boolean }).__patShift) return;
      evento.preventDefault();
      const rect = el.getBoundingClientRect();
      zoomAlPunto(
        canvas,
        new fabric.Point(
          evento.clientX - rect.left,
          evento.clientY - rect.top,
        ),
        zoomDopoRotella(canvas.getZoom(), evento.deltaY),
      );
      canvas.requestRenderAll();
    };
    el.addEventListener("wheel", onWheelZoom, { passive: false });

    // ── VOCE 309, tranche 2 (incarico 243): il DOPPIO CLIC sul foglio vuoto
    // torna al 100 % attorno al punto cliccato. I quattro ascoltatori
    // esistenti tengono i loro bersagli; il clic singolo sulla percentuale
    // fa già 100 % (D3: un doppio lì sarebbe due clic uguali).
    const onDoppioClicZoom = (evento: fabric.IEvent) => {
      const bersaglio = evento.target;
      if (bersaglio && bersaglio.name !== "clip") return;
      const puntatore = canvas.getPointer(evento.e);
      zoomAlPunto(canvas, { x: puntatore.x, y: puntatore.y }, 1);
      canvas.requestRenderAll();
    };
    canvas.on("mouse:dblclick", onDoppioClicZoom);

    el.addEventListener("touchstart", onTouchStart, { passive: false });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd);
    el.addEventListener("touchcancel", onTouchEnd);
    return () => {
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("touchcancel", onTouchEnd);
      el.removeEventListener("wheel", onWheelZoom);
      canvas.off("mouse:dblclick", onDoppioClicZoom);
    };
  }, [editor]);

  return (
    // `data-tocco-comodo`: su telefono i comandi non scendono sotto i 44px.
    // La regola e le sue eccezioni stanno in `globals.css`.
    <div data-tocco-comodo className="flex h-[100dvh] min-w-0 flex-col overflow-hidden">
      {/* 374: `documento` dice all'export chi è il documento (unità,
          densità, misura in px) perché il PDF carta esca alla qualità
          giusta; per i px il valore non cambia nulla. */}

      <Navbar

          onSaveNow={() => { (editorRef.current ?? editor)?.save?.(true); debouncedSave.flush();
            // VOCE 146: «Salva ora» passa dalla STESSA coda dell'autosalvataggio
            // (una PATCH per volta, mai in parallelo), ma non aspetta i 500 ms
            // del debounce: il clic dice «adesso». `save(true)` fotografa il
            // canvas adesso e lo mette in coda, `flush` lo spedisce subito;
            // se non c'e' niente in coda, `flush` non fa niente — nessuna
            // richiesta inventata. ⚠️ Niente `??`: `save` torna void, quindi
            // il vecchio `a ?? b` invocava ENTRAMBE le vie. La chiamata e il
            // flush stanno sulla PRIMA riga della freccia: è la FORMA che il
            // criterio voce-146 legge per dire che il bottone è cablato (il
            // commento era entrato in mezzo e il criterio, che guarda una riga
            // sola, non vedeva più il cablaggio che invece c'era).
          }}
        presenti={presenti}
        id={initialData.id}
        editor={editor}
        activeTool={activeTool}
        onChangeActiveTool={onChangeActiveTool}
        defaultName={initialData.name}
        documento={
          initialData.unitaMisura
            ? {
                unita: initialData.unitaMisura,
                dpi: initialData.dpi,
                larghezzaPx: initialData.width,
                altezzaPx: initialData.height,
              }
            : undefined
        }
        onEsci={uscita.chiediUscita}
        onRenameDraft={(name) => {
          if (name.trim()) bozzaNome(name.trim());
        }}
        onRename={(name) => {
          // Passa da `rinomina`, che tiene il nome anche per la copia di
          // soccorso e — soprattutto — lo mette nel conto dello sporco: finché
          // è per strada, Home non porta fuori nessuno.
          return rinomina(name);
        }}
      />
      {/* Ctrl+K: la finestra vera arriva a richiesta (voce 1b). */}
      <CommandPaletteHost editor={editor} onChangeActiveTool={onChangeActiveTool} />
      {/* ── ⚠️ NEL FLUSSO, NON IN POSIZIONE ASSOLUTA (14/8, misurato) ──────
          Questa riga era `absolute top-[104px] h-[calc(100dvh-104px)]`, con
          le varianti `lg:68px` e `max-height:500px:56px` che ricopiavano a
          mano le tre altezze della barra qui sopra. Due difetti in uno:

          · i numeri erano un DOPPIONE dell'altezza della barra, quindi
            cambiarla in un posto solo bastava a disallineare tutto;
          · e soprattutto `top` si misurava dall'origine della PAGINA, non da
            sotto la barra. Con il cartello del sito di prova in cima (43px su
            scrivania, 119px su telefono) la barra scendeva ma questa riga no:
            si sovrapponeva ai comandi, e `elementFromPoint` sul centro di
            Home, del logo e di «Crea nuovo» restituiva la barra degli
            strumenti o il canvas. Cioe' sul sito di prova quei comandi NON si
            potevano cliccare — misurato il 14/8, difetto preesistente alla
            voce 108 e piu' largo di lei.

          ⚠️ Non si e' corretto con uno `z-index`: alzare la barra avrebbe
          nascosto il sintomo lasciando la riga sovrapposta, cioe' un pannello
          che copre il foglio senza che nessuno se ne accorga. Qui la riga
          semplicemente **sta nel flusso** e prende lo spazio che avanza:
          parte sotto qualunque barra ci sia, senza sapere quanto e' alta. */}
      {/* `min-h-0` non e' decorativo: senza, un figlio flex non scende sotto
          il proprio contenuto e la riga sfonderebbe in basso invece di
          scorrere dentro i pannelli. */}
      <div className="flex w-full min-h-0 min-w-0 flex-1 overflow-hidden">
        <Sidebar
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <EditorToolPanels
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
          // Voce 288/184 Fase 2 (lettera 373): l'intenzione del documento.
          unitaProgetto={initialData.unitaMisura as "px" | "mm" | "cm" | "in" | undefined}
          dpiProgetto={initialData.dpi}
          projectId={initialData.id}
        />
        <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-muted pb-[calc(72px+env(safe-area-inset-bottom))] lg:pb-0">
          <Toolbar
            editor={editor}
            activeTool={activeTool}
            onChangeActiveTool={onChangeActiveTool}
            key={JSON.stringify(editor?.canvas.getActiveObject())}
          />
          <div
            data-onboarding="canvas"
            data-testid="editor-canvas-area"
            className="relative min-h-0 flex-1 touch-none overflow-hidden overscroll-contain bg-muted"
            ref={containerRef}
            // ── TRASCINARE UNA FOTO DENTRO UNA CELLA (16/8, segnalazione) ──
            // ⚠️ `preventDefault` sul SORVOLO non è una formalità: senza, il
            // browser non emette nemmeno l'evento `drop`. Misurato il 16/8 su
            // un trascinamento vero: `dragstart` 1, `drop` 0 — il gesto che il
            // pannello Cornici promette («trascini una foto in ogni cella»)
            // non arrivava a nessuno. La scelta di che cosa farne sta in
            // `editor-drop.ts`.
            onDragOver={(e) => {
              if (!editor || !trascinaUnImmagine(e.dataTransfer?.types)) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = "copy";
              // VOCE 224: il riquadro di destinazione si accende MENTRE si
              // trascina, non al rilascio — e' li' che serve saperlo.
              // VOCE 302, tranche 2 (lettera 276): la luce accende anche le
              // FORME chiuse — il sorvolo promette dove la foto finirà.
              setCellaTrascinata(
                cellaSotto(editor.canvas, e.nativeEvent) ??
                  formaSotto(editor.canvas, e.nativeEvent),
              );
            }}
            onDragLeave={(e) => {
              // Spegnersi solo uscendo DAVVERO dall'area: il sorvolo dei figli
              // (canvas, veli) emette dragleave a raffica e farebbe sfarfallio.
              if (e.currentTarget.contains(e.relatedTarget as Node)) return;
              setCellaTrascinata(null);
            }}
            onDrop={(e) => {
              setCellaTrascinata(null);
              if (!editor) return;
              // Si legge PRIMA di fermare l'evento: se non è un'immagine, il
              // rilascio resta di chi lo sa gestire.
              const sorgente = sorgenteTrascinata(e.dataTransfer);
              if (!sorgente) return;
              e.preventDefault();
              const nativo = e.nativeEvent;
              void annunciaDopoInserimento({
                inserisci: () =>
                  depositaTrascinata(editor, nativo, sorgente, shrinkDataUrl).then(
                    (esito) => {
                      // D2 (lettera 276): la foto che non si carica lascia la
                      // cornice col segnaposto — e lo dice, non tace.
                      if (!esito.entrata) {
                        void import("sonner").then(({ toast }) =>
                          toast.warning(t("drop.notEntered")),
                        );
                      }
                      return esito.entrata;
                    },
                  ),
                riuscito: () => {},
                fallito: async (errore) => {
                  console.error("[trascina]", errore);
                  const { toast } = await import("sonner");
                  toast.error(t("toast.errorRetry"));
                },
              });
            }}
            onContextMenu={(e) => {
              // Menu tasto destro (Fase 3): trova l'oggetto sotto il cursore
              // e apri il NOSTRO menu al posto di quello del browser.
              e.preventDefault();
              const c = editor?.canvas;
              if (!c) return;
              const target = c.findTarget(e.nativeEvent as any, false);
              const real = target && target.name !== "clip" && !target.isGuide
                ? target
                : undefined;
              // NON sciogliere la selezione multipla se il clic destro è su
              // uno dei suoi membri (serve per "Raggruppa" dal menu)
              const act = c.getActiveObject() as any;
              const isMulti =
                act && (act.type === "activeSelection" || act.type === "activeselection");
              const insideMulti =
                isMulti && real && (act.contains?.(real) || act === real);
              if (real && !insideMulti) {
                c.setActiveObject(real);
                c.requestRenderAll();
              }
              setCtxMenu({
                x: e.clientX,
                y: e.clientY,
                hasTarget: !!real,
                targetIsImage: real?.type === "image",
              });
            }}
          >
            <canvas ref={canvasRef} />
            <BleedOverlay editor={editor} />
            {/* ── LO STATO DI ELABORAZIONE (5/8, voce 55) ──
                Sta QUI, dentro il riquadro posizionato del canvas, perché si
                posiziona in assoluto sul rettangolo a schermo dell'oggetto —
                lo stesso ancoraggio della barra flottante. Fuori da questo
                contenitore le coordinate non tornerebbero. */}
            <StatoElaborazioneAllaBisogna canvas={editor?.canvas} />
            <AvvisoDueSchede />
            {/* ── IL RIQUADRO CHE SI ACCENDE (voce 224) ──
                Trascinando una foto, la cella di destinazione; col pannello
                Immagini aperto e una cornice scelta, la stessa cella — e' la
                via da tastiera dello stesso gesto. Stesso ancoraggio assoluto
                dei veli qui sopra. */}
            <CellaAccesa editor={editor} cella={cellaTrascinata} activeTool={activeTool} />
            {/* ── IL CONFRONTO PRIMA/DOPO (voce 114) ──
                Accanto allo stato di elaborazione, e per la stessa ragione: si
                posiziona sulla trasformazione dell'oggetto a schermo, e fuori
                da questo contenitore le coordinate non tornerebbero.
                È l'operazione appena finita che lo accende, non un pannello. */}
            <ConfrontoPrimaDopo canvas={editor?.canvas} />
            <Rulers editor={editor} />
            <FloatingToolbar editor={editor} onChangeActiveTool={onChangeActiveTool} />
            {/* Lettera 200: il dock e' entrato nella barra delle pagine
                (PageStrip riceve le sue props, l'interruttore 226 resta). */}
            <button
              type="button"
              data-testid="mobile-properties"
              aria-label={t("rail.settings")}
              title={t("rail.settings")}
              onClick={() => setMobilePropertiesOpen(true)}
              className="absolute right-3 top-3 z-[60] grid size-11 place-items-center rounded-full border bg-card text-foreground shadow-lg lg:hidden"
            >
              <SlidersHorizontal className="size-5" />
            </button>
            {/* Assistente "come funziona" (Marco 20/7): scrive + parla + demo */}
            <HelpAssistant />
            <EditorOnboarding autoStart={!demo} />
          </div>
          {ctxMenu && (
            <EditorContextMenu
              editor={editor}
              x={ctxMenu.x}
              y={ctxMenu.y}
              hasTarget={ctxMenu.hasTarget}
              targetIsImage={ctxMenu.targetIsImage}
              onClose={() => setCtxMenu(null)}
              onShowLayers={() => onChangeActiveTool("layers")}
            />
          )}
          {/* VOCE 226: i pannelli che si nascondono. La via di rientro e'
              Impostazioni, che non si nasconde mai. */}
          {panels.pagine && <PageStrip editor={editor} />}
          {panels.barra && (
            <Footer
              editor={editor}
              projectId={initialData.id}
              demo={demo}
              dockVisibile={panels.dock}
            />
          )}
        </main>
        <PropertiesPanel
          editor={editor}
          onChangeActiveTool={onChangeActiveTool}
          mobileOpen={mobilePropertiesOpen}
          onMobileClose={() => setMobilePropertiesOpen(false)}
        />
      </div>
      <ShortcutsHelp />
      {/* Si monta solo quando serve: finché nessuno esce con del lavoro in
          sospeso, questa finestra non esiste nemmeno nel documento. */}
      {uscita.fase !== "inattivo" && (
        <UscitaSicuraDialog
          fase={uscita.fase}
          motivo={uscita.motivo}
          conferma={uscita.conferma}
          onRiprova={uscita.riprovaOra}
          onScarica={uscita.scarica}
          onRegistrati={uscita.registratiOra}
          onChiediConferma={uscita.chiediConferma}
          onEsciSenzaSalvare={uscita.esciSenzaSalvare}
          onResta={uscita.resta}
        />
      )}
      {/* Il divieto della demo, spiegato. Stessa regola: si monta solo
          quando qualcuno tocca una delle quattro azioni vietate. */}
      {azioneVietata !== null && (
        <RegistrazioneDemoDialog
          azione={azioneVietata}
          onRegistrati={() => {
            setAzioneVietata(null);
            // ⚠️ `registratiOra`, NON `chiediUscita` (P0-5). Il cancello
            // della voce 108, in demo e con del lavoro sul foglio, risponde
            // aprendo la SUA finestra: chi aveva appena letto «per tenerlo
            // serve un account» e premuto «Registrati» si sarebbe trovato
            // una seconda finestra che gli chiede di nuovo se e' sicuro.
            // Un avviso, una decisione, un'uscita. Il cancello non e'
            // aggirato: `registratiOra` e' una sua uscita, interrompe le
            // richieste in volo come l'altra, e vale solo in demo.
            uscita.registratiOra();
          }}
          onChiudi={() => setAzioneVietata(null)}
        />
      )}
    </div>
  );
};
