import type { Metadata } from "next";

import {
  IntegrazioniLanding,
  type TestiIntegrazioni,
} from "@/features/marketing/integrazioni-landing";

import "../immaginia-landing.css"; // sistema visivo condiviso
import "./page.css"; // stili della pagina, condivisi con /integrations
import { contenutoPubblicatoDiPagina } from "@/lib/server/contenuto-pagina";
import { BlocchiPagina } from "@/lib/page-content-react";

export const metadata: Metadata = {
  // 60 caratteri e' il tetto: oltre, Google tronca (audit 25/7)
  title: "Crea grafiche con il tuo assistente AI · Immaginia",
  description:
    "Collega ChatGPT o Claude a Immaginia: dici cosa ti serve e nasce un progetto grafico vero, con elementi modificabili nell'editor. Gratis e revocabile.",
  alternates: {
    canonical: "/integrazioni",
    languages: { it: "/integrazioni", en: "/integrations" },
  },
  openGraph: {
    title: "Crea grafiche con il tuo assistente AI · Immaginia",
    description:
      "Una frase al tuo assistente, un progetto vero in Immaginia: elementi separati e modificabili, non un'immagine piatta.",
    url: "/integrazioni",
    type: "website",
    // Next non eredita le immagini del layout radice quando la pagina dichiara
    // il proprio openGraph: senza questa riga il link resta senza anteprima.
    images: ["/og.jpg"],
  },
};

