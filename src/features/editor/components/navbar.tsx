"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutationState } from "@tanstack/react-query";
import { FileSearch, BookOpen, ChevronDown, Cloud, CloudOff, Download, EyeOff, FileImage, FileJson, FilePlus2, Image as ImageIcon, Video, FileText, Globe, Link2, Layers3, Loader, MessageCircle, MessageSquareHeart, MousePointerClick, Component, Palette, PenTool, Presentation, QrCode, Printer, Redo2, Play, Share2, Users, Undo2, Upload, FileSpreadsheet} from "lucide-react";
import { SegnoPro } from "@/components/segno-pro";

const TrovaSostituisciDialog = dynamic(
  () => import("./trova-sostituisci-dialog").then((m) => m.TrovaSostituisciDialog),
  { ssr: false },
);
// VOCE 149: il dialogo di Style/Remix, stesso rito differito (non pesa
// l'apertura dell'editor).
const DialogoStileRemix = dynamic(
  () => import("./dialogo-stile-pubblico").then((m) => m.DialogoStileRemix),
  { ssr: false },
);

// VOCE 155: componenti riusabili e guide d'aggancio (griglie-guide.ts),
// stesso rito differito: non pesa l'apertura dell'editor.
const PannelloComponentiTela = dynamic(
  () => import("./pannello-componenti-tela").then((m) => m.PannelloComponentiTela),
  { ssr: false },
);

// 367/285: il libro collaborativo (voce 151), stesso rito differito — il
// peso lo paga solo chi lo apre dalla zona condivisione, non chi apre
// l'editor.
const PannelloLibroCollaborativo = dynamic(
  () => import("./pannello-libro-collaborativo").then((m) => m.PannelloLibroCollaborativo),
  { ssr: false },
);
import type { LucideIcon } from "lucide-react";

import { toast } from "sonner";
import type { Exporters } from "@/features/editor/utils/editor-exporters";
import { renderPageThumbnail } from "@/features/editor/utils/pages";
import { usePaywall } from "@/features/subscriptions/hooks/use-paywall";
import { ToastPagamento } from "@/features/subscriptions/components/toast-pagamento";
  const PannelloScarica = dynamic(
  () => import("@/features/editor/components/pannello-scarica").then((m) => m.PannelloScarica),
  { ssr: false },
  );
import { annunciaDopoInserimento } from "@/features/editor/utils/editor-annuncio";

import { UserButton } from "@/features/auth/components/user-button";
import { useSession } from "next-auth/react";
import { useCreateProject } from "@/features/projects/api/use-create-project";
import {
  usePublishDesign,
  useUnpublishDesign,
} from "@/features/projects/api/use-publish-design";

import { ActiveTool, Editor } from "@/features/editor/types";
import { bloccaInDemo, inDemo } from "@/features/editor/utils/demo-blocco";
import { eProgettoDemo } from "@/lib/demo";
import type { Uscita } from "@/features/editor/hooks/use-uscita-sicura";
import { Logo } from "@/features/editor/components/logo";
const PresenterMode = dynamic(() => import("./presenter-mode").then((m) => m.PresenterMode), { ssr: false });
const WorkflowsDialog = dynamic(() => import("./workflows-dialog").then((m) => m.WorkflowsDialog), { ssr: false });

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { Hint } from "@/components/hint";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
// A CARICAMENTO DIFFERITO (29/7): la finestra «Crea nuovo» porta con se' la
// tabella di tutti i formati, e serve solo a chi la apre. Tenerla nel pacchetto
// iniziale voleva dire farla scaricare a chiunque apra un progetto per spostare
// un testo — ed e' cosi' che ho pagato i 3127 byte della voce 2k invece di
// alzare il tetto per la sesta volta.
const NewDesignDialog = dynamic(
  () => import("@/components/new-design-dialog").then((m) => m.NewDesignDialog),
  { ssr: false },
);
import dynamic from "next/dynamic";
import { MAX_UPLOAD_MB, MAX_VIDEO_MB } from "@/lib/upload-limits";
import { caricaVideo, preparaVideo } from "@/features/storage/carica";
import { FeedbackDialog } from "@/components/feedback-dialog";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { enEditor } from "@/lib/i18n/en-editor";
import { GenerazioneSerieDialog } from "./generazione-serie-dialog";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { urlCaricamento } from "@/features/collaborazione/contesto-ospite";

// Le stringhe dei pannelli dell'editor vivono fuori dal dizionario base
// (voce 82): chi le mostra le registra all'import, in modo sincrono — un
// caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enEditor);

interface NavbarProps {
  id: string;
  /** VOCE 146: il comando «Salva ora» / «Riprova», se l'editor lo offre */
  onSaveNow?: () => void;
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
  defaultName?: string;
  /**
   * Invio o uscita dal campo. Torna il titolo VALIDO da rimettere nella
   * casella: chi cancella tutto non deve restare con un campo vuoto mentre il
   * server e la copia di soccorso hanno ancora il nome di prima.
   */
  onRename?: (name: string) => string | void;
  /**
   * Il titolo mentre lo si scrive (voce 108, P1-4). Serve a far diventare il
   * progetto sporco al primo carattere: prima il nome partiva solo uscendo dal
   * campo, e chi scriveva un titolo e premeva Home nello stesso momento se ne
   * andava con il nome vecchio senza che nessuno lo avvisasse.
   */
  onRenameDraft?: (name: string) => void;
  /**
   * L'uscita sicura (voce 108). La barra non naviga da sé: chiede, e chi
   * risponde è l'editor, che è l'unico a sapere se c'è un salvataggio in volo.
   *
   * ⚠️ CI PASSANO **TUTTE** LE USCITE, non solo «Home» e il logo. Alla prima
   * stesura ne erano rimaste fuori tre — la registrazione dalla demo, il
   * progetto nuovo e la pagina di collaborazione — e una porta non protegge
   * niente se accanto ce ne sono altre tre aperte. Un `router.push` scritto
   * a mano in questo file è, da oggi, un difetto.
   */
  onEsci: (destinazione: Uscita) => void;
  /**
   * VOCE 134: chi sta lavorando ADESSO su questo progetto (dal sondaggio
   * della collaborazione, senza chi guarda). Vuoto = si lavora da soli e la
   * barra non mostra niente.
   */
  presenti?: Array<{ userId: string; nome: string }>;
  /** VOCE 288/184, FASE 3 (374): chi è il documento, per l'export alla
   *  densità giusta. Assente = documento px (il percorso di sempre). */
  documento?: { unita: string; dpi: number; larghezzaPx: number; altezzaPx: number };
};

// ─────────────────────────────────────────────────────────────────────────────
// Righe ricche per i menu File/Esporta (come Canva): icona propria per ogni
// formato + a cosa serve, non un'iconcina generica ripetuta 8 volte. Dove
// Canva è Pro e noi no, un piccolo badge verde lo dice chiaro.
// ─────────────────────────────────────────────────────────────────────────────

type BadgeTone = "recommended" | "free";

const BADGE_STYLES: Record<BadgeTone, string> = {
  recommended: "bg-primary text-primary-foreground",
  free: "bg-emerald-500 text-primary-foreground",
};

// motivo classico "a scacchiera" per indicare la trasparenza — lo stesso
// linguaggio visivo di Photoshop/Figma/Canva, il più riconoscibile che c'è
const CHECKERED_BG: React.CSSProperties = {
  backgroundColor: "#ffffff",
  backgroundImage:
    "linear-gradient(45deg, #d1d5db 25%, transparent 25%), " +
    "linear-gradient(-45deg, #d1d5db 25%, transparent 25%), " +
    "linear-gradient(45deg, transparent 75%, #d1d5db 75%), " +
    "linear-gradient(-45deg, transparent 75%, #d1d5db 75%)",
  backgroundSize: "10px 10px",
  backgroundPosition: "0 0, 0 5px, 5px -5px, -5px 0px",
};

const IconBadge = ({
  icon: Icon,
  bg,
  fg,
  checkered,
}: {
  icon: LucideIcon;
  bg: string;
  fg: string;
  checkered?: boolean;
}) => (
  <div
    className={cn(
      "shrink-0 size-9 rounded-lg flex items-center justify-center border border-black/[0.04]",
      !checkered && bg,
    )}
    style={checkered ? CHECKERED_BG : undefined}
  >
    <Icon className={cn("size-[18px]", fg)} strokeWidth={2} />
  </div>
);

interface MenuRowProps {
  testId?: string;
  icon: LucideIcon;
  bg: string;
  fg: string;
  checkered?: boolean;
  title: string;
  description: string;
  badge?: { label: string; tone: BadgeTone };
  /** Voce 276: la corona Pro (solo per chi è bloccato — la decide chi chiama). */
  corona?: boolean;
  /** Voce 19: l'interruttore Digitale ⇄ Stampa — una voce, due preimpostazioni.
   * Il clic sull'interruttore NON scarica: cambia solo la preimpostazione. */
  interruttore?: { acceso: boolean; onCambia: () => void; etichetta: string };
  /** Voce 19 (pezzo 3): un secondo grilletto (i segni di taglio) — sta accanto
   * al primo e compare solo quando ha senso (in stampa). */
  interruttore2?: { acceso: boolean; onCambia: () => void; etichetta: string };
  onClick: () => void;
}

