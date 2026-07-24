"use client";

import { useEffect } from "react";

import {
  flushProductEvents,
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

    const onError = () =>
      trackProductEvent({
        name: "client_error",
        entityType: "app",
        source: window.location.pathname.slice(0, 60),
        properties: { kind: "error" },
      });
    const onUnhandled = () =>
      trackProductEvent({
        name: "client_error",
        entityType: "app",
        source: window.location.pathname.slice(0, 60),
        properties: { kind: "unhandledrejection" },
      });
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
