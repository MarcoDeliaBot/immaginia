"use client";

// ─────────────────────────────────────────────────────────────────────────────
// CREATIVE COCKPIT — testata della Dashboard (intervento 1, Marco 27/7).
//
// Sostituisce `hero.tsx`, il blocco viola «Che cosa vuoi creare oggi?»:
// gradevole, ma occupava molto spazio senza accompagnare nessuno.
//
// Tre cose che questa testata fa e la precedente no:
//
// 1. **Saluta e propone.** «Buon pomeriggio, Marco. Riprendiamo da dove avevi
//    lasciato?» — poi la scheda dell'ultimo progetto, con un'azione primaria.
// 2. **Separa cercare da creare.** La ricerca stava DENTRO il blocco di
//    creazione con il segnaposto «Cerca tra i tuoi progetti…»: sembrava servire
//    a creare, e invece cercava. Ora sta in cima, staccata, sopra le due schede.
// 3. **Mette i percorsi prima dei formati.** Non si scegliono più 1080×1350
//    pixel per scoprire cosa si sta facendo.
//
// La ricerca dei FORMATI resta collegata a questo campo (scrivi «biglietto» e
// compaiono i formati pronti): è funzionalità viva, con un suo test. Cambia
// posto, non comportamento — e i `data-testid` restano quelli, perché sono
// contratto (`test-format-search`, `test-mobile-recovery`).
//
// Il gradiente viola non è stato eliminato dal prodotto, è stato ridotto a un
// solo elemento — il pulsante primario — come chiede il punto 12.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Search } from "lucide-react";

import { useCreateProject } from "@/features/projects/api/use-create-project";
import { useDuplicateProject } from "@/features/projects/api/use-duplicate-project";
import { usePublishDesign } from "@/features/projects/api/use-publish-design";
import { searchFormats, type DesignFormat } from "@/features/projects/formats";
import { useI18n } from "@/lib/i18n";
import { Input } from "@/components/ui/input";
import type { PlannerEntitlements } from "@/features/planner/planner-entitlements";

import type { ProjectItem } from "../projects-view";
import { CreateCard, type Preset } from "./create-card";
import { ResumeCard, greetingKey } from "./resume-card";
import { enDash } from "@/lib/i18n/en-dash";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

// ── CARICATO AL CLIC (8/8, voce 82) ─────────────────────────────────────────
// La prima riga di `SocialPicker` è `if (!open) return null`: viaggiava nel
// primo caricamento di **ogni** visita alla Dashboard per non disegnare niente.
// Adesso arriva quando lo si apre — **8.168 byte** in meno. Che si apra ancora
// lo verificano `smoke-social-picker` e `smoke-peso-dashboard`, che prima del
// clic controllano anche che nella pagina non ci sia: è quello il risparmio.
const SocialPicker = dynamic(
  () => import("../social-picker").then((m) => m.SocialPicker),
  { ssr: false },
);

// Le stringhe di questa superficie vivono fuori dal pacchetto iniziale
// (voce 32): chi le mostra le registra all'import. Sincrono di proposito —
// un caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enDash);

interface CockpitHeaderProps {
  search: string;
  onSearch: (value: string) => void;
  /** Il progetto più recente, o `null` se non ce n'è ancora nessuno. */
  lastProject: ProjectItem | null;
  loadingProjects?: boolean;
  plannerEntitlements: PlannerEntitlements;
}

/** Il nome di battesimo: «Buon pomeriggio, Marco», non «Marco D'Elia». */
export const firstName = (name?: string | null, email?: string | null) => {
  const fromName = name?.trim().split(/\s+/)[0];
  if (fromName) return fromName;
  const fromEmail = email?.split("@")[0]?.split(/[.\-_+]/)[0];
  if (!fromEmail) return "";
  return fromEmail.charAt(0).toUpperCase() + fromEmail.slice(1);
};

