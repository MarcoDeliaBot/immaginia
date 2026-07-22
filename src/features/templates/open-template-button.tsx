"use client";

// Pulsante "Modifica gratis" delle pagine /modelli (LEVA 1, 22/7).
// Loggato: crea un progetto dal template (POST /api/projects/from-template)
// e apre l'editor. Ospite: manda alla registrazione (creare richiede un
// account — Immaginia resta gratis). Nessun json del template sul client.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

export const OpenTemplateButton = ({
  templateId,
  className,
  children,
}: {
  templateId: string;
  className?: string;
  children: React.ReactNode;
}) => {
  const { status } = useSession();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const onClick = async () => {
    if (status !== "authenticated") {
      router.push("/sign-up");
      return;
    }
    setLoading(true);
    try {
      const r = await fetch("/api/projects/from-template", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ templateId }),
      });
      const j = await r.json().catch(() => ({}));
      if (j?.data?.id) {
        router.push(`/editor/${j.data.id}`);
        return; // resta in loading durante la navigazione
      }
      setLoading(false);
    } catch {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void onClick()}
      disabled={loading}
      data-testid="open-template"
      className={className}
    >
      {loading ? "Apro l'editor…" : children}
    </button>
  );
};
