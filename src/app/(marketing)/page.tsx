import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { resolveLandingLocale } from "@/lib/landing-locales";

export default async function RootPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await auth();
  if (session?.user) {
    // ⚠️ LA STRINGA DI RICHIESTA SI PORTA DIETRO, e non e' un vezzo (10/8).
    // Un `redirect` la butta via, e il ritorno da Stripe arrivava proprio
    // qui con `?success=1`: la conferma a schermo non si e' mai vista da
    // nessuno. Adesso la cassa punta direttamente a `/dashboard`, e questa
    // riga e' la rete sotto — per il prossimo indirizzo che arrivera' alla
    // radice con qualcosa da dire.
    const query = (await searchParams) as Record<string, string | string[] | undefined>;
    const coda = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
      if (typeof v === "string") coda.set(k, v);
    }
    redirect(coda.size ? `/dashboard?${coda.toString()}` : "/dashboard");
  }

  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const locale = resolveLandingLocale({
    preference: cookieStore.get("immaginia.lang")?.value,
    acceptLanguage: headerStore.get("accept-language"),
  });
  redirect(`/${locale}`);
}
