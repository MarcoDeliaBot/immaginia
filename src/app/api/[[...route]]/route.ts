import { Context, Hono } from "hono";
import { handle } from "hono/vercel";
import { AuthConfig, initAuthConfig } from "@hono/auth-js";

import ai from "./ai";
import users from "./users";
import images from "./images";
import projects from "./projects";
import folders from "./folders";
import subscriptions from "./subscriptions";
import feedbackRoute from "./feedback";
import activity from "./activity";
import admin from "./admin";
import templates from "./templates";
import notes from "./notes";
import social from "./social";
import tickets from "./tickets";
import collaboration from "./collaboration";
import health from "./health";
import mcp from "./mcp";
import productAnalytics from "./product-analytics";
import quest from "./quest";
import team from "./team";
import portfolio from "./portfolio";
import smtp from "./smtp";

import authConfig from "@/auth.config";

// Revert to "edge" if planning on running on the edge
export const runtime = "nodejs";
// Generazione immagini/deck può superare i 10s di default su Vercel
export const maxDuration = 60;
// Le rotte API restituiscono dati DINAMICI (DB, sessione utente): mai cache
// statica. Senza questo, Next 14 memorizza le risposte GET dei route handler e
// in produzione /explore, /leaderboard, /feed… servono dati STALE (mancano i
// campi nuovi come authorHandle/liked/weekLikes). force-dynamic = sempre fresco.
export const dynamic = "force-dynamic";

function getAuthConfig(c: Context): AuthConfig {
  return {
    secret: c?.env?.AUTH_SECRET ?? process.env.AUTH_SECRET,
    ...authConfig
  };
};

const app = new Hono().basePath("/api");

app.use("*", initAuthConfig(getAuthConfig));

const routes = app
  .route("/ai", ai)
  .route("/users", users)
  .route("/images", images)
  .route("/projects", projects)
  .route("/folders", folders)
  .route("/subscriptions", subscriptions)
  .route("/feedback", feedbackRoute)
  .route("/activity", activity)
  .route("/admin", admin)
  .route("/templates", templates)
  .route("/notes", notes)
  .route("/social", social)
  .route("/tickets", tickets)
  .route("/collaboration", collaboration)
  .route("/mcp", mcp)
  .route("/analytics", productAnalytics)
  .route("/quest", quest)
  .route("/team", team)
  .route("/portfolio", portfolio)
  .route("/admin/smtp", smtp)
  .route("/health", health);

export const GET = handle(app);
export const POST = handle(app);
export const PATCH = handle(app);
export const DELETE = handle(app);

export type AppType = typeof routes;
