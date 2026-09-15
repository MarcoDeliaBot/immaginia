import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  aCorsiaPrecedente,
  aNuovaCorsia,
  assegnaCorsie,
  compatta,
  corsiaDi,
  ePiattoValido,
  nCorsie,
  raggruppa,
  riordinaNelPiatto,
  spostaInCorsia,
  tracceDa,
  ultimaCorsia,
} from "@/features/video/corsie-video";
import { documentoDa } from "@/features/video/documento";
import { initHistory, pushHistory, undo } from "@/features/video/history";
import { clipDuration, projectDuration, type VideoTrack } from "@/features/video/types";

// ─────────────────────────────────────────────────────────────────────────────
// LE CORSIE VIDEO (voce 91, tranche 1).
//
// ── LA PREMESSA CHE QUESTE PROVE TENGONO ──
// Le corsie NON si sovrappongono nel filmato: il montaggio è la concatenazione
// delle corsie nell'ordine. Vale a dire: il piatto — l'elenco che anteprima,
// esportazione e durata leggono da sempre — resta IL PIATTO, e l'invariante
// (corsie = segmenti contigui, mai intrecciati) è ciò che rende la cosa vera.
// Ogni helper qui sotto è tenuto a non produrre un piatto non valido, e ogni
// gesto della timeline (sposta entro riga, nuova traccia, traccia precedente,
// riordino per trascinamento) passa da uno di questi helper.
// ─────────────────────────────────────────────────────────────────────────────

type C = { id: string; corsia?: number };

const c = (id: string, corsia?: number): C => (corsia === undefined ? { id } : { id, corsia });

const clipSalvabileMinima = (id: string, durata = 3) => ({
  id,
  kind: "video" as const,
  assetId: `asset-${id}`,
  name: `${id}.mp4`,
  mediaDur: durata,
  start: 0,
  end: durata,
  imgDur: durata,
  filter: "none",
  muted: false,
  fade: false,
  rotate: 0,
  volume: 1,
});

describe("corsie-video 91 — l'invariante del piatto", () => {
  it("un piatto di clip senza corsia è valido: è il progetto di sempre", () => {
    const piatto = [c("a"), c("b"), c("c")];
    assert.equal(ePiattoValido(piatto), true);
    assert.equal(nCorsie(piatto), 1);
    assert.equal(corsiaDi({} as C), 0);
    assert.equal(corsiaDi({ corsia: -3 }), 0);
    assert.equal(corsiaDi({ corsia: 1.5 }), 0);
  });

  it("le corsie devono essere segmenti contigui a scalini di uno", () => {
    assert.equal(ePiattoValido([c("a", 0), c("b", 1), c("c", 1)]), true);
    // intreccio: la corsia 0 torna dopo la 1
    assert.equal(ePiattoValido([c("a", 0), c("b", 1), c("c", 0)]), false);
    // salto: la corsia 2 senza la 1
    assert.equal(ePiattoValido([c("a", 0), c("b", 2)]), false);
    // discesa
    assert.equal(ePiattoValido([c("a", 1), c("b", 0)]), false);
  });

  it("raggruppa e ripiana sono l'una l'inverso dell'altra", () => {
    const piatto = [c("a", 0), c("b", 1), c("d", 1), c("e", 2)];
    assert.deepEqual(raggruppa(piatto), [[c("a", 0)], [c("b", 1), c("d", 1)], [c("e", 2)]]);
    const riunito = raggruppa(piatto).flat();
    assert.deepEqual(riunito, piatto);
    assert.equal(ePiattoValido(riunito), true);
  });
});

