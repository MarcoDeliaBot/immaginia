"use client";

// ─────────────────────────────────────────────────────────────────────────────
// LA PAGINA 404 (incarico 133) — il fratello di `src/app/error.tsx`.
//
// Prima d'ora un URL sbagliato mostrava il 404 nudo di Next: in inglese, senza
// logo, senza via d'uscita. Qui c'è la stessa impostazione visiva del confine
// d'errore radice (è il fratello: stesse classi, stessa struttura) con il
// messaggio giusto per la pagina che non esiste: il link può essere vecchio o
// il progetto ritirato. Il bottone riusa la chiave `editor.tornaAllaHome`
// (esistente in tutte le 36 lingue: non se ne crea una doppia).
// ─────────────────────────────────────────────────────────────────────────────
import Link from "next/link";
import { Home, SearchX } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";

export default function NotFound() {
  const { t } = useI18n();

  return (
    <main
      data-testid="not-found-boundary"
      className="grid min-h-screen place-items-center bg-gradient-to-br from-violet-50 via-white to-orange-50 p-5"
    >
      <section className="w-full max-w-xl overflow-hidden rounded-3xl border bg-card shadow-2xl">
        <div className="bg-gradient-to-r from-violet-600 via-fuchsia-600 to-orange-400 px-7 py-8 text-primary-foreground">
          <span className="mb-4 grid size-12 place-items-center rounded-2xl bg-card/20">
            <SearchX className="size-6" />
          </span>
          <h1 className="text-2xl font-bold">{t("notFound.titolo")}</h1>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-primary-foreground/85">
            {t("notFound.testo")}
          </p>
        </div>

        <div className="space-y-5 p-7">
          <p className="rounded-xl bg-muted px-3 py-2 font-mono text-xs text-muted-foreground">
            Immaginia · 404
          </p>
          <Button data-testid="not-found-home" asChild className="h-11 gap-2">
            <Link href="/">
              <Home className="size-4" />
              {t("editor.tornaAllaHome")}
            </Link>
          </Button>
        </div>
      </section>
    </main>
  );
}
