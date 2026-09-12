"use client";

// ─────────────────────────────────────────────────────────────────────────────
// «CHI TI PUÒ CONTATTARE» — la sezione dell'account (voce 36).
//
// ── PERCHÉ È UN COMPONENTE SUO ──
// Perché `account/page.tsx` è già a 863 righe, e il modo giusto di far crescere
// un file grande è che la funzione nuova NON ci entri: ci entra solo la riga
// che la richiama. Questa sezione tiene anche il proprio stato — chi mostra un
// dato è anche chi sa quando rileggerlo.
//
// ── ⚠️ E PERCHÉ NON C'È UN PULSANTE «SALVA» ──
// Perché è una scelta sola fra tre, e un interruttore che pretende una conferma
// è un interruttore che qualcuno lascia a metà: si sceglie, si salva, si vede
// scritto che è salvato. Se il salvataggio non riesce la scelta torna indietro
// da sola, invece di restare sullo schermo a mentire.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useState } from "react";
import { Loader2, MailCheck } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import {
  CHI_PUO_CONTATTARE,
  PREDEFINITO_CONTATTI,
  eChiPuoContattare,
  type ChiPuoContattare,
} from "@/lib/contatti";
import { enAccount } from "@/lib/i18n/en-account";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { enDashboard } from "@/lib/i18n/en-dashboard";

// Voce 32 (lettera 263): chi le mostra le registra — fuori dal pacchetto iniziale.
registraDizionarioExtra(enDashboard);

registraDizionarioExtra(enAccount);

export const PreferenzaContatti = () => {
  const { t } = useI18n();
  const [scelta, setScelta] = useState<ChiPuoContattare>(PREDEFINITO_CONTATTI);
  const [caricando, setCaricando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        const risposta = await fetch("/api/preferenze/contatti");
        if (risposta.ok) {
          const dati = await risposta.json();
          if (vivo && eChiPuoContattare(dati?.data)) setScelta(dati.data);
        }
      } catch {
        /* senza preferenza salvata vale quella di partenza */
      } finally {
        if (vivo) setCaricando(false);
      }
    })();
    return () => {
      vivo = false;
    };
  }, []);

  const salva = useCallback(
    async (valore: ChiPuoContattare) => {
      const precedente = scelta;
      setScelta(valore);
      setSalvando(true);
      try {
        const risposta = await fetch("/api/preferenze/contatti", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ valore }),
        });
        if (!risposta.ok) throw new Error();
        toast.success(t("account.contatti.salvato"));
      } catch {
        // ⚠️ Si torna indietro: una scelta che sullo schermo risulta fatta e
        // nel database non c'è è peggio di un errore visibile.
        setScelta(precedente);
        toast.error(t("account.contatti.errore"));
      } finally {
        setSalvando(false);
      }
    },
    [scelta, t],
  );

  return (
    <section
      data-testid="account-contatti"
      className="rounded-2xl border bg-card p-4 sm:p-6"
    >
      <h2 className="mb-1 flex items-center gap-2 text-[18px] font-semibold text-foreground">
        <MailCheck className="size-5 text-marchio-testo" />
        {t("account.contatti.titolo")}
        {(caricando || salvando) && (
          <Loader2 className="size-4 animate-spin text-muted-foreground" />
        )}
      </h2>
      <p className="mb-4 text-[14px] leading-relaxed text-muted-foreground">
        {t("account.contatti.desc")}
      </p>
      <fieldset className="space-y-2">
        {/* ⚠️ Voce 36 (audit Work): i tre radio condividono una domanda
            sola. Senza un contenitore semantico uno screen reader li legge
            come interruttori slegati; il `fieldset` dà al gruppo un nome
            — la `legend`, che riusa il titolo già localizzato ed è
            visivamente nascosta perché lo stesso testo è già nell'`h2`
            sopra. Niente `role` ridondante: la semantica nativa basta. */}
        <legend className="sr-only">{t("account.contatti.titolo")}</legend>
        {CHI_PUO_CONTATTARE.map((valore) => (
          <label
            key={valore}
            data-testid={`contatti-scelta-${valore}`}
            data-scelta={scelta === valore ? "1" : "0"}
            className={cn(
              "flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-nota transition",
              scelta === valore
                ? "border-primary/50 bg-primary/5 font-medium text-foreground"
                : "bg-card text-foreground hover:border-primary/30",
            )}
          >
            <input
              type="radio"
              name="chi-puo-contattarti"
              className="size-4 accent-current"
              checked={scelta === valore}
              disabled={caricando || salvando}
              onChange={() => void salva(valore)}
            />
            {t(`account.contatti.${valore}` as never)}
          </label>
        ))}
      </fieldset>
    </section>
  );
};
