// ─────────────────────────────────────────────────────────────────────────────
// SOLO SVILUPPO / E2E: la homepage vera, resa con un modello di sezioni preso
// dall'indirizzo. In produzione risponde 404.
//
// **A che serve, e perché non basta la prova unitaria.** Le prove in `tests/`
// dimostrano che `applicaSezioniHome` produce l'HTML giusto. Non dimostrano
// che quell'HTML, messo in una pagina vera, si veda: che il titolo riscritto
// esca davvero grande in cima, che una sezione nascosta sparisca dallo schermo
// e non solo dalla stringa, che su un telefono non si spacchi niente. È la
// regola già pagata tre volte in questo progetto — «una funzione senza prova in
// browser non è consegnata».
//
// ⚠️ **Il modello arriva dalla stringa di richiesta, ed è sicuro perché questa
// pagina in produzione NON ESISTE** (`notFound()` sotto) e perché passa
// comunque da `ripulisciSezioniHome`, la stessa porta del salvataggio vero. Se
// un giorno qualcuno togliesse quel `notFound`, la ripulitura resterebbe: due
// serrature sulla stessa porta.
// ─────────────────────────────────────────────────────────────────────────────

import { notFound } from "next/navigation";

import { LocalizedLandingPage } from "@/app/(marketing)/localized-landing";
import { ripulisciSezioniHome } from "@/lib/home-sezioni";
import { isLandingLocale } from "@/lib/landing-locales";

export const dynamic = "force-dynamic";

export default async function HomeSezioniPreview({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (
    process.env.NODE_ENV !== "development" &&
    process.env.NEXT_PUBLIC_E2E !== "true"
  ) {
    notFound();
  }

  const query = await searchParams;
  const lingua = typeof query.lingua === "string" ? query.lingua : "it_it";
  const grezzo = typeof query.modello === "string" ? query.modello : "";

  let modello = null;
  try {
    modello = grezzo ? ripulisciSezioniHome(JSON.parse(grezzo)) : null;
  } catch {
    modello = null;
  }

  return (
    <div data-testid="home-sezioni-preview" data-lingua={lingua}>
      <LocalizedLandingPage
        locale={isLandingLocale(lingua) ? lingua : "it_it"}
        sezioniHomeForzate={modello}
      />
    </div>
  );
}
