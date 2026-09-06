"use client";

import { useCallback, useRef, useState } from "react";

import {
  passoDopoSalvataggio,
  passoIniziale,
  siPuoRiprovare,
} from "@/features/editor/utils/uscita-sicura";
import type { EsitoAttesa } from "@/features/editor/utils/uscita-sicura";

// ─────────────────────────────────────────────────────────────────────────────
// IL FLUSSO DI USCITA, CABLATO (voce 108)
//
// Le decisioni stanno in `utils/uscita-sicura.ts` e si provano senza browser.
// Qui c'è solo il cablaggio: chi chiama chi, e le tre guardie che impediscono
// a un doppio clic di diventare due salvataggi o due navigazioni.
//
// ── LE TRE GUARDIE, E IL DIFETTO CHE OGNUNA CHIUDE ──
// · `occupatoRef` — un tentativo per volta. Senza, premere «Riprova» due volte
//   di seguito manderebbe due PATCH per lo stesso documento: sul server è
//   l'ultima scrittura che vince, quindi non si perde niente, ma la seconda
//   arriva con un riferimento vecchio e si prende un conflitto **inventato da
//   noi**.
// · `uscitoRef` — una navigazione sola, per sempre. `router.push` chiamato due
//   volte impila due voci nella cronologia: il tasto Indietro riporterebbe
//   l'utente nell'editor che ha appena lasciato.
// · `generazioneRef` — chi aspetta un salvataggio deve poter cambiare idea.
//   «Resta qui» durante l'attesa aumenta la generazione; quando il salvataggio
//   finisce, il codice si accorge che quella risposta non è più la sua e non
//   fa niente. Senza, l'utente resterebbe sulla pagina e poi verrebbe portato
//   via lo stesso, mezzo secondo dopo aver chiesto di restare.
// ─────────────────────────────────────────────────────────────────────────────

export type FaseUscita = "inattivo" | "salvataggio" | "scelta";
/**
 * Perche' siamo davanti a una scelta.
 * ⚠️ «ambiguo» non e' un errore: la richiesta puo' essere ancora viva, e
 * riprovarla adesso scriverebbe due volte. La finestra si comporta di
 * conseguenza (niente «Riprova») e lo dice.
 */
export type MotivoScelta = "errore" | "demo" | "ambiguo";

/**
 * Dove si va, oppure che cosa si fa per andarci.
 *
 * ── ⚠️ PERCHE' NON BASTA UN INDIRIZZO (revisione della voce 108) ──
 * «Crea un progetto nuovo» non è una navigazione: è una CHIAMATA che crea
 * qualcosa sul server e poi porta via. Con un indirizzo soltanto, l'unico
 * modo di cablarla sarebbe stato creare il progetto **prima** di sapere se
 * quello di adesso si è salvato — e se il salvataggio poi fallisse resterebbe
 * in giro un progetto vuoto creato per un'uscita che non è avvenuta.
 * Passando l'azione, l'ordine è garantito: prima si mette al sicuro il
 * lavoro, poi si fa la cosa.
 *
 * ── ⚠️ E L'AZIONE TORNA UNA PROMESSA, NON `void` ──
 * La prima stesura la chiamava e considerava l'uscita avvenuta. Ma «crea un
 * progetto» può **fallire**: il server risponde 500, l'utente resta qui — e
 * la porta era già stata dichiarata chiusa. Da quel momento ogni Home, ogni
 * logo, ogni tentativo veniva ignorato in silenzio: un editor da cui non si
 * esce più, che è un difetto peggiore di quello che stavamo chiudendo.
 * Con una promessa, l'uscita si dà per avvenuta **solo** quando l'azione
 * finisce bene; se va male si riapre tutto e si può riprovare.
 */
export type Uscita = string | (() => Promise<void>);

interface OpzioniUscita {
  preparaRegistrazione?: () => Promise<boolean>;
  /** In demo non esiste un progetto da salvare: la scelta è immediata. */
  demo?: boolean;
  /** true se ci sono modifiche che il server non ha ancora confermato. */
  eSporco: () => boolean;
  /** Fa partire SUBITO il salvataggio in coda (flush del debounce). */
  avviaSalvataggio: () => void;
  /** Rimette in coda un salvataggio VERO del documento di adesso. */
  riprovaSalvataggio: () => void;
  /** Come e' finita l'attesa: confermata, fallita, o non lo sappiamo. */
  attendiSalvataggio: () => Promise<EsitoAttesa>;
  /** Butta via il salvataggio ancora in coda (uscita senza salvare). */
  abbandonaSalvataggio: () => void;
  /** Scarica la copia locale. Rilancia se il file non è stato prodotto. */
  scaricaCopia: () => Promise<void> | void;
  /** La navigazione vera. */
  vaiA: (destinazione: string) => void;
}

