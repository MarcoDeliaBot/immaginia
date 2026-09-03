"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Loader, Lock, TriangleAlert } from "lucide-react";

import EditorLoading from "@/app/editor/[projectId]/loading";
import { impostaGettoneOspite } from "@/features/collaborazione/contesto-ospite";
import type { OspiteEditor } from "@/features/editor/components/editor";
import { Logo } from "@/features/editor/components/logo";
import type { ResponseType } from "@/features/projects/api/use-get-project";
import { useI18n } from "@/lib/i18n";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { enOspite } from "@/lib/i18n/en-ospite";
import { enReview } from "@/lib/i18n/en-review";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 248 — L'OSPITE CHE MODIFICA: la pagina che apre l'editor da un link.
//
// Chi ha un link `editor` entra QUI (la pagina di revisione lo manda), sceglie
// un nome, e l'editor vero si apre sul progetto del proprietario. Tutto cio'
// che conta lo decide il server a ogni richiesta: il gettone (revoca,
// scadenza), il ruolo, l'interruttore della finestra, il piano del
// proprietario. Questa pagina non e' un cancello: e' la porta, e la porta dice
// con parole chiare perche' e' chiusa quando lo e'.
//
// L'editor si carica come nella pagina del proprietario: `dynamic`, perche' il
// suo peso (Fabric, i font) non deve entrare nel pacchetto iniziale.
// ─────────────────────────────────────────────────────────────────────────────
registraDizionarioExtra(enOspite);
registraDizionarioExtra(enReview);

const Editor = dynamic(
  () => import("@/features/editor/components/editor").then((m) => m.Editor),
  { ssr: false, loading: () => <EditorLoading /> },
);

type Progetto = ResponseType["data"];
type Porta =
  | { stato: "carico" }
  | { stato: "nome"; progetto: Progetto }
  | { stato: "editor"; progetto: Progetto; nome: string }
  | { stato: "chiusa"; motivo: "expired" | "forbidden" | "editor-links-off" | "plan-required" | "unavailable" };

const CHIAVE_NOME = "immaginia.reviewerName";

