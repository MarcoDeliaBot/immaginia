"use client";

// ─────────────────────────────────────────────────────────────────────────────
// LA QUOTA AI, MOSTRATA PRIMA CHE LA SI INCONTRI (voce 88, 8/8).
//
// La voce chiede tre cose — «il contatore, il blocco e **la barra che lo
// mostra**» — e questa è la terza. Sta accanto al riquadro dello Spazio e ne
// copia la forma di proposito: sono la stessa domanda («quanto me ne resta?»)
// e due riquadri diversi per la stessa domanda si leggono male.
//
// ── PERCHÉ SI MOSTRA ANCHE A ZERO ──
// Stessa riga scritta sopra `spazio-card.tsx` il 31/7, e vale identica: «un
// limite che si scopre il giorno in cui si incontra è un limite che fa
// arrabbiare». Fino all'8/8 questo limite **non esisteva affatto**, quindi
// mostrarlo da subito non è pignoleria: è l'unica cosa che rende il tetto
// nuovo un'informazione invece di una sorpresa.
//
// ── ⚠️ IL NUMERO ARRIVA DAL SERVER, NON SI RICALCOLA QUI ──
// `/api/quota-ai` usa `statoQuota`, la stessa funzione che blocca le rotte. Se
// questo riquadro rifacesse il conto per conto suo, il giorno in cui i due
// divergono la barra direbbe «te ne restano tre» e il pulsante «hai finito» —
// e chi guarda non penserebbe a un difetto, penserebbe di essersi visto
// togliere qualcosa.
// ─────────────────────────────────────────────────────────────────────────────
// Dal 24/8 la risposta arriva da `useQuotaAi`, condiviso con la scheda del
// piano: una richiesta sola, e le due schede non possono più contraddirsi.
// Lettera 421: i numeri si leggono in CREDITI e le scritte entrano in i18n
// (prima stavano qui hard-coded in italiano, fuori dai 36 dizionari).
import { useI18n } from "@/lib/i18n";
import { useQuotaAi } from "./use-quota-ai";

export const QuotaAiCard = () => {
  const { data: dati } = useQuotaAi();
  const { t } = useI18n();

  if (!dati) return null;

  // Le stesse tre soglie di colore dello Spazio: verde, ambra sopra l'80%,
  // rosso quando è finita. Due riquadri affiancati che usassero due scale
  // diverse costringerebbero a impararle tutte e due.
  const quasiFinita = dati.percentuale >= 80 && !dati.esaurita;

  return (
    <section className="rounded-2xl border bg-card p-5" data-testid="quota-ai-card">
      <h2 className="text-[19px] font-bold text-foreground">{t("account.quotaAi.titolo")}</h2>
      <p className="mt-1 text-[15px] text-muted-foreground" data-testid="quota-ai-testo">
        {t("account.quotaAi.testo", { usate: String(dati.usate), quota: String(dati.quota) })}
      </p>

      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-border">
        <div
          data-testid="quota-ai-barra"
          data-perc={String(dati.percentuale)}
          className={`h-full rounded-full transition-all ${
            dati.esaurita ? "bg-red-500" : quasiFinita ? "bg-amber-500" : "bg-emerald-500"
          }`}
          style={{ width: `${Math.max(2, dati.percentuale)}%` }}
        />
      </div>

      {(quasiFinita || dati.esaurita) && (
        <p
          data-testid="quota-ai-avviso"
          className="mt-2 text-[14px] font-semibold text-amber-700"
        >
          {dati.esaurita
            ? dati.piano === "gratis"
              ? t("account.quotaAi.finitaGratis")
              : t("account.quotaAi.finita")
            : t("account.quotaAi.quasi")}
        </p>
      )}

      <p className="mt-4 border-t pt-4 text-[14px] leading-6 text-muted-foreground">
        {t("account.quotaAi.nota")}
      </p>
    </section>
  );
};
