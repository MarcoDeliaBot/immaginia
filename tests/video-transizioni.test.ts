import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  DURATA_MAX,
  DURATA_MIN,
  TIPI_TRANSIZIONE,
  XFADE_DI,
  durataEffettiva,
  durataMontaggio,
  montaggio,
  passiXfade,
  posizioneA,
} from "@/features/video/transizioni";
import { projectDuration, tempiDi, type VideoClip } from "@/features/video/types";
import type { ClipTempo } from "@/features/video/transizioni";

let n = 0;
type Trans = { tipo?: "dissolvenza" | "nero"; durata: number };

/** Una clip ridotta a cio' che il modello del tempo guarda: durata e giunzione. */
const clip = (durata: number, transizione?: Trans): ClipTempo & { id: string } => ({
  id: `c${n++}`,
  durata,
  ...(transizione
    ? { transition: { tipo: transizione.tipo ?? "dissolvenza", durata: transizione.durata } }
    : {}),
});

/** Una clip VERA del progetto: serve solo alla prova su `projectDuration`. */
const clipVera = (imgDur: number, transizione?: Trans): VideoClip => ({
  id: `v${n++}`,
  kind: "image",
  assetId: "a",
  name: "clip",
  mediaDur: imgDur,
  start: 0,
  end: imgDur,
  imgDur,
  filter: "none",
  muted: false,
  fade: false,
  rotate: 0,
  volume: 1,
  ...(transizione
    ? { transition: { tipo: transizione.tipo ?? "dissolvenza", durata: transizione.durata } }
    : {}),
});

describe("quanto dura davvero una transizione", () => {
  it("zero sulla prima clip: non c'e' niente da cui uscire", () => {
    const a = clip(5, { durata: 1 });
    assert.equal(durataEffettiva(a, undefined), 0);
  });

  it("zero quando non e' accesa", () => {
    assert.equal(durataEffettiva(clip(5), clip(5)), 0);
  });

  it("⚠️ si stringe a meta' della piu' CORTA delle due, e non rifiuta", () => {
    // Una dissolvenza da 2 s fra una clip da 1 s e una da 10 s non esiste:
    // consumerebbe tutta la clip corta. Si stringe, non si rifiuta — un
    // messaggio d'errore mentre si trascina un cursore e' peggio.
    const corta = clip(1);
    const lunga = clip(10, { durata: 2 });
    assert.equal(durataEffettiva(lunga, corta), 0.5);
  });

  it("rispetta i limiti minimo e massimo", () => {
    assert.equal(durataEffettiva(clip(60, { durata: 0.01 }), clip(60)), DURATA_MIN);
    assert.equal(durataEffettiva(clip(60, { durata: 99 }), clip(60)), DURATA_MAX);
  });
});

describe("il montaggio con le transizioni", () => {
  it("⚠️ due clip da 5 s con una dissolvenza da 1 s fanno NOVE secondi, non dieci", () => {
    // E' l'osservazione da cui nasce tutto: quel secondo lo vivono insieme.
    const clips = [clip(5), clip(5, { durata: 1 })];
    assert.equal(durataMontaggio(clips), 9);
  });

  it("senza transizioni e' la somma di sempre: i progetti vecchi non cambiano", () => {
    const clips = [clip(3), clip(4), clip(2)];
    assert.equal(durataMontaggio(clips), 9);
  });

  it("`projectDuration` legge lo stesso calcolo, non un secondo", () => {
    const clips = [clipVera(5), clipVera(5, { durata: 1 })];
    const progetto = {
      version: 1 as const,
      id: "p",
      name: "p",
      format: "16:9" as const,
      clips,
      overlays: [],
      music: null,
      updatedAt: 0,
    };
    assert.equal(projectDuration(progetto), durataMontaggio(tempiDi(clips)));
    assert.equal(projectDuration(progetto), 9);
  });

  it("ogni clip comincia dove finisce la precedente MENO la transizione", () => {
    const clips = [clip(4), clip(4, { durata: 1 }), clip(4, { durata: 0.5 })];
    const voci = montaggio(clips);
    assert.equal(voci[0].start, 0);
    assert.equal(voci[0].end, 4);
    assert.equal(voci[1].start, 3, "la seconda entra un secondo prima della fine della prima");
    assert.equal(voci[1].end, 7);
    assert.equal(voci[2].start, 6.5);
    assert.equal(voci[2].end, 10.5);
    assert.equal(durataMontaggio(clips), 10.5);
  });

  it("nessuna clip, nessuna durata — e nessun errore", () => {
    assert.equal(durataMontaggio([]), 0);
    assert.deepEqual(montaggio([]), []);
    assert.equal(posizioneA([], 3), null);
  });
});

