import { notFound } from "next/navigation";

import { costruisciConfermaOrdine } from "@/features/legal/conferma-ordine";

// ─────────────────────────────────────────────────────────────────────────────
// LA CONFERMA D'ORDINE, GUARDABILE ADESSO (9/8)
//
// ── PERCHÉ SERVE ──
// Perché una mail non la vede nessuno finché non parte, e questa parte solo
// quando qualcuno paga davvero — cioè oggi mai, con i piani spenti. Le prove
// unitarie verificano che ogni voce obbligatoria ci sia; questa pagina verifica
// la cosa che quelle non possono vedere, cioè che il documento sia LEGGIBILE:
// che le sezioni si distinguano, che il modulo di recesso non diventi un muro
// di testo, che su un telefono non esca dallo schermo.
//
// ⚠️ È la regola del progetto — «una funzione senza prova in browser non è
// consegnata» — applicata a una superficie che non è una pagina. Con la spunta
// dell'attivazione immediata e senza si vedono due testi diversi, e la
// differenza fra i due vale soldi veri: con la spunta si può trattenere la quota
// proporzionale, senza si rimborsa tutto.
//
// Rende solo in sviluppo o con `NEXT_PUBLIC_E2E`; in produzione risponde 404.
// ─────────────────────────────────────────────────────────────────────────────
export default async function ConfermaOrdinePreview({
  searchParams,
}: {
  searchParams: Promise<{ subito?: string }>;
}) {
  if (process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_E2E !== "true") {
    notFound();
  }
  const { subito } = await searchParams;
  const conferma = costruisciConfermaOrdine({
    nome: "Giulia",
    piano: "pro",
    periodicita: "mensile",
    fase: "primoAnno",
    ricorrenteCentesimi: 790,
    pagatoOggiCentesimi: 790,
    rinnovoCentesimi: 890,
    // ⚠️ Data fissa, non `new Date()`: una pagina che cambia a ogni caricamento
    // non si può confrontare, e la prima cosa che una prova legge qui è proprio
    // la data dell'ordine — quella da cui decorrono i quattordici giorni.
    dataOrdine: new Date("2026-08-09T12:30:00Z"),
    prossimoRinnovo: new Date("2026-09-09T12:30:00Z"),
    attivazioneImmediata: subito !== "no",
    terminiVersione: "2026-08-08",
    urlBase: "https://www.immaginia.com",
  });

  return (
    <main data-testid="conferma-ordine-preview" data-allegato={conferma.allegato.nomeFile}>
      <p data-testid="conferma-oggetto">{conferma.oggetto}</p>
      <div dangerouslySetInnerHTML={{ __html: conferma.html }} />
    </main>
  );
}