describe("corsie-video 91 — i gesti", () => {
  it("spostaInCorsia riordina DENTRO la riga e lascia le altre al loro posto", () => {
    const piatto = [c("a", 0), c("b", 0), c("x", 1), c("y", 1)];
    // b in fondo alla sua riga: oltre non si va → nessun cambiamento
    assert.equal(spostaInCorsia(piatto, "b", 1), null);
    // spostare b all'inizio della PROPRIA riga sì: le altre righe non si muovono
    const indietro = spostaInCorsia(piatto, "b", -1)!;
    assert.deepEqual(indietro.map((k) => k.id), ["b", "a", "x", "y"]);
    assert.deepEqual(indietro.map((k) => corsiaDi(k)), [0, 0, 1, 1]);
    assert.equal(ePiattoValido(indietro), true);
    // il bordo della PROPRIA corsia non è un movimento
    assert.equal(spostaInCorsia(piatto, "a", -1), null);
    assert.equal(spostaInCorsia(piatto, "y", 1), null);
    // y sale a metà della riga 1: x e y si scambiano, la riga 0 intatta
    const scambiate = spostaInCorsia(piatto, "y", -1)!;
    assert.deepEqual(scambiate.map((k) => k.id), ["a", "b", "y", "x"]);
  });

  it("spostaInCorsia attraversa il confine solo se la clip è nell'altra riga", () => {
    // x sta in riga 1: spostarla a sinistra la porta prima di sé stessa? No:
    // è già prima nella riga 1. La riga 1 ha x,y solo.
    const piatto = [c("a", 0), c("x", 1), c("y", 1)];
    assert.equal(spostaInCorsia(piatto, "x", -1), null);
  });

  it("aNuovaCorsia apre una riga in fondo, con la clip dentro", () => {
    const piatto = [c("a", 0), c("b", 0)];
    const next = aNuovaCorsia(piatto, "b")!;
    assert.deepEqual(next.map((k) => [k.id, corsiaDi(k)]), [["a", 0], ["b", 1]]);
    assert.equal(ePiattoValido(next), true);
    assert.equal(nCorsie(next), 2);
    assert.equal(ultimaCorsia(next), 1);
  });

  it("aNuovaCorsia è un no-op per una clip già sola nell'ultima riga", () => {
    const piatto = [c("a", 0), c("b", 1)];
    assert.equal(aNuovaCorsia(piatto, "b"), null);
  });

  it("aCorsiaPrecedente è il camino di ritorno: la clip torna in coda alla riga sopra", () => {
    const piatto = [c("a", 0), c("b", 0), c("x", 1), c("y", 1)];
    const next = aCorsiaPrecedente(piatto, "x")!;
    // x entra DOPO l'ultima della riga 0 (b), prima della riga 1 che resta y
    assert.deepEqual(next.map((k) => [k.id, corsiaDi(k)]), [
      ["a", 0],
      ["b", 0],
      ["x", 0],
      ["y", 1],
    ]);
    assert.equal(ePiattoValido(next), true);
    // dalla corsia principale non c'è una precedente
    assert.equal(aCorsiaPrecedente(piatto, "a"), null);
  });

  it("una corsia che resta vuota si ritira (compatta) e i numeri scivolano", () => {
    const piatto = [c("a", 0), c("x", 1), c("y", 2)];
    const senzaX = aCorsiaPrecedente(piatto, "x")!;
    // x è passata in riga 0; la riga 1 è vuota; y scivola in riga 1
    assert.deepEqual(senzaX.map((k) => [k.id, corsiaDi(k)]), [
      ["a", 0],
      ["x", 0],
      ["y", 1],
    ]);
    assert.equal(ePiattoValido(senzaX), true);
    assert.equal(compatta(piatto).length, piatto.length); // niente da limare → stessi elementi
  });

  it("riordinaNelPiatto adotta la corsia della clip accanto a cui si posa", () => {
    const piatto = [c("a", 0), c("b", 0), c("x", 1)];
    // x si posa all'indice 1, fra a e b → entra nella riga 0
    const next = riordinaNelPiatto(piatto, "x", 1)!;
    assert.deepEqual(next.map((k) => [k.id, corsiaDi(k)]), [
      ["a", 0],
      ["x", 0],
      ["b", 0],
    ]);
    assert.equal(ePiattoValido(next), true);
    assert.equal(nCorsie(next), 1);
  });

  it("riordinaNelPiatto tiene l'invariante anche posando al confine e in coda", () => {
    const piatto = [c("a", 0), c("b", 0), c("x", 1), c("y", 1)];
    // y si posa all'indice 2 (dove ora c'è x, prima della x rimossa = b) —
    // adotta la riga 0, e l'invariante regge per qualunque indice 0..4
    for (let indice = 0; indice <= piatto.length; indice++) {
      const next = riordinaNelPiatto(piatto, "y", indice)!;
      assert.equal(ePiattoValido(next), true, `indice ${indice}`);
    }
  });

  it("una clip sola resta in corsia 0 per qualunque riordino", () => {
    const next = riordinaNelPiatto([c("a")], "a", 0)!;
    assert.deepEqual(next, [c("a")]);
  });
});

