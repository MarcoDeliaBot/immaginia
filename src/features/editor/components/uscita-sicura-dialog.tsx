"use client";

import { CloudOff, Download, Loader, LogOut, RefreshCw, Sparkles } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { enEditorExit } from "@/lib/i18n/en-editor-exit";
import { cn } from "@/lib/utils";
import type {
  FaseUscita,
  MotivoScelta,
} from "@/features/editor/hooks/use-uscita-sicura";

registraDizionarioExtra(enEditorExit);

// ─────────────────────────────────────────────────────────────────────────────
// LA FINESTRA DELL'USCITA (voce 108)
//
// ── ⚠️ PERCHÉ ARRIVA A CARICAMENTO DIFFERITO ──
// Chi apre l'editor per spostare un testo non deve scaricarla: la vede solo
// chi se ne va con del lavoro non salvato, cioè quasi nessuno. È la stessa
// regola già applicata alla finestra «Crea nuovo» (29/7) e al motore del
// controllo qualità: il posto giusto è «più tardi», non «più grande» — il
// tetto del pacchetto dell'editor non si alza per una finestra.
//
// ── ACCESSIBILE PERCHÉ È IL MOMENTO IN CUI SI PERDE IL LAVORO ──
// `Dialog` di Radix porta con sé le tre cose che qui contano davvero: il
// fuoco entra dentro e non esce (chi naviga con Tab non finisce sul foglio
// dietro), Esc chiude, e il lettore di schermo annuncia titolo e descrizione
// invece di leggere il canvas. Ogni azione è un `<button>` vero: si arriva con
// Tab e si preme con Invio o barra spaziatrice.
//
// ── LE AZIONI SONO RIGHE, NON UNA FILA DI PULSANTI ──
// Sono tre scelte con conseguenze diverse, e due si somigliano abbastanza da
// venire confuse di corsa («scarica» e «esci» finiscono tutte e due con il
// progetto fuori dal server). Ognuna porta scritto **che cosa succede**, e
// quella che perde lavoro sta in fondo, chiede conferma e ha il colore
// dell'azione distruttiva.
// ─────────────────────────────────────────────────────────────────────────────

interface RigaProps {
  testId: string;
  icon: LucideIcon;
  title: string;
  description: string;
  tone?: "normale" | "pericolo";
  autoFocus?: boolean;
  onClick: () => void;
}

const Riga = ({
  testId,
  icon: Icon,
  title,
  description,
  tone = "normale",
  autoFocus,
  onClick,
}: RigaProps) => (
  <button
    type="button"
    data-testid={testId}
    autoFocus={autoFocus}
    onClick={onClick}
    className={cn(
      "flex w-full items-start gap-x-3 rounded-lg border p-3 text-left transition",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
      tone === "pericolo"
        ? "border-destructive/30 hover:bg-destructive/5"
        : "hover:bg-accent",
    )}
  >
    <span
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-lg",
        tone === "pericolo"
          ? "bg-destructive/10 text-destructive"
          : "bg-primary/10 text-marchio-testo",
      )}
    >
      <Icon className="size-[18px]" strokeWidth={2} />
    </span>
    <span className="min-w-0">
      <span
        className={cn(
          "block text-[15px] font-semibold leading-tight",
          tone === "pericolo" ? "text-destructive" : "text-foreground",
        )}
      >
        {title}
      </span>
      <span className="mt-1 block text-[13px] leading-snug text-muted-foreground">
        {description}
      </span>
    </span>
  </button>
);

interface UscitaSicuraDialogProps {
  fase: FaseUscita;
  motivo: MotivoScelta;
  conferma: boolean;
  onRiprova: () => void;
  onScarica: () => void;
  onRegistrati: () => void;
  onChiediConferma: () => void;
  onEsciSenzaSalvare: () => void;
  onResta: () => void;
}

