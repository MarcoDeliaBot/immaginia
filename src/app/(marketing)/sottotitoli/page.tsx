import type { Metadata } from "next";

import { ToolLanding } from "@/features/marketing/tool-landing";

// ─────────────────────────────────────────────────────────────────────────────
// `/sottotitoli` (27/7). Qui il pulsante NON porta alla demo: i sottotitoli
// vivono nello Studio Video (`/video`), che è già una superficie aperta senza
// account. La pagina esiste comunque per una ragione precisa: «sottotitoli
// automatici gratis» e «montare un video» sono due ricerche diverse, e la
// pagina di /video parla di montaggio.
//
// La cosa che va detta più forte è che l'audio non esce dal browser: è il
// motivo per cui questo strumento è diverso dai servizi a cui si carica il
// file, non un dettaglio tecnico.
// ─────────────────────────────────────────────────────────────────────────────

export const metadata: Metadata = {
  title: "Sottotitoli automatici gratis · Immaginia",
  description:
    "Sottotitoli automatici dall'audio, gratis e sul tuo computer: l'audio non esce mai dal browser. Esporta SRT e VTT, o imprimili nel video.",
  alternates: { canonical: "/sottotitoli" },
  openGraph: {
    title: "Sottotitoli automatici gratis · Immaginia",
    description:
      "La trascrizione gira nel tuo browser: l'audio non viene caricato da nessuna parte. SRT, VTT o impressi nel video.",
    url: "/sottotitoli",
    type: "website",
    images: ["/og.png"],
  },
};

export default function SottotitoliPage() {
  return (
    <ToolLanding
      current="/sottotitoli"
      pagina="sottotitoli"
      testId="tool-sottotitoli"
      h1="Sottotitoli per i tuoi video"
      lead="Scritti a mano, incollati da un copione o trascritti dall'audio. La trascrizione gira sul tuo computer: l'audio non viene caricato su nessun server, nostro o di altri — non perché lo promettiamo, ma perché non esce dal browser."
      cta={{
        href: "/video",
        label: "Apri lo Studio Video",
        note: "Si apre nel browser, senza account.",
      }}
      features={[
        {
          title: "Trascrizione dall'audio, in locale",
          text: "Un modello di riconoscimento vocale scaricato una volta e tenuto in cache. Il pannello dice quanto scarica e quanto ci vuole prima di cominciare, invece di lasciarti davanti a una rotellina.",
        },
        {
          title: "Il sottotitolo segue la voce",
          text: "Ogni riga ha un da e un a in secondi, modificabili a mano. «Vai» porta il video esattamente lì, così si controlla la sincronia sentendola invece di calcolarla.",
        },
        {
          title: "Da un copione già scritto",
          text: "Se il testo lo hai già, lo incolli e «Dividi sul video» lo distribuisce sulla durata. Per un parlato preparato è più veloce e più preciso di qualunque trascrizione automatica.",
        },
        {
          title: "SRT e VTT, i formati che tutti aprono",
          text: "Importi i sottotitoli fatti altrove ed esporti nei due formati che YouTube, i lettori e i social accettano. Nessun formato nostro da cui non si esce.",
        },
        {
          title: "Oppure impressi nel video",
          text: "Scritti dentro l'immagine: si vedono anche dove nessun lettore carica un file di sottotitoli — cioè su quasi tutti i social. E se l'impressione non riesce, il video esce comunque, senza, e te lo dice.",
        },
        {
          title: "Ti avvisa quando sono illeggibili",
          text: "Righe troppo lunghe, tempi sovrapposti, un sottotitolo che dura tre decimi di secondo. Sono i difetti che non si notano scrivendo e si notano solo guardando il video finito.",
        },
      ]}
      limits={[
        "La trascrizione automatica si confonde con rumore di fondo, accenti marcati e voci sovrapposte: vanno riletti prima di pubblicare. Dirlo adesso è più utile che scoprirlo dopo.",
        "Il modello è il più piccolo della sua famiglia — 42 MB, scaricati una volta sola. È la scelta che rende la trascrizione possibile nel browser di tutti; su un audio difficile un modello grande sul server di qualcun altro farebbe meglio, e in cambio avrebbe la tua voce.",
        "Gira sul tuo computer: su una macchina lenta o su un telefono di qualche anno la trascrizione di un video lungo richiede pazienza. È il prezzo del non caricare l'audio da nessuna parte.",
        "Non traduce: i sottotitoli escono nella lingua in cui si parla.",
        "Lo Studio Video lavora nel browser e non salva i tuoi filmati sui nostri server: chiudendo la pagina il montaggio si perde. Esporta prima di uscire.",
      ]}
    />
  );
}