describe("corsie-video 91 — documento e cronologia", () => {
  it("con una corsia sola il documento NON cambia rispetto a prima", () => {
    const clips = [clipSalvabileMinima("c1"), clipSalvabileMinima("c2")];
    const doc = documentoDa("video", "16:9", clips, [], null, "corrente", [], []);
    assert.equal("videoTracks" in doc, false);
    const senzaParametro = documentoDa("video", "16:9", clips, [], null, "corrente", []);
    assert.equal(JSON.stringify(doc), JSON.stringify(senzaParametro));
  });

  it("con due corsie il documento porta la struttura E il piatto coerente", () => {
    const riga0 = [clipSalvabileMinima("c1"), clipSalvabileMinima("c2")];
    const riga1 = [clipSalvabileMinima("x1")];
    const tracce: VideoTrack[] = [
      { id: "traccia-0", name: "", clips: riga0 },
      { id: "traccia-1", name: "", clips: riga1 },
    ];
    const piatto = [...riga0, ...riga1];
    const doc = documentoDa("video", "16:9", piatto, [], null, "corrente", [], tracce);
    assert.equal(doc.videoTracks?.length, 2);
    assert.deepEqual(doc.clips.map((k) => k.id), ["c1", "c2", "x1"]);
    // il piatto nel documento è ESATTAMENTE la concatenazione delle corsie
    assert.deepEqual(
      doc.clips.map((k) => k.id),
      doc.videoTracks!.flatMap((t) => t.clips.map((k) => k.id)),
    );
  });

  it("assegnaCorsie rimette i numeri sulle clip vive all'apertura", () => {
    const salvate: C[] = [
      { id: "c1" },
      { id: "x1" },
      { id: "c2" },
    ];
    const tracce = [
      { clips: [{ id: "c1" }, { id: "c2" }] },
      { clips: [{ id: "x1" }] },
    ];
    const vive = assegnaCorsie(salvate, tracce as never);
    // NOTA: l'ordine del piatto qui non è la concatenazione (documento scritto
    // a mano per la prova): l'helper assegna i numeri per id e non tocca
    // l'ordine — è il documento di `documentoDa` a garantire la coerenza.
    assert.deepEqual(vive.map((k) => corsiaDi(k)), [0, 1, 0]);
    // senza struttura: tutto in corsia principale, come i progetti di sempre
    const vecchi = assegnaCorsie([{ id: "c1", corsia: 1 } as C], undefined);
    assert.deepEqual(vecchi.map((k) => corsiaDi(k)), [0]);
  });

  it("la cronologia fotografa le corsie: Annulla le riporta com'erano", () => {
    type ConCorsia = ReturnType<typeof clipSalvabileMinima> & { corsia: number };
    const clips: ConCorsia[] = [
      { ...clipSalvabileMinima("c1"), corsia: 0 },
      { ...clipSalvabileMinima("c2"), corsia: 0 },
    ];
    const perDocumento = (cs: ConCorsia[]) =>
      tracceDa(cs).map((t) => ({ ...t, clips: t.clips }));
    const doc0 = documentoDa("video", "16:9", clips, [], null, "corrente", [],
      perDocumento(clips));
    // gesto: la c2 va in una corsia nuova
    const dopo = aNuovaCorsia(clips, "c2")! as ConCorsia[];
    const doc1 = documentoDa("video", "16:9", dopo, [], null, "corrente", [],
      perDocumento(dopo));
    assert.notEqual(JSON.stringify(doc0), JSON.stringify(doc1));
    let h = initHistory(doc0);
    h = pushHistory(h, doc1);
    const r = undo(h)!;
    type Viva = ReturnType<typeof clipSalvabileMinima> & { corsia?: number };
    const tornate = assegnaCorsie(
      (r.project.clips ?? []) as Viva[],
      r.project.videoTracks,
    );
    assert.deepEqual(tornate.map((k) => corsiaDi(k)), [0, 0]);
  });

  it("la durata del progetto con due corsie è la durata della concatenazione", () => {
    const riga0 = [clipSalvabileMinima("c1", 4)];
    const riga1 = [clipSalvabileMinima("x1", 3)];
    const doc = documentoDa("video", "16:9", [...riga0, ...riga1], [], null, "corrente", [], [
      { id: "traccia-0", name: "", clips: riga0 },
      { id: "traccia-1", name: "", clips: riga1 },
    ]);
    // concatenazione semplice: 4 + 3, nessuna transizione
    assert.equal(doc.clips.length, 2);
    assert.equal(projectDuration(doc), clipDuration(doc.clips[0]) + clipDuration(doc.clips[1]));
  });

  it("gli id delle tracce sono posizionali e stabili fra salvataggi", () => {
    const clips = [
      { ...clipSalvabileMinima("c1"), corsia: 0 },
      { ...clipSalvabileMinima("x1"), corsia: 1 },
    ];
    const t1 = tracceDa(clips);
    const t2 = tracceDa(clips);
    assert.deepEqual(t1, t2);
    assert.deepEqual(t1.map((t) => t.id), ["traccia-0", "traccia-1"]);
  });
});
