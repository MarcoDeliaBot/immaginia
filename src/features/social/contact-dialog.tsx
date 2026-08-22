"use client";

// ─────────────────────────────────────────────────────────────────────────────
// «CONTATTA» — la finestra che si apre dal profilo pubblico (voce 36).
//
// ── DUE COSE CHE QUESTA FINESTRA DICE, E CHE NON SONO DECORAZIONE ──
// 1. **Non chiede la tua email, e non mostra la sua.** La riga sotto al titolo
//    lo scrive, perché è la domanda che una persona si fa prima di premere
//    invio — e perché è vera: nel corpo della richiesta non c'è nessun campo
//    per l'indirizzo, e nella risposta dell'API non ne torna nessuno.
// 2. **Chi riceve deve accettare.** Non è un messaggio che arriva in chat: è
//    una richiesta. Dirlo prima evita la delusione di chi aspetta una risposta
//    immediata, e soprattutto è il consenso su cui regge tutta la voce.
//
// ⚠️ Il testo dell'errore lo sceglie il SERVER (`contatti.errore.*`): tre
// motivi diversi — bloccato, contatti chiusi, solo chi seguo — arrivano qui
// come la stessa chiave, di proposito. Se l'interfaccia li distinguesse
// diventerebbe uno strumento per scoprire chi ti ha bloccato.
// ─────────────────────────────────────────────────────────────────────────────
import { FormEvent, useEffect, useRef, useState } from "react";
import { Loader2, Send, ShieldCheck, X } from "lucide-react";
import { toast } from "sonner";

import { useI18n } from "@/lib/i18n";
import { enSocial } from "@/lib/i18n/en-social";
import { enSupport } from "@/lib/i18n/en-support";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import {
  LUNGHEZZA_MASSIMA,
  LUNGHEZZA_MINIMA,
  MOTIVI_CONTATTO,
  type MotivoContatto,
} from "@/lib/contatti";
import { inviaRichiesta, type ErroreContatto } from "@/features/social/contatti";

registraDizionarioExtra(enSocial);
// Il pulsante «Annulla» e' una stringa dell'assistenza: senza questa riga si
// legge «support.cancel» sullo schermo. Stessa ragione di `report-dialog.tsx`.
registraDizionarioExtra(enSupport);