describe("che cosa si vede a un dato istante", () => {
  const clips = [clip(4), clip(4, { durata: 1 })];

  it("fuori dalla sovrapposizione si vede UNA clip sola", () => {
    const p = posizioneA(clips, 1);
    assert.equal(p?.clip.id, clips[0].id);
    assert.equal(p?.uscente, undefined);
    assert.equal(p?.mix, 1);
    assert.equal(p?.local, 1);
  });

  it("⚠️ dentro la sovrapposizione se ne vedono DUE, con quanto e' avanzata", () => {
    // Se qui ne tornasse una sola, l'anteprima mostrerebbe un taglio netto
    // dove il file ha una dissolvenza: il difetto che questo modello evita.
    const meta = posizioneA(clips, 3.5);
    assert.equal(meta?.clip.id, clips[1].id, "sopra c'e' quella che entra");
    assert.equal(meta?.uscente?.id, clips[0].id);
    assert.ok(Math.abs((meta?.mix ?? 0) - 0.5) < 1e-6, `mix atteso 0.5, e' ${meta?.mix}`);
    assert.ok(Math.abs((meta?.local ?? -1) - 0.5) < 1e-6, "tempo locale nell'entrante");
    assert.ok(Math.abs((meta?.localUscente ?? -1) - 3.5) < 1e-6, "tempo locale nell'uscente");
  });

  it("agli estremi della sovrapposizione il mix va da 0 a 1", () => {
    assert.equal(posizioneA(clips, 3)?.mix, 0, "all'inizio si vede solo l'uscente");
    const fine = posizioneA(clips, 4);
    assert.equal(fine?.uscente, undefined, "finita la transizione resta una clip sola");
    assert.equal(fine?.mix, 1);
  });

  it("dopo la fine del montaggio non esplode: resta sull'ultima clip", () => {
    const p = posizioneA(clips, 999);
    assert.equal(p?.clip.id, clips[1].id);
    assert.equal(p?.local, clips[1].durata);
  });

  it("un tempo negativo si comporta come zero", () => {
    assert.equal(posizioneA(clips, -5)?.local, 0);
  });
});

describe("gli argomenti per ffmpeg", () => {
  it("un passo per giunzione, col nome che vuole xfade", () => {
    const clips = [clip(4), clip(4, { durata: 1 }), clip(4, { tipo: "nero", durata: 0.5 })];
    const passi = passiXfade(clips);
    assert.equal(passi.length, 2);
    assert.equal(passi[0].transition, "fade");
    assert.equal(passi[0].durata, 1);
    assert.equal(passi[0].offset, 3, "l'offset e' quando la clip entrante comincia a vedersi");
    assert.equal(passi[1].transition, "fadeblack");
    assert.equal(passi[1].offset, 6.5);
  });

  it("le clip senza transizione non producono passi", () => {
    assert.deepEqual(passiXfade([clip(4), clip(4)]), []);
  });

  it("⚠️ l'offset viene dal MONTAGGIO, non da un secondo calcolo", () => {
    // Se questi due numeri divergessero, il file avrebbe la dissolvenza in un
    // punto e l'anteprima in un altro — e nessuno se ne accorgerebbe finche'
    // non li guarda insieme.
    const clips = [clip(3), clip(7, { durata: 0.8 }), clip(5, { durata: 1.2 })];
    const voci = montaggio(clips);
    for (const passo of passiXfade(clips)) {
      assert.equal(passo.offset, Number(voci[passo.indice].start.toFixed(3)));
      assert.equal(passo.durata, Number(voci[passo.indice].trans.toFixed(3)));
    }
  });

  it("ogni tipo dichiarato ha il suo nome ffmpeg, e nessuno resta scoperto", () => {
    for (const tipo of TIPI_TRANSIZIONE) {
      assert.ok(XFADE_DI[tipo], `manca il nome ffmpeg per «${tipo}»`);
    }
  });
});
