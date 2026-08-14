import type { Metadata } from "next";

import { ToolLanding } from "@/features/marketing/tool-landing";

// ─────────────────────────────────────────────────────────────────────────────
// `/diagrammi` (27/7). Come `/collage`: lo strumento c'era, la porta no.
// I diagrammi sono la ricerca più lontana dal nostro nome — chi cerca «fare un
// diagramma di flusso online» non sta cercando un programma di grafica — quindi
// è la pagina che ha più bisogno di esistere per conto suo.
// ─────────────────────────────────────────────────────────────────────────────

export const metadata: Metadata = {
  title: "Diagrammi di flusso online gratis · Immaginia",
  description:
    "Crea diagrammi di flusso e organigrammi online gratis: sei forme, tre tipi di connettore, le linee seguono le caselle quando le sposti. Senza account.",
  alternates: { canonical: "/diagrammi" },
  openGraph: {
    title: "Diagrammi di flusso online gratis · Immaginia",
    description:
      "Sposti una casella e la linea la segue. Sistemazione automatica a livelli, tre tipi di connettore. Gratis, senza filigrana.",
    url: "/diagrammi",
    type: "website",
    images: ["/og.png"],
  },
};

export default function DiagrammiPage() {
  return (
    <ToolLanding
      current="/diagrammi"
      pagina="diagrammi"
      testId="tool-diagrammi"
      h1="Diagrammi di flusso"
      lead="Caselle e frecce che restano attaccate. Sposti un passaggio e le linee lo seguono; lo cancelli e le frecce che ci arrivavano se ne vanno con lui, invece di restare appese nel vuoto."
      cta={{
        href: "/demo?strumento=diagram",
        label: "Fai un diagramma adesso",
        note: "Si apre nel browser, senza account.",
      }}
      features={[
        {
          title: "Le forme che significano qualcosa",
          text: "Processo, decisione, inizio/fine, dati, documento e database: le sei del linguaggio dei diagrammi di flusso, ognuna con scritto a cosa serve. «Decisione» è un rombo perché ha due uscite, non per bellezza.",
        },
        {
          title: "Tre tipi di connettore",
          text: "Dritto, squadrato e curvo. Il dritto per uno schema fitto, lo squadrato per una pianta ordinata, il curvo quando le linee si incrociano molto.",
        },
        {
          title: "Il connettore non si stacca per sbaglio",
          text: "È legato alle due forme, non a due punti sul foglio. Trascinando una casella all'altro capo del disegno la freccia la segue e si ricalcola: non resta indietro puntando dove la casella era.",
        },
        {
          title: "Si sistema da solo",
          text: "Un comando dispone le caselle a livelli seguendo il verso delle frecce, e le linee che passerebbero sopra una casella la scavalcano. Serve dopo mezz'ora di modifiche, quando lo schema è giusto e il disegno è un groviglio.",
        },
        {
          title: "Etichette sulle frecce, e caselle allineate",
          text: "Su un connettore ci scrivi la parola che gli serve — «sì», «no», «se fallisce». E allinea/distribuisci mette le caselle in fila con spazi uguali: un diagramma si legge quando è allineato.",
        },
        {
          title: "È un progetto, non un'immagine",
          text: "Sopra e attorno al diagramma ci metti quello che vuoi — un titolo, un logo, una legenda colorata — perché è lo stesso editor. Ed esce in PNG, SVG o PDF: l'SVG resta nitido a qualunque ingrandimento.",
        },
      ]}
      limits={[
        "Il testo dentro una casella è un elemento di testo appoggiato sopra, non incorporato nella forma: si scrive e si sposta, ma non cresce da solo con le parole. È in coda.",
        "Non si importa da Visio o da draw.io: un diagramma che hai già fatto altrove va rifatto qui, oppure incollato come immagine e non sarà più modificabile.",
        // ⚠️ RIGA CORRETTA IL 10/8: DICEVA UNA COSA FALSA, E DA MESI.
        // Diceva «non c'è una libreria di icone tecniche (server, database,
        // nuvole)». La libreria c'è dal 18 luglio — 12.294 icone caricate a
        // richiesta da famiglie con licenze distinte (MIT e Apache 2.0) — e
        // il 10/8 è stata misurata in browser: «server» 7,
        // «database» 41, «cloud» 130, «network» 23, «router» 7, «device» 239.
        // Un limite dichiarato che non esiste è una bugia che ci costa clienti,
        // e stava su una pagina che vende. Qui resta scritto solo ciò che è
        // ancora vero, misurato: manca «firewall», e la ricerca libera è in
        // inglese.
        // ⚠️ RIGA CORRETTA DUE VOLTE, E LA SECONDA È COLPA MIA (11/8).
        // Il 10/8 diceva «non c'è una libreria di icone tecniche»: falso da
        // mesi. La correzione di quel giorno però rimandava a «i pulsanti
        // "Icone tecniche"», che nel frattempo **sono stati tolti** perché
        // sforavano il tetto del peso: una pagina pubblica che manda a cercare
        // un comando inesistente è di nuovo una bugia, solo più piccola.
        // Qui resta ciò che il codice fa davvero (`SINONIMI` in
        // `shape-sidebar.tsx`) e il limite vero, misurato: «firewall» non ha
        // un'icona sua su 12.294 etichette.
        "Le icone tecniche ci sono — server, database, nuvole, rete, router, dispositivi — e si ricolorano come ogni forma. Alcune parole italiane comuni le traduce la ricerca da sé (nuvola, rete, dispositivi, stampante, telefono, cartella, lucchetto, scudo): per le altre può servire cercare in inglese, perché i nomi delle icone lo sono. Un limite vero resta: «firewall» non ha un'icona sua.",
        "La sistemazione automatica ragiona sul verso delle frecce. Su un diagramma con molti anelli — passaggi che tornano indietro — il risultato è ordinato ma non sempre quello che avresti scelto tu.",
        "Nella demo il lavoro non si salva: per ritrovarlo domani serve un account, che è gratuito.",
      ]}
    />
  );
}
