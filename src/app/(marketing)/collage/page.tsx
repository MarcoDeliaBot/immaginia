import type { Metadata } from "next";

import { ToolLanding } from "@/features/marketing/tool-landing";

// ─────────────────────────────────────────────────────────────────────────────
// `/collage` (27/7). Una porta d'ingresso per uno strumento che esiste da ieri
// e a cui si arrivava solo aprendo un progetto e trovando il pannello Cornici.
//
// Il pulsante porta alla **demo** con il pannello già aperto: è l'unica
// superficie dell'editor che si apre senza account, e chi cerca «fare un
// collage online» vuole farlo, non registrarsi prima di sapere se gli serve.
// ─────────────────────────────────────────────────────────────────────────────

export const metadata: Metadata = {
  // 58 caratteri: il limite oltre cui Google tronca è 60 (audit 25/7).
  title: "Collage di foto online gratis · Immaginia",
  description:
    "Crea un collage di foto online gratis: otto disposizioni pronte, quattro formati, spazio fra le foto regolabile. Senza filigrana e senza account.",
  alternates: { canonical: "/collage" },
  openGraph: {
    title: "Collage di foto online gratis · Immaginia",
    description:
      "Otto disposizioni, quattro formati, ogni cella è una cornice vera in cui trascinare la foto. Gratis, senza filigrana.",
    url: "/collage",
    type: "website",
    // Next non eredita le immagini del layout radice quando la pagina dichiara
    // il proprio openGraph: senza questa riga il link resta senza anteprima.
    images: ["/og.png"],
  },
};

export default function CollagePage() {
  return (
    <ToolLanding
      current="/collage"
      pagina="collage"
      testId="tool-collage"
      h1="Collage di foto"
      lead="Scegli una disposizione, trascina dentro le foto e sistemale. Le celle non sono buchi in un'immagine: sono cornici vere, quindi la foto si sposta e si ingrandisce dentro la sua casella senza muovere le altre."
      cta={{
        href: "/demo?strumento=frames",
        label: "Fai un collage adesso",
        note: "Si apre nel browser, senza account.",
      }}
      features={[
        {
          title: "Otto disposizioni pronte",
          text: "Due affiancate, due impilate, quattro a griglia, nove a griglia, una grande con due piccole, una sopra e tre sotto, striscia di tre, e il formato storia. Si clicca, non si disegna.",
        },
        {
          title: "Quattro formati",
          text: "Quadrato 1:1 per il feed, verticale 4:5, storia 9:16 e orizzontale 3:2. Il collage si dispone nel foglio da solo, centrato e col suo margine.",
        },
        {
          title: "Ogni cella è una cornice",
          text: "Ci trascini dentro una foto e si adatta da sola, tagliata e non stirata. Doppio clic e la sposti DENTRO la cella col mouse, senza spostare la cella.",
        },
        {
          title: "O le scegli tutte insieme",
          text: "«Riempi con più foto»: le selezioni in blocco e vanno nelle celle vuote in ordine di lettura, dall'alto a sinistra. Nove foto in una griglia 3×3 sono un'operazione, non nove.",
        },
        {
          title: "Lo spazio fra le foto si regola",
          text: "Da zero — foto attaccate, come un mosaico — fino a una cornice bianca larga. È un cursore, si vede mentre si muove.",
        },
        {
          title: "Resta un progetto modificabile",
          text: "Un collage non è un'immagine finita: sopra ci metti testo, forme, un logo. E riaprendolo le foto sono dove le avevi messe, non ricentrate.",
        },
        {
          title: "Esci in PNG, JPG, WebP, SVG o PDF",
          text: "Senza filigrana. WebP pesa circa un terzo in meno a parità di occhio, e il PDF serve se lo porti in stampa.",
        },
      ]}
      limits={[
        "Le foto le carichi tu dal tuo computer: qui non c'è un archivio di immagini a pagamento da cui pescare.",
        "Un progetto molto grande con decine di foto ad altissima risoluzione resta pesante da modificare: è il browser che disegna, non un server.",
        "Le disposizioni sono otto, scelte fra quelle che si usano davvero. Se ti serve una griglia diversa, le cornici si disegnano anche a mano una per una.",
        "Nella demo il lavoro non si salva: per ritrovarlo domani serve un account, che è gratuito.",
      ]}
    />
  );
}
