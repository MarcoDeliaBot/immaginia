// ─────────────────────────────────────────────────────────────────────────────
// LA CORSA CHE RACCOGLIE LE PRENOTAZIONI RIMASTE INDIETRO (8/8)
//
// Stessa serratura della corsa del cestino, e per la stessa ragione: e' una
// rotta raggiungibile da Internet che tocca i contatori dello spazio. Senza
// `CRON_SECRET` **non lavora**, invece di lavorare senza protezione.
//
// ⚠️ QUESTA ROTTA NON CANCELLA NIENTE. Al massimo conferma prenotazioni la cui
// scrittura e' arrivata davvero, e annulla quelle la cui richiesta non e' mai
// partita (`inviata_il IS NULL`, un fatto scritto nel nostro database prima di
// qualunque chiamata di rete). Su R2 non tocca un byte.
//
// ── ⚠️ LA CADENZA E' GIORNALIERA, E NON E' UNA PREFERENZA ──
// Il piano **Hobby** di Vercel ammette lavori pianificati **una volta al
// giorno**: un'espressione piu' frequente **fa fallire il deploy**, non degrada
// in silenzio (verificato sulla documentazione Vercel il 8/8). Finche' non e'
// accertato che il progetto stia su Pro, `0 3 * * *` e' l'unica scrittura che
// si deploya su entrambi i piani.
// ─────────────────────────────────────────────────────────────────────────────
import { timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";

import { raccogli } from "@/lib/server/storage-raccoglitore";

export const dynamic = "force-dynamic";
/**
 * Duecento prenotazioni con una HEAD ciascuna non stanno in dieci secondi.
 * ⚠️ Deve restare BEN SOTTO i 15 minuti dopo cui una corsa viene dichiarata
 * morta e il posto liberato, o due corse potrebbero sovrapporsi.
 */
export const maxDuration = 60;

const uguali = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

export const GET = async (richiesta: Request) => {
  const atteso = process.env.CRON_SECRET;
  if (!atteso) {
    return NextResponse.json(
      {
        ok: false,
        errore:
          "CRON_SECRET non e' configurata: la raccolta resta spenta finche' non c'e' una chiave.",
      },
      { status: 503 },
    );
  }

  const dato = richiesta.headers.get("authorization") ?? "";
  if (!uguali(dato, `Bearer ${atteso}`)) {
    return NextResponse.json({ ok: false, errore: "non autorizzato" }, { status: 401 });
  }

  return NextResponse.json(await raccogli("cron"));
};
