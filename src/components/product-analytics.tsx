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
      // ⚠️ Un CARICAMENTO DI RISORSA fallito non e' un errore JavaScript:
      // l'evento ha un bersaglio elemento e nessun messaggio. Ha gia' la sua
      // console, il suo network, e spesso la sua cura per superficie (144-D).
      // Spedirlo come client_error - misurato sul guscio della community il
      // 18/8 - inquina la telemetria con un grilletto che non lascia traccia
      // di eccezione. Si tiene solo cio' che e' nato come JavaScript.
      const bersaglio = event.target as HTMLElement | null;
      const eRisorsa = bersaglio !== null && bersaglio !== event.currentTarget;
      if (eRisorsa) return;
      trackClientError({
        kind: "error",
        messaggio: (event as ErrorEvent).message,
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
