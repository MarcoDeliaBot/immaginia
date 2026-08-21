"use client";

// ─────────────────────────────────────────────────────────────────────────────
// BARRA RAPIDA SULLA CARD (27/7, Cockpit intervento 3 — seguito).
//
// Marco, sulla griglia dei progetti:
//
// > «Al passaggio del mouse comparirebbe una barra rapida: Modifica · Anteprima
// > · Duplica · Ridimensiona · Condividi · ••• […] Le azioni importanti non
// > emergono.»
//
// Aveva ragione: al passaggio del mouse compariva **un solo pulsante**, il
// `•••`. Tutto — duplicare, rinominare, archiviare, pubblicare — stava dietro
// due clic e la lettura di un menu. Un'azione che si fa dieci volte al giorno
// dietro un menu è un'azione che si smette di fare.
//
// ── TRE DECISIONI, E PERCHÉ ──
//
// **1. «Ridimensiona» riusa il deep-link del 27/7.** Non serve una schermata
// nuova: `?strumento=settings` apre l'editor col pannello del formato già
// aperto. È lo stesso meccanismo delle pagine-strumento, e vale la pena
// notarlo — un lavoro fatto due giorni fa paga qui senza scrivere niente.
//
// **2. «Anteprima» compare solo se il progetto è pubblico.** La pagina `/d/<id>`
// esiste soltanto per i progetti pubblicati: mostrare sempre il pulsante
// vorrebbe dire mandare metà delle volte su una pagina che non c'è. Al suo
// posto, su un progetto privato, c'è «Condividi» — che è l'azione che serve
// davvero in quel momento.
//
// **3. «Condividi» fa due cose diverse, e lo dice.** Se il progetto è già
// pubblico copia il link; se non lo è, lo pubblica. Un pulsante che pubblica
// senza dirlo sarebbe un tranello: pubblicare è irreversibile nella percezione
// di chi lo fa, quindi l'etichetta cambia insieme all'azione.
//
// ── PERCHÉ STA IN UN FILE SUO ──
// `projects-view.tsx` è a 926 righe e ha un budget bloccante. Una barra di sei
// azioni dentro la griglia lo farebbe crescere di un centinaio: qui costa due
// righe di montaggio. È la stessa regola dei sette split dell'editor.
// ─────────────────────────────────────────────────────────────────────────────

import { useRouter } from "next/navigation";
import { Copy, Eye, Move, Pencil, Share2 } from "lucide-react";
import { toast } from "sonner";

import { useI18n } from "@/lib/i18n";
import { TOOL_PARAM } from "@/features/editor/plugins/editor-tool-param";
import { enDash } from "@/lib/i18n/en-dash";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

// Le stringhe di questa superficie vivono fuori dal pacchetto iniziale
// (voce 32): chi le mostra le registra all'import. Sincrono di proposito —
// un caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enDash);

export interface QuickActionsProps {
  projectId: string;
  isPublic?: boolean;
  onDuplicate: (id: string) => void;
  onPublish?: (id: string) => void;
  /** Il `•••` esistente: resta, ed è l'ultimo posto dove si guarda. */
  menu: React.ReactNode;
}

/**
 * L'indirizzo pubblico di un progetto. Fuori dal browser (test unitari,
 * rendering server) `window` non esiste: si torna il percorso relativo invece
 * di lanciare.
 */
export const publicUrl = (projectId: string, origin?: string) => {
  const base =
    origin ?? (typeof window === "undefined" ? "" : window.location.origin);
  return `${base}/d/${projectId}`;
};

