// ─────────────────────────────────────────────────────────────────────────────
// QUANTI ABBONATI ATTIVI CI SONO, ADESSO (10/8)
//
// È il numero da cui dipende la capacità del prodotto: bacino gratuito **più**
// lo spazio (e le operazioni AI) venduti a ogni abbonato attivo.
//
// ── ⚠️ SI CONTA, NON SI ACCUMULA — ED È LA RICHIESTA DI MARCO ──
// «Gestisci correttamente rinnovi, passaggi di piano, cancellazioni e rimborsi,
// così la capacità impegnata cresce e diminuisce senza duplicazioni.»
//
// La forma che rende vera quella frase **senza scrivere una riga per ognuno dei
// quattro casi** è contare lo stato di adesso invece di sommare eventi:
//   · un **rinnovo** sposta `currentPeriodEnd` → la riga resta attiva, il conto
//     non cambia, e non c'è niente da incrementare due volte se Stripe
//     riconsegna l'evento;
//   · un **passaggio di piano** cambia `priceId` → la stessa persona smette di
//     contare come Pro e comincia a contare come Ultra, in un colpo solo;
//   · una **disdetta** porta `currentPeriodEnd` nel passato → esce da sola,
//     il giorno giusto, senza che nessuno debba ricordarsi di sottrarre;
//   · un **rimborso** che chiude l'abbonamento fa la stessa cosa.
// Un contatore incrementale avrebbe richiesto quattro correzioni, e sarebbe
// andato in deriva alla prima consegna doppia — senza che nessuno sapesse di
// quanto.
//
// ⚠️ **`DISTINCT ON ("userId")` non è un abbellimento.** La tabella
// `subscription` non ha un vincolo di unicità sull'utente, e un riabbonamento
// può lasciarne due: senza questa riga la stessa persona porterebbe capacità
// due volte. Si tiene la più recente per `updatedAt`.
//
// ── PERCHÉ C'È UNA CACHE ──
// Questo conto sta sul percorso di **ogni** caricamento. Trenta secondi di
// memoria tolgono una lettura per file senza cambiare niente di sostanziale:
// un abbonamento nato adesso porta la sua capacità mezzo minuto dopo, e nel
// frattempo chi l'ha comprato è comunque esente dal bacino (`esenteDalBacino`).
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";
import { pianoDaPrezzoIn } from "@/features/prezzi/listino-prezzi";
import { statoAbbonamento } from "@/features/subscriptions/lib";
import type { AbbonatiAttivi } from "@/features/storage/capacita";

const VALIDA_PER_MS = 30_000;

let memoria: { quando: number; dati: AbbonatiAttivi } | null = null;

/** Azzera la memoria: serve alle prove e al pannello, che vuole il dato fresco. */
export const dimenticaAbbonatiAttivi = (): void => {
  memoria = null;
};

const conta = async (adesso: number): Promise<AbbonatiAttivi> => {
  const r = await db.execute(sql`
    SELECT DISTINCT ON ("userId")
           "userId", "priceId", "status", "currentPeriodEnd", "updatedAt"
      FROM "subscription"
     ORDER BY "userId", "updatedAt" DESC NULLS LAST
  `);
  let pro = 0;
  let ultra = 0;
  for (const riga of rowsOf(r)) {
    const stato = statoAbbonamento(
      {
        priceId: riga.priceId ? String(riga.priceId) : null,
        currentPeriodEnd: riga.currentPeriodEnd
          ? new Date(String(riga.currentPeriodEnd))
          : null,
        status: riga.status ? String(riga.status) : null,
        updatedAt: riga.updatedAt ? new Date(String(riga.updatedAt)) : null,
      },
      adesso,
    );
    // ⚠️ Si contano SOLO gli attivi. Uno «scaduto» non porta capacità: la sua
    // roba resta in giro finche' non la si toglie, ed e' giusto che pesi sul
    // bacino invece che su una capacità che nessuno sta più pagando.
    if (stato !== "attivo") continue;
    const piano = pianoDaPrezzoIn(process.env, riga.priceId ? String(riga.priceId) : null);
    if (piano === "ultra") ultra += 1;
    else if (piano === "pro") pro += 1;
  }
  return { pro, ultra };
};

/**
 * Gli abbonati attivi, per piano.
 *
 * ⚠️ Se il database non risponde torna **zero abbonati**, cioè la capacità del
 * solo bacino gratuito. È il verso prudente sulla bolletta, e non fa male a chi
 * paga: un abbonato dentro la sua quota non passa comunque dal controllo
 * complessivo (`esenteDalBacino`). Il verso opposto — inventare abbonati che
 * non ci sono — aprirebbe capacità che nessuno ha comprato.
 */
export const abbonatiAttivi = async (
  adesso: number = Date.now(),
): Promise<AbbonatiAttivi> => {
  if (memoria && adesso - memoria.quando < VALIDA_PER_MS) return memoria.dati;
  try {
    const dati = await conta(adesso);
    memoria = { quando: adesso, dati };
    return dati;
  } catch (e) {
    console.error("[capacita] conteggio abbonati fallito, resto al bacino gratuito", e);
    return { pro: 0, ultra: 0 };
  }
};