const TESTI: TestiIntegrazioni = {
  lang: "it",
  percorso: "/integrazioni",
  altraLingua: { href: "/integrations", label: "English" },
  crumb: "/integrazioni",
  navCta: "Apri l'editor",
  pill: "Novità · Assistenti AI collegati",
  h1Prima: "Dillo al tuo assistente.",
  h1Em: "Il progetto nasce qui.",
  lead:
    "«Post Instagram, aperitivo del sabato, per la pizzeria»: una frase a ChatGPT o a Claude, e in Immaginia trovi un progetto vero — formato 1080×1350, palette, testi e composizione, in elementi separati che poi sistemi a mano nell'editor.",
  badges: [
    "Elementi modificabili, non un'immagine piatta",
    "Gratis",
    "Permessi scelti da te, revocabili",
  ],
  passi: [
    {
      titolo: "Di' cosa ti serve",
      testo:
        "Una frase basta: l'occasione, il tono, per chi è. Niente misure, niente termini tecnici.",
    },
    {
      titolo: "Il progetto nasce in Immaginia",
      testo:
        "L'assistente crea un progetto completo: formato giusto per i social, palette, titoli e testi già composti.",
    },
    {
      titolo: "Aprilo e rifinisci",
      testo:
        "Ogni testo, foto e forma è un elemento separato: nell'editor sposti, cambi e correggi quello che vuoi.",
    },
  ],
  stradeTitolo: "Due strade per collegarlo",
  stradeLead:
    "Una per chi vuole solo che funzioni, una per chi lavora con un file di configurazione. Non sono la stessa.",
  chatgpt: {
    titolo: "ChatGPT: si collega e basta",
    testo:
      "Nessuna chiave da copiare e nessun file da modificare: ChatGPT ti porta su una pagina di Immaginia, tu autorizzi, e il collegamento è fatto. I permessi concessi sono tre, scritti al momento del consenso:",
    permessiTitolo: "I tre permessi concessi",
    permessi: [
      "leggere i tuoi progetti (e solo i tuoi)",
      "crearne di nuovi, anche completi",
      "caricare le immagini che servono al progetto",
    ],
  },
  sviluppatori: {
    titolo: "Claude Desktop, Cursor, Codex: chiave personale",
    testo:
      "I client con un file di configurazione usano una chiave personale al posto del collegamento autorizzato: scegli tu quali permessi le dai, scade da sola dopo 90 giorni e la puoi revocare quando vuoi. Configurazione, tredici strumenti e permessi sono nella guida tecnica:",
    guida: "La guida tecnica completa (docs/MCP.md)",
  },
  limiteTitolo: "Un limite, scritto qui e non scoperto dopo",
  limiteTesto:
    "Da ChatGPT si crea, si legge, si duplica e si caricano immagini — ma non si modifica parlando un progetto già fatto: il permesso di modifica non viene concesso con quel collegamento. Per cambiare un progetto esistente apri l'editor, oppure usi la chiave personale, che quel permesso può averlo.",
  nonPuoTitolo: "Quello che l'assistente non può fare",
  nonPuoLead:
    "Non è una lista di promesse: sono confini costruiti dentro, e valgono per qualunque assistente colleghi.",
  nonPuo: [
    {
      titolo: "Non legge i dati di altre persone",
      testo:
        "Vede i tuoi progetti e solo i tuoi. Gli elenchi che attraversa non contengono mai indirizzi email in chiaro.",
    },
    {
      titolo: "Non risponde ai clienti al posto tuo",
      testo:
        "Sui messaggi di assistenza può solo preparare una bozza: l'invio non esiste come operazione, e la parola resta a una persona.",
    },
    {
      titolo: "Non sospende e non promuove nessuno",
      testo:
        "Su account e moderazione può solo proporre: ogni proposta resta in attesa finché una persona non la approva dal pannello.",
    },
    {
      titolo: "Non cancella account",
      testo:
        "Non esiste un permesso che lo consenta, nemmeno volendo darglielo. E ogni permesso concesso si revoca in qualunque momento.",
    },
  ],
  faqTitolo: "Le domande che è giusto fare",
  faq: [
    {
      d: "Serve saper programmare?",
      r: "No. Da ChatGPT aggiungi Immaginia e autorizzi il collegamento da una nostra pagina: nessuna chiave da copiare, nessun file da modificare. La chiave personale serve solo ai programmi per sviluppatori come Claude Desktop, Cursor o Codex.",
    },
    {
      d: "È gratis?",
      r: "Sì: il collegamento e la creazione dei progetti non si pagano. C'è un tetto di buon senso — fino a 20 progetti completi all'ora — che nell'uso normale non si incontra.",
    },
    {
      d: "Che cosa vede l'assistente dei miei dati?",
      r: "Solo quello che i permessi concessi coprono: i tuoi progetti. Non vede i progetti di altre persone, non vede indirizzi email, e le immagini dei tuoi progetti non gli vengono riversate nelle risposte.",
    },
    {
      d: "Posso fargli modificare un progetto già fatto?",
      r: "Da ChatGPT no: il permesso di modifica non viene concesso con quel collegamento, quindi si crea, si legge e si duplica, ma un progetto esistente lo cambi tu nell'editor. Con la chiave personale dei programmi per sviluppatori, invece, le modifiche si possono accodare — e vanno confermate aprendo il progetto.",
    },
    {
      d: "Come lo scollego?",
      r: "In qualunque momento: togli Immaginia dai collegamenti di ChatGPT, oppure revochi la chiave personale. Da quel momento l'assistente non entra più, e ogni chiave scade comunque da sola dopo 90 giorni.",
    },
  ],
  chiusuraTitolo: "Il tuo prossimo progetto può cominciare da una frase.",
  chiusuraLead:
    "Crea l'account gratis, collega il tuo assistente, e apri nell'editor quello che vi siete detti.",
  chiusuraCta: "Crea gratis il tuo account",
  footMeta: "immaginia.com/integrazioni · gratis, sempre",
};

export default async function IntegrazioniPage() {
  // Voce 90 t2 (lettera 267): la pagina legge i blocchi pubblicati dal pannello.
  const contenuto = await contenutoPubblicatoDiPagina("integrazioni");
  return (
    <IntegrazioniLanding t={TESTI}>
      <BlocchiPagina contenuto={contenuto} />
    </IntegrazioniLanding>
  );
}