export const UscitaSicuraDialog = ({
  fase,
  motivo,
  conferma,
  onRiprova,
  onScarica,
  onRegistrati,
  onChiediConferma,
  onEsciSenzaSalvare,
  onResta,
}: UscitaSicuraDialogProps) => {
  const { t } = useI18n();
  const inErrore = motivo === "errore";
  const inDubbio = motivo === "ambiguo";
  // ⚠️ Su un esito ambiguo NON si offre «Riprova»: la richiesta di prima puo'
  // essere ancora viva. E non si promette che le modifiche andranno perse,
  // perche' potrebbero essere gia' arrivate: si dice che non lo sappiamo.
  const titolo = inDubbio
    ? t("editor.exit.slowTitle")
    : inErrore
      ? t("editor.exit.failTitle")
      : t("editor.exit.demoTitle");
  const corpo = inDubbio
    ? t("editor.exit.slowBody")
    : inErrore
      ? t("editor.exit.failBody")
      : t("editor.exit.demoBody");
  // In demo si sa con certezza che nulla e' stato scritto; negli altri due
  // casi no, e il testo lo dichiara.
  const conseguenza = motivo === "demo"
    ? t("editor.exit.leaveAsk")
    : t("editor.exit.leaveMaybe");

  return (
    <Dialog
      open={fase !== "inattivo"}
      onOpenChange={(aperto) => {
        if (!aperto) onResta();
      }}
    >
      <DialogContent
        data-testid="uscita-dialog"
        data-fase={fase}
        data-motivo={motivo}
        className="max-w-md"
      >
        {fase === "salvataggio" ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-x-2">
                <Loader className="size-5 animate-spin text-marchio-testo" />
                {t("editor.exit.saving")}
              </DialogTitle>
              <DialogDescription>{t("editor.exit.savingBody")}</DialogDescription>
            </DialogHeader>
            <Button
              variant="outline"
              data-testid="uscita-resta"
              onClick={onResta}
            >
              {t("common.cancel")}
            </Button>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-x-2">
                <CloudOff className="size-5 text-destructive" />
                {titolo}
              </DialogTitle>
              <DialogDescription>
                {corpo}
              </DialogDescription>
            </DialogHeader>

            <div className="flex flex-col gap-y-2">
              {inErrore && (
                <Riga
                  testId="uscita-riprova"
                  icon={RefreshCw}
                  autoFocus
                  title={t("data.retry")}
                  description={t("editor.exit.retryHint")}
                  onClick={onRiprova}
                />
              )}
              {/* ── ⚠️ IN DEMO LA COPIA NON SI OFFRE (voce 105) ──────────────
                  «Scarica una copia» e' la rete di sicurezza della voce 108
                  per chi non riesce a salvare un progetto VERO. Offrirla
                  anche qui l'avrebbe trasformata nella via per portare
                  fuori il risultato senza registrarsi — cioe' il divieto
                  della voce 105 riaperto dalla porta di servizio, e per
                  giunta nel punto in cui la persona e' piu' disposta a
                  cliccare qualunque cosa.
                  Al suo posto c'e' l'unica strada che risolve davvero il
                  problema che la finestra ha appena descritto. */}
              {motivo === "demo" ? (
                <Riga
                  testId="uscita-registrati"
                  icon={Sparkles}
                  autoFocus
                  title={t("editor.exit.demoRegistrati")}
                  description={t("editor.exit.demoRegistratiHint")}
                  onClick={onRegistrati}
                />
              ) : (
                <Riga
                  testId="uscita-scarica"
                  icon={Download}
                  autoFocus={!inErrore}
                  title={t("editor.exit.download")}
                  description={t("editor.exit.downloadHint")}
                  onClick={onScarica}
                />
              )}
              {conferma ? (
                <Riga
                  testId="uscita-esci-conferma"
                  icon={LogOut}
                  tone="pericolo"
                  autoFocus
                  title={t("editor.exit.leaveConfirm")}
                  description={conseguenza}
                  onClick={onEsciSenzaSalvare}
                />
              ) : (
                <Riga
                  testId="uscita-esci"
                  icon={LogOut}
                  tone="pericolo"
                  title={t("editor.exit.leave")}
                  description={conseguenza}
                  onClick={onChiediConferma}
                />
              )}
            </div>

            <Button
              variant="ghost"
              data-testid="uscita-resta"
              onClick={onResta}
            >
              {t("common.cancel")}
            </Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
