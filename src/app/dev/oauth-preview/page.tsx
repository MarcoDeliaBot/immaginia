import { notFound } from "next/navigation";

import { SchermataConsenso } from "@/app/oauth/authorize/schermata-consenso";

export default function OAuthPreview() {
  if (
    process.env.NODE_ENV !== "development" &&
    process.env.NEXT_PUBLIC_E2E !== "true"
  ) {
    notFound();
  }

  return (
    <SchermataConsenso
      nomeClient="Applicazione di prova"
      email="utente@example.com"
      ambiti={["projects:read", "projects:write"]}
      campi={{
        client_id: "anteprima",
        redirect_uri: "https://example.com/callback",
        code_challenge: "anteprima",
        code_challenge_method: "S256",
        state: "anteprima",
        scope: "projects:read projects:write",
        resource: "https://www.immaginia.com/mcp",
      }}
    />
  );
}
