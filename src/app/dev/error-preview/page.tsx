"use client";

import { notFound } from "next/navigation";
import { useEffect, useState } from "react";

export default function ErrorPreviewPage() {
  if (
    process.env.NODE_ENV !== "development" &&
    process.env.NEXT_PUBLIC_E2E !== "true"
  ) {
    notFound();
  }

  const [crash, setCrash] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  if (crash) {
    const chunk = new URLSearchParams(window.location.search).has("chunk");
    const error = new Error(
      chunk
        ? "Loading chunk 4242 failed"
        : "Controlled secret@example.test https://secret.test/private abcdefghijklmnopqrstuvwxyz1234567890",
    );
    if (chunk) error.name = "ChunkLoadError";
    throw error;
  }

  return (
    <main
      data-testid="error-preview-root"
      data-hydrated={hydrated ? "true" : "false"}
      className="grid min-h-screen place-items-center"
    >
      <button
        type="button"
        data-testid="trigger-app-error"
        onClick={() => setCrash(true)}
        className="rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground"
      >
        Trigger controlled error
      </button>
    </main>
  );
}
