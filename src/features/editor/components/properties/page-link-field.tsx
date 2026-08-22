"use client";

import { useEffect, useState } from "react";
import type { fabric } from "fabric";

import type { Editor } from "@/features/editor/types";
import { pageDisplayName } from "@/features/editor/utils/pages";

type LinkedObject = fabric.Object & { linkPageId?: string };

export function PageLinkField({ editor, selected, label }: { editor: Editor; selected: fabric.Object; label: string }) {
  const linked = selected as LinkedObject;
  const [pageId, setPageId] = useState(linked.linkPageId ?? "");

  useEffect(() => setPageId(linked.linkPageId ?? ""), [linked]);

  const changePage = (value: string) => {
    setPageId(value);
    linked.set({ linkPageId: value || undefined });
    editor.canvas.fire("object:modified", {});
  };

  return (
    <div className="space-y-1.5">
      <label className="text-[13px] font-medium text-muted-foreground">{label}</label>
      <select
        value={pageId}
        onChange={(event) => changePage(event.target.value)}
        data-testid="prop-page-link"
        className="h-10 w-full rounded-md border border-input bg-background px-3 text-[13px]"
      >
        <option value="">—</option>
        {editor.getPages().map((page, index) => (
          <option key={page.id} value={page.id}>{pageDisplayName(page.name, index)}</option>
        ))}
      </select>
    </div>
  );
}
