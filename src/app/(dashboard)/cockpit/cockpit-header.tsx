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
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Search } from "lucide-react";

import { useCreateProject } from "@/features/projects/api/use-create-project";
import { useDuplicateProject } from "@/features/projects/api/use-duplicate-project";
import { usePublishDesign } from "@/features/projects/api/use-publish-design";
import { searchFormats, type DesignFormat } from "@/features/projects/formats";
import { useI18n } from "@/lib/i18n";
import { Input } from "@/components/ui/input";

import type { ProjectItem } from "../projects-view";
import { CreateCard, type Preset } from "./create-card";
import { ResumeCard, greetingKey } from "./resume-card";

interface CockpitHeaderProps {
  search: string;
  onSearch: (value: string) => void;
  /** Il progetto più recente, o `null` se non ce n'è ancora nessuno. */
  lastProject: ProjectItem | null;
  loadingProjects?: boolean;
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
}: CockpitHeaderProps) => {
  const { t } = useI18n();
  const router = useRouter();
  const session = useSession();
  const createMutation = useCreateProject();
  const duplicateMutation = useDuplicateProject();
  const publishMutation = usePublishDesign();
  const [creating, setCreating] = useState<string | null>(null);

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
  // Progetto vuoto: il formato predefinito è il post quadrato, il più usato.
  const onCreateBlank = () => createDesign(t("dash.untitled"), 1080, 1080, "blank");

  const formatMatches = searchFormats(search, t);

  return (
    <div className="min-w-0" data-testid="cockpit">
      {/* ── Saluto ─────────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <h1
          data-testid="cockpit-greeting"
          className="text-[26px] font-bold leading-tight text-slate-900 sm:text-[30px]"
        >
          {hour === null || !name ? (
            t("cockpit.resume.question")
          ) : (
            <>
              {t(greetingKey(hour), { name })}{" "}
              <span className="text-slate-500">{t("cockpit.resume.question")}</span>
            </>
          )}
        </h1>

        {/* La ricerca è salita in TESTATA (27/7, riferimento approvato).
            Stava qui dal 26/7 — già fuori dal blocco di creazione, dove
            sembrava servire a creare — ma restava dentro il contenuto. Nel
            riferimento è larga, centrale e in cima: non «cerca in questa
            lista», ma «chiedimi qualsiasi cosa». Tenerne due sarebbe stato il
            peggio: due caselle che fanno la stessa cosa e nessuna delle due
            evidentemente principale. */}
      </div>

      {/* ── Formati che corrispondono alla ricerca ──────────────────────────── */}
      {formatMatches.length > 0 && (
        <div
          className="mt-4 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm"
          data-testid="format-results"
        >
          <p className="px-2 pb-2 text-[13.5px] font-semibold text-slate-500">
            {t("dash.formats.title")}
          </p>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
            {formatMatches.map((format) => (
              <button
                key={format.key}
                type="button"
                data-testid="format-result"
                onClick={() => onCreateFormat(format)}
                className="flex items-center gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-slate-50"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-600">
                  {creating === format.key ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Plus className="size-4" />
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-semibold text-slate-800">
                    {t(format.key)}
                  </span>
                  <span className="block text-[13.5px] tabular-nums text-slate-500">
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
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,45fr)_minmax(0,55fr)]">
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
        />
      </div>
    </div>
  );
};
