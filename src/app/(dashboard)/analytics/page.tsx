import { protectServer } from "@/features/auth/utils";

import { AnalyticsClient } from "./analytics-client";


import type { Metadata } from "next";

export const metadata: Metadata = { title: "Analytics · Immaginia" };


// I numeri sono di chi li ha guadagnati: `protectServer()` prima di tutto, e
// l'API non accetta mai un `userId` come parametro — viene dalla sessione.
export default async function AnalyticsPage() {
  await protectServer();
  return <AnalyticsClient />;
}
