import { notFound } from "next/navigation";

import { RecessoClient } from "@/app/recesso/recesso-client";

// ─────────────────────────────────────────────────────────────────────────────
// IL MODULO DI RECESSO, GUARDABILE ADESSO (10/8)
//
// ── PERCHÉ SERVE ──
// `/recesso` è dietro l'accesso, e giustamente: registrare una richiesta vuole
// un contratto. Ma vuol dire che il modulo vero — le due scelte, il pulsante, e
// soprattutto **la conferma** — non lo vedrebbe nessuna prova. E su una
// schermata che fa partire un termine di legge, la cosa da provare non è che si
// apra: è che dica «registrata» **soltanto** quando lo è davvero. Un falso
// «registrata» fa smettere di insistere una persona il cui diritto sta
// scadendo, ed è il difetto più caro che questa superficie possa avere.
//
// ⚠️ Rende solo in sviluppo o con `NEXT_PUBLIC_E2E`; in produzione risponde 404.
// ─────────────────────────────────────────────────────────────────────────────
export default function RecessoPreview() {
  if (process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_E2E !== "true") {
    notFound();
  }
  return <RecessoClient />;
}
