import { notFound } from "next/navigation";

import { createInviteToken } from "@/lib/team-invite";
import { isProjectRole } from "@/lib/project-workflow";

// ─────────────────────────────────────────────────────────────────────────────
// Arnese di prova: produce un token di invito **firmato dal server**.
//
// Serve al test e2e. L'alternativa era rifare la firma HMAC dentro il test, e
// sarebbe stato un test che verifica la propria copia dell'algoritmo invece del
// codice vero: passerebbe anche il giorno in cui il server cambia la firma.
//
// Come le altre rotte `/dev/*`, in produzione risponde 404 — e `/dev/` è anche
// escluso in `robots.ts`.
// ─────────────────────────────────────────────────────────────────────────────

export const dynamic = "force-dynamic";

export default async function InvitoTokenDev({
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

  const params = await searchParams;
  const one = (key: string) => {
    const value = params[key];
    return Array.isArray(value) ? value[0] : value;
  };

  const role = one("role") ?? "editor";
  const token = createInviteToken(
    {
      projectId: one("projectId") ?? "p-1",
      email: one("email") ?? "bea@example.com",
      role: isProjectRole(role) ? role : "editor",
    },
    // `scaduto=1` produce un token già oltre la scadenza, che è l'unico modo
    // onesto di provare quel ramo senza aspettare una settimana.
    one("scaduto") === "1" ? -1 : 168,
  );

  return (
    <pre data-testid="token" style={{ padding: 16, wordBreak: "break-all" }}>
      {token}
    </pre>
  );
}
