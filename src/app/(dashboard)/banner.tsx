"use client";

import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Sparkles } from "lucide-react";

import { useCreateProject } from "@/features/projects/api/use-create-project";

import { useI18n } from "@/lib/i18n";

import { Button } from "@/components/ui/button";
import { NewDesignDialog } from "@/components/new-design-dialog";
import { useState } from "react";

export const Banner = () => {
  const { t } = useI18n();
  const [loading, setLoading] = useState(false);
  // "Nuovo" apre la scelta del formato (idea VistaCreate, Marco 19/7)
  const [pickerOpen, setPickerOpen] = useState(false);
  const router = useRouter();
  const mutation = useCreateProject();

  const create = (width: number, height: number) => {
    setLoading(true);
    mutation.mutate(
      {
        name: t("dash.untitled"),
        json: "",
        width,
        height,
      },
      {
        onSuccess: ({ data }) => {
          router.push(`/editor/${data.id}`);
        },
        onError: () => setLoading(false),
      }
    );
  };

  const onClick = () => setPickerOpen(true);

  return (
    <div className="text-white aspect-[5/1] min-h-[248px] flex gap-x-6 p-6 items-center rounded-xl bg-gradient-to-r from-[#2e62cb] via-[#0073ff] to-[#3faff5]">
      <NewDesignDialog
        open={pickerOpen}
        creating={mutation.isPending}
        onClose={() => setPickerOpen(false)}
        onCreate={create}
      />
      <div className="rounded-full size-28 items-center justify-center bg-white/50 hidden md:flex">
        <div className="rounded-full size-20 flex items-center justify-center bg-white">
          <Sparkles className="h-20 text-[#0073ff] fill-[#0073ff]" />
        </div>
      </div>
      <div className="flex flex-col gap-y-2">
        <h1 className="text-xl md:text-3xl font-semibold">{t("dash.banner.title")}</h1>
        <p className="text-xs md:text-sm mb-2">
          {t("dash.banner.desc")}
        </p>
        <Button
          disabled={mutation.isPending}
          onClick={onClick}
          variant="secondary"
          className="w-[160px]"
        >
          {t("dash.newProject")}
          {loading ? (
            <Loader2 className="size-4 ml-2 animate-spin" />
          ) : (
            <ArrowRight className="size-4 ml-2" />
          )}
        </Button>
      </div>
    </div>
  );
};
