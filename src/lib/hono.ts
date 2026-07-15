import { hc } from "hono/client";

import { AppType } from "@/app/api/[[...route]]/route";

// Nel browser usa sempre l'origine corrente (funziona su qualunque dominio:
// vercel.app, immaginia.com, localhost). Lato server ripiega sulla env.
const baseUrl =
  typeof window !== "undefined"
    ? window.location.origin
    : process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const client = hc<AppType>(baseUrl);
