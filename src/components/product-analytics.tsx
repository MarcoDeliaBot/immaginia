"use client";

import { useEffect } from "react";

import {
  flushProductEvents,
  trackClientError,
  trackProductEvent,
} from "@/lib/product-analytics";

export const ProductAnalytics = () => {
  useEffect(() => {
    trackProductEvent({
      name: "app_open",
      entityType: "app",
      source: window.location.pathname.slice(0, 60),
    });

    const reportPerformance = () => {
      const navigation = performance.getEntriesByType(
        "navigation",
      )[0] as PerformanceNavigationTiming | undefined;
      if (!navigation) return;
      trackProductEvent({
        name: "web_performance",
        entityType: "app",
        source: window.location.pathname.slice(0, 60),
        properties: {
          domInteractiveMs: Math.round(navigation.domInteractive),
          loadMs: Math.round(navigation.loadEventEnd || performance.now()),
          transferKb: Math.round((navigation.transferSize || 0) / 1024),
        },
      });
    };

    // Voce 181: i client_error passano dal cancellino — tetto, antirimbalzo
    // e auto-esclusione stanno in decideClientError, in un posto solo. Si
    // cattura anche IL MESSAGGIO e l'eventuale risorsa che non si e' caricata:
    // servono all'antirimbalzo per distinguere due errori veri da uno ripetuto.
    const onError = (event: Event) => {
      const bersaglio = event.target as HTMLElement | null;
      const origine =
        bersaglio && bersaglio !== event.currentTarget
          ? String(
              (bersaglio as unknown as HTMLImageElement).src ??
                (bersaglio as unknown as HTMLAnchorElement).href ??
                "",
            )
          : "";
      trackClientError({
        kind: "error",
        messaggio: (event as ErrorEvent).message,
        origine,
      });
    };
    const onUnhandled = (event: PromiseRejectionEvent) => {
      const motivo: unknown = event.reason;
      trackClientError({
        kind: "unhandledrejection",
        messaggio:
          motivo instanceof Error
            ? motivo.message
            : typeof motivo === "string"
              ? motivo
              : "",
      });
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flushProductEvents();
    };

    if (document.readyState === "complete") {
      reportPerformance();
    } else {
      window.addEventListener("load", reportPerformance, { once: true });
    }
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onUnhandled);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("load", reportPerformance);
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onUnhandled);
      document.removeEventListener("visibilitychange", onVisibility);
      flushProductEvents();
    };
  }, []);

  return null;
};
