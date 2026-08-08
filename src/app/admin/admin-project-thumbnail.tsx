"use client";

import Image from "next/image";
import { ImageIcon, LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface PreviewPayload {
  json: string;
  width: number;
  height: number;
}

const firstProjectPage = (raw: string): string => {
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.v === 2 && Array.isArray(parsed.pages) && parsed.pages.length) {
      return typeof parsed.pages[0]?.json === "string" ? parsed.pages[0].json : "";
    }
  } catch {
    return raw;
  }
  return raw;
};

export const AdminProjectThumbnail = ({
  id,
  name,
  width,
  height,
  updatedAt,
  adminKey,
}: {
  id: string;
  name: string;
  width: number;
  height: number;
  updatedAt: string;
  adminKey: string;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [image, setImage] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const element = containerRef.current;
    if (!element || visible) return;
    if (!("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "250px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    let objectUrl = "";
    const headers = adminKey ? { "X-Admin-Key": adminKey } : undefined;
    const load = async () => {
      const response = await fetch(
        `/api/admin/projects/${encodeURIComponent(id)}/thumbnail?v=${encodeURIComponent(updatedAt)}`,
        { headers },
      );
      if (response.ok) {
        objectUrl = URL.createObjectURL(await response.blob());
        if (!cancelled) setImage(objectUrl);
        return;
      }
      const previewResponse = await fetch(
        `/api/admin/projects/${encodeURIComponent(id)}/preview`,
        { headers },
      );
      const body = await previewResponse.json().catch(() => ({}));
      if (!previewResponse.ok || !body?.project) {
        throw new Error("preview-unavailable");
      }
      const project = body.project as PreviewPayload;
      const { renderPageThumbnail } = await import("@/features/editor/utils/pages");
      const rendered = await renderPageThumbnail(
        firstProjectPage(project.json),
        project.width,
        project.height,
        720,
      );
      if (!cancelled) setImage(rendered);
    };
    void load().catch(() => {
      if (!cancelled) setFailed(true);
    });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [adminKey, id, updatedAt, visible]);

  return (
    <div
      ref={containerRef}
      data-testid={`admin-project-thumbnail-${id}`}
      className="relative flex h-36 w-full items-center justify-center overflow-hidden bg-adm-surface-2"
      style={{ aspectRatio: `${width} / ${height}` }}
    >
      {image ? (
        <Image
          src={image}
          alt={`Anteprima di ${name}`}
          fill
          unoptimized
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-contain"
        />
      ) : failed ? (
        <div className="flex flex-col items-center gap-1 text-adm-muted">
          <ImageIcon className="size-7" />
          <span className="text-[13px]">Anteprima non disponibile</span>
        </div>
      ) : (
        <LoaderCircle
          className="size-6 animate-spin text-adm-accento-testo"
          aria-label="Caricamento anteprima"
        />
      )}
    </div>
  );
};