export const CockpitHeader = ({
  search,
  onSearch,
  lastProject,
  loadingProjects,
  plannerEntitlements,
}: CockpitHeaderProps) => {
  const { t } = useI18n();
  const router = useRouter();
  const session = useSession();
  const createMutation = useCreateProject();
  const duplicateMutation = useDuplicateProject();
  const publishMutation = usePublishDesign();
  const [creating, setCreating] = useState<string | null>(null);
  // «Post social» apre il menu delle reti invece di creare un quadrato (29/7).
  const [socialAperto, setSocialAperto] = useState(false);

  // L'ora si legge nel browser, non sul server: renderizzando lato server
  // «buongiorno» a chi ha le 22 sarebbe sbagliato per definizione, e il fuso
  // del server non è quello di chi guarda. Prima dell'idratazione non si saluta
  // per fascia oraria — meglio niente che l'ora di un altro.
  const [hour, setHour] = useState<number | null>(null);
  useEffect(() => setHour(new Date().getHours()), []);

  const name = firstName(session.data?.user?.name, session.data?.user?.email);

  const createDesign = (label: string, w: number, h: number, id: string) => {
    if (createMutation.isPending) return;
    setCreating(id);
    createMutation.mutate(
      { name: label, json: "", width: w, height: h },
      {
        onSuccess: ({ data }) => router.push(`/editor/${data.id}`),
        onError: () => setCreating(null),
      },
    );
  };

  const onCreate = (preset: Preset) =>
    createDesign(t("dash.untitled"), preset.w, preset.h, preset.key);
  const onCreateFormat = (format: DesignFormat) =>
    createDesign(t(format.key), format.w, format.h, format.key);
  // Dal menu dei social: il nome del progetto resta quello predefinito, la
  // misura arriva dalla rete scelta. Il menu si chiude PRIMA di creare, così
  // non resta aperto sopra l'editor che si sta aprendo.
  const onCreateSocial = (w: number, h: number) => {
    setSocialAperto(false);
    createDesign(t("dash.untitled"), w, h, "social");
  };
  // Progetto vuoto: il formato predefinito è il post quadrato, il più usato.
  const onCreateBlank = () => createDesign(t("dash.untitled"), 1080, 1080, "blank");

  const formatMatches = searchFormats(search, t);

  return (
    <div className="min-w-0" data-testid="cockpit">
      {/* IL TITOLO ESTERNO E' STATO TOLTO (27/7, correttivo di Marco).
          C'era «Buonasera, Marco. Riprendiamo da dove avevi lasciato?» sopra le
          card, e dentro la card viola c'era «Riprendi da dove avevi lasciato»:
          lo stesso messaggio due volte, con quello meno utile piu' grande.
          Il saluto resta, ma come UNA RIGA discreta — e la hero comincia quasi
          subito sotto l'header, come nel riferimento. */}
      {hour !== null && name && (
        <p
          data-testid="cockpit-greeting"
          className="mb-3 text-nota font-medium text-muted-foreground"
        >
          {t(greetingKey(hour), { name })}
        </p>
      )}

      {/* ── Formati che corrispondono alla ricerca ──────────────────────────── */}
      {formatMatches.length > 0 && (
        <div
          className="mt-4 rounded-2xl border border-border bg-card p-3 shadow-sm"
          data-testid="format-results"
        >
          <p className="px-2 pb-2 text-min font-semibold text-muted-foreground">
            {t("dash.formats.title")}
          </p>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
            {formatMatches.map((format) => (
              <button
                key={format.key}
                type="button"
                data-testid="format-result"
                onClick={() => onCreateFormat(format)}
                className="flex items-center gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-muted"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-marchio-testo">
                  {creating === format.key ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Plus className="size-4" />
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-semibold text-foreground">
                    {t(format.key)}
                  </span>
                  <span className="block text-min tabular-nums text-muted-foreground">
                    {format.w} × {format.h} px
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Le due colonne ─────────────────────────────────────────────────── */}
      {/* 45% / 55% come da riferimento (prima era 53/47, cioè il contrario):
          la scheda «continua» è la più forte visivamente per via del gradiente,
          quindi non ha bisogno anche di essere la più larga — mentre «crea
          qualcosa di nuovo» deve contenere tre card affiancate più la riga dei
          formati, e in 47% quelle card diventavano strette. */}
      <div className="grid items-stretch gap-5 lg:min-h-[336px] lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
        <ResumeCard
          project={lastProject}
          loading={loadingProjects}
          onDuplicate={(id) =>
            duplicateMutation.mutate(
              { id },
              { onSuccess: ({ data }) => router.push(`/editor/${data.id}`) },
            )
          }
          onPublish={(id) => publishMutation.mutate(id)}
          duplicating={duplicateMutation.isPending}
          publishing={publishMutation.isPending}
        />
        <CreateCard
          onCreate={onCreate}
          onCreateBlank={onCreateBlank}
          creating={creating}
          onPickSocial={() => setSocialAperto(true)}
          plannerEntitlements={plannerEntitlements}
        />
        <SocialPicker
          open={socialAperto}
          onClose={() => setSocialAperto(false)}
          onCreate={onCreateSocial}
          creating={creating === "social"}
        />
      </div>
    </div>
  );
};
