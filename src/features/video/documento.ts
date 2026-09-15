// ─────────────────────────────────────────────────────────────────────────────
// IL DOCUMENTO DEL PROGETTO VIDEO (15/8, voce 6).
//
// ── IL DIFETTO CHE QUESTO MODULO CHIUDE ──
// `app/video/page.tsx` costruiva il documento con **`clips: []`** scritto a
// mano. Conseguenza doppia, e nessuna delle due era un dettaglio:
//   · «Salva» salvava i testi e NON le impostazioni delle clip;
//   · la cronologia fotografa quel documento, quindi **nessuna proprieta' di
//     clip era annullabile** — ne' filtro, ne' rotazione, ne' velocita', ne'
//     taglio, ne' transizione. Lo era da sempre, e non se n'era accorto
//     nessuno perche' non c'era una prova che lo guardasse.
// Aggiungere il ritaglio la' dentro senza chiudere questo buco vorrebbe dire
// consegnare una funzione che si perde ricaricando e che «Annulla» non tocca.
//
// ── PERCHE' I CAMPI SI COPIANO A UNO A UNO ──
// La clip viva della pagina porta un `File`, un `blob:` e una miniatura. Un
// `File` non e' serializzabile: `JSON.stringify` lo riduce a `{}` e il
// documento SEMBRA salvato mentre non lo e'. E un `blob:` riaperto domani punta
// al nulla. Uno `...spread` porterebbe dentro tutti e tre; l'elenco esplicito
// e' l'unica forma in cui aggiungere un campo alla clip viva non finisce per
// sbaglio dentro `localStorage`.
//
// ── COSA NON C'E' QUI ──
// I BYTE dei filmati: quelli stanno in IndexedDB, per `assetId`, e li gestisce
// `project-storage.ts`. Il documento porta solo il gancio.
// ─────────────────────────────────────────────────────────────────────────────

import type { TracciaAudio } from "../durata/audio";
import type { Inquadratura } from "./inquadratura";
import { eInquadraturaPiena, normalizzaInquadratura } from "./inquadratura";
import type { KeyframeInquadratura } from "./keyframe";
import type { TextOverlay, VideoClip, VideoFormatId, VideoProject, VideoTrack } from "./types";

/** Una clip come finisce nel documento: nessun `File`, nessun `blob:`. */
export type ClipSalvabile = VideoClip;

/** Quello che la pagina passa: la clip viva, con dentro anche cio' che non si salva. */
type ClipViva = ClipSalvabile & Record<string, unknown>;

const numero = (v: unknown, difetto: number): number =>
  typeof v === "number" && Number.isFinite(v) ? v : difetto;

/**
 * Una clip ridotta ai campi che si salvano.
 *
 * ⚠️ Il ritaglio pieno e i keyframe vuoti NON si scrivono. Un
 * `inquadratura: {0,0,1,1}` su ogni clip gonfia ogni salvataggio e fa apparire
 * «modificato» un progetto che nessuno ha toccato — che e' il modo in cui si
 * perde la fiducia in «Annulla».
 */
const clipSalvabile = (c: ClipViva): ClipSalvabile => {
  const out: ClipSalvabile = {
    id: String(c.id),
    kind: c.kind === "image" ? "image" : "video",
    assetId: String(c.assetId ?? ""),
    name: String(c.name ?? ""),
    mediaDur: numero(c.mediaDur, 0),
    start: numero(c.start, 0),
    end: numero(c.end, 0),
    imgDur: numero(c.imgDur, 0),
    filter: String(c.filter ?? "none"),
    muted: Boolean(c.muted),
    fade: Boolean(c.fade),
    rotate: numero(c.rotate, 0),
    volume: numero(c.volume, 1),
  };
  if (c.speed !== undefined) out.speed = numero(c.speed, 1);
  if (c.transition) out.transition = c.transition;
  if (c.inquadratura) {
    const i = normalizzaInquadratura(c.inquadratura);
    if (!eInquadraturaPiena(i)) out.inquadratura = i;
  }
  if (c.keyframes?.length) out.keyframes = c.keyframes;
  return out;
};

/**
 * Il documento serializzabile del progetto.
 *
 * La versione dello schema resta **1**: i campi nuovi sono facoltativi.
 * Alzarla farebbe scartare in silenzio ogni progetto esistente, perche'
 * `loadProjectDoc` rifiuta le versioni che non conosce — e quel rifiuto e'
 * giusto, e' proprio per questo che non va provocato senza una migrazione.
 */
export const documentoDa = (
  nome: string,
  formato: VideoFormatId,
  clips: ClipSalvabile[],
  overlays: TextOverlay[],
  music: VideoProject["music"],
  id = "corrente",
  audioTracks: readonly TracciaAudio[] = [],
  // VOCE 91, tranche 1: la struttura delle corsie video, GIA' ridotta a clip
  // salvabili dal chiamante (che le ha sul vivo). Il piatto resta `clips` — è
  // la concatenazione delle corsie nell'ordine, cioè la sequenza che
  // anteprima ed esportazione montano da sempre.
  videoTracks: readonly VideoTrack[] = [],
): VideoProject => ({
  version: 1,
  id,
  name: nome,
  format: formato,
  clips: clips.map((c) => clipSalvabile(c as ClipViva)),
  overlays,
  music: music ?? null,
  // VOCE 160: le tracce audio si salvano. Sono già serializzabili — il
  // gancio è `assetId`, i byte stanno nel deposito — quindi entrano intere:
  // taglio, punto d'inizio, volume e dissolvenze attraversano la chiusura
  // della pagina insieme al resto del progetto.
  audioTracks: audioTracks.map((t) => ({ ...t })),
  // VOCE 91, tranche 1: la struttura delle corsie entra SOLO se sono più di
  // una. Con una corsia sola `clips` è già tutto: scrivere la struttura
  // gonfierebbe ogni salvataggio di ogni progetto che non la usa, e farebbe
  // apparire «modificato» un progetto che nessuno ha toccato.
  ...(videoTracks.length > 1
    ? {
        videoTracks: videoTracks.map((t) => ({
          ...t,
          clips: t.clips.map((c) => clipSalvabile(c as ClipViva)),
        })),
      }
    : {}),
  // Lo stampa `saveProjectDoc`. Qui resta zero perche' la cronologia confronta
  // due documenti come stringhe: un orologio dentro li renderebbe sempre
  // diversi, e ogni ridisegno diventerebbe un passo di «Annulla».
  updatedAt: 0,
});

export type { Inquadratura, KeyframeInquadratura };
