import { notFound } from "next/navigation";

import { createQuestCertificate } from "@/lib/quest-certificate";

// ─────────────────────────────────────────────────────────────────────────────
// Arnese di prova: produce un attestato **firmato dal server** (23/8).
//
// Nasce da un rosso vero. Le due prove nuove del 23/8 portavano dentro un
// token con la firma SCRITTA A MANO, generata una volta sola sul cantiere di
// chi le aveva scritte. Verdi li', rosse ovunque altro — in staging il token
// non valeva piu' niente, perche' `AUTH_SECRET` la' e' un'altra e la firma non
// combaciava: `waitForSelector` su `[data-valid="true"]` scaduto dopo 30
// secondi. Un segreto diverso e' la condizione NORMALE di ogni altra macchina.
//
// E' la stessa ragione gia' scritta in `/dev/invito-token`: rifare la firma
// dentro la prova significa verificare la propria copia dell'algoritmo invece
// del codice vero. Qui firma il server, con la sua chiave, con la funzione che
// usa anche la pagina pubblica: se un giorno la firma cambia, la prova cambia
// con lei invece di restare verde su un algoritmo morto.
//
// Come le altre rotte `/dev/*`, in produzione risponde 404 — e `/dev/` è anche
// escluso in `robots.ts`.
// ─────────────────────────────────────────────────────────────────────────────

export const dynamic = "force-dynamic";

export default async function AttestatoTokenDev({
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

  // ⚠️ IL SOGGETTO NON HA UN PREDEFINITO, ed e' voluto due volte.
  // Primo: un arnese che inventa il soggetto puo' far provare a una suite una
  // cosa diversa da quella che credeva di chiedere, e nessuno se ne accorge —
  // e' la stessa famiglia del verde per il motivo sbagliato. Chi chiede un
  // attestato dice di quale attestato parla.
  // Secondo, concreto: un predefinito scritto qui sarebbe una chiave del
  // dizionario dentro un file che non registra il pezzo `en-quest`, e il
  // cancello dei budget lo boccia — giustamente, perche' non sa distinguere
  // una superficie che MOSTRA quella chiave da una che la firma soltanto.
  const subject = one("subject");
  if (!subject) {
    return (
      <pre data-testid="token-errore" style={{ padding: 16 }}>
        manca il parametro `subject` (il soggetto dell&apos;attestato)
      </pre>
    );
  }

  const kind = one("kind") === "path" ? "path" : "level";
  const xp = Number(one("xp"));
  // ⚠️ La data e' un PARAMETRO, non `Date.now()`: due corse della stessa prova
  // devono produrre lo stesso token, altrimenti un rosso non si riproduce.
  const issuedAt = Number(one("issuedAt"));

  const token = createQuestCertificate({
    kind,
    subject,
    handle: one("handle") ?? "ada",
    xp: Number.isFinite(xp) ? xp : 593,
    issuedAt: Number.isFinite(issuedAt) && issuedAt > 0 ? issuedAt : 1_755_900_000_000,
  });

  return (
    <pre data-testid="token" style={{ padding: 16, wordBreak: "break-all" }}>
      {token}
    </pre>
  );
}
