"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Loader2, UserPlus } from "lucide-react";

import { ROLE_LABELS, type ProjectRole } from "@/lib/project-workflow";

// ─────────────────────────────────────────────────────────────────────────────
// Il momento dell'accettazione.
//
// Una scelta che conta: **l'email dell'invito si mostra sempre**, anche quando
// tutto va bene. Chi ha due account — quello di lavoro e quello personale — ha
// bisogno di sapere *per quale* dei due è arrivato l'invito, prima di premere.
// Scoprirlo dopo, con un errore, è la stessa informazione data nel momento
// sbagliato.
// ─────────────────────────────────────────────────────────────────────────────

export const AccettaInvito = ({
  token,
  invitoEmail,
  role,
  sessionEmail,
}: {
  token: string;
  invitoEmail: string;
  role: ProjectRole;
  sessionEmail: string | null;
}) => {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [errore, setErrore] = useState<string | null>(null);

  const combacia =
    Boolean(sessionEmail) &&
    sessionEmail!.trim().toLowerCase() === invitoEmail.trim().toLowerCase();

  const accetta = async () => {
    setBusy(true);
    setErrore(null);
    try {
      const response = await fetch(`/api/team/invito/${encodeURIComponent(token)}`, {
        method: "POST",
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || body?.ok === false) {
        setErrore(String(body?.error ?? "Non riuscito: riprova fra poco."));
        return;
      }
      router.push("/board");
    } catch {
      setErrore("Non riuscito: rete non raggiungibile.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      data-testid="invito-valido"
      className="mt-8 rounded-2xl border border-white/10 bg-primary-foreground/[0.03] p-7"
    >
      <h1 className="text-2xl font-bold">Ti hanno invitato a collaborare</h1>
      <p className="mt-3 text-base leading-7 text-su-palcoscenico">
        L&apos;invito è per <b data-testid="invito-email">{invitoEmail}</b>, con il
        ruolo di <b>{ROLE_LABELS[role]}</b>.
      </p>

      {!sessionEmail ? (
        <>
          <p className="mt-4 text-base leading-7 text-su-palcoscenico">
            Per entrare serve un account: è gratuito. L&apos;indirizzo è già
            compilato — usa quello, o l&apos;invito non si applica.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={`/sign-up?email=${encodeURIComponent(invitoEmail)}&next=${encodeURIComponent(`/invito/${token}`)}`}
              data-testid="invito-registrati"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-6 py-3.5 text-[16px] font-semibold text-primary-foreground transition hover:brightness-110"
            >
              <UserPlus className="size-5" aria-hidden="true" />
              Crea un account e accetta
            </Link>
            <Link
              href={`/sign-in?next=${encodeURIComponent(`/invito/${token}`)}`}
              data-testid="invito-accedi"
              className="inline-flex items-center rounded-xl border border-white/20 px-6 py-3.5 text-[16px] font-semibold transition hover:bg-primary-foreground/10"
            >
              Ho già un account
            </Link>
          </div>
        </>
      ) : !combacia ? (
        <div
          data-testid="invito-altra-email"
          className="mt-5 rounded-xl border border-amber-700 bg-amber-950/40 p-5 text-base leading-7 text-amber-100"
        >
          Sei entrato come <b>{sessionEmail}</b>, ma questo invito è per{" "}
          <b>{invitoEmail}</b>. Esci e rientra con quell&apos;indirizzo, oppure
          chiedi un invito per quello che stai usando.
          <div className="mt-4">
            <Link
              href={`/sign-in?next=${encodeURIComponent(`/invito/${token}`)}`}
              className="inline-flex rounded-lg border border-amber-600/60 px-4 py-2 text-[15px] font-semibold"
            >
              Entra con un altro account
            </Link>
          </div>
        </div>
      ) : (
        <>
          <button
            type="button"
            disabled={busy}
            onClick={() => void accetta()}
            data-testid="invito-accetta"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-6 py-3.5 text-[16px] font-semibold text-primary-foreground transition hover:brightness-110 disabled:opacity-50"
          >
            {busy ? (
              <Loader2 className="size-5 animate-spin" aria-hidden="true" />
            ) : (
              <Check className="size-5" aria-hidden="true" />
            )}
            {busy ? "Entro…" : "Entra nel progetto"}
          </button>
          <p className="mt-3 text-[14px] text-su-palcoscenico">
            Ti porta alla bacheca dei progetti.
          </p>
        </>
      )}

      {errore && (
        <p
          data-testid="invito-errore"
          className="mt-5 rounded-lg border border-rose-700 bg-rose-950/50 px-4 py-3 text-[15px] leading-6 text-rose-200"
        >
          {errore}
        </p>
      )}
    </section>
  );
};