const MenuRow = ({
  testId,
  icon,
  bg,
  fg,
  checkered,
  title,
  description,
  badge,
  corona,
  interruttore,
  interruttore2,
  onClick,
}: MenuRowProps) => {
  const { t } = useI18n();
  return (
  <DropdownMenuItem
    data-testid={testId}
    onClick={onClick}
    className="flex items-start gap-x-3 py-2.5 px-2.5 cursor-pointer"
  >
    <IconBadge icon={icon} bg={bg} fg={fg} checkered={checkered} />
    <div className="min-w-0">
      <div className="flex items-center gap-x-1.5">
        <p className="text-[13px] font-semibold leading-none text-foreground">
          {title}
        </p>
        {corona && (
          // Voce 276: la corona di Canva è un'icona, non la pillola del badge.
          // Stile casa: fill giallo come la corona delle template-card. Il
          // title accessibile sta sul wrapper (l'icona lucide non accetta title).
          <span title={t("navbar.download.pro")} data-testid="psd-pro-crown">
            <SegnoPro taglia="m" />
          </span>
        )}
        {interruttore && (
          // Voce 19: il grilletto del Digitale ⇄ Stampa. stopPropagation: è un
          // cambio di preimpostazione, NON un download — la voce scarica solo
          // quando si clicca il resto della riga.
          <button
            type="button"
            data-testid="pdf-stampa-interruttore"
            aria-pressed={interruttore.acceso}
            title={interruttore.etichetta}
            aria-label={interruttore.etichetta}
            onClick={(e) => {
              e.stopPropagation();
              interruttore.onCambia();
            }}
            className={cn(
              "ml-1 inline-flex h-[18px] w-[32px] shrink-0 items-center rounded-full border px-[2px] transition-colors",
              interruttore.acceso
                ? "justify-end bg-rose-600 border-rose-600"
                : "justify-start bg-muted-foreground/30 border-muted-foreground/40",
            )}
          >
            <span className="size-[12px] rounded-full bg-white shadow" />
          </button>
        )}
        {interruttore2 && (
          <button
            type="button"
            data-testid="pdf-segni-interruttore"
            aria-pressed={interruttore2.acceso}
            title={interruttore2.etichetta}
            aria-label={interruttore2.etichetta}
            onClick={(e) => {
              e.stopPropagation();
              interruttore2.onCambia();
            }}
            className={cn(
              "ml-1 inline-flex h-[18px] w-[32px] shrink-0 items-center rounded-full border px-[2px] transition-colors",
              interruttore2.acceso
                ? "justify-end bg-rose-600 border-rose-600"
                : "justify-start bg-muted-foreground/30 border-muted-foreground/40",
            )}
          >
            <span className="size-[12px] rounded-full bg-white shadow" />
          </button>
        )}
        {badge && (
          <span
            className={cn(
              "text-[11px] font-bold uppercase tracking-wide px-1.5 py-[2px] rounded-full leading-none",
              BADGE_STYLES[badge.tone],
            )}
          >
            {badge.label}
          </span>
        )}
      </div>
      <p className="text-[13px] text-muted-foreground mt-1 leading-snug">
        {description}
      </p>
    </div>
  </DropdownMenuItem>
  );
};

// ── VOCE 167: il QR del progetto, A SCHERMO ──────────────────────────────────
// Marco 24/8: «non si doveva scaricare il png, ma deve mostrare a schermo il
// qrcode (magari con un popup)». Il download resta, ma DENTRO il popup, come
// azione seconda: la primaria e' guardare e farlo inquadrare da chi ce l'ha
// davanti. Il QR si disegna quando il popup e' montato (append), non prima:
// cosi' non si paga la libreria finché nessuno la chiede.
// Un QR si inquadra solo se e' nero pieno su bianco pieno, qualunque tema abbia
// la pagina: questi due colori sono il prodotto, non lo stile, e stanno scritti
// UNA volta per le due misure (popup e download).
const QR_ASPETTO = {
  dotsOptions: { color: "#000000", type: "square" as const },
  backgroundOptions: { color: "#ffffff" },
};

