import fs from "fs";
import path from "path";
import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import { and, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";

import { auth } from "@/auth";
import { db } from "@/db/drizzle";
import { projects } from "@/db/schema";
import { BUILTIN_TEMPLATES } from "@/features/editor/data/builtin-templates";

import "./immaginia-landing.css";

export const metadata: Metadata = {
  title: "Immaginia · Tutto quello che Canva ti fa pagare. Gratis.",
  description:
    "Editor grafico web italiano con AI: rimozione sfondo, PNG trasparente e resize multiformato, gratis e senza filigrana.",
};

const NAV_GUEST = `<a href="/sign-in" class="btn btn-quiet hide-mobile">Accedi</a>
      <a href="/sign-up" class="btn btn-magia btn-sm" data-od-id="nav-cta">Crea gratis</a>`;

const NAV_LOGGED = `<a href="/dashboard" class="btn btn-magia btn-sm" data-od-id="nav-cta">Vai alla dashboard →</a>`;

type LandingTemplate = {
  id: string;
  name: string;
  width: number;
  height: number;
  image: string;
};

const getLandingTemplates = unstable_cache(
  async (): Promise<{ count: number; items: LandingTemplate[] }> => {
    const builtins: LandingTemplate[] = BUILTIN_TEMPLATES.map((template) => ({
      id: template.id,
      name: template.name,
      width: template.width,
      height: template.height,
      image: template.thumbnailUrl,
    }));
    try {
      const where = and(
        eq(projects.isTemplate, true),
        isNull(projects.deletedAt),
        isNotNull(projects.thumbnailUrl),
      );
      const [rows, totals] = await Promise.all([
        db
          .select({
            id: projects.id,
            name: projects.name,
            width: projects.width,
            height: projects.height,
          })
          .from(projects)
          .where(where)
          .orderBy(desc(projects.updatedAt))
          .limit(8),
        db
          .select({ count: sql<number>`count(*)::int` })
          .from(projects)
          .where(where),
      ]);
      const dynamicItems = rows.map((template) => ({
        ...template,
        image: `/api/projects/template-previews/${encodeURIComponent(template.id)}`,
      }));
      return {
        count: builtins.length + Number(totals[0]?.count ?? 0),
        items: [...dynamicItems, ...builtins].slice(0, 8),
      };
    } catch {
      // Landing sempre disponibile anche durante una manutenzione Neon.
      return { count: builtins.length, items: builtins.slice(0, 8) };
    }
  },
  ["landing-real-templates-v1"],
  { revalidate: 60, tags: ["landing-templates"] },
);

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] as string);

const renderTemplateSection = (
  templates: { count: number; items: LandingTemplate[] },
  destination: string,
) => `<section class="sec container" id="template" data-od-id="template">
    <div class="row-between" style="margin-bottom:36px;align-items:flex-end;flex-wrap:wrap;gap:16px;">
      <div class="sec-head" style="margin:0;">
        <span class="eyebrow">Parti da un template vero</span>
        <h2 style="margin-top:14px;">${templates.count} modelli reali, gratuiti e modificabili.</h2>
      </div>
      <a href="/modelli" class="btn btn-ghost btn-arrow">Vedi tutti i modelli</a>
    </div>
    <div class="tpl-grid" data-testid="landing-real-templates">
      ${templates.items
        .map(
          (template, index) => `<a class="tpl" data-od-id="tpl-${index + 1}" href="${destination}" aria-label="Usa ${escapeHtml(template.name)}">
        <div class="thumb real"><img src="${escapeHtml(template.image)}" alt="${escapeHtml(template.name)}" loading="lazy" decoding="async"></div>
        <div class="cap"><span>${escapeHtml(template.name)}</span><small>${template.width}×${template.height} px</small></div>
      </a>`,
        )
        .join("\n")}
    </div>
  </section>`;

// Landing v2 — session-aware: se l'utente è loggato, la nav lo porta alla dashboard.
export default async function LandingPage() {
  const [session, templates] = await Promise.all([auth(), getLandingTemplates()]);

  let html = fs.readFileSync(
    path.join(process.cwd(), "src/app/(marketing)/_landing.html"),
    "utf8",
  );

  if (session?.user) {
    html = html.replace(NAV_GUEST, NAV_LOGGED);
    // anche il CTA hero cambia invito
    html = html.replace(
      ">Crea gratis il tuo primo progetto</a>",
      ">Apri i tuoi progetti →</a>",
    );
    html = html.replace(
      'href="/sign-up" class="btn btn-magia btn-lg" data-od-id="hero-cta"',
      'href="/dashboard" class="btn btn-magia btn-lg" data-od-id="hero-cta"',
    );
  }

  const templateDestination = session?.user ? "/dashboard" : "/sign-up";
  html = html.replace(
    /<section class="sec container" id="template"[\s\S]*?<\/section>/,
    renderTemplateSection(templates, templateDestination),
  );
  html = html.replaceAll("4.000+ template", `${templates.count} template reali`);

  // Foto campagna: se il file esiste, attiva il layer foto nel mockup editor
  // (classe `has-campaign`). Senza file, nessuna richiesta 404 e resta il
  // segnaposto. Basta caricare public/hero-campaign.png perché appaia.
  const hasCampaign = fs.existsSync(
    path.join(process.cwd(), "public/hero-campaign.png"),
  );

  return (
    <div
      className={hasCampaign ? "has-campaign" : undefined}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
