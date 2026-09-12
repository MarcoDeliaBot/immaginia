"use client";

// ─────────────────────────────────────────────────────────────────────────────
// SOCIAL S4 — tab "Salvati" della galleria: le RACCOLTE personali (Pinterest).
// Chip per ogni raccolta (conteggio incluso) + griglia dei design della
// raccolta attiva + cestino per eliminarla. Da sloggato → invito ad accedere.
// ─────────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Bookmark, Loader2, Trash2 } from "lucide-react";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { DesignGrid, PublicDesign } from "@/features/social/design-grid";
import { toggleLikeRequest } from "@/features/social/like";
import {
  Collection,
  fetchCollections,
  deleteCollection,
  fetchCollectionItems,
} from "@/features/social/collections";
import { enSocial } from "@/lib/i18n/en-social";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { enMessaggi } from "@/lib/i18n/en-messaggi";

// Voce 32 (lettera 263): chi le mostra le registra — fuori dal pacchetto iniziale.
registraDizionarioExtra(enMessaggi);

// Le stringhe di questa superficie vivono fuori dal pacchetto iniziale
// (voce 32): chi le mostra le registra all'import. Sincrono di proposito —
// un caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enSocial);

export const SavedView = () => {
  const { t } = useI18n();
  const [cols, setCols] = useState<Collection[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [items, setItems] = useState<PublicDesign[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingItems, setLoadingItems] = useState(false);
  const [needLogin, setNeedLogin] = useState(false);

  const loadCols = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchCollections();
      setCols(list);
      setActive((cur) => cur ?? list[0]?.id ?? null);
    } catch (e: any) {
      if (e?.status === 401) setNeedLogin(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCols();
  }, [loadCols]);

  useEffect(() => {
    if (!active) {
      setItems([]);
      return;
    }
    let alive = true;
    setLoadingItems(true);
    (async () => {
      try {
        const res = await fetchCollectionItems(active);
        if (alive) setItems(res.data as PublicDesign[]);
      } catch {
        if (alive) setItems([]);
      } finally {
        if (alive) setLoadingItems(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [active]);

  const onDeleteCollection = useCallback(async () => {
    if (!active) return;
    const col = cols.find((x) => x.id === active);
    if (!col) return;
    if (!window.confirm(t("collections.delete"))) return;
    try {
      await deleteCollection(active);
      const rest = cols.filter((x) => x.id !== active);
      setCols(rest);
      setActive(rest[0]?.id ?? null);
      toast.success(t("social.removed.toast", { name: col.name }));
    } catch {
      toast.error(t("social.save.failed"));
    }
  }, [active, cols, t]);

  const onToggleLike = useCallback(
    async (projectId: string, currentlyLiked: boolean) => {
      const bump = (liked: boolean, exact?: number) =>
        setItems((cur) =>
          cur.map((d) =>
            d.projectId === projectId
              ? {
                  ...d,
                  liked,
                  likeCount: exact ?? Math.max(0, (d.likeCount ?? 0) + (liked ? 1 : -1)),
                }
              : d,
          ),
        );
      bump(!currentlyLiked);
      try {
        const res = await toggleLikeRequest(projectId, currentlyLiked);
        bump(res.liked, res.likeCount);
      } catch (e: any) {
        bump(currentlyLiked);
        toast.error(
          e?.status === 401 ? t("social.like.login") : t("social.like.failed"),
        );
      }
    },
    [t],
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-muted-foreground">
        <Loader2 className="size-6 animate-spin" />
      </div>
    );
  }

  if (needLogin) {
    return (
      <div
        data-testid="saved-needlogin"
        className="flex flex-col items-center justify-center py-20 text-center gap-3"
      >
        <div className="size-20 rounded-3xl bg-gradient-to-br from-violet-100 to-fuchsia-100 grid place-items-center text-4xl">
          🔒
        </div>
        <p className="text-[17px] font-semibold text-foreground">
          {t("social.save.login")}
        </p>
        <Link
          href="/sign-in"
          className="mt-2 h-11 px-6 rounded-xl grad-magia text-primary-foreground text-[14px] font-medium inline-flex items-center hover:brightness-105 transition"
        >
          {t("gallery.signin")}
        </Link>
      </div>
    );
  }

  if (cols.length === 0) {
    return (
      <div
        data-testid="saved-empty"
        className="flex flex-col items-center justify-center py-20 text-center gap-3"
      >
        <div className="size-20 rounded-3xl bg-gradient-to-br from-violet-100 to-fuchsia-100 grid place-items-center rotate-3">
          <Bookmark className="size-9 text-violet-400" />
        </div>
        <p className="text-[17px] font-semibold text-foreground">
          {t("gallery.saved.empty")}
        </p>
        <p className="text-[14px] text-muted-foreground max-w-[400px]">
          {t("gallery.saved.emptyDesc")}
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* chip raccolte */}
      <div className="flex items-center gap-2 flex-wrap mb-5" data-testid="saved-cols">
        {cols.map((col) => (
          <button
            key={col.id}
            type="button"
            data-testid="col-chip"
            onClick={() => setActive(col.id)}
            className={cn(
              "h-9 px-3.5 rounded-full text-min font-medium inline-flex items-center gap-1.5 transition border",
              active === col.id
                ? "grad-magia text-primary-foreground border-transparent shadow-sm"
                : "bg-card text-muted-foreground hover:border-primary/40",
            )}
          >
            <Bookmark className="size-3.5" />
            {col.name}
            <span className={cn("tabular-nums text-[12px]", active === col.id ? "text-primary-foreground/85" : "text-muted-foreground")}>
              {col.itemCount}
            </span>
          </button>
        ))}
        {active && (
          <button
            type="button"
            data-testid="col-delete"
            onClick={onDeleteCollection}
            title={t("collections.delete")}
            className="size-9 rounded-full border bg-card grid place-items-center text-muted-foreground hover:text-red-500 hover:bg-red-50 transition"
          >
            <Trash2 className="size-4" />
          </button>
        )}
      </div>

      {loadingItems ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground">
          <Loader2 className="size-6 animate-spin" />
        </div>
      ) : items.length === 0 ? (
        <p data-testid="saved-col-empty" className="text-nota text-muted-foreground py-10 text-center">
          {t("gallery.saved.emptyDesc")}
        </p>
      ) : (
        <DesignGrid designs={items} showAuthor onToggleLike={onToggleLike} />
      )}
    </div>
  );
};
