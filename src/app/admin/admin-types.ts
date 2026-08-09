// ─────────────────────────────────────────────────────────────────────────────
// TIPI E FORMATTATORI DEL PANNELLO ADMIN — estratti da `src/app/admin/page.tsx`
// nel terzo refactoring (24/7). Qui vivono soltanto dati e funzioni pure: la
// forma delle risposte di `/api/admin/*`, le etichette leggibili e i
// formattatori. Nessun JSX, nessuno stato: la pagina resta l'unico posto in cui
// si orchestra il pannello.
// ─────────────────────────────────────────────────────────────────────────────
import type { AdminPreviewTarget } from "./admin-project-preview";

/** Dove resta la chiave admin fra una visita e l'altra. */
export const KEY_STORAGE = "immaginia.adminKey";

/** Intestazioni comuni a ogni chiamata admin (chiave + JSON opzionale). */
export const adminHeaders = (key: string, json = false): HeadersInit => ({
  ...(json ? { "Content-Type": "application/json" } : {}),
  ...(key ? { "X-Admin-Key": key } : {}),
});

export interface Stats {
  users: number | null;
  projects: number | null;
  feedback: number | null;
  activity: number | null;
  product: number | null;
}

export interface FeedbackRow {
  id: string;
  userId: string | null;
  email: string | null;
  message: string;
  page: string | null;
  createdAt: string;
  // letti/da leggere (22/7) — assente nelle risposte pre-migrazione
  readAt?: string | null;
  /** «Accettata» vale dei soldi: e' la scala dei beta tester (v31). */
  accettato?: boolean;
  /**
   * A che punto e' la decisione (v51, 9/8).
   *
   * ⚠️ Non e' un doppione di `accettato`: quello e' un booleano, e `false`
   * voleva dire tanto «valutata e non accolta» quanto «nessuno l'ha ancora
   * guardata». Con due stati schiacciati in uno era impossibile dire a una
   * persona **quale delle tre condizioni** mancava — che e' una promessa dei
   * Termini, sez. 23.
   */
  esito?: string | null;
  condizioneMancante?: string | null;
}

export interface ActivityRow {
  id: string;
  userId: string;
  action: string;
  targetId: string | null;
  meta: string | null;
  createdAt: string;
}

/** MODERAZIONE (20/7): un commento segnalato in coda. */
export interface ReportRow {
  id: string; // = id del commento
  text: string;
  designId: string;
  createdAt: string;
  userId: string;
  authorName: string | null;
  authorHandle: string | null;
  designTitle: string | null;
  reportCount: number;
  lastReportAt: string;
}

/** GESTIONE TEMPLATE (Marco 22/7): una riga template. */
export interface TemplateRow {
  id: string;
  name: string;
  thumbnailUrl: string | null;
  width: number;
  height: number;
  isPro: boolean | null;
  userId: string;
  ownerEmail: string | null;
  ownerName: string | null;
  updatedAt: string;
}

/** …e un utente compatto, per il menu "assegna a". */
export interface UserLite {
  id: string;
  email: string;
  name: string | null;
}

/** ANALITICA (19/7): tipi delle risposte /api/admin/analytics. */
export type Section = "users" | "projects" | "feedback" | "activity" | "product";

export interface DayPoint {
  day: string;
  n: number;
}

export interface AdminProject extends AdminPreviewTarget {
  id: string;
  userId: string;
  name: string;
  width: number;
  height: number;
  createdAt: string;
  updatedAt: string;
  ownerName?: string | null;
  ownerEmail?: string;
}

export interface UsersDetail {
  list: {
    id: string;
    name: string | null;
    email: string;
    createdAt: string | null;
    role: string;
    usage?: string | null;
    projects: number;
    /**
     * Ultimo accesso (v25, 29/7). Facoltativo, e per due motivi diversi:
     * **manca** nelle risposte pre-migrazione, ed e' **null** per chi non e'
     * mai tornato dopo l'iscrizione. La tabella li mostra allo stesso modo —
     * «—» — perche' in entrambi i casi la risposta onesta e' «non lo sappiamo».
     */
    lastSeenAt?: string | null;
    projectList: AdminProject[];
  }[];
  perDay: DayPoint[];
}

export interface ProjectsDetail {
  perDay: DayPoint[];
  formats: { width: number; height: number; n: number }[];
  topUsers: { who: string; n: number }[];
  latest: { name: string; width: number; height: number; createdAt: string; who: string }[];
  catalog: AdminProject[];
}

export interface FeedbackDetail {
  perDay: DayPoint[];
  perPage: { page: string; n: number }[];
}

export interface ActivityDetail {
  perAction: { action: string; n: number }[];
  perDay: DayPoint[];
  topUsers: { who: string; n: number }[];
}

export interface ProductDetail {
  metrics: {
    active1d?: number;
    active7d?: number;
    active30d?: number;
    sessions7d?: number;
    errors7d?: number;
    creators30d?: number;
    activated30d?: number;
    d1?: number | string;
    d7?: number | string;
    d30?: number | string;
  };
  daily: DayPoint[];
  events: { name: string; n: number }[];
  ranking: {
    version: string;
    impressions: number;
    opens: number;
    likes: number;
    comments: number;
    remixes: number;
  }[];
  /**
   * Storico settimanale per braccio (1/8, voce 1). Il totale su trenta giorni
   * dice CHI ha vinto, non QUANDO: un braccio che peggiora da tre settimane e
   * uno che e' sempre stato cosi' danno lo stesso numero.
   */
  storico?: {
    settimana: string;
    version: string;
    impressions: number;
    opens: number;
  }[];
  replay: {
    generatedAt: string;
    sampleSize: number;
    overlapTop10: number;
    /** Sovrapposizione top 10 fra MUSA V1 e MUSA V2 (24/7). */
    overlapV2Top10?: number;
    /** % di design che hanno già i segnali visuali calcolati. */
    canvasSignalsCoverage?: number;
    suspiciousSignals: {
      selfLikes: number;
      freshAccountLikes: number;
    };
    beautyTop: { id: string; title: string; author: string; score: number }[];
    musaTop: { id: string; title: string; author: string; score: number }[];
    musaV2Top?: { id: string; title: string; author: string; score: number }[];
  };
}

/** Data e ora in formato italiano; se la stringa non è una data, la ritorna. */
export const fmtDate = (iso: string) => {
  try {
    return new Date(iso).toLocaleString("it-IT", {
      day: "2-digit",
      month: "2-digit",
      year: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
};

/** "per cosa usi Immaginia" → etichetta leggibile (pannello privato, IT). */
export const USAGE_LABELS: Record<string, string> = {
  "small-business": "Piccola azienda",
  student: "Studente/ssa",
  teacher: "Insegnante",
  "big-company": "Grande azienda",
  nonprofit: "No-profit",
  personal: "Uso privato",
};

/** Nome umano dei formati più comuni (dal dialog "Nuovo design"). */
export const FORMAT_NAMES: Record<string, string> = {
  "1080x1080": "Post quadrato",
  "1080x1920": "Story / Reel",
  "1920x1080": "Presentazione 16:9",
  "1280x720": "Video HD",
  "1200x630": "Link / Post FB",
  "851x315": "Copertina FB",
  "1500x500": "Copertina X",
  "1128x191": "Copertina LinkedIn",
  "794x1123": "A4 verticale",
  "1123x794": "A4 orizzontale",
  "900x1200": "Poster 3:4",
  "1600x900": "Schermo 16:9",
  "1080x1350": "Post verticale",
};

export const formatName = (w: number, h: number) =>
  FORMAT_NAMES[`${w}x${h}`] ?? `${w} × ${h}`;
