import { redirect } from "next/navigation";

import { SignInCard } from "@/features/auth/components/sign-in-card";

import { auth } from "@/auth";

// ─────────────────────────────────────────────────────────────────────────────
// ⚠️ UN ERRORE NATO DA «COLLEGA» NON DEVE FINIRE SULLA HOMEPAGE (5/8, Marco).
//
// ── IL DIFETTO, MISURATO ──
// `auth.config.ts` manda ogni errore di autenticazione su `/sign-in`, e questa
// pagina rimbalzava a `/` chiunque avesse una sessione. Le due regole insieme
// facevano sparire il messaggio proprio a chi era **già dentro** — cioè
// esattamente il caso dei pulsanti «Collega Google/GitHub» in `/account`.
//
// Misurato il 5/8 con una sessione vera, prima della correzione:
//   · senza sessione → HTTP 200, riquadro d'errore visibile (login normale);
//   · CON sessione   → HTTP 307 → `/`, per tutti e tre i codici provati
//     (`OAuthAccountNotLinked`, `OAuthCallbackError`, `AccessDenied`).
// Chi premeva «Collega» e incontrava un intoppo atterrava sulla homepage senza
// una parola: nessun errore, nessuna spiegazione, nessuna idea di cosa fare.
//
// ── PERCHÉ QUESTA CORREZIONE E NON UN'ALTRA ──
// La via ovvia era cambiare `pages.error` in `auth.config.ts`, ma quella riga
// vale per TUTTA l'autenticazione: sposterebbe anche gli errori del login
// normale, che oggi funzionano. Qui si tocca una condizione sola, e soltanto
// nel caso che era rotto — sessione attiva **e** un codice d'errore. Chi non ha
// sessione non passa di qui; chi ha sessione e nessun errore continua ad andare
// a `/` come prima.
//
// Il messaggio lo compone `/account` con la stessa mappa della pagina di
// accesso (`features/auth/error-key.ts`): un errore ha un solo testo, ovunque
// lo si incontri.
// ─────────────────────────────────────────────────────────────────────────────
const SignInPage = async ({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) => {
  const session = await auth();
  const params = (await searchParams) ?? {};
  const errore = typeof params.error === "string" ? params.error : undefined;

  if (session) {
    // Con una sessione, un errore può venire solo da un giro OAuth avviato da
    // dentro: si torna dove è cominciato, col codice, invece di perderlo.
    redirect(errore ? `/account?erroreCollegamento=${encodeURIComponent(errore)}` : "/");
  }

  return <SignInCard />;
};

export default SignInPage;