export const ContactDialog = ({
  open,
  onClose,
  handle,
  nome,
  onInviata,
}: {
  open: boolean;
  onClose: () => void;
  handle: string;
  nome?: string | null;
  onInviata?: () => void;
}) => {
  const { t } = useI18n();
  const [motivo, setMotivo] = useState<MotivoContatto>("lavoro");
  const [messaggio, setMessaggio] = useState("");
  const [invio, setInvio] = useState(false);
  const [errore, setErrore] = useState<string | null>(null);

  const finestra = useRef<HTMLFormElement>(null);
  const testo = useRef<HTMLTextAreaElement>(null);

  // ── ⚠️ LA TASTIERA NON DEVE POTER USCIRE DA QUI ─────────────────────────────
  //
  // Una finestra modale che non trattiene il fuoco è modale solo per chi usa il
  // mouse: con `Tab` si arriva ai pulsanti della pagina sotto, che il velo
  // nasconde ma non disattiva — si finisce per premere «Segui» credendo di
  // premere «Invia», senza nemmeno vedere dove si è.
  //
  // Tre cose, e sono le tre che mancavano:
  //  · all'apertura il fuoco entra nel campo del messaggio (che è la cosa da
  //    fare, non un pulsante di contorno);
  //  · `Tab` e `Shift+Tab` girano dentro la finestra;
  //  · alla chiusura il fuoco torna dove stava, cioè sul bottone «Contatta»,
  //    e non riparte dall'inizio della pagina.
  useEffect(() => {
    if (!open) return;
    const primaDiQui = document.activeElement as HTMLElement | null;
    testo.current?.focus();

    const tasti = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") return onClose();
      if (evento.key !== "Tab") return;
      // ⚠️ `:not([disabled])` NON è una rifinitura, ed è il difetto che la
      // prova in browser ha trovato. Il pulsante «Invia» è spento finché il
      // messaggio è troppo corto — cioè proprio all'apertura, quando il campo è
      // vuoto — e un pulsante spento non riceve il fuoco. Considerandolo
      // «l'ultimo» il giro non si chiudeva mai: dal pulsante «Annulla» il Tab
      // usciva dalla finestra e finiva sulla pagina sotto.
      const dentro = Array.from(
        finestra.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      ).filter((elemento) => elemento.getClientRects().length > 0);
      if (!dentro.length) return;
      const primo = dentro[0];
      const ultimo = dentro[dentro.length - 1];
      const attivo = document.activeElement;
      if (evento.shiftKey && (attivo === primo || !finestra.current?.contains(attivo))) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && attivo === ultimo) {
        evento.preventDefault();
        primo.focus();
      }
    };
    document.addEventListener("keydown", tasti);
    return () => {
      document.removeEventListener("keydown", tasti);
      primaDiQui?.focus?.();
    };
  }, [open, onClose]);

  useEffect(() => {
    if (open) setErrore(null);
  }, [open]);

  if (!open) return null;

  const scritto = messaggio.trim().length;
  const abbastanza = scritto >= LUNGHEZZA_MINIMA;

  const invia = async (evento: FormEvent) => {
    evento.preventDefault();
    if (invio || !abbastanza) return;
    setInvio(true);
    setErrore(null);
    try {
      await inviaRichiesta({ handle, motivo, messaggio: messaggio.trim() });
      toast.success(t("contatti.inviata"));
      setMessaggio("");
      onInviata?.();
      onClose();
    } catch (e) {
      const err = e as ErroreContatto;
      // 401 non è un errore di contenuto: è «non sei entrato».
      setErrore(
        err?.status === 401
          ? t("contatti.errore.accesso")
          : err?.testo
          ? t(err.testo as never)
          : t("contatti.errore.generico"),
      );
    } finally {
      setInvio(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] grid place-items-center bg-[var(--sovrapposizione)] p-4"
      onMouseDown={(evento) =>
        evento.target === evento.currentTarget && onClose()
      }
    >
      <form
        ref={finestra}
        onSubmit={invia}
        data-testid="contact-dialog"
        className="w-full max-w-md space-y-4 rounded-2xl bg-card p-6 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="contact-title"
      >
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-marchio-testo">
            <Send className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="contact-title" className="text-[18px] font-bold text-foreground">
              {t("contatti.titolo", { nome: nome || `@${handle}` })}
            </h2>
            <p className="text-min text-muted-foreground">
              {t("contatti.sottotitolo")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close")}
            className="grid size-9 shrink-0 place-items-center rounded-lg hover:bg-muted"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* ⚠️ I DUE CAMPI SONO A 16px, e non è una scelta tipografica. Sotto i
            16 il Safari di iPhone ingrandisce la pagina appena si tocca il
            campo, e non la rimpicciolisce più: la finestra esce dallo schermo,
            i pulsanti «Invia» e «Annulla» finiscono fuori, e chi sta scrivendo
            si trova a trascinare la pagina per ritrovarli. Erano a 14.5, cioè
            la misura che quel comportamento lo fa scattare. */}
        <label className="block text-[14px] font-medium text-foreground">
          {t("contatti.motivo")}
          <select
            data-testid="contact-motivo"
            value={motivo}
            onChange={(evento) => setMotivo(evento.target.value as MotivoContatto)}
            className="mt-2 h-11 w-full rounded-xl border bg-card px-3 text-[16px]"
          >
            {MOTIVI_CONTATTO.map((valore) => (
              <option key={valore} value={valore}>
                {t(`contatti.motivo.${valore}` as never)}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-[14px] font-medium text-foreground">
          {t("contatti.messaggio")}
          <textarea
            ref={testo}
            data-testid="contact-text"
            value={messaggio}
            onChange={(evento) => setMessaggio(evento.target.value)}
            maxLength={LUNGHEZZA_MASSIMA}
            rows={5}
            placeholder={t("contatti.placeholder")}
            aria-describedby="contact-count"
            className="mt-2 w-full resize-y rounded-xl border p-3 text-[16px] outline-none transition focus:border-primary/50 focus:ring-2 focus:ring-primary/15"
          />
          <span
            id="contact-count"
            data-testid="contact-count"
            className={
              abbastanza
                ? "mt-1 block text-[13px] text-muted-foreground"
                : "mt-1 block text-[13px] text-amber-700"
            }
          >
            {t("contatti.messaggio.aiuto", {
              scritto: String(scritto),
              minimo: String(LUNGHEZZA_MINIMA),
            })}
          </span>
        </label>

        <p
          data-testid="contact-privacy"
          className="flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-min leading-snug text-emerald-800"
        >
          <ShieldCheck className="mt-0.5 size-4 shrink-0" />
          {t("contatti.privacy")}
        </p>

        {errore && (
          <p
            data-testid="contact-error"
            role="alert"
            className="rounded-xl bg-red-50 p-3 text-min leading-snug text-red-700"
          >
            {errore}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-xl border px-4 text-[14px] font-medium"
          >
            {t("support.cancel")}
          </button>
          <button
            data-testid="contact-send"
            disabled={invio || !abbastanza}
            className="inline-flex h-11 items-center gap-2 rounded-xl grad-magia px-5 text-[14px] font-semibold text-primary-foreground transition hover:brightness-105 disabled:opacity-50"
          >
            {invio && <Loader2 className="size-4 animate-spin" />}
            {t("contatti.invia")}
          </button>
        </div>
      </form>
    </div>
  );
};
