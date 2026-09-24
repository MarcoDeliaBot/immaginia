"use client";

import dynamic from "next/dynamic";
import { useParams, useSearchParams } from "next/navigation";
import { Loader } from "lucide-react";

import { useGetProject } from "@/features/projects/api/use-get-project";
// LETTERA 462 (dieta): qui arriva solo la costante del parametro (dieci
// caratteri) — il manifest dei quaranta strumenti, che serve solo a VALIDARE
// il valore, non sta più nel grafico iniziale della pagina: la validazione la
// fa l'editor (già differito), che lo importa comunque. `editor-tool-link`
// resta per chi ha già l'editor nel grafico (demo, pagine-strumento).
import { TOOL_PARAM } from "@/features/editor/plugins/editor-tool-param";

import EditorLoading from "./loading";

const BloccoErroreApertura = dynamic(() => import("./blocco-errore-apertura"), {
  ssr: false,
});

// ── L'INTERFACCIA PRIMA, FABRIC DOPO (29/7 — scelta B di Marco) ──
// Fabric.js pesa 676 KB: meta' del pacchetto dell'editor. Finche' stava nel
// caricamento iniziale, per ~4 secondi su rete da telefono non c'era NIENTE da
// toccare. Ora arriva a parte, e nel frattempo si vede la sagoma vera
// dell'editor invece di un vuoto.
//
// `ssr: false` non e' pigrizia: il foglio si disegna su un `<canvas>`, che sul
// server non esiste. Renderizzarlo li' produrrebbe markup da buttare e un
// disallineamento all'idratazione.
//
// Il prezzo, dichiarato: per un istante si vede la struttura con il foglio
// ancora vuoto. Per questo lo scheletro dice che sta aprendo — un foglio vuoto
// e muto, a chi ha un progetto pieno di lavoro, si legge come «non c'e' piu'
// niente». E' la paura che il 28/7 e' costata una serata.
const Editor = dynamic(
  () => import("@/features/editor/components/editor").then((m) => m.Editor),
  { ssr: false, loading: () => <EditorLoading /> },
);

// Font di design (caricamento pigro, Marco 23/7): l'editor è una delle due
// superfici che disegnano il testo dei progetti, quindi qui carichiamo tutte le
// ~120 famiglie. Le pagine marketing/auth non pagano questo peso.

const EditorProjectIdPage = () => {
  const params = useParams<{ projectId: string }>();
  // `?strumento=` funziona anche sul progetto vero, non solo in demo (27/7):
  // serve a chi si registra dalla pagina-strumento e vuole ritrovarsi lo stesso
  // pannello, e a un link mandato a un collega. Il parametro passa GREZZO:
  // la validazione (strumento esiste, ha pannello, non richiede selezione) la
  // fa l'editor quando arriva — stesso esito, senza il manifesto nell'iniziale.
  const strumentoDaLink = useSearchParams().get(TOOL_PARAM);
  const {
    data,
    isLoading,
    isError
  } = useGetProject(params.projectId);

  if (isError) {
    // Fuori dal primo carico: il motore i18n non lo paga chi apre il progetto.
    // Dentro, il blocco errore parla la lingua dell'utente (voce 287).
    return <BloccoErroreApertura />;
  }

  if (isLoading || !data) {
    return (
      <div className="h-full flex flex-col items-center justify-center">
        <Loader className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return <Editor initialData={data} strumentoDaLink={strumentoDaLink} />
};
 
export default EditorProjectIdPage;
