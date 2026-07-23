"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader, TriangleAlert } from "lucide-react";

import { usePaywall } from "@/features/subscriptions/hooks/use-paywall";

import { ResponseType, useGetTemplates } from "@/features/projects/api/use-get-templates";
import { useCreateProject } from "@/features/projects/api/use-create-project";

import { useI18n } from "@/lib/i18n";

import { TemplateCard } from "./template-card";

export const TemplatesSection = () => {
  const { t } = useI18n();
  const { shouldBlock, triggerPaywall } = usePaywall();
  const router = useRouter();
  const mutation = useCreateProject();
  const [busyId, setBusyId] = useState<string | null>(null);

  const {
    data,
    isLoading,
    isError
  } = useGetTemplates({ page: "1", limit: "4" });

  // Il json non arriva più nella lista template (taglio egress Neon 22/7): lo
  // carico dal singolo GET /templates/:id solo quando l'utente sceglie il
  // template, così la dashboard non scarica i disegni di tutti in anticipo.
  const onClick = async (template: ResponseType["data"][0]) => {
    if (template.isPro && shouldBlock) {
      triggerPaywall();
      return;
    }
    if (busyId) return;
    setBusyId(template.id);
    let json: string | null = null;
    try {
      const res = await fetch(`/api/projects/templates/${template.id}`);
      if (res.ok) {
        const body = await res.json();
        if (typeof body?.data?.json === "string") json = body.data.json;
      }
    } catch {}
    if (!json) {
      setBusyId(null);
      return;
    }

    mutation.mutate(
      {
        name: t("dash.templateProjectName", { name: template.name }),
        json,
        width: template.width,
        height: template.height,
      },
      {
        onSuccess: ({ data }) => {
          router.push(`/editor/${data.id}`);
        },
        onSettled: () => setBusyId(null),
      },
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <h3 className="font-semibold text-lg">
          {t("dash.templates")}
        </h3>
        <div className="flex items-center justify-center h-32">
          <Loader className="size-6 text-muted-foreground animate-spin" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-4">
        <h3 className="font-semibold text-lg">
          {t("dash.templates")}
        </h3>
        <div className="flex flex-col gap-y-4 items-center justify-center h-32">
          <TriangleAlert className="size-6 text-muted-foreground" />
          <p>
            {t("dash.templatesLoadFailed")}
          </p>
        </div>
      </div>
    );
  }

  if (!data?.length) {
    return null;
  }

  return (
    <div>
      <h3 className="font-semibold text-lg">
        {t("dash.templates")}
      </h3>
      <div className="grid grid-cols-2 md:grid-cols-4 mt-4 gap-4">
        {data?.map((template) => (
          <TemplateCard
            key={template.id}
            title={template.name}
            imageSrc={template.thumbnailUrl || ""}
            onClick={() => onClick(template)}
            disabled={mutation.isPending || busyId !== null}
            description={`${template.width} x ${template.height} px`}
            width={template.width}
            height={template.height}
            isPro={template.isPro}
          />
        ))}
      </div>
    </div>
  );
};