export const useUscitaSicura = ({
  preparaRegistrazione,
  demo,
  eSporco,
  avviaSalvataggio,
  riprovaSalvataggio,
  attendiSalvataggio,
  abbandonaSalvataggio,
  scaricaCopia,
  vaiA,
}: OpzioniUscita) => {
  const [fase, setFase] = useState<FaseUscita>("inattivo");
  const [motivo, setMotivo] = useState<MotivoScelta>("errore");
  const [conferma, setConferma] = useState(false);

  const destinazioneRef = useRef<Uscita>("/dashboard");
  const occupatoRef = useRef(false);
  const uscitoRef = useRef(false);
  const generazioneRef = useRef(0);

  /**
   * L'uscita vera.
   *
   * ⚠️ `uscitoRef` si alza SOLO quando l'uscita è avvenuta davvero. Per un
   * indirizzo è immediato — `router.push` non fallisce. Per un'azione si
   * aspetta la sua promessa, e se quella rifiuta si rimette tutto com'era:
   * la guardia si libera, l'utente resta dov'è e può riprovare. L'errore lo
   * mostra chi ha fatto l'azione (la creazione del progetto ha già il suo
   * avviso), perché è lui a sapere che cosa è andato storto.
   */
  const esci = useCallback(async () => {
    if (uscitoRef.current) return;
    const dove = destinazioneRef.current;

    if (typeof dove === "string") {
      uscitoRef.current = true;
      occupatoRef.current = false;
      setFase("inattivo");
      setConferma(false);
      vaiA(dove);
      return;
    }

    // L'azione può metterci e può fallire: la porta resta OCCUPATA per tutta
    // la sua durata, cosi' un secondo clic non ne fa partire una seconda.
    occupatoRef.current = true;
    setFase("inattivo");
    setConferma(false);
    try {
      await dove();
      uscitoRef.current = true;
    } catch {
      occupatoRef.current = false;
    }
  }, [vaiA]);

  /**
   * Aspetta il salvataggio e decide. Torna `false` se nel frattempo l'utente
   * ha chiesto di restare: in quel caso chi chiama non deve toccare più niente.
   */
  const aspettaEDecidi = useCallback(async () => {
    const generazione = generazioneRef.current;
    const esito = await attendiSalvataggio();
    // ⚠️ Se nel frattempo qualcuno ha chiesto di restare, una risposta che
    // arriva tardi non deve portarlo via: si esce di qui senza toccare nulla.
    if (generazione !== generazioneRef.current) return false;
    if (passoDopoSalvataggio(esito) === "esci") {
      // ⚠️ La guardia NON si libera qui: la prende in consegna `esci`, che
      // può dover aspettare un'azione. Liberarla in mezzo aprirebbe una
      // finestra in cui un secondo clic fa partire una seconda uscita.
      await esci();
      return true;
    }
    occupatoRef.current = false;
    setMotivo(esito === "ambiguo" ? "ambiguo" : "errore");
    setConferma(false);
    setFase("scelta");
    return true;
  }, [attendiSalvataggio, esci]);

  /** L'unico ingresso: qualcuno ha chiesto di andarsene. */
  const chiediUscita = useCallback(
    (destinazione: Uscita) => {
      if (occupatoRef.current || uscitoRef.current) return;
      destinazioneRef.current = destinazione;

      const passo = passoIniziale({ sporco: eSporco(), demo: Boolean(demo) });
      if (passo === "esci") return void esci();
      if (passo === "scelta") {
        setMotivo("demo");
        setConferma(false);
        setFase("scelta");
        return;
      }

      occupatoRef.current = true;
      setFase("salvataggio");
      avviaSalvataggio();
      void aspettaEDecidi();
    },
    [aspettaEDecidi, avviaSalvataggio, demo, eSporco, esci],
  );

  /** «Riprova»: un salvataggio vero, e si esce solo se riesce. */
  const riprovaOra = useCallback(() => {
    if (occupatoRef.current || uscitoRef.current) return;
    // ⚠️ Si riprova SOLO dopo un errore esplicito. Su un esito ambiguo la
    // richiesta di prima puo' essere ancora viva: una seconda partirebbe
    // sopra la prima, e quale delle due vince lo deciderebbe la rete.
    if (!siPuoRiprovare(motivo === "ambiguo" ? "ambiguo" : "fallito")) return;
    occupatoRef.current = true;
    setConferma(false);
    setFase("salvataggio");
    riprovaSalvataggio();
    void aspettaEDecidi();
  }, [aspettaEDecidi, motivo, riprovaSalvataggio]);

  /**
   * «Scarica una copia»: non porta fuori. Scaricare mette al sicuro il lavoro,
   * ma la scelta di andarsene resta da fare — e portare via qualcuno dopo un
   * download sarebbe una navigazione che non ha chiesto.
   */
  const scarica = useCallback(() => {
    void scaricaCopia();
  }, [scaricaCopia]);

  /**
   * «Registrati»: l'unica uscita costruttiva della demo (voce 105).
   *
   * ── ⚠️ PERCHE' NON CHIEDE CONFERMA, E PERCHE' NON E' UN INDEBOLIMENTO ──
   * La doppia conferma di «Esci senza salvare» esiste per una ragione
   * precisa: su un progetto vero quel pulsante butta via del lavoro che il
   * server non ha ancora ricevuto, e la persona potrebbe non saperlo. Qui
   * non c'e' niente da buttare via — in demo nessun salvataggio e' mai
   * partito — e la finestra che ospita questa riga ha come TITOLO «La demo
   * non salva». L'avvertimento c'e' gia' stato: chiederne un secondo
   * sarebbe attrito messo davanti all'unica strada che risolve il problema.
   *
   * ⚠️ E VALE SOLO IN DEMO. Senza questa riga sarebbe diventata una
   * scorciatoia per uscire da un progetto vero saltando la conferma —
   * cioe' esattamente il buco che la voce 108 ha appena finito di chiudere.
   * `abbandonaSalvataggio` resta al suo posto: le stesse richieste in volo
   * vengono interrotte come nell'altra uscita.
   */
  const registratiOra = useCallback(async () => {
    // ⚠️ LA CONDIZIONE E' «SIAMO IN DEMO», NON «LA FINESTRA DICE DEMO».
    // Legandola a `motivo` questa strada sarebbe esistita solo DOPO che la
    // finestra dell'uscita si era gia' aperta: l'invito a registrarsi che
    // nasce da un divieto (voce 105) avrebbe dovuto aprirla per poterla
    // usare — due finestre di fila per una decisione sola. Su un progetto
    // vero resta impossibile, che e' l'unica cosa che quella condizione
    // doveva davvero garantire.
    if (uscitoRef.current || occupatoRef.current || !demo) return;
    const generation = generazioneRef.current;
    occupatoRef.current = true;
    if (preparaRegistrazione && !(await preparaRegistrazione())) { occupatoRef.current = false; return; }
    if (uscitoRef.current || generation !== generazioneRef.current) { occupatoRef.current = false; return; }
    generazioneRef.current += 1;
    occupatoRef.current = false;
    abbandonaSalvataggio();
    destinazioneRef.current = "/sign-up";
    void esci();
  }, [abbandonaSalvataggio, demo, esci, preparaRegistrazione]);

  /** Il primo dei due passi di «Esci senza salvare». */
  const chiediConferma = useCallback(() => setConferma(true), []);

  /**
   * Il secondo passo. ⚠️ Pretende che la conferma sia già stata data: senza
   * questa riga un `Invio` battuto due volte di fila — la prima sul pulsante
   * che chiede conferma, la seconda sul pulsante che compare al suo posto —
   * porterebbe fuori senza che nessuno abbia letto niente.
   */
  const esciSenzaSalvare = useCallback(() => {
    if (!conferma) return;
    generazioneRef.current += 1;
    occupatoRef.current = false;
    abbandonaSalvataggio();
    void esci();
  }, [abbandonaSalvataggio, conferma, esci]);

  /** «Resta qui»: vale anche mentre il salvataggio è in corso. */
  const resta = useCallback(() => {
    generazioneRef.current += 1;
    occupatoRef.current = false;
    setConferma(false);
    setFase("inattivo");
  }, []);

  return {
    fase,
    motivo,
    conferma,
    chiediUscita,
    riprovaOra,
    scarica,
    registratiOra,
    chiediConferma,
    esciSenzaSalvare,
    resta,
  };
};
