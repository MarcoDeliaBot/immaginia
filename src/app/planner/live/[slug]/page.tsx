/* Attenzione: guscio di pagina scritto a mano e CHIARO: finche' resta cosi', i colori
 * qui dentro NON possono passare dai token. Se il testo prendesse il tema,
 * di notte diventerebbe chiaro sopra un fondo che resta chiaro. Prima va
 * deciso il fondo di questa pagina, poi si converte tutto insieme. */

import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { isPlannerLiveSlug } from "@/features/planner/planner-live";
import { readPublicPlannerLivePage } from "@/lib/server/planner-live-store";

export const dynamic = "force-dynamic";

const readPage = async (slug: string) => {
  if (!isPlannerLiveSlug(slug)) return null;
  return readPublicPlannerLivePage(slug);
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const page = await readPage(slug);
    const title = page?.status === "active"
      ? `${page.snapshot.content.title} · Immaginia`
      : "Pagina viva del Planner · Immaginia";
    return {
      title,
      description: "Aggiornamenti collegati a un Planner Immaginia.",
      alternates: { canonical: `/planner/live/${slug}` },
      robots: { index: false, follow: false },
    };
  } catch {
    return {
      title: "Pagina viva del Planner · Immaginia",
      robots: { index: false, follow: false },
    };
  }
}

const Updated = ({ value }: { value: string }) => (
  <time dateTime={value} className="text-xs font-semibold text-muted-foreground">
    Aggiornata il {new Intl.DateTimeFormat("it-IT", { dateStyle: "long" }).format(new Date(value))}
  </time>
);

export default async function PlannerLivePublicPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!isPlannerLiveSlug(slug)) notFound();

  let page;
  try {
    page = await readPage(slug);
  } catch {
    return (
      <main className="min-h-dvh bg-background px-5 py-12 text-foreground sm:px-8 sm:py-20">
        <section className="mx-auto max-w-2xl rounded-[2rem] border border-border bg-card p-7 shadow-[0_24px_80px_rgba(76,29,149,.10)] sm:p-12">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-marchio-testo">Immaginia · Pagina viva</p>
          <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">Torno tra pochissimo.</h1>
          <p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground">
            Gli aggiornamenti del Planner sono temporaneamente non disponibili. Lo stesso QR continuera a funzionare: riprova fra qualche minuto.
          </p>
        </section>
      </main>
    );
  }
  if (!page) notFound();

  if (page.status === "retired") {
    return (
      <main className="min-h-dvh bg-background px-5 py-12 text-foreground sm:px-8 sm:py-20">
        <section className="mx-auto max-w-2xl rounded-[2rem] border border-border bg-card p-7 shadow-[0_24px_80px_rgba(15,23,42,.08)] sm:p-12">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-marchio-testo">Immaginia · Pagina viva</p>
          <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">Questa pagina non è più attiva.</h1>
          <p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground">
            Il suo autore l’ha ritirata. L’indirizzo resta stabile per non trasformare il QR stampato in un collegamento verso qualcos’altro.
          </p>
          <div className="mt-8"><Updated value={page.updatedAt} /></div>
        </section>
      </main>
    );
  }

  const { content } = page.snapshot;
  const accentStyle = { "--live-accent": content.accentColor } as CSSProperties;
  return (
    <main
      style={accentStyle}
      className="min-h-dvh bg-background bg-[radial-gradient(circle_at_top_left,color-mix(in_srgb,var(--live-accent)_13%,transparent),transparent_38%)] px-5 py-10 text-foreground sm:px-8 sm:py-16"
    >
      <article className="mx-auto max-w-3xl overflow-hidden rounded-[2rem] border border-border bg-card shadow-[0_30px_100px_rgba(30,20,60,.13)]">
        <header className="relative overflow-hidden px-7 pb-10 pt-8 sm:px-12 sm:pb-14 sm:pt-11">
          <div aria-hidden="true" className="absolute -right-20 -top-24 size-64 rounded-full bg-[var(--live-accent)] opacity-10 blur-2xl" />
          <div className="relative">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-black uppercase tracking-[0.22em] text-[var(--live-accent)]">Immaginia · Pagina viva</p>
              <span className="rounded-full bg-muted px-3 py-1 text-[11px] font-bold text-muted-foreground">Revisione {page.currentRevision}</span>
            </div>
            <div className="mt-8 h-1.5 w-16 rounded-full bg-[var(--live-accent)]" />
            <h1 className="mt-6 text-balance text-4xl font-black leading-tight tracking-[-0.035em] sm:text-6xl">{content.title}</h1>
            {content.intro ? <p className="mt-6 whitespace-pre-line text-lg leading-8 text-muted-foreground sm:text-xl">{content.intro}</p> : null}
            <div className="mt-7"><Updated value={page.updatedAt} /></div>
          </div>
        </header>

        {content.sections.length ? (
          <div className="grid gap-4 border-t border-border bg-muted/70 p-5 sm:grid-cols-2 sm:p-8">
            {content.sections.map((section, index) => (
              <section key={section.id} className="rounded-[1.4rem] border border-border/80 bg-card p-6 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--live-accent)] text-xs font-black text-primary-foreground">{index + 1}</span>
                  {section.title ? <h2 className="text-lg font-black tracking-tight">{section.title}</h2> : null}
                </div>
                {section.body ? <p className="mt-4 whitespace-pre-line text-[15px] leading-7 text-muted-foreground">{section.body}</p> : null}
              </section>
            ))}
          </div>
        ) : null}

        <footer className="border-t border-border px-7 py-6 text-xs font-semibold text-muted-foreground sm:px-12">
          Questa pagina aggiorna il Planner senza cambiare il suo QR stampato.
        </footer>
      </article>
    </main>
  );
}