export const OspiteClient = () => {
  const { t } = useI18n();
  const { token } = useParams<{ token: string }>();
  const [porta, setPorta] = useState<Porta>({ stato: "carico" });
  const [nome, setNome] = useState("");
  const [solaLettura, setSolaLettura] = useState<"expired" | "forbidden" | null>(null);

  const carica = useCallback(async () => {
    try {
      const r = await fetch(`/api/collaboration/review/${encodeURIComponent(token)}/progetto`);
      if (r.ok) {
        const { data } = (await r.json()) as { data: Progetto };
        setPorta({ stato: "nome", progetto: data });
        return;
      }
      const { error } = (await r.json().catch(() => ({}))) as { error?: string };
      if (r.status === 404) return setPorta({ stato: "chiusa", motivo: "expired" });
      if (error === "editor-links-off") return setPorta({ stato: "chiusa", motivo: "editor-links-off" });
      if (error === "plan-required") return setPorta({ stato: "chiusa", motivo: "plan-required" });
      if (r.status === 403) return setPorta({ stato: "chiusa", motivo: "forbidden" });
      setPorta({ stato: "chiusa", motivo: "unavailable" });
    } catch {
      setPorta({ stato: "chiusa", motivo: "unavailable" });
    }
  }, [token]);

  useEffect(() => {
    try { setNome(localStorage.getItem(CHIAVE_NOME) ?? ""); } catch {}
    void carica();
  }, [carica]);

  // Tranche 2: chi carica un'immagine dall'editor deve passare dalla porta
  // dell'ospite (`/api/upload?token=…`). Il gettone lo verifica il server.
  useEffect(() => {
    impostaGettoneOspite(token);
    return () => impostaGettoneOspite(null);
  }, [token]);

  const entra = (e: FormEvent) => {
    e.preventDefault();
    if (porta.stato !== "nome") return;
    const pulito = nome.trim().replace(/\s+/g, " ");
    if (pulito.length < 2 || pulito.length > 80) return;
    try { localStorage.setItem(CHIAVE_NOME, pulito); } catch {}
    setPorta({ stato: "editor", progetto: porta.progetto, nome: pulito });
  };

  // Stabile per costruzione: l'editor lo mette fra le dipendenze del sondaggio.
  const ospite = useMemo<OspiteEditor | null>(
    () =>
      porta.stato === "editor"
        ? {
            via: `/api/collaboration/review/${encodeURIComponent(token)}/ops`,
            nome: porta.nome,
            onSolaLettura: (motivo) => setSolaLettura(motivo),
          }
        : null,
    [porta, token],
  );

  if (porta.stato === "carico") {
    return (
      <main className="grid min-h-screen place-items-center bg-muted">
        <Loader className="size-6 animate-spin text-muted-foreground" />
      </main>
    );
  }

  if (porta.stato === "chiusa") {
    const testo =
      porta.motivo === "expired" ? t("review.expired")
      : porta.motivo === "editor-links-off" ? t("ospite.spento")
      : porta.motivo === "plan-required" ? t("ospite.pianoRichiesto")
      : porta.motivo === "forbidden" ? t("review.expired")
      : t("review.unavailable");
    return (
      <main className="grid min-h-screen place-items-center bg-muted p-6" data-testid="ospite-porta-chiusa" data-motivo={porta.motivo}>
        <div className="max-w-md space-y-3 rounded-2xl border bg-card p-6 text-center">
          <Lock className="mx-auto size-6 text-muted-foreground" />
          <p className="font-semibold">{testo}</p>
          {porta.motivo === "expired" && <p className="text-sm text-muted-foreground">{t("review.expiredDesc")}</p>}
        </div>
      </main>
    );
  }

  if (porta.stato === "nome") {
    return (
      <main className="grid min-h-screen place-items-center bg-muted p-6">
        <form onSubmit={entra} className="w-full max-w-md space-y-4 rounded-2xl border bg-card p-6" data-testid="ospite-nome">
          <Logo />
          <p className="text-lg font-bold">{porta.progetto.name}</p>
          <label className="block space-y-1 text-sm">
            <span className="text-muted-foreground">{t("review.yourName")}</span>
            <input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              minLength={2}
              maxLength={80}
              required
              autoFocus
              className="h-11 w-full rounded-xl border bg-background px-3 text-base"
              data-testid="ospite-nome-campo"
            />
          </label>
          <button type="submit" className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-primary font-semibold text-primary-foreground" data-testid="ospite-entra">
            {t("ospite.entra")}
          </button>
          {/* Decisione di Marco: l'editor spinge a registrarsi. */}
          <p className="text-center text-xs text-muted-foreground">
            <Link href="/sign-up" className="underline">{t("ospite.registrati")}</Link>
          </p>
        </form>
      </main>
    );
  }

  return (
    <div className="flex h-full min-h-screen flex-col">
      {solaLettura && (
        <div role="status" data-testid="ospite-sola-lettura" data-motivo={solaLettura} className="flex items-center gap-2 bg-amber-100 px-4 py-2 text-sm text-amber-900">
          <TriangleAlert className="size-4 shrink-0" />
          <span>{t("ospite.solaLettura")}</span>
        </div>
      )}
      <div className="flex items-center gap-3 border-b bg-card px-4 py-1 text-xs text-muted-foreground" data-testid="ospite-barra">
        <span>{porta.nome} · {t("review.guest")}</span>
        <Link href="/sign-up" className="ml-auto underline">{t("ospite.registrati")}</Link>
      </div>
      <div className="min-h-0 flex-1">
        {ospite && <Editor initialData={porta.progetto} ospite={ospite} />}
      </div>
    </div>
  );
};
