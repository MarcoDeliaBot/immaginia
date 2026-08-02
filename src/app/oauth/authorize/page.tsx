import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";

import { auth } from "@/auth";
import { db } from "@/db/drizzle";
import { ensureOauthTables } from "@/db/ensure-product-tables";
import { oauthClients } from "@/db/schema";
import { risorsaMcp } from "@/lib/oauth/indirizzi";
import {
  METODO_PKCE,
  leggiAmbiti,
  leggiRedirect,
  redirectAmmessa,
  stessoDestinatario,
} from "@/lib/oauth/protocollo";

import { SchermataConsenso } from "./schermata-consenso";
import { RifiutoConsenso } from "./rifiuto-consenso";

// ═════════════════════════════════════════════════════════════════════════════
// LA PAGINA DI CONSENSO (2/8)
// ═════════════════════════════════════════════════════════════════════════════
//
// È l'unico punto di tutto il flusso in cui c'è una persona. Tutto il resto —
// registrazione, codice, token, rinnovo — sono macchine che parlano con
// macchine; qui qualcuno legge una frase e decide. Per questo la pagina fa una
// cosa sola e la fa in chiaro: dice CHI chiede, CHE COSA potrà fare, e mette
// due pulsanti diversi.
//
// ⚠️ NON C'È NESSUNA CONCESSIONE AUTOMATICA, nemmeno per un client già visto.
// «Questo l'avevi già autorizzato, passo avanti» è comodo e toglie l'unica
// barriera che protegge da un client registrato di nascosto: basterebbe un
// link, e il giro si chiuderebbe da solo senza che nessuno veda niente.

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Autorizzazione | Immaginia",
  // ⚠️ Una pagina di consenso indicizzata è una pagina di consenso che qualcuno
  // raggiunge da Google con i parametri di qualcun altro.
  robots: { index: false, follow: false },
};

const primo = (v: string | string[] | undefined): string =>
  (Array.isArray(v) ? v[0] : v) ?? "";

export default async function PaginaAutorizzazione({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const p = await searchParams;
  const clientId = primo(p.client_id);
  const redirectUri = primo(p.redirect_uri);
  const responseType = primo(p.response_type);
  const sfida = primo(p.code_challenge);
  const metodo = primo(p.code_challenge_method);
  const state = primo(p.state);
  const scope = primo(p.scope);
  const resource = primo(p.resource);

  await ensureOauthTables();
  const [client] = clientId
    ? await db.select().from(oauthClients).where(eq(oauthClients.id, clientId)).limit(1)
    : [];

  // ── I DUE ERRORI CHE NON SI RISPEDISCONO ──────────────────────────────────
  // RFC 6749 §4.1.2.1: se il `client_id` è sconosciuto o la `redirect_uri` non
  // è fra quelle registrate, l'errore si MOSTRA e non si spedisce. Rimandare
  // l'utente a un indirizzo non verificato è esattamente l'attacco da cui la
  // registrazione della redirect dovrebbe proteggere.
  if (!client) return <RifiutoConsenso motivo="client" />;
  const registrate = leggiRedirect(client.redirectUris);
  if (!redirectAmmessa(redirectUri, registrate)) {
    return <RifiutoConsenso motivo="redirect" />;
  }

  // Da qui la redirect è verificata: gli errori del protocollo tornano al
  // client, con lo `state` che gli permette di riconoscere la richiesta.
  const rimanda = (errore: string, descrizione?: string) => {
    const u = new URL(redirectUri);
    u.searchParams.set("error", errore);
    if (descrizione) u.searchParams.set("error_description", descrizione);
    if (state) u.searchParams.set("state", state);
    redirect(u.toString());
  };

  if (responseType !== "code") rimanda("unsupported_response_type");
  if (!sfida || metodo !== METODO_PKCE) {
    rimanda("invalid_request", `servono code_challenge e code_challenge_method=${METODO_PKCE}`);
  }
  const ambiti = leggiAmbiti(scope);
  if (!ambiti.ok) rimanda("invalid_scope");
  if (resource && !stessoDestinatario(resource, risorsaMcp())) {
    rimanda("invalid_request", "resource non corrisponde a questo server");
  }

  // ── LA SESSIONE ───────────────────────────────────────────────────────────
  // Chi non ha fatto l'accesso lo fa e TORNA QUI, con i parametri intatti:
  // perderli vorrebbe dire che dopo il login il giro ricomincia da capo e il
  // client non capisce perché.
  const sessione = await auth();
  if (!sessione?.user?.id) {
    const qui = new URL("https://placeholder.invalid/oauth/authorize");
    for (const [k, v] of Object.entries({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: responseType,
      code_challenge: sfida,
      code_challenge_method: metodo,
      ...(state ? { state } : {}),
      ...(scope ? { scope } : {}),
      ...(resource ? { resource } : {}),
    })) {
      qui.searchParams.set(k, v);
    }
    const ritorno = `${qui.pathname}${qui.search}`;
    redirect(`/sign-in?callbackUrl=${encodeURIComponent(ritorno)}`);
  }

  return (
    <SchermataConsenso
      nomeClient={client.name}
      email={sessione.user.email ?? ""}
      ambiti={ambiti.ok ? ambiti.ambiti : []}
      campi={{
        client_id: clientId,
        redirect_uri: redirectUri,
        code_challenge: sfida,
        code_challenge_method: metodo,
        state,
        scope: (ambiti.ok ? ambiti.ambiti : []).join(" "),
        resource: risorsaMcp(),
      }}
    />
  );
}
