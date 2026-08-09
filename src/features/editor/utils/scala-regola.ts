import type { fabric } from "fabric";

/**
 * Le foto si ingrandiscono in proporzione; forme, testi e gruppi no.
 *
 * ⚠️ E' la stessa distinzione che fa Photoshop, e non e' una scorciatoia:
 * allargare un rettangolo o restringere una casella di testo **e' quasi sempre
 * voluto**, mentre schiacciare una faccia non lo e' mai. Una regola sola per
 * tutti darebbe fastidio a meta' degli usi.
 *
 * ⚠️ VIVE DA SOLA, in un file senza niente dentro, e non e' pignoleria: la
 * chiedono in due — le maniglie (`scala-proporzionale.ts`, che porta con se'
 * tutto il motore dei comandi di Fabric) e il lucchetto del pannello delle
 * proprieta'. Tenendola nel file grosso, il pannello si tirava dietro anche
 * quel motore: **misurato, 1.337 byte grezzi sul pacchetto dell'editor, che
 * era gia' al tetto**. Il tetto non si alza: si paga il posto.
 */
export const siScalaInProporzione = (o?: fabric.Object | null): boolean =>
  !!o && o.type === "image";