const QrProgettoDialog = ({ url, onClose }: { url: string; onClose: () => void }) => {
  const { t } = useI18n();
  const riquadro = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let chiuso = false;
    void import("qr-code-styling").then(({ default: QRCodeStyling }) => {
      if (chiuso || !riquadro.current) return;
      new QRCodeStyling({
        width: 256,
        height: 256,
        data: url,
        ...QR_ASPETTO,
      }).append(riquadro.current);
    });
    return () => {
      chiuso = true;
    };
  }, [url]);

  const scarica = async () => {
    // In demo il popup non si apre nemmeno, ma il cancello vale per la
    // funzione che scarica: e' la regola del progetto (guardia davanti al sink).
    if (bloccaInDemo("condividi")) return;
    const { default: QRCodeStyling } = await import("qr-code-styling");
    const qr = new QRCodeStyling({
      width: 512,
      height: 512,
      data: url,
      ...QR_ASPETTO,
    });
    const blob = (await qr.getRawData("png")) as Blob;
    const scaricabile = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = scaricabile;
    a.download = "immaginia-progetto-qr.png";
    a.click();
    URL.revokeObjectURL(scaricabile);
    toast.success(t("navbar.shareQROk"));
  };

  return (
    <Dialog open onOpenChange={(aperto) => { if (!aperto) onClose(); }}>
      {/* MOBILE (rimprovero di Marco, 24/8: «non si adatta alla pagina»):
          l'indirizzo di revisione e' una stringa senza spazi, e senza
          break-all la sua larghezza minima allargava il popup oltre lo
          schermo del telefono. Il QR e' fisso a 256 px: entra in qualunque
          telefono; il popup non chiede mai piu' spazio di quello che c'e'. */}
      <DialogContent
        className="w-[calc(100vw-2rem)] max-w-[calc(100vw-2rem)] sm:max-w-sm"
        data-testid="share-qr-dialog"
      >
        <DialogHeader>
          <DialogTitle>{t("navbar.shareQR")}</DialogTitle>
          <DialogDescription className="min-w-0 break-all text-xs" title={url}>
            {url}
          </DialogDescription>
        </DialogHeader>
        {/* ⚠️ `bg-carta-codice` e NON una superficie del tema: il `p-4` attorno
            al QR e' il suo MARGINE DI QUIETE, e il QR qui sopra si disegna con
            il bianco pieno in `backgroundOptions` e margine zero. (Il valore
            non si ricopia in questo commento: il cancello della grafica conta
            gli esadecimali anche dentro i commenti.) Con un fondo che segue
            il tema, di notte resterebbe un anello scuro attaccato ai moduli
            neri e il lettore del telefono non troverebbe piu' il bordo del
            codice. Il token e' bianco fisso nei due temi apposta. */}
        <div className="flex justify-center rounded-xl border bg-carta-codice p-4">
          <div ref={riquadro} className="size-64 max-w-full" role="img" aria-label={t("navbar.shareQR")} />
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            data-testid="share-qr-download"
            onClick={() => void scarica()}
          >
            <Download className="size-4" /> {t("navbar.shareQRDownload")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export const Navbar = ({
  id,
  editor,
  activeTool,
  onChangeActiveTool,
  defaultName,
  onSaveNow,
  onRename,
  onRenameDraft,
  onEsci,
  presenti,
  documento,
}: NavbarProps) => {
  const { t } = useI18n();
  // ── VOCE 276: l'export PSD è PRO ──
  // Il permesso lo decide il SERVER (permessiAbbonamento): qui si legge solo.
  // ⚠️ NON shouldBlock (vale true mentre l'abbonamento carica e per gli
  // «in ritardo», contro la legge del blocco morbido scritta nell'hook):
  // l'export è SCARICARE il progetto aperto → `puoAprire`.
  // ⚠️ Beta aperta: il server dice «attivo» a tutti → la corona non si vede e
  // il PSD resta aperto per tutti, come già per i template Pro. È voluto:
  // quando la beta si chiude, il cancello si stringe da solo.
  const { isLoading: paywallCarica, puoAprire, triggerPaywall } = usePaywall();
  const bloccatoPsd = !paywallCarica && !puoAprire;
  const router = useRouter();
  const createProject = useCreateProject();
  // Social S1: pubblica/ritira il progetto corrente dallo stesso menu Condividi
  const publishDesign = usePublishDesign();
  const unpublishDesign = useUnpublishDesign();
  const [name, setName] = useState(defaultName ?? t("dash.untitled"));
  // Modalità presentatore (V2): PNG delle pagine → overlay a schermo intero
  const [presenterImages, setPresenterImages] = useState<string[] | null>(null);
  const [workflowsOpen, setWorkflowsOpen] = useState(false);
  const [sharing, setSharing] = useState(false);
  // VOCE 247: il codice personalizzato del link condiviso (solo utenti Pro,
  // regole verificate dal server — l'interfaccia non decide, riporta).
  const [codicePersonale, setCodicePersonale] = useState("");
  // VOCE 149: il dialogo di Style/Remix vive nel menu File
  const [dialogoRemixAperto, setDialogoRemixAperto] = useState(false);
// VOCE 155: il pannello dei componenti riusabili vive nel menu File
  const [pannelloComponentiAperto, setPannelloComponentiAperto] = useState(false);
  // VOCE 19 (pezzo 4): le impostazioni di download SORVIVONO al menu e alla
  // sessione — chi esporta in stampa lo fa venti volte al giorno, e
  // riaccendere a mano ogni volta è un lavoro nostro delegato all'utente.
  // La chiave è una sola (`immaginia.export.pdf`) per le due scelte.
  const leggeExport = (): { stampa: boolean; segni: boolean } => {
    try {
      const g = JSON.parse(localStorage.getItem("immaginia.export.pdf") ?? "{}");
      return { stampa: g.stampa === true, segni: g.segni === true };
    } catch {
      return { stampa: false, segni: false };
    }
  };
  const scriveExport = (stampa: boolean, segni: boolean) => {
    try {
      localStorage.setItem("immaginia.export.pdf", JSON.stringify({ stampa, segni }));
    } catch {}
  };
  const iniziale = leggeExport();
  const [pdfStampa, setPdfStampa] = useState(iniziale.stampa);
  // VOCE 19 (pezzo 3): i segni di taglio — hanno senso solo in stampa e solo
  // con bleed attivo; il margine lo misura il rettangolo di bleed in tela al
  // momento del download (editor-exporters), non qui.
  const [segniTaglio, setSegniTaglio] = useState(iniziale.segni);
  const cambiaPdfStampa = (v: boolean) => {
    setPdfStampa(v);
    scriveExport(v, segniTaglio);
  };
  const cambiaSegniTaglio = (v: boolean) => {
    setSegniTaglio(v);
    scriveExport(pdfStampa, v);
  };
  const [esitoPersonale, setEsitoPersonale] = useState<string | null>(null);
  const [salvandoPersonale, setSalvandoPersonale] = useState(false);
  // VOCE 167: il link del QR da MOSTRARE (il popup resta aperto finché c'e').
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  // ── 367/285: IL LIBRO COLLABORATIVO AGGANCIATO (voce 151) ──────────────
  // libroId = projectId (il progetto È il libro); l'identità è quella di
  // sessione, nello stesso idioma di UserButton (id, poi nome, poi email);
  // «autore» per chi ha una sessione (il proprietario del progetto), lettore
  // per chi non ce l'ha — il fermo vero lo applica comunque la rotta.
  const [libroAperto, setLibroAperto] = useState(false);
  const session = useSession();
  const autoreSessione =
    session.data?.user?.id ||
    session.data?.user?.name ||
    session.data?.user?.email ||
    "ospite";
  const ruoloSessione = session.data?.user?.id ? ("autore" as const) : ("lettore" as const);
  // Il gancio delle prove, stesso cancello di `__SONDAGGIO_MS__` e `__ed`:
  // solo in sviluppo/E2E le due sessioni della prova possono firmarsi con
  // nomi diversi — la produzione legge SOLO la sessione vera (che arriva
  // dal server come prop del provider, non da un fetch del client).
  const firmaProva =
    typeof window !== "undefined" &&
    (process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_E2E === "true")
      ? (window as unknown as { __LIBRO_AUTORE__?: { id: string; ruolo?: "autore" | "editore" | "lettore" } }).__LIBRO_AUTORE__
      : undefined;
  const autoreLibro = firmaProva?.id ?? autoreSessione;
  const ruoloLibro = firmaProva ? (firmaProva.ruolo ?? "autore") : ruoloSessione;
  // Controllato, e solo per questo: in demo l'apertura si rifiuta. Vedi la
  // nota sul menu «Scarica» piu' sotto.
  const [exportAperto, setExportAperto] = useState(false);
  // VOCE 290 (incarico 106): il pannello Scarica, aperto da una voce unica del menu.
  const [pannelloScaricaAperto, setPannelloScaricaAperto] = useState(false);
  // La palette dei comandi (Ctrl+K) apre il pannello Scarica con questo
  // evento: dalla palette esistevano solo i download diretti, nessuna via
  // alle opzioni (visto da Marco il 7/9: «non si apre la finestra»).
  useEffect(() => {
    const apri = () => setPannelloScaricaAperto(true);
    window.addEventListener("immaginia:scarica-pannello", apri);
    return () => window.removeEventListener("immaginia:scarica-pannello", apri);
  }, []);
  // VOCE 266: la generazione in serie apre il SUO dialogo dal menu Scarica.
  const [serieAperta, setSerieAperta] = useState(false);

  const copyReviewLink = async () => {
    // ── ⚠️ IN DEMO NON SI COPIA NIENTE (voce 105) ────────────────────────
    // Prima di oggi qui finiva `window.location.href` negli appunti con un
    // «Link copiato!» verde. Era la bugia piu' silenziosa delle tre: quel
    // link non porta a NIENTE di quello che la persona ha appena disegnato
    // — apre una demo vuota — e chi lo mandava a un collega se ne sarebbe
    // accorto dall'altra parte. Condividere un lavoro presuppone che il
    // lavoro esista da qualche parte: in demo non esiste, e dirlo e' l'unica
    // risposta onesta.
    if (bloccaInDemo("condividi")) return;
    setSharing(true);
    try {
      const response = await fetch(
        `/api/collaboration/projects/${encodeURIComponent(id)}/links`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role: "approver", expiresDays: 14 }),
        },
      );
      if (!response.ok) throw new Error();
      const json = await response.json();
      await navigator.clipboard?.writeText(await accorcia(json.url));
      toast.success(t("review.linkCreated"));
    } catch {
      toast.error(t("review.linkError"));
    } finally {
      setSharing(false);
    }
  };
  // ── VOCE 166: condividi su WhatsApp ─────────────────────────────────────────
  const shareWhatsApp = async () => {
    if (bloccaInDemo("condividi")) return;
    setSharing(true);
    try {
      const response = await fetch(
        `/api/collaboration/projects/${encodeURIComponent(id)}/links`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role: "approver", expiresDays: 14 }),
        },
      );
      if (!response.ok) throw new Error();
      const json = await response.json();
      const corto = await accorcia(json.url);
      window.open(
        `https://wa.me/?text=${encodeURIComponent(corto)}`,
        "_blank",
        "noopener",
      );
      toast.success(t("navbar.shareWhatsAppOk"));
    } catch {
      toast.error(t("navbar.shareError"));
    } finally {
      setSharing(false);
    }
  };

  // ── VOCE 247: IL CODICE LO SCEGLIE L'UTENTE ──────────────────────────────
  // Il percorso è lo stesso della condivisione (il link di revisione): ciò
  // che cambia è il CODICE. Gli errori del server diventano frasi nella
  // lingua dell'editor — «solo-pro» incluso: il divieto si dice, non si nasconde.
  const salvaPersonale = async () => {
    if (bloccaInDemo("condividi")) return;
    const codice = codicePersonale.trim();
    if (!codice) return;
    setSalvandoPersonale(true);
    setEsitoPersonale(null);
    try {
      const response = await fetch(
        `/api/collaboration/projects/${encodeURIComponent(id)}/links`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role: "approver", expiresDays: 14 }),
        },
      );
      if (!response.ok) throw new Error();
      const json = (await response.json()) as { url?: string };
      const percorso = new URL(json.url ?? "").pathname;

      const risposta = await fetch("/api/short-links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ percorso, codice }),
      });
      if (risposta.ok) {
        const json2 = (await risposta.json()) as { url?: string };
        const finale = json2.url ?? "";
        try {
          await navigator.clipboard.writeText(finale);
        } catch {}
        setEsitoPersonale(t("navbar.personalizzaCopiato"));
        return;
      }
      const corpo = (await risposta.json().catch(() => null)) as
        | { error?: string }
        | null;
      const motivo = corpo?.error ?? "";
      setEsitoPersonale(
        motivo === "solo-pro"
          ? t("navbar.personalizzaSoloPro")
          : motivo === "codice-in-uso"
            ? t("navbar.personalizzaInUso")
            : motivo === "codice-riservata"
              ? t("navbar.personalizzaRiservata")
              : t("navbar.personalizzaNonValido"),
      );
    } catch {
      setEsitoPersonale(t("navbar.shareError"));
    } finally {
      setSalvandoPersonale(false);
    }
  };

  // ── VOCE 221: il link condiviso e' ENORME (64 caratteri) ────────────────────
  // Si accorcia prima di mostrarlo: copia, WhatsApp e QR passano tutti da qui.
  // Se il servizio non risponde, il link intero resta: un link lungo si
  // condivide lo stesso, un link mancante no.
  const accorcia = async (url: string): Promise<string> => {
    try {
      const percorso = new URL(url).pathname;
      const risposta = await fetch("/api/short-links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ percorso }),
      });
      if (!risposta.ok) return url;
      const json = (await risposta.json()) as { url?: string };
      return json.url ?? url;
    } catch {
      return url;
    }
  };

  // ── VOCE 167 (rifatta 24/8): il QR si MOSTRA a schermo, non si scarica ──
  const shareQR = async () => {
    if (bloccaInDemo("condividi")) return;
    setSharing(true);
    try {
      const response = await fetch(
        `/api/collaboration/projects/${encodeURIComponent(id)}/links`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role: "approver", expiresDays: 14 }),
        },
      );
      if (!response.ok) throw new Error();
      const json = await response.json();
      setQrUrl(await accorcia(json.url));
    } catch {
      toast.error(t("navbar.shareError"));
    } finally {
      setSharing(false);
    }
  };

  const onPresent = async () => {
    if (!editor) return;
    const toastId = toast.loading(t("navbar.present.loading"));
    try {
      const images = await editor.getPresentationImages();
      toast.dismiss(toastId);
      if (!images.length) {
        toast.error(t("navbar.present.empty"));
        return;
      }
      setPresenterImages(images);
    } catch {
      toast.error(t("navbar.present.empty"), { id: toastId });
    }
  };

  // Nuovo progetto (richiesta di Marco 17/7: "il tasto NUOVO dove sta?").
  // Dal 19/7 apre la SCELTA DEL FORMATO (idea VistaCreate) invece di creare
  // subito un 900×1200. In /demo il dialog si vede (invoglia!), ma la
  // creazione vera passa dalla registrazione.
  const [newDesignOpen, setNewDesignOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  // La porta del menu Aiuto (il «?» della colonna): apre lo stesso dialog
  // della voce «Invia feedback» del menu File.
  useEffect(() => {
    const apri = () => setFeedbackOpen(true);
    window.addEventListener("immaginia:feedback", apri);
    return () => window.removeEventListener("immaginia:feedback", apri);
  }, []);
  const onNewProject = () => setNewDesignOpen(true);
  // ── ANCHE «CREA NUOVO» È UN'USCITA (revisione della voce 108) ────────────
  // Porta via da questo progetto tanto quanto il comando Home: da qui in poi
  // il lavoro aperto è su un'altra pagina. Quindi passa dallo stesso cancello.
  //
  // ⚠️ E IL PROGETTO NUOVO SI CREA **DOPO**, non prima. Creandolo subito, un
  // salvataggio fallito lascerebbe l'utente qui — giustamente — e sul server
  // un progetto vuoto nato per un'uscita mai avvenuta. Il cancello riceve
  // l'azione intera e la esegue solo quando il lavoro è al sicuro.
  const createWithSize = (
    width: number,
    height: number,
    unitaMisura?: "px" | "mm" | "cm" | "in",
    dpi?: number,
  ) => {
    if (eProgettoDemo(id)) {
      onEsci("/sign-up");
      return;
    }
    // ⚠️ `mutateAsync`, non `mutate`. Con `mutate` questa funzione finiva
    // subito e l'uscita si dichiarava avvenuta mentre la creazione era ancora
    // in volo: se poi falliva, l'utente restava qui **e il cancello restava
    // chiuso per sempre** — niente più Home, niente più logo. La promessa
    // lega la fine dell'uscita alla fine della creazione.
    // L'avviso d'errore lo mostra già `useCreateProject`, che sa cosa è
    // andato storto; qui si lascia solo passare il rifiuto.
    onEsci(async () => {
      const { data } = await createProject.mutateAsync({
        name: t("dash.untitled"),
        json: "",
        width,
        height,
        // Voce 288/184 Fase 1 (lettera 372): px|mm|cm|in e densità partono
        // col dialog; i default (px/96) sono quelli di sempre.
        ...(unitaMisura ? { unitaMisura } : {}),
        ...(dpi ? { dpi } : {}),
      });
      setNewDesignOpen(false);
      router.push(`/editor/${data.id}`);
    });
  };

  const data = useMutationState({
    filters: {
      mutationKey: ["project", { id }],
      exact: true,
    },
    select: (mutation) => mutation.state.status,
  });

  const currentStatus = data[data.length - 1];

  const isError = currentStatus === "error";
  const isPending = currentStatus === "pending";

  // VOCE 146: l'ora dell'ultimo salvataggio CONFERMATO. Si legge dal registro
  // delle mutazioni (dataUpdatedAt dell'ultima riuscita), non da uno stato
  // locale: cosi' e' vera anche quando l'autosalvataggio ha girato da solo,
  // senza che nessuno abbia toccato «Salva ora». Zero mentre non c'e' mai
  // stata una conferma: il posto resta vuoto invece di mentire.
  const successi = useMutationState({
    filters: {
      mutationKey: ["project", { id }],
      exact: true,
    },
    select: (mutation) => {
      if (mutation.state.status !== "success") return 0;
      // L'ora confermata e' quella del SERVER (`data.updatedAt` nella
      // risposta del PATCH), non un orologio locale: se la rete era lenta,
      // e' comunque quando il documento e' davvero atterrato.
      const risposta = mutation.state.data as
        | { data?: { updatedAt?: string } }
        | undefined;
      const stampata = risposta?.data?.updatedAt;
      if (!stampata) return 0;
      const epoca = new Date(stampata).getTime();
      return Number.isFinite(epoca) ? epoca : 0;
    },
  });
  const epocaUltimoSalvataggio = successi.length
    ? Math.max(...successi)
    : 0;
  const oraUltimoSalvataggio =
    epocaUltimoSalvataggio > 0
      ? new Intl.DateTimeFormat(undefined, {
          hour: "2-digit",
          minute: "2-digit",
        }).format(new Date(epocaUltimoSalvataggio))
      : null;

  // Apri PDF (#28): input nativo (niente librerie), prima pagina sul foglio
  // ── INSERIRE UNA FOTO DA «IMPORTA» (29/7, richiesta di Marco) ──
  // Le foto stavano solo nel pannello Immagini, gli altri formati solo qui:
  // due porte diverse per la stessa intenzione — «prendi questo file e mettilo
  // nel foglio». Chi cerca «importa» cerca importa, qualunque cosa abbia in
  // mano. Il caricamento e' lo stesso del pannello (il nostro spazio, non piu'
  // un servizio esterno), quindi limiti e messaggi d'errore restano uno solo.
  const openImagePicker = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/jpeg,image/png,image/webp,image/gif";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
        toast.error(
          t("images.uploadTooBig", {
            mb: String(Math.round(file.size / 1024 / 1024)),
            max: String(MAX_UPLOAD_MB),
          }),
        );
        return;
      }
      // ── DUE FASI, DUE ESITI, DUE MESSAGGI DIVERSI (voce 95) ──
      // ⚠️ IL `try` NON AVVOLGE PIU' L'INSERIMENTO, ED E' STRUTTURALE. Prima
      // caricamento e inserimento stavano nello stesso `try`, col `catch` che
      // diceva «caricamento non riuscito»: qualunque cosa esplodesse dopo —
      // compreso il `toast` che annunciava la riuscita — usciva di li' con la
      // frase sbagliata. Adesso la fase 1 finisce col suo esito in mano; la
      // fase 2 comincia fuori, e un guasto dell'una non puo' parlare per l'altra.
      const idAvviso = toast.loading(t("images.upload"));
      const indirizzo = await (async (): Promise<string | null> => {
        try {
          const corpo = new FormData();
          corpo.append("file", file);
          const risposta = await fetch(urlCaricamento(), { method: "POST", body: corpo });
          const esito = await risposta.json().catch(() => null);
          if (!risposta.ok || !esito?.url) throw new Error(esito?.error ?? "ko");
          return String(esito.url);
        } catch (errore) {
          console.error("upload", errore);
          return null;
        }
      })();
      // FASE 1 — il caricamento sul nostro spazio. Qui «caricamento non
      // riuscito» è vero, e resta l'unico posto in cui viene detto.
      if (!indirizzo) {
        toast.dismiss(idAvviso);
        toast.error(t("images.uploadFailed"));
        return;
      }
      // FASE 2 — l'inserimento. `addImage` rientra PRIMA che Fabric abbia
      // caricato l'URL: qui c'era `addImage(...); toast.dismiss(...)`, quindi
      // l'attesa si spegneva sul foglio ancora vuoto e un inserimento non
      // avvenuto passava per riuscito. Il file c'era davvero; a mancare era la
      // parte che la persona stava guardando.
      await annunciaDopoInserimento({
        inserisci: () => editor?.addImage(indirizzo),
        riuscito: () => toast.dismiss(idAvviso),
        fallito: () => {
          toast.dismiss(idAvviso);
          // Il caricamento è andato: a non riuscire è il piazzamento.
          toast.error(t("toast.errorRetry"));
        },
      });
    };
    input.click();
  };


  // ── IL VIDEO ANCHE DA «IMPORTA» (18/8, richiesta di Marco) ──────────────
  // La foto stava qui e nel pannello Immagini: due porte per la stessa
  // intenzione. Il video merita le stesse due — chi cerca «importa» cerca
  // importa, qualunque cosa abbia in mano. Tetto SUO (64 MB), stesso
  // spazio, e l'inserimento passa da `addVideo`: l'anteprima muta parte
  // da sola, come dalla barra Immagini.
  const openVideoPicker = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "video/mp4,video/webm";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      if (file.size > MAX_VIDEO_MB * 1024 * 1024) {
        toast.error(
          t("images.videoTooBig", {
            mb: String(Math.round(file.size / 1024 / 1024)),
            max: String(MAX_VIDEO_MB),
          }),
        );
        return;
      }
      // Le due fasi della foto, con gli stessi confini: il caricamento può
      // dire «caricamento», l'inserimento può dire «inserimento», e un
      // guasto dell'uno non parla per l'altro.
      const idAvviso = toast.loading(
        file.size > MAX_VIDEO_MB * 1024 * 1024 ? t("images.videoShrinking") : t("images.upload"),
      );
      // Sopra la soglia si RIDUCE nel browser (come le foto): stessa porta,
      // stessa attesa, e solo il file leggero attraversa la rete.
      const pronto = await preparaVideo(file);
      if ("errore" in pronto) {
        toast.dismiss(idAvviso);
        toast.error(
          t("images.videoTooBig", { mb: String(pronto.mb), max: String(pronto.max) }),
        );
        return;
      }
      const esito = await caricaVideo(pronto.file);
      const urlVideo = esito.url;
      if (esito.errore || !urlVideo) {
        toast.dismiss(idAvviso);
        toast.error(t("images.uploadFailed"));
        return;
      }
      if (pronto.ridotto) {
        toast.success(
          t("images.videoReduced", {
            mb: String(Math.max(1, Math.round(pronto.file.size / 1024 / 1024))),
          }),
        );
      }
      await annunciaDopoInserimento({
        inserisci: () => editor?.addVideo(urlVideo),
        riuscito: () => toast.dismiss(idAvviso),
        fallito: () => {
          toast.dismiss(idAvviso);
          // Il file e' a posto: a mancare e' il piazzamento sulla tela.
          toast.error(t("images.videoFailed"));
        },
      });
    };
    input.click();
  };

  const openPdfPicker = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".pdf,application/pdf";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      // Due fasi separate, per la stessa ragione scritta in «Importa immagine».
      const toastId = toast.loading(t("navbar.openPdf.loading"));
      const letto = await (async (): Promise<{ dataUrl: string; pages: number } | null> => {
        try {
          const { pdfFirstPageToDataUrl } = await import("@/lib/pdf-import");
          return await pdfFirstPageToDataUrl(file);
        } catch (error) {
          console.error("PDF import failed", error);
          return null;
        }
      })();
      // FASE 1 — leggere il PDF. `navbar.openPdf.error` («Non sono riuscito ad
      // aprire questo PDF») è vero solo qui, e solo qui viene detto.
      if (!letto) {
        toast.error(t("navbar.openPdf.error"), { id: toastId });
        return;
      }
      // FASE 2 — l'inserimento. «PDF aggiunto al foglio» si diceva PRIMA che ci
      // fosse: il PDF si era aperto davvero, ma senza foglio — o con un
      // caricamento fallito — la pagina non entrava e il successo compariva lo
      // stesso. Un «fatto» su un foglio vuoto è ciò che questa voce toglie.
      await annunciaDopoInserimento({
        inserisci: () => editor?.addImage(letto.dataUrl),
        riuscito: () =>
          toast.success(
            letto.pages > 1
              ? t("navbar.openPdf.pageAdded", { pages: letto.pages })
              : t("navbar.openPdf.added"),
            { id: toastId },
          ),
        fallito: () => toast.error(t("toast.errorRetry"), { id: toastId }),
      });
    };
    input.click();
  };

  // Import SVG come LIVELLI separati (la via maestra per portare dentro i
  // progetti Canva: là "Scarica → SVG", qui ogni elemento torna modificabile)
  const openSvgPicker = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".svg,image/svg+xml";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file || !editor) return;
      try {
        const text = await file.text();
        const r = await editor.importSvgAsLayers(text);
        if (r.imported > 0) {
          toast.success(t("navbar.openSvg.done", { n: r.imported }));
          // Avviso se qualche immagine esterna non si è potuta incorporare:
          // potrebbe non comparire o non finire nell'export.
          if (r.failed > 0) toast.warning(t("navbar.openSvg.extWarn", { n: r.failed }));
        } else toast.error(t("navbar.openSvg.error"));
      } catch {
        toast.error(t("navbar.openSvg.error"));
      }
    };
    input.click();
  };

  // Import PSD multilivello: il file resta nel browser. Il parser viene
  // scaricato solo al primo utilizzo e applica limiti rigidi prima di
  // decodificare i bitmap dichiarati dal documento.
  const openPsdPicker = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".psd,image/vnd.adobe.photoshop";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file || !editor) return;
      const toastId = toast.loading(t("navbar.openPsd.loading"));
      try {
        // Stesso limite applicato nel parser: evita anche di caricare il chunk
        // PSD per un file che sappiamo gia essere troppo grande.
        if (file.size > 50 * 1024 * 1024) {
          const error = new Error("file-too-large");
          (error as any).code = "file-too-large";
          throw error;
        }
        const result = await editor.importPsdAsLayers(await file.arrayBuffer());
        if (result.skipped > 0) {
          toast.success(
            t("navbar.openPsd.partial", {
              n: result.imported,
              skipped: result.skipped,
            }),
            { id: toastId },
          );
        } else {
          toast.success(t("navbar.openPsd.done", { n: result.imported }), {
            id: toastId,
          });
        }
      } catch (error) {
        console.error("PSD import failed", error);
        const code = (error as { code?: string })?.code;
        const key =
          code === "file-too-large" || code === "too-complex"
            ? "navbar.openPsd.limit"
            : code === "unsupported"
              ? "navbar.openPsd.unsupported"
              : "navbar.openPsd.error";
        toast.error(t(key), { id: toastId });
      }
    };
    input.click();
  };

  // ── IMPORTA POWERPOINT (voce 115): stesso rito del PSD — file picker
  // nativo, toast di attesa, esiti parziali DETTI (slide tagliate dal tetto
  // pagine e elementi non convertibili non spariscono in silenzio).
  const openPptxPicker = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file || !editor) return;
      const toastId = toast.loading(t("navbar.openPptx.loading"));
      try {
        const esito = await editor.importaPptx(file);
        if (!esito || esito.aggiunte === 0) {
          toast.error(t("navbar.openPptx.error"), { id: toastId });
          return;
        }
        if (esito.tagliate > 0 || esito.scartati > 0) {
          toast.success(
            t("navbar.openPptx.partial", {
              n: esito.aggiunte,
              s: esito.scartati + esito.tagliate,
            }),
            { id: toastId },
          );
        } else {
          toast.success(t("navbar.openPptx.done", { n: esito.aggiunte }), {
            id: toastId,
          });
        }
      } catch (error) {
        console.error("PPTX import failed", error);
        toast.error(t("navbar.openPptx.error"), { id: toastId });
      }
    };
    input.click();
  };

  const projectFileInput = useRef<HTMLInputElement>(null);
  const openFilePicker = () => projectFileInput.current?.click();

  return (
    <nav
      data-testid="editor-navbar"
      className="flex min-h-[104px] w-full min-w-0 flex-wrap items-center gap-x-2 border-b bg-card px-2 py-2 sm:gap-x-3 lg:h-[68px] lg:min-h-0 lg:flex-nowrap lg:gap-x-4 lg:p-4 lg:pl-[34px] [@media(max-height:500px)]:min-h-[56px] [@media(max-height:500px)]:flex-nowrap [@media(max-height:500px)]:py-1"
    >
      <input ref={projectFileInput} type="file" accept=".json" hidden data-testid="project-json-file" onChange={(event) => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => editor?.loadJson(String(reader.result));
        reader.readAsText(file, "UTF-8");
      }} />
      <NewDesignDialog
        open={newDesignOpen}
        creating={createProject.isPending}
        onClose={() => setNewDesignOpen(false)}
        onCreate={createWithSize}
      />
      <FeedbackDialog open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
      {/* Il toast dello stato del pagamento (richiesta di Marco): una volta
          per sessione, colore giusto per stato, mai per chi è in regola. */}
      <ToastPagamento />
      <Logo onNavigate={onEsci} />
      {/* ── IL COMANDO HOME, VISIBILE (voce 108) ────────────────────────────
          Prima l'unica porta era il logo, e un logo non è un comando: lo si
          clicca se si sa già che fa quello. Qui c'è un'icona con la sua
          parola, nella PRIMA riga della barra — quella che su telefono non
          scorre, a differenza della fila degli strumenti sotto — quindi si
          vede sullo schermo piccolo come su quello grande.
          ⚠️ Sta nella barra, non sul foglio: non copre niente di quello che
          l'utente sta disegnando, e non può finire sopra un elemento in alto
          a sinistra del disegno. È il motivo per cui non è un pulsante
          flottante. */}
      {/* Il tasto Home è stato tolto (Marco, 28/8): il logo a sinistra e il
          tasto Indietro del browser fanno già la navigazione. */}
      <input
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          onRenameDraft?.(e.target.value);
        }}
        onBlur={() => {
          const valido = onRename?.(name);
          if (typeof valido === "string" && valido !== name) setName(valido);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        }}
        aria-label={t("navbar.rename.placeholder")}
        placeholder={t("navbar.rename.placeholder")}
        className="min-w-0 flex-1 bg-transparent px-2 py-1.5 text-sm font-medium outline-none transition rounded-md border border-transparent hover:border-border focus:border-primary/40 sm:max-w-[190px] lg:w-[190px] lg:flex-none [@media(max-height:500px)]:hidden"
      />
      <div className="order-last flex h-11 w-full min-w-0 items-center gap-x-1 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&_button]:shrink-0 lg:order-none lg:h-full lg:w-full lg:overflow-visible [@media(max-height:500px)]:order-none [@media(max-height:500px)]:flex-1 [@media(max-height:500px)]:w-auto">
        <TrovaSostituisciDialog editor={editor} />
        {/* VOCE 149 — il ponte di Style/Remix: estrai dalla selezione uno stile
            riusabile (permessi separati, catena di attribuzione) e portalo via
            come file. Il nucleo è `utils/stile-remix.ts`, la mano qui. */}
        <DialogoStileRemix
          editor={editor}
          aperto={dialogoRemixAperto}
          onChiudi={() => setDialogoRemixAperto(false)}
        />

        {/* VOCE 155 - componenti riusabili e guide d'aggancio */}
        <PannelloComponentiTela
          editor={editor}
          aperto={pannelloComponentiAperto}
          onChiudi={() => setPannelloComponentiAperto(false)}
        />
        <Button variant="outline" size="sm" className="gap-2 whitespace-nowrap" data-testid="workflow-open" disabled={!editor} onClick={() => setWorkflowsOpen(true)}>
          <Layers3 className="size-4" aria-hidden="true" />
          {t("navbar.workflows")}
        </Button>
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="ghost" data-testid="navbar-file">
              {t("navbar.file")}
              <ChevronDown className="size-4 ml-2" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-72 p-1.5">
            <MenuRow
              icon={FilePlus2}
              bg="bg-primary/10"
              fg="text-marchio-testo"
              title={t("navbar.new")}
              description={t("navbar.new.desc")}
              onClick={onNewProject}
            />
            <DropdownMenuSeparator />
            <MenuRow
              icon={FileJson}
              bg="bg-muted"
              fg="text-muted-foreground"
              title={t("navbar.open")}
              description={t("navbar.open.desc")}
              onClick={() => openFilePicker()}
            />
            <MenuRow
              icon={FileText}
              bg="bg-rose-100"
              fg="text-rose-600"
              title={t("navbar.openPdf")}
              description={t("navbar.openPdf.desc")}
              onClick={() => openPdfPicker()}
            />
            <MenuRow
              icon={PenTool}
              bg="bg-violet-100"
              fg="text-violet-600"
              title={t("navbar.openSvg")}
              description={t("navbar.openSvg.desc")}
              onClick={() => openSvgPicker()}
            />
            <MenuRow
              icon={Layers3}
              bg="bg-sky-100"
              fg="text-sky-700"
              title={t("navbar.openPsd")}
              description={t("navbar.openPsd.desc")}
              onClick={() => openPsdPicker()}
            />
            {/* VOCE 149 — «Salva come stile»: la selezione diventa uno stile
                riusabile con permessi separati (condividere ≠ remixare, spenti
                per default) e catena di attribuzione. Il dialogo fa il resto. */}
            <MenuRow
              testId="navbar-menu-stile-remix"
              icon={Palette}
              bg="bg-violet-100"
              fg="text-violet-600"
              title={t("remix.menu")}
              description={t("remix.menu.desc")}
              onClick={() => setDialogoRemixAperto(true)}
            />
            {/* VOCE 115 — l'altro verso del PPTX: l'export esiste da Presentazioni
                V2, qui entra l'import. Ogni slide diventa una pagina NUOVA in coda
                (il lavoro sul foglio non si tocca); testo, forme semplici e foto
                arrivano come oggetti, il resto è contato e annunciato. */}
            <MenuRow
              testId="navbar-open-pptx"
              icon={Presentation}
              bg="bg-orange-100"
              fg="text-orange-600"
              title={t("navbar.openPptx")}
              description={t("navbar.openPptx.desc")}
              onClick={() => openPptxPicker()}
            />
            {/* VOCE 146: il salvataggio non vive solo nella barra degli
                strumenti — su telefono quella riga scorre e «Salva ora» puo'
                restare fuori vista. Nel menu File il comando si trova
                sempre, e sotto c'e' l'ora vera dell'ultimo salvataggio
                confermato. In demo la riga non c'e': non salvare e' il
                contrario di salvare, e un comando finto e' una bugia. */}
            <MenuRow
              testId="navbar-menu-trova"
              icon={FileSearch}
              bg="bg-sky-100"
              fg="text-sky-700"
              title={t("trova.apri")}
              description={t("trova.desc")}
              onClick={() => window.dispatchEvent(new Event("immaginia:trova"))}
            />
            {!eProgettoDemo(id) && (
              <MenuRow
                testId="navbar-menu-save-now"
                icon={Cloud}
                bg="bg-emerald-100"
                fg="text-emerald-600"
                title={t("navbar.saveNow")}
                description={
                  oraUltimoSalvataggio
                    ? t("navbar.savedAt", { ora: oraUltimoSalvataggio })
                    : t("navbar.saveMenuHint")
                }
                onClick={() => onSaveNow?.()}
              />
            )}
            <MenuRow
              testId="navbar-menu-save-offline"
              icon={Download}
              bg="bg-muted"
              fg="text-muted-foreground"
              title={t("navbar.saveOffline")}
              description={t("navbar.saveOffline.desc")}
              onClick={() => editor?.esportaProgetto(defaultName)}
            />
            <DropdownMenuSeparator />
            {/* Feedback online (Marco 18-19/7) */}
            <MenuRow
              icon={MessageSquareHeart}
              bg="bg-pink-100"
              fg="text-pink-600"
              title={t("feedback.title")}
              description={t("feedback.desc")}
              onClick={() => setFeedbackOpen(true)}
            />
          </DropdownMenuContent>
        </DropdownMenu>
        {/* Tasto NUOVO sempre visibile (Marco, 17/7: non lo trovava nel
            menu File → deve stare in bella vista, come su Canva) */}
        {/* SOLO ICONE NELLA TOPBAR (Marco 29/8, come Canva): il nome del
           comando vive nel tooltip scuro e in aria-label, non nella barra. */}
        <Hint label={t("navbar.newShort")} side="bottom" sideOffset={10}>
          <Button
            size="icon"
            variant="outline"
            className="border-primary/40 text-marchio-testo hover:bg-primary/10 hover:text-marchio-testo"
            onClick={onNewProject}
            disabled={createProject.isPending}
            aria-label={t("navbar.newShort")}
            data-testid="navbar-new"
          >
            <FilePlus2 className="size-4" />
          </Button>
        </Hint>
        {/* Tasto IMPORTA sempre visibile (Marco, 18/7: "Ci vuole il tasto
            import") — SVG come livelli, PDF, JSON senza passare dal menu File */}
        <TooltipProvider>
        <Tooltip>
        <DropdownMenu modal={false}>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <Button
              size="icon"
              variant="ghost"
              aria-label={t("navbar.import")}
              data-testid="navbar-import"
              >
              <Upload className="size-4" />
              </Button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent className="text-background bg-foreground border-foreground" side="bottom" sideOffset={10}>
            <p className="font-semibold">{t("navbar.import")}</p>
          </TooltipContent>
          <DropdownMenuContent align="start" className="min-w-72 p-1.5">
            {/* LE FOTO ANCHE QUI (29/7, Marco: «aggiungi al pulsante import
                l'inserimento immagine»). Stavano solo nel pannello Immagini:
                due porte diverse per la stessa intenzione — prendi questo file
                e mettilo nel foglio. Stesso caricamento del pannello, quindi
                stessi limiti e stessi messaggi d'errore. */}
            <MenuRow
              icon={ImageIcon}
              bg="bg-emerald-100"
              fg="text-emerald-600"
              title={t("images.upload")}
              description={t("images.uploadLimit", { max: String(MAX_UPLOAD_MB) })}
              onClick={() => openImagePicker()}
            />
            <MenuRow
              testId="navbar-import-video"
              icon={Video}
              bg="bg-amber-100"
              fg="text-amber-600"
              title={t("layers.type.video")}
              description={t("images.videoLimit", { max: String(MAX_VIDEO_MB) })}
              onClick={() => openVideoPicker()}
            />
            <MenuRow
              icon={PenTool}
              bg="bg-violet-100"
              fg="text-violet-600"
              title={t("navbar.openSvg")}
              description={t("navbar.openSvg.desc")}
              onClick={() => openSvgPicker()}
            />
            <MenuRow
              testId="navbar-import-psd"
              icon={Layers3}
              bg="bg-sky-100"
              fg="text-sky-700"
              title={t("navbar.openPsd")}
              description={t("navbar.openPsd.desc")}
              onClick={() => openPsdPicker()}
            />

            {/* VOCE 155 - crea/istanzia componenti riusabili con override che
                sopravvivono agli aggiornamenti, e snap alle guide di margine. */}
            <MenuRow
              testId="navbar-menu-componenti"
              icon={Component}
              bg="bg-sky-100"
              fg="text-sky-700"
              title={t("componenti.titolo")}
              description={t("componenti.desc")}
              onClick={() => setPannelloComponentiAperto(true)}
            />
            <MenuRow
              testId="navbar-import-pdf"
              icon={FileText}
              bg="bg-rose-100"
              fg="text-rose-600"
              title={t("navbar.openPdf")}
              description={t("navbar.openPdf.desc")}
              onClick={() => openPdfPicker()}
            />
            <MenuRow
              icon={FileJson}
              bg="bg-muted"
              fg="text-muted-foreground"
              title={t("navbar.open")}
              description={t("navbar.open.desc")}
              onClick={() => openFilePicker()}
            />
          </DropdownMenuContent>
        </DropdownMenu>
      </Tooltip>
        </TooltipProvider>
        <Separator orientation="vertical" className="mx-2" />
        <Hint label={t("navbar.select")} side="bottom" sideOffset={10}>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onChangeActiveTool("select")}
            className={cn(activeTool === "select" && "bg-secondary")}
          >
            <MousePointerClick className="size-4" />
          </Button>
        </Hint>
        <Hint label={`${t("navbar.undo")} · Ctrl+Z`} side="bottom" sideOffset={10}>
          <Button
            disabled={!editor?.canUndo()}
            variant="ghost"
            size="icon"
            onClick={() => editor?.onUndo()}
          >
            <Undo2 className="size-4" />
          </Button>
        </Hint>
        <Hint label={`${t("navbar.redo")} · Ctrl+Y`} side="bottom" sideOffset={10}>
          <Button
            disabled={!editor?.canRedo()}
            variant="ghost"
            size="icon"
            onClick={() => editor?.onRedo()}
          >
            <Redo2 className="size-4" />
          </Button>
        </Hint>

        {/* VOCE 140 resa EVIDENTE (richiesta Marco): trova-e-sostituisci aveva
            solo la voce nel menu File e nessuno la trovava. Bottone in barra. */}
        <Hint label={t("trova.apri")} side="bottom" sideOffset={10}>
          <Button
            variant="ghost"
            size="icon"
            data-testid="navbar-trova-bottone"
            onClick={() => window.dispatchEvent(new Event("immaginia:trova"))}
          >
            <FileSearch className="size-4" />
          </Button>
        </Hint>
        <Separator orientation="vertical" className="mx-2" />
        {/* ── ⚠️ LO STATO DELLA DEMO E' UN RAMO A PARTE (voce 105) ──────────
            Non basta che «Salvato» non compaia PER CASO. In demo nessuna
            mutazione parte, quindi `isPending` e `isError` restano falsi e
            il terzo ramo — quello verde — vinceva da solo: la barra diceva
            «Salvato» a chi non aveva salvato niente, e lo diceva proprio
            PERCHE' non era successo niente. Il giorno che una qualunque
            mutazione con la chiave `["project", {id:"demo"}]` tornasse a
            esistere, la bugia tornerebbe da sola. Qui invece il ramo demo
            viene prima e gli altri tre non vengono nemmeno guardati. */}
        {eProgettoDemo(id) ? (
          <div
            className="flex items-center gap-x-2"
            data-testid="navbar-stato-demo"
          >
            <CloudOff className="size-[20px] text-muted-foreground" />
            <div className="text-xs text-muted-foreground">
              {t("demo.stato")}
            </div>
          </div>
        ) : (
          <>
            {isPending && (
              <div className="flex items-center" data-testid="navbar-save-icon" title={t("navbar.saving")} aria-label={t("navbar.saving")}>
                <Loader className="size-[20px] animate-spin text-muted-foreground" />
              </div>
            )}
            {!isPending && isError && (
              <div className="flex items-center gap-x-2" data-testid="navbar-save-error" role="alert" aria-label={t("navbar.saveFailed")}>
                {/* VOCE 190: l'errore di salvataggio lascia una traccia
                    leggibile in console con il dettaglio che il server ha
                    dato, non solo il fatto che è fallito. Chi guarda
                    /admin → attività può incrociare lato server. */}
                {(() => {
                  const detail = currentStatus === "error" ? "salvataggio non riuscito (stato mutazione: " + currentStatus + ")" : "";
                  console.error("[salvataggio] non riuscito:", detail);
                  return null;
                })()}
                <CloudOff className="size-[20px] text-muted-foreground" />
                {/* VOCE 146: l'errore diventa un pulsante Riprova, non un muro.
                    Disabled mentre un volo e' in corso: un clic una richiesta. */}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onSaveNow?.()}
                  disabled={isPending}
                  data-testid="navbar-save-retry"
                  className="h-7 px-2 text-xs"
                >
                  {t("navbar.saveRetry")}
                </Button>
                {/* VOCE 146: se il server non risponde, l'uscita e' la copia
                    locale del progetto COMPLETO (busta multipagina, la stessa
                    che viaggia al salvataggio): un file che non dipende da
                    nessuna rete. In demo il divieto sta dentro downloadFile,
                    che mostra la spiegazione. */}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => editor?.esportaProgetto(defaultName)}
                  data-testid="navbar-save-offline"
                  className="h-7 px-2 text-xs"
                >
                  <Download className="size-3.5 mr-1.5" />
                  {t("navbar.saveOffline")}
                </Button>
              </div>
            )}
            {!isPending && !isError && (
              <div
                className="flex items-center"
                data-testid="navbar-save-icon"
                title={
                  oraUltimoSalvataggio
                    ? t("navbar.savedAt", { ora: oraUltimoSalvataggio })
                    : t("navbar.saveMenuHint")
                }
                aria-label={
                  oraUltimoSalvataggio
                    ? t("navbar.savedAt", { ora: oraUltimoSalvataggio })
                    : t("navbar.saveMenuHint")
                }
              >
                <Cloud className="size-[20px] text-muted-foreground" />
                {/* VOCE 146: l'ora dell'ultimo salvataggio confermato. Su
                    telefono non sta in mezzo alla barra (la riga scorre), ma
                    resta nel titolo accessibile e nel menu File. */}
                {oraUltimoSalvataggio && (
                  <span className="hidden md:inline mr-1 text-xs text-muted-foreground">
                    {oraUltimoSalvataggio}
                  </span>
                )}
                {/* VOCE 146: Salva ora visibile e accessibile, non solo Ctrl+S.
                    Disabled durante il volo: la coda unica collassa comunque
                    i doppii, ma il pulsante non fa credere il contrario. */}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onSaveNow?.()}
                  disabled={isPending}
                  data-testid="navbar-save-now"
                  className="h-7 px-2 text-xs"
                >
                  {t("navbar.saveNow")}
                </Button>
              </div>
            )}
          </>
        )}
        <div className="ml-auto flex items-center gap-x-3">
          <Hint label={t("navbar.present")} side="bottom" sideOffset={10}>
            <Button
              size="icon"
              variant="ghost"
              onClick={onPresent}
              aria-label={t("navbar.present")}
              title={t("navbar.present")}
              data-testid="navbar-present"
            >
              <Play className="size-4" />
            </Button>
          </Hint>
          <TooltipProvider>
          <Tooltip>
          <DropdownMenu modal={false}>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger asChild>
                <Button
                size="icon"
                variant="outline"
                aria-label={t("navbar.share")}
                title={t("navbar.share")}
                data-testid="navbar-share"
                >
                <Share2 className="size-4" />
                </Button>
              </DropdownMenuTrigger>
            </TooltipTrigger>
            <TooltipContent className="text-background bg-foreground border-foreground" side="bottom" sideOffset={10}>
              <p className="font-semibold">{t("navbar.share")}</p>
            </TooltipContent>
            <DropdownMenuContent align="end" className="min-w-[15rem]">
              <DropdownMenuItem
                data-testid="share-copy-link"
                disabled={sharing}
                onClick={() => void copyReviewLink()}
              >
                {sharing ? <Loader className="size-4 mr-2 animate-spin" /> : <Link2 className="size-4 mr-2" />} {t("navbar.copyLink")}
              </DropdownMenuItem>
              <DropdownMenuItem
                data-testid="share-whatsapp"
                disabled={sharing}
                onClick={() => void shareWhatsApp()}
              >
                <MessageCircle className="size-4 mr-2" /> {t("navbar.shareWhatsApp")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <div
                className="px-2 pb-2 pt-1.5"
                data-testid="share-personalizza"
              >
                <p className="text-[11px] font-medium text-muted-foreground">
                  {t("navbar.personalizzaLink")}
                </p>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <span className="text-min text-muted-foreground">/s/</span>
                  <input
                    value={codicePersonale}
                    onChange={(e) => setCodicePersonale(e.target.value)}
                    placeholder="tuo-link"
                    data-testid="share-personalizza-input"
                    aria-label={t("navbar.personalizzaLink")}
                    className="h-8 min-w-0 flex-1 rounded-md border border-border bg-background px-2 text-min outline-none transition focus:border-primary/50"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={salvandoPersonale || !codicePersonale.trim()}
                    onClick={() => void salvaPersonale()}
                    data-testid="share-personalizza-salva"
                    className="h-8 px-2 text-min"
                  >
                    {salvandoPersonale ? (
                      <Loader className="size-3.5 animate-spin" />
                    ) : (
                      t("navbar.personalizzaSalva")
                    )}
                  </Button>
                </div>
                {esitoPersonale && (
                  <p
                    className="mt-1.5 text-[11px] leading-snug text-muted-foreground"
                    data-testid="share-personalizza-esito"
                    role="status"
                  >
                    {esitoPersonale}
                  </p>
                )}
              </div>
              <DropdownMenuItem
                data-testid="share-qr"
                disabled={sharing}
                onClick={() => void shareQR()}
              >
                <QrCode className="size-4 mr-2" /> {t("navbar.shareQR")}
              </DropdownMenuItem>
              {/* ── 367/285: IL LIBRO COLLABORATIVO, accanto a condividi/QR ──
                  Visibile anche in demo (nascondere non è vietare): chi non
                  ha sessione apre il pannello e vede la nota effimera e i
                  campi di un lettore — il fermo vero è nella rotta. */}
              <DropdownMenuItem
                data-testid="navbar-libro-collaborativo"
                onClick={() => setLibroAperto(true)}
              >
                <BookOpen className="size-4 mr-2" /> {t("navbar.menuLibro")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {/* ⚠️ VISIBILE ANCHE IN DEMO, come «Pubblica»: nascondere non è
                  vietare, e chi prova il prodotto deve vedere che la
                  collaborazione esiste. Il clic NON naviga verso
                  `/collaboration/demo` — che è la pagina di un progetto che
                  non esiste — ma apre la registrazione con l'azione giusta:
                  condividere. */}
              <DropdownMenuItem
                data-testid="navbar-collaboration"
                onClick={() => {
                  if (bloccaInDemo("condividi")) return;
                  onEsci(`/collaboration/${id}`);
                }}
              >
                <Users className="size-4 mr-2" /> {t("collab.manage")}
              </DropdownMenuItem>
              {/* ── ⚠️ PUBBLICA RESTA VISIBILE ANCHE IN DEMO (voce 105) ────────
                  Una versione precedente lo nascondeva, e nascondere non è
                  vietare: chi prova il prodotto senza account deve poter
                  VEDERE che la pubblicazione esiste — è metà del motivo per
                  cui uno si registra — e scoprire lì, in una frase, perché
                  qui non parte. Un pulsante che sparisce non spiega niente e
                  non invoglia nessuno.
                  Il divieto è comunque doppio: qui il clic non chiama la
                  mutazione, e il server rifiuta `POST /api/social/publish/demo`
                  con 403 anche a chi ha una sessione vera in tasca. */}
              <DropdownMenuItem
                data-testid="navbar-publish"
                onClick={() => {
                  if (bloccaInDemo("pubblica")) return;
                  publishDesign.mutate(id);
                }}
              >
                <Globe className="size-4 mr-2 text-marchio-testo" /> {t("social.publish")}
              </DropdownMenuItem>
              {!eProgettoDemo(id) && (
                <>
                  <DropdownMenuItem
                    data-testid="navbar-unpublish"
                    onClick={() => unpublishDesign.mutate(id)}
                  >
                    <EyeOff className="size-4 mr-2" /> {t("social.unpublish")}
                  </DropdownMenuItem>
                </>
              )}
              {/* ⛔ «Ritira» resta l'unica voce fuori dalla demo, e non è
                  un'incoerenza: ritirare presuppone che qualcosa sia stato
                  pubblicato, e in demo non lo è mai. Un divieto su
                  un'azione che non può esistere è solo rumore.
                  «Pubblica» e «Collabora» invece si vedono: descrivono cose
                  che il prodotto fa davvero, ed è metà del motivo per cui
                  uno si registra. */}
            </DropdownMenuContent>
          </DropdownMenu>
        </Tooltip>
          </TooltipProvider>
          {/* Il modulo di export si carica APRENDO il menu, non cliccando il
              formato (29/7, voce 2g): mentre l'utente legge le sei voci il
              codice arriva, e il clic resta immediato come prima. */}
          <DropdownMenu
            modal={false}
            open={exportAperto}
            onOpenChange={(aperto) => {
              // ── IN DEMO IL PANNELLO DELLE OPZIONI SI APRE LO STESSO (7/9) ──
              // Prima (voce 105) il menu non si apriva proprio: il visitatore
              // vedeva il cartello «qui finisce la demo» e il pannello in
              // stile Canva restava invisibile — Marco il 7/9 non trovava
              // piu' la finestra delle opzioni, online. Ora il pannello e'
              // la vetrina: si apre, si sfogliano le opzioni, e il divieto
              // scatta a valle — sui download veri (`downloadFile` e il
              // ponte degli export) — dove l'invito a registrarsi arriva al
              // momento giusto. Le due bugie temute dal vecchio commento
              // (WebP «non supportato», PowerPoint che aspetta una promessa)
              // erano delle RIGHE del menu che chiamano i saver diretti:
              // qui non si apre il menu, si apre il pannello — e il pannello
              // sa di essere in demo (`inDemo()`), quindi non dice bugie.
              if (aperto && inDemo()) {
                setExportAperto(false);
                setPannelloScaricaAperto(true);
                editor?.preparaExport?.();
                return;
              }
              setExportAperto(aperto);
              if (aperto) editor?.preparaExport?.();
            }}
          >
            <DropdownMenuTrigger asChild>
              <Button
                data-onboarding="export"
                data-testid="navbar-export"
                size="sm"
                className="grad-magia text-primary-foreground hover:brightness-105 shadow-[0_4px_14px_hsl(var(--primary)/0.3)]"
              >
                {t("navbar.export")}
                <Download className="size-4 ml-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-[21rem] p-1.5">
              {/* VOCE 290 (incarico 106): l'ingresso unico del pannello Scarica.
                  Le voci sotto restano raggiungibili come oggi finché Marco non
                  decide di toglierle: niente cancelli qui, solo una porta nuova. */}
              <MenuRow
                testId="navbar-scarica-pannello"
                icon={Download}
                bg="bg-primary/10"
                fg="text-marchio-testo"
                title={t("navbar.export")}
                description={t("scarica.descrizione")}
                onClick={() => {
                  setExportAperto(false);
                  setPannelloScaricaAperto(true);
                }}
              />
              <DropdownMenuSeparator className="my-1" />
              <MenuRow
                icon={FileImage}
                bg="bg-blue-100"
                fg="text-blue-600"
                title={t("navbar.download.png")}
                badge={{ label: t("navbar.download.recommended"), tone: "recommended" }}
                description={t("navbar.download.png.desc")}
                onClick={() => editor?.savePng(name)}
              />
              <MenuRow
                icon={FileImage}
                checkered
                fg="text-foreground"
                bg=""
                title={t("navbar.download.pngTransparent")}
                badge={{ label: t("navbar.download.freeHere"), tone: "free" }}
                description={t("navbar.download.pngTransparent.desc")}
                onClick={() => editor?.savePngTransparent(name)}
              />
              <MenuRow
                icon={FileImage}
                bg="bg-amber-100"
                fg="text-amber-600"
                title={t("navbar.download.jpg")}
                description={t("navbar.download.jpg.desc")}
                onClick={() => editor?.saveJpg(name)}
              />
              {/* WebP (26/7): stesso disegno, ~30% di peso in meno. Se il
                  browser non lo sa produrre lo diciamo, invece di scaricare un
                  PNG col nome sbagliato — che è il difetto che il JPG aveva. */}
              <MenuRow
                icon={FileImage}
                bg="bg-teal-100"
                fg="text-teal-600"
                title={t("navbar.download.webp")}
                badge={{ label: t("navbar.download.freeHere"), tone: "free" }}
                description={t("navbar.download.webp.desc")}
                onClick={async () => {
                  // `await` anche quando la risposta e' gia' pronta: al primo
                  // clic il modulo di export deve ancora arrivare (voce 2g).
                  // Senza, si leggerebbe una Promise — sempre vera — e il
                  // messaggio «il tuo browser non sa fare WebP» non uscirebbe
                  // mai. Il difetto silenzioso, non quello che si vede.
                  if (!(await editor?.saveWebp(name))) {
                    toast.error(t("navbar.download.webp.unsupported"));
                  }
                }}
              />
              {/* GIF (PROMPT 4): il formato che l'Anima produceva da solo, ora
                  nel menu. Documento animato = GIF animata dell'intero foglio;
                  documento piatto = la pagina corrente come immagine GIF. */}
              <MenuRow
                testId="navbar-download-gif"
                icon={FileImage}
                bg="bg-emerald-100"
                fg="text-emerald-600"
                title={t("navbar.download.gif")}
                description={t("navbar.download.gif.desc")}
                onClick={async () => {
                  const toastId = toast.loading(t("navbar.download.gif.loading"));
                  editor
                    ?.saveGif(name)
                    .then(() => toast.success(t("navbar.download.gif.done"), { id: toastId }))
                    .catch(() => toast.error(t("navbar.download.gif.error"), { id: toastId }));
                }}
              />
              {/* GENERAZIONE IN SERIE (voce 266): il progetto aperto è il
                  modello, un CSV con una riga per copia, e lo ZIP esce dal
                  browser. Il dialogo chiede lui il file e mostra l'anteprima
                  della prima riga prima di generare. */}
              <MenuRow
                testId="navbar-download-serie"
                icon={FileSpreadsheet}
                bg="bg-cyan-100"
                fg="text-cyan-700"
                title={t("serie.titolo")}
                description={t("serie.desc")}
                onClick={() => {
                  setExportAperto(false);
                  setSerieAperta(true);
                }}
              />
              <DropdownMenuSeparator className="my-1" />
              {/* VOCE 19: una voce, due preimpostazioni — il modello di Canva.
                  «PDF da stampa» non è più una voce in più: è l'interruttore.
                  Restano gratis entrambe (decisione 1/9: la corona, quando
                  arriverà, sta su CMYK — che oggi non esiste; niente ganci
                  finti). La chiave pdfPrint sopravvive come etichetta del
                  grilletto, e così non nasce nessuna chiave nuova ×37. */}
              <MenuRow
                testId="navbar-download-pdf"
                icon={FileText}
                bg="bg-rose-100"
                fg="text-rose-600"
                title={t("navbar.download.pdf")}
                description={t("navbar.download.pdf.desc")}
                interruttore={{
                  acceso: pdfStampa,
                  onCambia: () => cambiaPdfStampa(!pdfStampa),
                  etichetta: t("navbar.download.pdfPrint"),
                }}
                interruttore2={
                  pdfStampa
                    ? {
                        acceso: segniTaglio,
                        onCambia: () => cambiaSegniTaglio(!segniTaglio),
                        etichetta: t("navbar.download.segniTaglio"),
                      }
                    : undefined
                }
                onClick={() =>
                  editor?.savePdf(name, pdfStampa ? "stampa" : "standard", {
                    segniTaglio,
                  })
                }
              />
              <MenuRow
                icon={Presentation}
                bg="bg-orange-100"
                fg="text-orange-600"
                title={t("navbar.download.pptx")}
                description={t("navbar.download.pptx.desc")}
                onClick={() => {
                  const toastId = toast.loading(t("navbar.download.pptx.loading"));
                  editor
                    ?.savePptx(name)
                    .then(() => toast.success(t("navbar.download.pptx.done"), { id: toastId }))
                    .catch(() => toast.error(t("navbar.download.pptx.error"), { id: toastId }));
                }}
              />
              {/* Incarico 272: il diamante dice che l'EXPORT è Pro, non che
                  l'utente non lo è — sta sempre, per free, Pro e Ultra.
                  `bloccatoPsd` resta per il blocco al clic (paywall). */}
              <MenuRow
                testId="export-psd-riga"
                icon={Layers3}
                bg="bg-violet-100"
                fg="text-violet-600"
                title={t("navbar.download.psd")}
                description={t("navbar.download.psd.desc")}
                corona
                onClick={() => {
                  // Voce 276 — l'export è PRO: chi è bloccato vede la finestra
                  // dell'abbonamento, non un download. Mentre l'abbonamento
                  // carica il clic è un no-op (un abbonato che clicca prima
                  // dell'idratazione non deve vedere il paywall).
                  if (paywallCarica) return;
                  if (bloccatoPsd) {
                    triggerPaywall();
                    return;
                  }
                  // Voce 240 — come il PowerPoint: il modulo pesante arriva al
                  // primo clic, e la persona vede che sta lavorando.
                  const toastId = toast.loading(t("navbar.download.psd.loading"));
                  editor
                    ?.savePsd(name)
                    .then(() => toast.success(t("navbar.download.psd.done"), { id: toastId }))
                    .catch(() => toast.error(t("navbar.download.psd.error"), { id: toastId }));
                }}
              />
              <MenuRow
                icon={PenTool}
                bg="bg-violet-100"
                fg="text-violet-600"
                title={t("navbar.download.svg")}
                badge={{ label: t("navbar.download.freeHere"), tone: "free" }}
                description={t("navbar.download.svg.desc")}
                onClick={() => editor?.saveSvg(name)}
              />
              <DropdownMenuSeparator className="my-1" />
              <MenuRow
                icon={FileJson}
                bg="bg-muted"
                fg="text-muted-foreground"
                title={t("navbar.download.json")}
                description={t("navbar.download.json.desc")}
                onClick={() => editor?.saveJson(name)}
              />
            </DropdownMenuContent>
          </DropdownMenu>
          <PannelloScarica
            aperto={pannelloScaricaAperto}
            onChiuso={() => setPannelloScaricaAperto(false)}
            savers={editor as unknown as Exporters}
            documento={documento}
            pagine={editor?.getPages?.() ?? []}
            pagineAttivaId={editor?.getActivePageId?.() ?? ""}
            miniatureDi={(json) => {
              const ws = editor?.getWorkspace?.();
              return renderPageThumbnail(
                json,
                Number(ws?.width) || 1080,
                Number(ws?.height) || 1080,
                180,
              );
            }}
            puoAprire={!bloccatoPsd}
            onUpgrade={triggerPaywall}
          />
          {/* VOCE 134: chi sta lavorando qui adesso. Solo iniziali e nome al
              passaggio: la presenza è un fatto, non un pannello. */}
          {presenti && presenti.length > 0 && (
            <div
              className="flex items-center -space-x-2"
              data-testid="presenza-collaboratori"
              aria-label={presenti.map((p) => p.nome || p.userId).join(", ")}
            >
              {presenti.slice(0, 5).map((p) => (
                <span
                  key={p.userId}
                  data-testid="presenza-avatar"
                  title={p.nome || p.userId}
                  className="flex size-8 items-center justify-center rounded-full bg-primary text-[13px] font-semibold text-primary-foreground ring-2 ring-background"
                >
                  {(p.nome || p.userId).trim().slice(0, 2).toUpperCase()}
                </span>
              ))}
            </div>
          )}
          <UserButton />
        </div>
      </div>
      {presenterImages && (
        <PresenterMode
          images={presenterImages}
          onClose={() => setPresenterImages(null)}
        />
      )}
      {workflowsOpen && editor && <WorkflowsDialog editor={editor} onClose={() => setWorkflowsOpen(false)} removeBackground={() => { setWorkflowsOpen(false); onChangeActiveTool("remove-bg"); }} />}
      {qrUrl && (
        <QrProgettoDialog url={qrUrl} onClose={() => setQrUrl(null)} />
      )}
      {/* 367/285: libroId = projectId (il progetto È il libro); pagina =
          l'id della pagina attiva, letto all'apertura del pannello; autore
          e ruolo vengono dalla sessione (idioma useQuotaAi/UserButton). */}
      {libroAperto && (
        <Dialog open onOpenChange={(aperto) => { if (!aperto) setLibroAperto(false); }}>
          <DialogContent className="max-w-md" data-testid="libro-dialog">
            <DialogHeader>
              <DialogTitle>{t("navbar.menuLibro")}</DialogTitle>
              <DialogDescription>{t("libro.persistente")}</DialogDescription>
            </DialogHeader>
            <PannelloLibroCollaborativo
              libroId={id}
              pagina={editor ? editor.getActivePageId() : "pagina-1"}
              autore={autoreLibro}
              ruolo={ruoloLibro}
            />
          </DialogContent>
        </Dialog>
      )}
      {serieAperta && editor && (
        <GenerazioneSerieDialog
          open
          onClose={() => setSerieAperta(false)}
          editor={editor}
          nomeBase={name}
        />
      )}
    </nav>
  );
};
