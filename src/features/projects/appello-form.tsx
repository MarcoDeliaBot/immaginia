"use client";

// ─────────────────────────────────────────────────────────────────────────────
// IL MODULO D'APPELLO (voce 163, tranche 0 — incarico 130).
//
// Si apre dal punto in cui la persona scopre di essere limitata (il toast del
// 403 `account-limitato` alla pubblicazione). Testo libero di mille caratteri:
// il MOTIVO ufficiale della limitazione non lo scrive lei — lo legge il server
// da `statoModerazione` e lo mette nel ticket. L'appello vive nella tavola
// `ticket` con categoria «appello»: il registro è la riga stessa, e Marco lo
// vede nel pannello che esiste già.
// ─────────────────────────────────────────────────────────────────────────────
import { useState } from "react";
import { toast } from "sonner";

import { client } from "@/lib/hono";
import { t } from "@/lib/i18n";

const ModuloAppello = () => {
  const [testo, setTexto] = useState("");
  const [invio, setInvio] = useState(false);
  const [ricevutoIl, setRicevutoIl] = useState<string | null>(null);

  const invia = async () => {
    setInvio(true);
    try {
      const res = await client.api.tickets.appello.$post({
        json: { messaggio: testo.trim() },
      });
      const corpo = (await res.json().catch(() => null)) as
        | { ok?: boolean; ricevutoIl?: string; error?: string }
        | null;
      if (res.ok && corpo?.ricevutoIl) {
        setRicevutoIl(corpo.ricevutoIl);
        return;
      }
      toast.error(
        corpo?.error === "appello-gia-aperto"
          ? t("moderazione.appello.giaAperto")
          : t("moderazione.appello.errore"),
      );
    } catch {
      toast.error(t("moderazione.appello.errore"));
    } finally {
      setInvio(false);
    }
  };

  if (ricevutoIl) {
    return (
      <div className="rounded-xl border p-4 text-sm" data-testid="appello-ricevuto">
        {t("moderazione.appello.ricevuto", {
          data: new Date(ricevutoIl).toLocaleString(),
        })}
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-xl border p-4" data-testid="appello-form">
      <p className="text-sm font-semibold">{t("moderazione.appello.titolo")}</p>
      <textarea
        data-testid="appello-messaggio"
        maxLength={1000}
        rows={4}
        value={testo}
        onChange={(e) => setTexto(e.target.value)}
        placeholder={t("moderazione.appello.messaggio")}
        className="w-full rounded-xl border p-3 text-sm"
      />
      <button
        type="button"
        data-testid="appello-invia"
        disabled={invio || testo.trim().length < 3}
        onClick={() => void invia()}
        className="inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 font-semibold text-primary-foreground disabled:opacity-40"
      >
        {t("moderazione.appello.invia")}
      </button>
    </div>
  );
};

/** Apre il modulo d'appello in un toast che resta fino a chiusura. */
export const apriAppello = () => {
  toast.custom(() => <ModuloAppello />, { duration: Infinity });
};
