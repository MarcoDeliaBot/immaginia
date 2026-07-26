import type { Metadata } from "next";

// ─────────────────────────────────────────────────────────────────────────────
// DIFETTO TROVATO RILEGGENDO (27/7). Lo Studio Video era l'unica superficie
// grossa del prodotto senza NIENTE: nessun titolo, nessuna descrizione, nessun
// canonical — quindi ereditava quelli della home — e nessuna riga in sitemap.
//
// Non è sfuggito per caso: l'audit SEO del 25/7 **legge la sitemap** e controlla
// le URL che ci trova. `/video` non c'era, quindi il controllo non l'ha mai
// guardata. Un gate vede solo dove lo si punta, e l'elenco a cui lo si punta va
// riletto insieme al gate. Corretto in entrambi i punti nello stesso giro.
//
// Stesso schema di `/demo` e `/gallery`: lo Studio è un client component (monta
// ffmpeg.wasm) e non può esportare `metadata`, quindi lo fa il layout.
// ─────────────────────────────────────────────────────────────────────────────

export const metadata: Metadata = {
  // 57 caratteri: oltre i 60 Google tronca (audit 25/7).
  title: "Montare un video nel browser, gratis · Immaginia",
  description:
    "Studio Video gratuito: unisci video e immagini, taglia, aggiungi musica, filtri e sottotitoli, ed esporta un MP4. Tutto nel browser, senza caricare i file.",
  alternates: { canonical: "/video" },
  openGraph: {
    title: "Montare un video nel browser, gratis · Immaginia",
    description:
      "Timeline, tagli, musica, filtri e sottotitoli. I file non lasciano il tuo computer: il montaggio avviene nel browser.",
    url: "/video",
    type: "website",
    // Senza questa riga il link condiviso resta senza anteprima: Next non
    // eredita le immagini del layout radice quando la pagina dichiara il
    // proprio openGraph (audit SEO 25/7).
    images: ["/og.png"],
  },
};

export default function VideoLayout({ children }: { children: React.ReactNode }) {
  return children;
}
