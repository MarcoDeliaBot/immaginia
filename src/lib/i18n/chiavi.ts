// ─────────────────────────────────────────────────────────────────────────────
// LE CHIAVI DEL DIZIONARIO, IN UN FILE DI SOLI TIPI (4/8, voce 32).
//
// ── PERCHE' ESISTE ──
// `en.ts` non contiene piu' tutte le chiavi: quelle di una superficie che
// l'editor non mostra mai sono state estratte, per togliere 6.392 byte dal
// pacchetto iniziale. Ma i 31 dizionari tradotti devono continuare ad averle
// TUTTE, o si perde l'unica garanzia che regge le traduzioni.
//
// ── ⚠️ E PERCHE' UN FILE A PARTE ──
// Il tipo non puo' stare in `en.ts`: quel file sta nel pacchetto iniziale, e
// finche' TOCCA `en-video.ts` — anche solo con `import type` — webpack li tiene
// insieme e il risparmio sparisce. Misurato due volte il 4/8, con due strade
// diverse, prima di capirlo.
//
// Qui dentro non c'e' nessun valore: solo `import type`, che sparisce in
// compilazione. Questo file non esiste a runtime.
// ─────────────────────────────────────────────────────────────────────────────
import type { enCarta } from "./en-carta";
import type { enDiagram } from "./en-diagram";
import type { enBulk } from "./en-bulk";
import type { enWatermark } from "./en-watermark";
import type { enAnimate } from "./en-animate";
import type { enApps } from "./en-apps";
import type { enMockup } from "./en-mockup";
import type { en } from "./en";
import type { enCampaign } from "./en-campaign";
import type { enWorkflows } from "./en-workflows";
import type { enBlogAi } from "./en-blogai";
import type { enNotif } from "./en-notif";
import type { enVideo } from "./en-video";
import type { enSupport } from "./en-support";
import type { enOrdine } from "./en-ordine";
import type { enCockpit } from "./en-cockpit";
import type { enReputazione } from "./en-reputazione";
import type { enAnalytics } from "./en-analytics";
import type { enAuth } from "./en-auth";
import type { enAccount } from "./en-account";
import type { enMcp } from "./en-mcp";
import type { enSocial } from "./en-social";
import type { enDash } from "./en-dash";
import type { enCollab } from "./en-collab";
import type { enOspite } from "./en-ospite";
import type { enReview } from "./en-review";
import type { enBoard } from "./en-board";
import type { enBrandKit } from "./en-brandkit";
import type { enTodo } from "./en-todo";
import type { enCritique } from "./en-critique";
import type { enGallery } from "./en-gallery";
import type { enEditor } from "./en-editor";
import type { enQuest } from "./en-quest";
import type { enHero } from "./en-hero";
import type { enBarcode } from "./en-barcode";
import type { enEditorExit } from "./en-editor-exit";
import type { enPlanner } from "./en-planner";
import type { enNp } from "./en-np";
import type { enSettings } from "./en-settings";
import type { enCommunity } from "./en-community";
import type { enAdmin } from "./en-admin";
import type { enDashboard } from "./en-dashboard";
import type { enMessaggi } from "./en-messaggi";
import type { enStudio } from "./en-studio";
import type { enMemories } from "./en-memories";

/** Ogni chiave che un dizionario deve avere: quelle base piu' quelle estratte. */
export type TranslationKey =
  | keyof typeof enMockup
  | keyof typeof enApps
  | keyof typeof enAnimate
  | keyof typeof enWatermark
  | keyof typeof enBulk
  | keyof typeof enDiagram
  | keyof typeof enWorkflows
  | keyof typeof enCampaign
  | keyof typeof en
  | keyof typeof enVideo
  | keyof typeof enSupport
  | keyof typeof enOrdine
  | keyof typeof enCockpit
  | keyof typeof enReputazione
  | keyof typeof enAnalytics
  | keyof typeof enAuth
  | keyof typeof enAccount
  | keyof typeof enMcp
  | keyof typeof enSocial
  | keyof typeof enDash
  | keyof typeof enCollab
  | keyof typeof enOspite
  | keyof typeof enReview
  | keyof typeof enBoard
  | keyof typeof enBrandKit
  | keyof typeof enTodo
  | keyof typeof enCritique
  | keyof typeof enGallery
  | keyof typeof enCarta
  | keyof typeof enEditor
  | keyof typeof enQuest
  | keyof typeof enHero
  | keyof typeof enBarcode
  | keyof typeof enEditorExit
  | keyof typeof enPlanner
  | keyof typeof enNp
  | keyof typeof enSettings
  | keyof typeof enCommunity
  | keyof typeof enAdmin
  | keyof typeof enDashboard
  | keyof typeof enMessaggi
  | keyof typeof enStudio
  | keyof typeof enMemories
  | keyof typeof enBlogAi
  | keyof typeof enNotif;

