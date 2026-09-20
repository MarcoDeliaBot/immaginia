import { Context, Hono } from "hono";
import { HTTPException } from "hono/http-exception";

import { classifyDbError } from "@/lib/server/db-error";
import { guardiaProgettoDemo } from "@/lib/server/demo-guard";
import { handle } from "hono/vercel";
import { AuthConfig, initAuthConfig } from "@hono/auth-js";

import ai from "./ai";
import traduzioneImmagine from "./traduzione-immagine";
import canvasAi from "./canvas-ai";
import users from "./users";
import images from "./images";
import projects from "./projects";
import folders from "./folders";
import recesso from "./recesso";
import subscriptions from "./subscriptions";
import feedbackRoute from "./feedback";
import activity from "./activity";
import admin from "./admin";
import blogAdmin from "./blog-admin";
import adminPiani from "./admin-piani";
import { adminGenerazioni } from "./admin-generazioni";
import boards from "./boards";
import premi from "./premi";
import spazio from "./spazio";
import quotaAi from "./quota-ai";
import musica from "./musica";
import musicaLibera from "./musica-libera";
import adminConsumi from "./admin-consumi";
import adminCondivisione from "./admin-condivisione";
import adminTextStyles from "./admin-text-styles";
import textStyles from "./text-styles";
import templates from "./templates";
import analyticsCreator from "./analytics";
import brand from "./brand";
import quality from "./quality";
import vettoriale from "./vettoriale";
import generaDaSchizzo from "./genera-da-schizzo";
import { moderazioneRicorso } from "./moderazione-ricorso";
import { moderazioneCoda } from "./moderazione-coda";
import { adminQuotaPersona } from "./admin-quota-persona";
import notes from "./notes";
import preferenze from "./preferenze";
import social from "./social";
import shortLinks from "./short-links";
import serieApp from "./serie";
import fontsUpload from "./fonts-upload";
import videoTrascrivi from "./video-trascrivi";
import tickets from "./tickets";
import ticketCicloUtente from "./ticket-ciclo-utente";
import adminTicketCiclo from "./admin-ticket-ciclo";
import collaboration from "./collaboration";
import health from "./health";
import maintenance from "./maintenance";
import mcp from "./mcp";
import oauth from "./oauth";
import productAnalytics from "./product-analytics";
import quest from "./quest";
import roadmap from "./roadmap";
import team from "./team";
import portfolio from "./portfolio";
import misura from "./misura";
import smtp from "./smtp";
import adminPublish from "./admin-publish";
import adminLimitiPiani from "./admin-limiti-piani";
import publishAgent from "./publish-agent";
import plannerStyles from "./planner-styles";
import riletturaRoadmap from "./rilettura-roadmap";
import plannerCalendar from "./planner-calendar";
import plannerCalendarSources from "./planner-calendar-sources";
import planners from "./planners";
import plannerAi from "./planner-ai";
import plannerLive from "./planner-live";
import plannerExport from "./planner-export";
import libroCollaborativo from "./libro-collaborativo";

import authConfig from "@/auth.config";

import contatti from "./contatti";
import ricostruisci from "./ricostruisci";
import ingrandisci from "./ingrandisci";
import voce from "./voce";
import livelli from "./livelli";
import outpaint from "./outpaint";
import segmenta from "./segmenta";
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

// ⚠️ PRIMA DI OGNI ROTTA, E NON DENTRO A CIASCUNA (voce 105). `demo` e' un
// id riservato: nelle posizioni dichiarate nessuna rotta lo tratta come un
// progetto vero.
// ⛔ E NON copre da sola le rotte che nasceranno: l'elenco delle posizioni e'
// esplicito, perche' una regola larga rifiutava per sbaglio bacheche,
// cartelle e voci di roadmap chiamate «demo». Chi aggiunge una rotta che
// prende un id di PROGETTO deve aggiungere il suo schema in `lib/demo.ts`.
// Il perche' per esteso sta li' e in `lib/server/demo-guard.ts`.
app.use("*", guardiaProgettoDemo);

