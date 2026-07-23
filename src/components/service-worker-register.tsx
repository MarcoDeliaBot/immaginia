"use client";

import { useEffect } from "react";

// Registra il service worker (PWA offline minimo, #49). Solo in PRODUZIONE:
// in sviluppo un SW che cachea gli asset complica l'hot-reload. Registriamo
// dopo il "load" per non rubare banda al primo render. Fallimenti ignorati:
// la PWA è un miglioramento progressivo, mai un requisito.
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;

    const register = () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    };
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);

  return null;
}
