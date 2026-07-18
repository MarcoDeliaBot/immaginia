import { Context, Hono } from "hono";
import { handle } from "hono/vercel";
import { AuthConfig, initAuthConfig } from "@hono/auth-js";

import ai from "./ai";
import users from "./users";
import images from "./images";
import projects from "./projects";
import folders from "./folders";
import subscriptions from "./subscriptions";

import authConfig from "@/auth.config";

// Revert to "edge" if planning on running on the edge
export const runtime = "nodejs";
// Generazione immagini/deck può superare i 10s di default su Vercel
export const maxDuration = 60;

function getAuthConfig(c: Context): AuthConfig {
  return {
    secret: c?.env?.AUTH_SECRET ?? process.env.AUTH_SECRET,
    ...authConfig
  };
};

const app = new Hono().basePath("/api");

app.use("*", initAuthConfig(getAuthConfig));

// ── ROTTA DIAGNOSTICA USA-E-GETTA (pattern one-shot: commit A → ispezione →
// rimozione in commit B). Protetta da chiave. Restituisce SOLO metadati
// (lunghezze, istogramma tipi), MAI il contenuto del progetto.
app.get("/debug-project", async (c) => {
  if (c.req.query("key") !== "imm-dbg-x91kf3q7w2") return c.json({ e: "no" }, 404);
  const id = c.req.query("id");
  if (!id) return c.json({ e: "id?" }, 400);
  const { db } = await import("@/db/drizzle");
  const { projects: projectsTable } = await import("@/db/schema");
  const { eq } = await import("drizzle-orm");
  const rows = await db.select().from(projectsTable).where(eq(projectsTable.id, id));
  const p: any = rows[0];
  if (!p) return c.json({ e: "not-found" }, 404);
  // AZIONE RIPARA: ?fix=1 → risana dimensioni 0×0 (progetto avvelenato)
  if (c.req.query("fix") === "1") {
    const w = p.width >= 10 ? p.width : 900;
    const h = p.height >= 10 ? p.height : 1200;
    await db
      .update(projectsTable)
      .set({ width: w, height: h, updatedAt: new Date() })
      .where(eq(projectsTable.id, id));
    return c.json({ fixed: true, w, h, was: { w: p.width, h: p.height } });
  }
  let parsed: any = null; let parseError: string | null = null;
  try { parsed = JSON.parse(p.json); } catch (err: any) { parseError = String(err?.message || err); }
  const summarize = (fj: any) => {
    const objs = Array.isArray(fj?.objects) ? fj.objects : [];
    const hist: Record<string, number> = {};
    let maxSrc = 0, clip = 0, pat = 0, grad = 0;
    const odd: string[] = [];
    for (const o of objs) {
      hist[o?.type ?? "?"] = (hist[o?.type ?? "?"] || 0) + 1;
      if (typeof o?.src === "string" && o.src.length > maxSrc) maxSrc = o.src.length;
      if (o?.clipPath) clip++;
      if (o?.fill && typeof o.fill === "object") {
        if (o.fill.type === "pattern" || o.fill.source) pat++;
        else grad++;
      }
      if (o?.type === "group" && Array.isArray(o.objects))
        o.objects.forEach((ch: any) => {
          const k = "g:" + (ch?.type ?? "?");
          hist[k] = (hist[k] || 0) + 1;
        });
      if (!o?.type) odd.push(JSON.stringify(Object.keys(o || {})).slice(0, 120));
    }
    return { n: objs.length, hist, maxSrc, clip, pat, grad, odd: odd.slice(0, 3), v: fj?.version };
  };
  const pages = parsed
    ? (Array.isArray(parsed?.pages) ? parsed.pages.map(summarize) : [summarize(parsed)])
    : null;
  return c.json({
    id: p.id, w: p.width, h: p.height,
    jsonLen: (p.json || "").length, thumbLen: (p.thumbnailUrl || "").length,
    envelope: parsed ? Object.keys(parsed).slice(0, 12) : null,
    parseError, pages,
  });
});

const routes = app
  .route("/ai", ai)
  .route("/users", users)
  .route("/images", images)
  .route("/projects", projects)
  .route("/folders", folders)
  .route("/subscriptions", subscriptions);

export const GET = handle(app);
export const POST = handle(app);
export const PATCH = handle(app);
export const DELETE = handle(app);

export type AppType = typeof routes;