const routes = app
  .route("/ai", ai)
  .route("/traduzione-immagine", traduzioneImmagine)
  .route("/canvas-ai", canvasAi)
  .route("/users", users)
  .route("/images", images)
  .route("/projects", projects)
  .route("/folders", folders)
  .route("/subscriptions", subscriptions)
  .route("/recesso", recesso)
  .route("/feedback", feedbackRoute)
  .route("/rilettura-roadmap", riletturaRoadmap)
  .route("/activity", activity)
  .route("/admin", admin)
  .route("/admin/tickets", adminTicketCiclo)
  // Il blog scrivibile dal pannello (30/7): modulo a parte perche' `admin.ts`
  // e' al suo tetto di righe, e perche' parla di articoli, non di sistema.
  .route("/admin/blog", blogAdmin)
  // voce 66: assegnare Pro o Ultra a mano. Modulo a parte perche' `admin.ts`
  // e' esattamente al suo tetto di righe, e il tetto non si alza (regola 18).
  .route("/admin/piani", adminPiani)
  // voce 117 (lettera 268): l'export CSV del registro delle generazioni.
  .route("/admin/generazioni", adminGenerazioni)
  // Le bacheche personali (30/7). Modulo a parte da `team.ts`: quello parla del
  // flusso di revisione, questo di bacheche che crei tu.
  .route("/boards", boards)
  .route("/premi", premi)
  .route("/spazio", spazio)
  .route("/quota-ai", quotaAi)
  .route("/musica", musica)
  .route("/musica-libera", musicaLibera)
  // I consumi dell'AI stanno sotto `/admin` ma in un file loro: `admin.ts`
  // ha un tetto di righe, e questa consegna l'aveva superato (blocco L9, 9/8).
  .route("/admin/consumi-ai", adminConsumi)
  // L'interruttore della condivisione modificabile (voce 248): nasce spento,
  // lo gira Marco quando la voce 293 e' verde. File suo, come i consumi.
  .route("/admin/condivisione", adminCondivisione)
  // Gli stili di testo su database (voce 245): scrittura per l'Admin,
  // lettura autenticata per l'editor. Moduli loro, admin.ts e` al tetto.
  .route("/admin/text-styles", adminTextStyles)
  .route("/text-styles", textStyles)
  .route("/templates", templates)
  .route("/notes", notes)
  .route("/preferenze", preferenze)
  .route("/brand", brand)
  .route("/quality", quality)
  .route("/vettoriale", vettoriale)
  .route("/genera-da-schizzo", generaDaSchizzo)
  .route("/moderazione-ricorso", moderazioneRicorso)
  // voce 163 t2 (lettera 271): la coda senza email per moderatore/revisore.
  .route("/moderazione-coda", moderazioneCoda)
  .route("/admin/quota-persona", adminQuotaPersona)
  .route("/analytics/mine", analyticsCreator)
  .route("/social", social)
  .route("/short-links", shortLinks)
  .route("/serie", serieApp)
  .route("/fonts-upload", fontsUpload)
  .route("/video-trascrivi", videoTrascrivi)
  .route("/tickets", tickets)
  .route("/tickets", ticketCicloUtente)
  .route("/collaboration", collaboration)
  .route("/mcp", mcp)
  // OAuth 2.1 per il server MCP remoto (2/8). Modulo a parte da `mcp.ts`:
  // quello parla di progetti e comandi, questo di chi ha il diritto di
  // chiederli — e `mcp.ts` è già al suo tetto di righe.
  .route("/oauth", oauth)
  .route("/analytics", productAnalytics)
  .route("/quest", quest)
  .route("/roadmap", roadmap)
  .route("/team", team)
  .route("/portfolio", portfolio)
  .route("/contatti", contatti)
  .route("/ricostruisci", ricostruisci)
  .route("/ingrandisci", ingrandisci)
  .route("/voce", voce)
  .route("/outpaint", outpaint)
  .route("/livelli", livelli)
  .route("/vettoriale", vettoriale)
  .route("/segmenta", segmenta)
  .route("/admin/smtp", smtp)
  .route("/admin/misura", misura)
  .route("/admin/publish", adminPublish)
  .route("/admin/limiti-piani", adminLimitiPiani)
  .route("/publish-agent", publishAgent)
  .route("/planner-styles", plannerStyles)
  .route("/planner-calendar", plannerCalendar)
  .route("/planner-calendar-sources", plannerCalendarSources)
  .route("/planners", planners)
  .route("/planner-ai", plannerAi)
  .route("/planner-live", plannerLive)
  .route("/planner-export", plannerExport)
  .route("/health", health)
  .route("/maintenance", maintenance)
  // VOCE 151: il trasporto provvisorio a polling del libro collaborativo
  .route("/libro-collaborativo", libroCollaborativo);

