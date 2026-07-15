import Link from "next/link";
import { useState } from "react";
import { AlertTriangle, Loader, Search, X } from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { useGetImages } from "@/features/images/api/use-get-images";

import { cn } from "@/lib/utils";
import { client } from "@/lib/hono";
import { UploadButton } from "@/lib/uploadthing";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";

// Attribuzione richiesta dalle linee guida Unsplash
const UTM = "?utm_source=immaginia&utm_medium=referral";

interface ImageSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

export const ImageSidebar = ({ editor, activeTool, onChangeActiveTool }: ImageSidebarProps) => {
  const [term, setTerm] = useState("");
  const [query, setQuery] = useState("");

  const { data, isLoading, isError, isFetching } = useGetImages(query);

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setQuery(term.trim());
  };

  const onClear = () => {
    setTerm("");
    setQuery("");
  };

  const onClose = () => {
    onChangeActiveTool("select");
  };

  return (
    <aside
      className={cn(
        "bg-white relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "images" ? "visible" : "hidden"
      )}
    >
      <ToolSidebarHeader title="Immagini" description="Cerca foto gratuite o carica le tue" />
      <div className="p-4 border-b space-y-3">
        <form onSubmit={onSearch} className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Cerca foto (mare, cibo, sfondi…)"
            className="pl-9 pr-9"
          />
          {term && (
            <button
              type="button"
              onClick={onClear}
              aria-label="Cancella ricerca"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          )}
        </form>
        <UploadButton
          appearance={{
            button: "w-full text-sm font-medium",
            allowedContent: "hidden",
          }}
          content={{
            button: "Carica un'immagine",
          }}
          endpoint="imageUploader"
          onClientUploadComplete={(res) => {
            editor?.addImage(res[0].url);
          }}
        />
      </div>
      {isLoading && (
        <div className="flex items-center justify-center flex-1">
          <Loader className="size-4 text-muted-foreground animate-spin" />
        </div>
      )}
      {isError && (
        <div className="flex flex-col gap-y-4 items-center justify-center flex-1">
          <AlertTriangle className="size-4 text-muted-foreground" />
          <p className="text-muted-foreground text-xs">Immagini non disponibili</p>
        </div>
      )}
      {!isLoading && !isError && data && data.length === 0 && (
        <div className="flex flex-col gap-y-2 items-center justify-center flex-1 px-6 text-center">
          <p className="text-muted-foreground text-xs">
            Nessuna foto per «{query}». Prova con un&apos;altra parola.
          </p>
        </div>
      )}
      <ScrollArea>
        <div className="p-4">
          <div
            className={cn(
              "grid grid-cols-2 gap-4 transition-opacity",
              isFetching && "opacity-60"
            )}
          >
            {data &&
              data.map((image) => {
                return (
                  <button
                    onClick={() => {
                      editor?.addImage(image.urls.regular);
                      // Linee guida Unsplash: registra l'uso della foto
                      const dl = image.links?.download_location;
                      if (dl) {
                        client.api.images.track
                          .$get({ query: { url: dl } })
                          .catch(() => {});
                      }
                    }}
                    key={image.id}
                    className="relative w-full h-[100px] group hover:opacity-75 transition bg-muted rounded-sm overflow-hidden border"
                  >
                    <img
                      src={image?.urls?.small || image?.urls?.thumb}
                      alt={image.alt_description || "Immagine"}
                      className="object-cover w-full h-full"
                      loading="lazy"
                    />
                    <Link
                      target="_blank"
                      href={`${image.user?.links?.html || image.links.html}${UTM}`}
                      onClick={(e) => e.stopPropagation()}
                      className="opacity-0 group-hover:opacity-100 absolute left-0 bottom-0 w-full text-[10px] truncate text-white hover:underline p-1 bg-black/50 text-left"
                    >
                      {image.user.name}
                    </Link>
                  </button>
                );
              })}
          </div>
        </div>
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