export const CardQuickActions = ({
  projectId,
  isPublic,
  onDuplicate,
  onPublish,
  menu,
}: QuickActionsProps) => {
  const { t } = useI18n();
  const router = useRouter();

  // `stopPropagation` su tutte: la card intera è cliccabile e apre l'editor.
  // Senza, ogni azione rapida aprirebbe ANCHE il progetto — cioè duplicare
  // porterebbe via dalla pagina, che è il contrario di «rapida».
  const act = (event: React.MouseEvent, run: () => void) => {
    event.stopPropagation();
    event.preventDefault();
    run();
  };

  const share = async () => {
    if (!isPublic) {
      onPublish?.(projectId);
      return;
    }
    const url = publicUrl(projectId);
    try {
      await navigator.clipboard.writeText(url);
      toast.success(t("dash.quick.linkCopied"));
    } catch {
      // Niente permesso per gli appunti (succede in http, in alcuni browser e
      // in incognito): il link si mostra, invece di dire «non riuscito» e
      // lasciare la persona senza niente in mano.
      toast.info(t("dash.quick.linkFailed", { url }));
    }
  };

  return (
    <div
      data-testid="card-quick-actions"
      // Compare al passaggio del mouse, MA resta raggiungibile da tastiera:
      // `focus-within` la mostra quando ci si arriva col Tab. Un'azione che
      // esiste solo per chi ha un mouse è un'azione che manca a qualcuno.
      // `z-30` non e' un ritocco estetico: senza, sulle schede MULTIPAGINA
      // questa barra era irraggiungibile. L'anteprima a scorrimento delle
      // pagine (`project-page-preview.tsx`) compare al passaggio del mouse a
      // `z-20` e prende i clic — quindi su un deck il puntatore finiva sempre
      // sulla miniatura e «•••», Duplica, Pubblica non rispondevano affatto.
      // Non c'era nessun errore: il pulsante si vedeva e basta. Trovato il 27/7
      // rimettendo in CI una prova che nessuno eseguiva da una settimana.
      // Tutta la larghezza della card (27/7, correttivo): a CINQUE colonne le
      // card scendono a 223px, e la barra ristretta per far posto al badge
      // «8 pagine» non conteneva piu' i cinque pulsanti — il menu `•••`
      // finiva fuori dal riquadro e non si poteva premere. Il badge e' salito
      // in alto a destra, dove non contende lo spazio a nessuno.
      // (Prima il conflitto era all'inverso: la barra copriva il badge e
      // l'anteprima multipagina non si caricava. Stesso angolo, terzo giro.)
      className="pointer-events-none absolute inset-x-1.5 bottom-1.5 z-30 flex items-center justify-center gap-0.5 rounded-[11px] bg-white/95 p-1 opacity-0 shadow-lg ring-1 ring-slate-200 backdrop-blur transition-opacity duration-150 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100"
    >
      <QuickButton
        testId="quick-edit"
        label={t("dash.quick.edit")}
        icon={Pencil}
        onClick={(event) => act(event, () => router.push(`/editor/${projectId}`))}
      />
      <QuickButton
        testId="quick-resize"
        label={t("dash.quick.resize")}
        icon={Move}
        onClick={(event) =>
          act(event, () =>
            router.push(`/editor/${projectId}?${TOOL_PARAM}=settings`),
          )
        }
      />
      <QuickButton
        testId="quick-duplicate"
        label={t("dash.action.duplicate")}
        icon={Copy}
        onClick={(event) => act(event, () => onDuplicate(projectId))}
      />
      {isPublic && (
        <QuickButton
          testId="quick-preview"
          label={t("dash.quick.preview")}
          icon={Eye}
          onClick={(event) =>
            act(event, () => window.open(publicUrl(projectId), "_blank", "noopener"))
          }
        />
      )}
      <QuickButton
        testId="quick-share"
        label={t("dash.quick.share")}
        icon={Share2}
        onClick={(event) => act(event, share)}
      />
      <span
        className="ml-0.5 border-l border-border pl-0.5"
        onClick={(event) => event.stopPropagation()}
      >
        {menu}
      </span>
    </div>
  );
};

const QuickButton = ({
  testId,
  label,
  icon: Icon,
  onClick,
}: {
  testId: string;
  label: string;
  icon: typeof Pencil;
  onClick: (event: React.MouseEvent) => void;
}) => (
  <button
    type="button"
    data-testid={testId}
    onClick={onClick}
    // Il nome sta nel `title` E in `aria-label`: sei icone in fila senza nomi
    // sono un rebus, e mettere le parole allargherebbe la barra oltre la card.
    title={label}
    aria-label={label}
    className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-500"
  >
    <Icon className="size-[17px]" />
  </button>
);
