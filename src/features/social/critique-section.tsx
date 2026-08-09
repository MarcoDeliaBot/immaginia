"use client";

// ─────────────────────────────────────────────────────────────────────────────
// «CHIEDO UNA CRITICA» sulla pagina pubblica del lavoro (26/7).
//
// Le regole stavano già in `lib/critique.ts` e le rotte in `api/portfolio`, ma
// non c'era **nessun posto dove scriverne una**: la critica esisteva solo come
// elenco su /reputazione, cioè dopo. Va chiesta dove il lavoro si guarda.
//
// Il modulo pretende due frasi intere e non accetta numeri nudi. Non è
// severità fine a sé stessa: un 2 su 5 senza spiegazione non insegna niente a
// chi lo riceve, ferisce e basta. E serve almeno un pregio — non per gentilezza
// obbligata, ma perché chi deve trovare la cosa riuscita guarda il lavoro
// davvero, invece di scaricarlo.
// ─────────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useState } from "react";
import { MessageSquareQuote } from "lucide-react";

import { useI18n } from "@/lib/i18n";
import { enCritique } from "@/lib/i18n/en-critique";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

// Le stringhe di questa superficie stanno fuori dal pacchetto iniziale (voce
// 32): chi le mostra le registra all'import. Sincrono di proposito — un
// caricamento pigro farebbe comparire per un istante il nome grezzo di una
// chiave al posto del testo.
registraDizionarioExtra(enCritique);
import { cn } from "@/lib/utils";
import { AXIS_LABELS, CRITIQUE_AXES, type CritiqueAxis } from "@/lib/critique";

interface StoredCritique {
  id: string;
  authorName: string | null;
  authorHandle: string | null;
  axes: Record<CritiqueAxis, number>;
  strength: string;
  suggestion: string;
  createdAt: string;
}

interface Summary {
  count: number;
  average: number;
  reliable: boolean;
  perAxis: { axis: CritiqueAxis; label: string; average: number }[];
}

