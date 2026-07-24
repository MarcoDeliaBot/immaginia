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