// ─────────────────────────────────────────────────────────────────────────────
// QUANDO A CADERE E' IL DATABASE, LE ROTTE DEVONO DIRLO (27/7)
//
// Il 27 luglio Neon ha superato la quota di trasferimento e ha risposto 402 a
// OGNI query. Da fuori si vedevano tre scritte identiche e mute: «Impossibile
// caricare i progetti», «Impossibile caricare i template». Sembravano tre
// guasti diversi, ed era uno solo.
//
// La differenza che questo gestore introduce e' fra «questa richiesta non e'
// riuscita» e «il servizio dati non c'e'»: la prima si riprova, la seconda no,
// e dirlo cambia cosa fa la persona davanti allo schermo.
//
// ── DUE CASI CHE NON VANNO TOCCATI ──
// `HTTPException` e' come Hono trasporta i rifiuti VOLUTI — il 401 di chi non
// ha fatto il login, per esempio. Inghiottirla qui trasformerebbe ogni «non
// autorizzato» in «errore interno», e il login smetterebbe di funzionare in un
// modo difficilissimo da capire. Si restituisce la sua risposta, intatta.
//
// E il messaggio grezzo non esce MAI: puo' contenere query intere e pezzi della
// stringa di connessione. Esce una parola di un elenco chiuso.
// ─────────────────────────────────────────────────────────────────────────────
app.onError((error, c) => {
  if (error instanceof HTTPException) return error.getResponse();

  const reason = classifyDbError(error);
  if (reason !== "sconosciuto") {
    // 503 e non 500: non e' un difetto del programma, e' una dipendenza che non
    // risponde. E `Retry-After` lo dice anche alle macchine.
    c.header("Retry-After", "60");
    return c.json({ error: "db-unavailable", reason }, 503);
  }

  console.error("[api] errore non gestito", error);
  return c.json({ error: "internal" }, 500);
});

// ⚠️ UN METODO NON ESPORTATO QUI E' UNA ROTTA MORTA, per quanto bene sia
// scritta dietro. Next risponde 405 da solo, senza mai consultare Hono: la
// riga `.put(...)` dentro `preferenze.ts` e quella dentro `brand.ts` non
// venivano raggiunte da nessuna richiesta. Trovato il 15/8 con la voce 36,
// perche' l'interruttore con cui si spengono le richieste di contatto passa
// esattamente da li' — si sceglieva «nessuno», compariva l'errore, e nel
// database non cambiava niente.
// La prova che lo tiene fermo sta in `tests/contatti-rotte.test.ts`, e non
// controlla la stringa: chiama i metodi e pretende che siano funzioni.
export const GET = handle(app);
export const POST = handle(app);
export const PUT = handle(app);
export const PATCH = handle(app);
export const DELETE = handle(app);

export type AppType = typeof routes;