export const CritiqueSection = ({
  designId,
  isOwner,
  isLoggedIn,
}: {
  designId: string;
  isOwner: boolean;
  /**
   * Arriva dal **server**, insieme al disegno (`design.signedIn`), non da
   * `useSession`. Con la lettura lato client c'era un istante in cui la
   * pagina credeva che nessuno fosse entrato e mostrava «accedi per scrivere
   * una critica» a chi era già dentro. Il dato ce l'ha già chi risponde: non
   * ha senso farlo indovinare due volte.
   */
  isLoggedIn: boolean;
}) => {
  const { t } = useI18n();
  const [list, setList] = useState<StoredCritique[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [axes, setAxes] = useState<Partial<Record<CritiqueAxis, number>>>({});
  const [strength, setStrength] = useState("");
  const [suggestion, setSuggestion] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await fetch(`/api/portfolio/critiques/${designId}`, {
        cache: "no-store",
      });
      const body = await response.json().catch(() => ({}));
      setList(Array.isArray(body?.critiques) ? body.critiques : []);
      setSummary(body?.summary ?? null);
    } catch {
      setList([]);
    }
  }, [designId]);

  useEffect(() => {
    void load();
  }, [load]);

  const send = async () => {
    setBusy(true);
    setErrors([]);
    try {
      const response = await fetch(`/api/portfolio/critiques/${designId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ axes, strength, suggestion }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || body?.ok === false) {
        setErrors(
          Array.isArray(body?.errors) && body.errors.length
            ? body.errors
            : ["Non inviata: riprova fra poco."],
        );
        return;
      }
      setList(Array.isArray(body?.critiques) ? body.critiques : list);
      setSummary(body?.summary ?? summary);
      setAxes({});
      setStrength("");
      setSuggestion("");
      setSent(true);
    } catch {
      setErrors(["Non inviata: rete non raggiungibile."]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-10" data-testid="critique-section">
      <h2 className="flex items-center gap-2 text-[19px] font-semibold text-slate-900">
        <MessageSquareQuote className="size-5 text-primary" aria-hidden />
        {t("critique.title")}
      </h2>

      {/* ── Sintesi delle critiche ricevute ── */}
      {summary && summary.count > 0 && (
        <div
          data-testid="critique-summary"
          className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
        >
          <p className="text-[15px] font-medium text-slate-800">
            {t("critique.summary", { n: summary.count })} · {summary.average}/5
          </p>
          {!summary.reliable && (
            <p className="mt-1 text-[13.5px] leading-5 text-slate-500">
              {t("critique.unreliable")}
            </p>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            {summary.perAxis.map((entry) => (
              <span
                key={entry.axis}
                className="rounded-full bg-white px-2.5 py-0.5 text-[13.5px] text-slate-700 ring-1 ring-slate-200"
              >
                {entry.label} {entry.average}/5
              </span>
            ))}
          </div>
        </div>
      )}

      {/* ── Il modulo ── */}
      {isOwner ? (
        <p data-testid="critique-own" className="mt-3 text-[14.5px] leading-6 text-slate-600">
          {t("critique.own")}
        </p>
      ) : !isLoggedIn ? (
        <p data-testid="critique-login" className="mt-3 text-[14.5px] leading-6 text-slate-600">
          {t("critique.login")}
        </p>
      ) : sent ? (
        <p
          data-testid="critique-sent"
          className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[14.5px] leading-6 text-emerald-800"
        >
          {t("critique.sent")}
        </p>
      ) : (
        <div className="mt-3 rounded-xl border border-slate-200 p-4" data-testid="critique-form">
          <p className="text-[14px] leading-6 text-slate-600">{t("critique.intro")}</p>

          <div className="mt-3 flex flex-col gap-2">
            {CRITIQUE_AXES.map((axis) => (
              <div key={axis} className="flex flex-wrap items-center gap-2">
                <span className="min-w-32 text-[14.5px] text-slate-700">
                  {AXIS_LABELS[axis]}
                </span>
                <span className="flex gap-1" data-testid={`critique-axis-${axis}`}>
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={axes[axis] === value}
                      aria-label={`${AXIS_LABELS[axis]}: ${value}`}
                      data-testid={`critique-${axis}-${value}`}
                      onClick={() => setAxes({ ...axes, [axis]: value })}
                      className={cn(
                        "size-10 rounded-lg border text-[14.5px] font-medium transition",
                        axes[axis] === value
                          ? "border-primary bg-primary text-white"
                          : "border-slate-300 text-slate-700 hover:bg-slate-50",
                      )}
                    >
                      {value}
                    </button>
                  ))}
                </span>
              </div>
            ))}
          </div>

          <label className="mt-4 block">
            <span className="text-[14.5px] font-medium text-slate-700">
              {t("critique.strength")}
            </span>
            <textarea
              value={strength}
              rows={2}
              maxLength={1200}
              data-testid="critique-strength"
              onChange={(event) => setStrength(event.target.value)}
              className="mt-1 w-full resize-y rounded-lg border px-3 py-2 text-[14.5px] leading-6"
            />
          </label>

          <label className="mt-3 block">
            <span className="text-[14.5px] font-medium text-slate-700">
              {t("critique.suggestion")}
            </span>
            <textarea
              value={suggestion}
              rows={2}
              maxLength={1200}
              data-testid="critique-suggestion"
              onChange={(event) => setSuggestion(event.target.value)}
              className="mt-1 w-full resize-y rounded-lg border px-3 py-2 text-[14.5px] leading-6"
            />
          </label>

          {errors.length > 0 && (
            <ul data-testid="critique-errors" className="mt-3 space-y-1">
              {errors.map((error) => (
                <li key={error} className="text-[14px] leading-6 text-rose-800">
                  {error}
                </li>
              ))}
            </ul>
          )}

          <button
            type="button"
            disabled={busy}
            data-testid="critique-send"
            onClick={() => void send()}
            className="mt-4 rounded-lg bg-slate-900 px-4 py-2.5 text-[14.5px] font-medium text-white disabled:opacity-50"
          >
            {t("critique.send")}
          </button>
        </div>
      )}

      {/* ── Le critiche già scritte ── */}
      <h3 className="mt-6 text-[16px] font-semibold text-slate-800">
        {t("critique.received")}
      </h3>
      {list.length === 0 ? (
        <p data-testid="critique-none" className="mt-2 text-[14.5px] leading-6 text-slate-600">
          {t("critique.none")}
        </p>
      ) : (
        <ul className="mt-2 flex flex-col gap-3" data-testid="critique-list">
          {list.map((entry) => (
            <li
              key={entry.id}
              data-testid={`critique-item-${entry.id}`}
              className="rounded-xl border border-slate-200 p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[14.5px] font-medium text-slate-800">
                  {entry.authorHandle ? `@${entry.authorHandle}` : entry.authorName || "—"}
                </span>
                <span className="text-[13.5px] text-slate-500">{entry.createdAt}</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {CRITIQUE_AXES.map((axis) => (
                  <span
                    key={axis}
                    className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[13.5px] text-slate-700"
                  >
                    {AXIS_LABELS[axis]} {entry.axes?.[axis] ?? "—"}/5
                  </span>
                ))}
              </div>
              <p className="mt-2 text-[14.5px] leading-6 text-slate-800">{entry.strength}</p>
              <p className="mt-1 text-[14.5px] leading-6 text-slate-600">{entry.suggestion}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
