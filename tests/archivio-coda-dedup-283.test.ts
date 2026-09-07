import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 283 (ambito ristretto) — L'ARCHIVIO NON HA DOPPIONI.
//
// Regola di Marco (3/9): «Vince la copia che il codice legge (CODA_CANONICA).
// Se le due copie divergono, quella che il cancello non guarda è DECORAZIONE».
// La bonifica v2 (caad4c68) ha tolto lo snapshot da ROADMAP.md e riscritto
// questo archivio con UNA tabella per sezione. Questa prova impedisce che un
// doppione — la stessa voce ripetuta in righe di tabella dello stesso file —
// ricompaia in futuro: una voce citata due volte non è storia, è due verità.
//
// Conta le righe di tabella che aprono con `| <numero> |` e fallisce se lo
// stesso numero compare più di una volta.
// ─────────────────────────────────────────────────────────────────────────────

const ARCHIVIO = "docs/ARCHIVIO-CODA-26-AGOSTO.md";

const numeriDiVoce = (testo: string): { voce: number; riga: number }[] => {
  const trovate: { voce: number; riga: number }[] = [];
  testo.split("\n").forEach((riga, indice) => {
    const m = riga.match(/^\|\s*(\d+)\s*\|/);
    if (m) trovate.push({ voce: Number(m[1]), riga: indice + 1 });
  });
  return trovate;
};

test("l'archivio della coda non contiene voci duplicate", () => {
  const testo = readFileSync(ARCHIVIO, "utf8");
  const voci = numeriDiVoce(testo);
  assert.ok(voci.length > 0, "l'archivio non ha più righe-voce: il file è cambiato in modo non previsto");

  const contatore = new Map<number, number[]>();
  for (const { voce, riga } of voci) {
    const righe = contatore.get(voce) ?? [];
    righe.push(riga);
    contatore.set(voce, righe);
  }
  const doppioni = [...contatore.entries()].filter(([, righe]) => righe.length > 1);
  assert.deepEqual(
    doppioni,
    [],
    `voci duplicate in ${ARCHIVIO}: ${doppioni.map(([voce, righe]) => `voce ${voce} alle righe ${righe.join(", ")}`).join("; ")}`,
  );
});
