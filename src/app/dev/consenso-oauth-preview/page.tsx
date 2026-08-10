import { notFound } from "next/navigation";

import { SchermataConsenso } from "@/app/oauth/authorize/schermata-consenso";

// ─────────────────────────────────────────────────────────────────────────────
// LA SCHERMATA «VUOI DARE L'ACCESSO?», GUARDABILE ADESSO (10/8)
//
// ── PERCHÉ SERVE ──
// Le chiavi `oauth.*` sono nate il 10/8 dentro `en-auth.ts`, e con loro un
// **gruppo di traduzioni nuovo**. `smoke-i18n-estratti` pretende che ogni
// gruppo abbia una pagina dove le sue stringhe si vedono davvero, e per questo
// gruppo non ce n'era nessuna: la prova è diventata rossa, giustamente. Non era
// un capriccio del controllo — voleva dire che se su quella schermata uscisse
// una **chiave grezza** («oauth.title» invece di «Vuoi dare l'accesso?») non
// se ne accorgerebbe nessuno prima dell'utente.
//
// La pagina vera, `/oauth/authorize`, non si può aprire in prova: pretende una
// sessione, un client registrato e una richiesta firmata, e senza rimanda
// all'accesso. Quindi il gruppo resterebbe senza occhi per sempre.
//
// ⚠️ Rende solo in sviluppo o con `NEXT_PUBLIC_E2E`; in produzione risponde 404,
// quindi non esiste un indirizzo pubblico che mostri una finta autorizzazione.
// I valori sono palesemente di prova: nessun client vero, nessun indirizzo di
// ritorno vero.
// ─────────────────────────────────────────────────────────────────────────────
export default function ConsensoOauthPreview() {
  if (process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_E2E !== "true") {
    notFound();
  }
  return (
    <SchermataConsenso
      nomeClient="Applicazione di prova"
      email="prova@example.com"
      ambiti={["projects:read", "assets:write"]}
      campi={{
        client_id: "client-di-prova",
        redirect_uri: "https://example.com/callback",
        code_challenge: "sfida-di-prova",
        code_challenge_method: "S256",
        state: "stato-di-prova",
        scope: "projects:read assets:write",
        resource: "https://www.immaginia.com/api/mcp",
      }}
    />
  );
}
