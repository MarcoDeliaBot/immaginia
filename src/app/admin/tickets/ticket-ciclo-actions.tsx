"use client";

import { useState } from "react";
import { Archive, ArchiveRestore, Loader2, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TITOLO_MAX, titoloPubblicabile } from "@/lib/roadmap-voti";

const headers = (key: string): HeadersInit => ({ ...(key ? { "X-Admin-Key": key } : {}), "Content-Type": "application/json" });

export type TicketCicloAdmin = {
  id: string;
  subject: string;
  status: string;
  archived?: boolean;
  trashed?: boolean;
  roadmapTitolo?: string | null;
  feedbackRating?: string | null;
  feedbackComment?: string | null;
};

const copyRoadmap = (stato: "proposto" | "in-arrivo") => stato === "in-arrivo"
  ? "Grazie per il suggerimento. Lo abbiamo inserito tra le attività in arrivo, dove potrai seguirne l’avanzamento. Chiudiamo questo ticket perché la proposta è stata registrata; eventuali aggiornamenti saranno pubblicati nella roadmap."
  : "Grazie per il suggerimento. Lo abbiamo inserito nella roadmap, dove potrai seguirne l’avanzamento. Chiudiamo questo ticket perché la proposta è stata registrata; eventuali aggiornamenti saranno pubblicati nella roadmap.";

export const TicketCicloActions = ({ ticket, adminKey, onChanged }: {
  ticket: TicketCicloAdmin;
  adminKey: string;
  onChanged: () => Promise<void>;
}) => {
  const [dialog, setDialog] = useState<"close" | "roadmap" | null>(null);
  const [motivo, setMotivo] = useState("risolto");
  const [messaggio, setMessaggio] = useState("La richiesta è stata completata. Chiudiamo questo ticket; se hai bisogno di altro, puoi aprire una nuova richiesta.");
  const [titolo, setTitolo] = useState(ticket.roadmapTitolo ?? "");
  const [roadmapStatus, setRoadmapStatus] = useState<"proposto" | "in-arrivo">("proposto");
  const [saving, setSaving] = useState(false);

  const chiama = async (path: string, body?: object) => {
    setSaving(true);
    try {
      const response = await fetch(`/api/admin/tickets/${encodeURIComponent(ticket.id)}${path}`, {
        method: "POST",
        headers: headers(adminKey),
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      if (!response.ok) throw new Error();
      setDialog(null);
      await onChanged();
      toast.success("Ticket aggiornato");
    } catch {
      toast.error("Operazione non riuscita");
    } finally {
      setSaving(false);
    }
  };

  const apriRoadmap = () => {
    setTitolo(ticket.roadmapTitolo ?? "");
    setRoadmapStatus("proposto");
    setMessaggio(copyRoadmap("proposto"));
    setDialog("roadmap");
  };

  const apriChiusura = () => {
    setMotivo("risolto");
    setMessaggio("La richiesta è stata completata. Chiudiamo questo ticket; se hai bisogno di altro, puoi aprire una nuova richiesta.");
    setDialog("close");
  };

  return (
    <div className="space-y-3 rounded-xl border bg-white dark:bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto text-sm font-semibold">Ciclo del ticket</p>
        {ticket.status !== "chiuso" ? (
          <>
            <button data-testid="admin-ticket-close" type="button" onClick={apriChiusura} className="h-9 rounded-xl border border-emerald-300 px-3 text-sm font-semibold text-emerald-700">Chiudi</button>
            <button data-testid="admin-ticket-roadmap-close" type="button" onClick={apriRoadmap} className="h-9 rounded-xl bg-violet-600 px-3 text-sm font-semibold text-white">Roadmap e chiudi</button>
          </>
        ) : (
          <>
            <button data-testid="admin-ticket-reopen" type="button" disabled={saving} onClick={() => void chiama("/reopen")} className="inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-sm font-semibold"><RotateCcw className="size-4" /> Riapri</button>
            {!ticket.trashed && <button type="button" disabled={saving} onClick={() => void chiama("/archive", { archived: !ticket.archived })} className="inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-sm font-semibold">{ticket.archived ? <ArchiveRestore className="size-4" /> : <Archive className="size-4" />}{ticket.archived ? "Togli dall’archivio" : "Archivia"}</button>}
            <button data-testid="admin-ticket-trash" type="button" disabled={saving} onClick={() => void chiama("/trash", { trashed: !ticket.trashed })} className="inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-sm font-semibold text-slate-600"><Trash2 className="size-4" />{ticket.trashed ? "Ripristina" : "Cestina"}</button>
          </>
        )}
      </div>
      {(ticket.feedbackRating || ticket.feedbackComment) && <div data-testid="admin-ticket-feedback" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-950"><p className="font-semibold">Valutazione: {ticket.feedbackRating ?? "solo commento"}</p>{ticket.feedbackComment && <p className="mt-1 whitespace-pre-wrap">{ticket.feedbackComment}</p>}</div>}

      <Dialog open={dialog !== null} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{dialog === "roadmap" ? "Aggiungi alla roadmap e chiudi" : "Chiudi il ticket"}</DialogTitle><DialogDescription>Il messaggio conclusivo sarà inviato al cliente insieme alla chiusura.</DialogDescription></DialogHeader>
          {dialog === "roadmap" ? (
            <>
              <label className="text-sm font-medium">Titolo pubblico<input data-testid="admin-roadmap-close-title" value={titolo} onChange={(e) => setTitolo(e.target.value)} maxLength={TITOLO_MAX} className="mt-1 h-10 w-full rounded-xl border px-3" /></label>
              <label className="text-sm font-medium">Stato<select value={roadmapStatus} onChange={(e) => { const value = e.target.value as "proposto" | "in-arrivo"; setRoadmapStatus(value); setMessaggio(copyRoadmap(value)); }} className="mt-1 h-10 w-full rounded-xl border bg-white dark:bg-card px-3"><option value="proposto">Proposto</option><option value="in-arrivo">In arrivo</option></select></label>
            </>
          ) : <label className="text-sm font-medium">Motivo<select value={motivo} onChange={(e) => setMotivo(e.target.value)} className="mt-1 h-10 w-full rounded-xl border bg-white dark:bg-card px-3"><option value="risolto">Risolto</option><option value="duplicato">Duplicato</option><option value="nessuna_risposta">Nessuna risposta</option><option value="altro">Altro</option></select></label>}
          <label className="text-sm font-medium">Messaggio finale<textarea data-testid="admin-close-message" value={messaggio} onChange={(e) => setMessaggio(e.target.value)} rows={5} maxLength={8000} className="mt-1 w-full resize-y rounded-xl border p-3" /></label>
          <DialogFooter>
            <button type="button" onClick={() => setDialog(null)} className="h-10 rounded-xl border px-4 font-medium">Annulla</button>
            <button type="button" data-testid="admin-close-confirm" disabled={saving || messaggio.trim().length < 3 || (dialog === "roadmap" && !titoloPubblicabile(titolo))} onClick={() => void chiama(dialog === "roadmap" ? "/roadmap-close" : "/close", dialog === "roadmap" ? { titolo, stato: roadmapStatus, messaggio } : { motivo, messaggio })} className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 font-semibold text-white disabled:opacity-40">{saving && <Loader2 className="size-4 animate-spin" />}Conferma</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
