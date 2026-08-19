"use client";

import type { ProductEventInput, ProductEventProperty } from "@/lib/product-events-shared";

const ANONYMOUS_KEY = "immaginia.analytics.anonymous.v1";
const SESSION_KEY = "immaginia.analytics.session.v1";
const MAX_QUEUE = 30;
const FLUSH_DELAY_MS = 750;

type QueuedProductEvent = ProductEventInput & {
  anonymousId: string;
  sessionId: string;
  occurredAt: string;
};

let queue: QueuedProductEvent[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
const impressionKeys = new Set<string>();

const randomId = (): string =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

const storageId = (
  storage: Storage,
  key: string,
): string => {
  try {
    const existing = storage.getItem(key);
    if (existing) return existing;
    const created = randomId();
    storage.setItem(key, created);
    return created;
  } catch {
    return randomId();
  }
};

const sanitizeProperties = (
  input: ProductEventInput["properties"],
): Record<string, ProductEventProperty> | undefined => {
  if (!input) return undefined;
  const entries = Object.entries(input)
    .slice(0, 12)
    .map(([key, value]) => [
      key.slice(0, 40),
      typeof value === "string" ? value.slice(0, 120) : value,
    ] as const);
  return Object.fromEntries(entries);
};

const send = (events: QueuedProductEvent[]): void => {
  if (!events.length || typeof window === "undefined") return;
  const body = JSON.stringify({ events });
  if (navigator.sendBeacon) {
    const accepted = navigator.sendBeacon(
      "/api/analytics/events",
      new Blob([body], { type: "application/json" }),
    );
    if (accepted) return;
  }
  void fetch("/api/analytics/events", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
    keepalive: true,
    credentials: "same-origin",
  }).catch(() => undefined);
};

export const flushProductEvents = (): void => {
  if (timer) clearTimeout(timer);
  timer = null;
  const batch = queue;
  queue = [];
  send(batch);
};

export const trackProductEvent = (event: ProductEventInput): void => {
  if (typeof window === "undefined") return;
  queue.push({
    ...event,
    source: event.source?.slice(0, 60),
    entityId: event.entityId?.slice(0, 100),
    position:
      typeof event.position === "number"
        ? Math.max(1, Math.min(500, Math.round(event.position)))
        : undefined,
    properties: sanitizeProperties(event.properties),
    anonymousId: storageId(localStorage, ANONYMOUS_KEY),
    sessionId: storageId(sessionStorage, SESSION_KEY),
    occurredAt: new Date().toISOString(),
  });
  if (queue.length >= MAX_QUEUE) {
    flushProductEvents();
    return;
  }
  if (!timer) timer = setTimeout(flushProductEvents, FLUSH_DELAY_MS);
};

export const trackDesignImpression = (event: ProductEventInput): void => {
  const key = [
    event.entityId,
    event.source,
    event.rankingVersion,
    event.position,
  ].join(":");
  if (impressionKeys.has(key)) return;
  impressionKeys.add(key);
  trackProductEvent({ ...event, name: "gallery_impression" });
};

// ── IL CANCELLINO DEI client_error (voce 181, 18/8 — difetto di produzione) ──
//
// Con un endpoint 503 o una rete lenta il browser genera un flusso perpetuo
// di errori, e ognuno diventava un evento: nessun tetto, nessun antirimbalzo,
// e gli errori della spedizione stessa rientravano dalla finestra. Il 18/8
// l'ho registrato come difetto di produzione; qui si chiude con tre cerchi,
// tutti decisi in UN posto solo:
//   · TETTO — al massimo MAX_CLIENT_ERROR_SESSIONE eventi per pagina caricata;
//   · ANTIRIMBALZO — lo stesso errore identico non si rispedisce per
//     ANTIRIMBALZO_MS;
//   · AUTO-ESCLUSIONE — quello che riguarda la spedizione stessa (il nostro
//     endpoint di analytics) non rientra: sarebbe il goccio che racconta la
//     pioggia che lui stesso causa.
//
// La decisione e' una funzione PURA su uno stato esplicito, cosi' si prova
// senza browser e senza orologio vero.
export const MAX_CLIENT_ERROR_SESSIONE = 10;
export const ANTIRIMBALZO_MS = 30_000;
const FINESTRA_ANALYTICS = "/api/analytics/events";

export interface StatoClientError {
  spediti: number;
  ultimi: Map<string, number>;
}

export const creaStatoClientError = (): StatoClientError => ({
  spediti: 0,
  ultimi: new Map(),
});

export interface DecisioneClientError {
  spedisci: boolean;
  motivo?: "tetto" | "antirimbalzo" | "auto-esclusione";
}

export const decideClientError = (
  stato: StatoClientError,
  errore: { kind: string; messaggio?: string; origine?: string },
  ora: number = Date.now(),
): DecisioneClientError => {
  const testo = `${errore.messaggio ?? ""} ${errore.origine ?? ""}`;
  if (testo.includes(FINESTRA_ANALYTICS)) {
    return { spedisci: false, motivo: "auto-esclusione" };
  }
  if (stato.spediti >= MAX_CLIENT_ERROR_SESSIONE) {
    return { spedisci: false, motivo: "tetto" };
  }
  const chiave = `${errore.kind}:${(errore.messaggio ?? "").slice(0, 120)}`;
  const precedente = stato.ultimi.get(chiave);
  if (precedente !== undefined && ora - precedente < ANTIRIMBALZO_MS) {
    return { spedisci: false, motivo: "antirimbalzo" };
  }
  // La mappa non ha bisogno di pulizia: puo' crescere soltanto fino al
  // tetto degli eventi spediti, che la precede — dieci chiavi al massimo.
  stato.ultimi.set(chiave, ora);
  stato.spediti += 1;
  return { spedisci: true };
};

const statoClientError = creaStatoClientError();

/** L'unica porta da cui esce un client_error: passa dal cancellino. */
export const trackClientError = (errore: {
  kind: string;
  messaggio?: string;
  origine?: string;
}): void => {
  if (typeof window === "undefined") return;
  const decisione = decideClientError(statoClientError, errore);
  if (!decisione.spedisci) return;
  trackProductEvent({
    name: "client_error",
    entityType: "app",
    source: window.location.pathname.slice(0, 60),
    // kind+origine bastano a diagnosticare senza portarsi dietro testo della
    // pagina: dove e' nato (JS, promessa, risorsa) e da quale indirizzo.
    properties: {
      kind: errore.kind,
      ...(errore.origine ? { origine: errore.origine.slice(0, 120) } : {}),
    },
  });
};
