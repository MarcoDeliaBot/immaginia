import type { Metadata } from "next";

import {
  IntegrazioniLanding,
  type TestiIntegrazioni,
} from "@/features/marketing/integrazioni-landing";

import "../immaginia-landing.css"; // shared visual system
import "../integrazioni/page.css"; // page styles, shared with /integrazioni

export const metadata: Metadata = {
  // 60 chars is the ceiling: beyond that, Google truncates (audit 25/7)
  title: "Create designs with your AI assistant · Immaginia",
  description:
    "Connect ChatGPT or Claude to Immaginia: say what you need and a real design project appears, with elements you can edit. Free, with permissions you control.",
  alternates: {
    canonical: "/integrations",
    languages: { it: "/integrazioni", en: "/integrations" },
  },
  openGraph: {
    title: "Create designs with your AI assistant · Immaginia",
    description:
      "One sentence to your assistant, a real project in Immaginia: separate, editable elements — not a flat image.",
    url: "/integrations",
    type: "website",
    // Next does not inherit the root layout's images when the page declares
    // its own openGraph: without this line the link has no preview.
    images: ["/og.jpg"],
  },
};

const COPY: TestiIntegrazioni = {
  lang: "en",
  percorso: "/integrations",
  altraLingua: { href: "/integrazioni", label: "Italiano" },
  crumb: "/integrations",
  navCta: "Open the editor",
  pill: "New · Connected AI assistants",
  h1Prima: "Tell your assistant.",
  h1Em: "The project is born here.",
  lead:
    "“Instagram post, Saturday happy hour, for the pizzeria”: one sentence to ChatGPT or Claude, and a real project appears in Immaginia — 1080×1350 format, palette, copy and composition, as separate elements you then refine by hand in the editor.",
  badges: [
    "Editable elements, not a flat image",
    "Free",
    "Permissions you choose, revocable",
  ],
  passi: [
    {
      titolo: "Say what you need",
      testo:
        "One sentence is enough: the occasion, the tone, who it's for. No sizes, no technical terms.",
    },
    {
      titolo: "The project is created in Immaginia",
      testo:
        "Your assistant builds a complete project: the right social format, a palette, headlines and copy already composed.",
    },
    {
      titolo: "Open it and refine",
      testo:
        "Every text, photo and shape is a separate element: in the editor you move, change and fix whatever you want.",
    },
  ],
  stradeTitolo: "Two ways to connect it",
  stradeLead:
    "One for people who just want it to work, one for people who work with a configuration file. They are not the same.",
  chatgpt: {
    titolo: "ChatGPT: it just connects",
    testo:
      "No key to copy and no file to edit: ChatGPT sends you to an Immaginia page, you authorize, and the connection is done. Three permissions are granted, spelled out on the consent screen:",
    permessiTitolo: "The three permissions granted",
    permessi: [
      "read your projects (and only yours)",
      "create new ones, complete projects included",
      "upload the images the project needs",
    ],
  },
  sviluppatori: {
    titolo: "Claude Desktop, Cursor, Codex: personal key",
    testo:
      "Clients with a configuration file use a personal key instead of the authorized connection: you choose which permissions it carries, it expires on its own after 90 days, and you can revoke it at any time. Setup, the thirteen tools and the permissions are in the technical guide:",
    guida: "The full technical guide (docs/MCP.md)",
  },
  limiteTitolo: "One limit, written here and not discovered later",
  limiteTesto:
    "From ChatGPT you can create, read, duplicate and upload images — but you cannot edit an existing project by talking: the edit permission is not granted with that connection. To change an existing project you open the editor, or use a personal key, which can carry that permission.",
  nonPuoTitolo: "What the assistant cannot do",
  nonPuoLead:
    "This is not a list of promises: these are boundaries built in, and they hold for any assistant you connect.",
  nonPuo: [
    {
      titolo: "It doesn't read other people's data",
      testo:
        "It sees your projects and only yours. The lists it goes through never contain email addresses in the clear.",
    },
    {
      titolo: "It doesn't answer your customers for you",
      testo:
        "On support messages it can only prepare a draft: sending doesn't exist as an operation, and the final word stays with a person.",
    },
    {
      titolo: "It doesn't suspend or promote anyone",
      testo:
        "On accounts and moderation it can only propose: every proposal waits until a person approves it from the panel.",
    },
    {
      titolo: "It doesn't delete accounts",
      testo:
        "No permission allows it, even if you wanted to grant one. And every permission you do grant can be revoked at any time.",
    },
  ],
  faqTitolo: "The questions worth asking",
  faq: [
    {
      d: "Do I need to know how to code?",
      r: "No. From ChatGPT you add Immaginia and authorize the connection on one of our pages: no key to copy, no file to edit. The personal key is only for developer tools like Claude Desktop, Cursor or Codex.",
    },
    {
      d: "Is it free?",
      r: "Yes: connecting and creating projects costs nothing. There is a common-sense ceiling — up to 20 complete projects per hour — that normal use never meets.",
    },
    {
      d: "What does the assistant see of my data?",
      r: "Only what the granted permissions cover: your projects. It doesn't see other people's projects, it doesn't see email addresses, and the images in your projects are not poured into its replies.",
    },
    {
      d: "Can it edit a project I already made?",
      r: "From ChatGPT, no: the edit permission is not granted with that connection, so it can create, read and duplicate, but an existing project is yours to change in the editor. With the personal key used by developer tools, edits can be queued — and are confirmed by opening the project.",
    },
    {
      d: "How do I disconnect it?",
      r: "At any time: remove Immaginia from ChatGPT's connections, or revoke the personal key. From that moment the assistant can no longer get in, and every key expires on its own after 90 days anyway.",
    },
  ],
  chiusuraTitolo: "Your next project can start from a sentence.",
  chiusuraLead:
    "Create your free account, connect your assistant, and open what you talked about in the editor.",
  chiusuraCta: "Create your free account",
  footMeta: "immaginia.com/integrations · free, always",
};

export default function IntegrationsPage() {
  return <IntegrazioniLanding t={COPY} />;
}
