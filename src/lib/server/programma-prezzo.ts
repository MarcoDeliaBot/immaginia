import { stripe } from "@/lib/stripe";
import { programmaDopoIlPrimoAnno } from "@/features/prezzi/passaggio-fascia";
import type { FasePro, Periodicita, Piano } from "@/features/prezzi/listino";

// ─────────────────────────────────────────────────────────────────────────────
// PROGRAMMARE IL RINCARO SU STRIPE (8/8, blocco 4)
//
// La decisione — chi cambia prezzo, quando, verso quale — sta tutta in
// `features/prezzi/passaggio-fascia.ts`, che è puro e ha le sue prove. Qui c'è
// solo la telefonata a Stripe.
//
// ── ⚠️ QUESTA PARTE NON È STATA PROVATA CONTRO STRIPE VERO, E VA DETTO ──
// Su questo computer non ci sono chiavi di Stripe, e i prezzi veri non esistono
// ancora: vanno creati nel pannello, ed è un passo che tocca a Marco. Quindi
// quello che segue è scritto sulla forma documentata delle «Subscription
// Schedules», **non** su una risposta osservata.
//
// Come si verifica davvero, quando i prezzi esisteranno — e va fatto **prima**
// di accendere i pagamenti:
//   1. In modalità test, comprare un Pro mensile a prezzo pieno.
//   2. Controllare che sull'abbonamento compaia un programma con due fasi, la
//      prima da dodici giri.
//   3. Con un «test clock» spostare l'orologio di tredici mesi e verificare che
//      la fattura numero tredici sia di 8,90 e non di 7,90.
// Senza il punto 3 il rincaro resta un'intenzione. È scritto anche nel prompt
// per CoWork.
//
// ── PERCHÉ NON PUÒ FALLIRE RUMOROSAMENTE ──
// Chi chiama sta elaborando un pagamento **già incassato**. Se la
// programmazione non riesce, l'abbonamento deve restare registrato lo stesso: il
// cliente resterebbe al prezzo del primo anno più a lungo del dovuto, che è un
// errore che costa qualche euro a noi. Perdere l'abbonamento costerebbe il
// cliente. Fra i due non c'è partita, e la scelta è scritta qui perché è la
// stessa domanda che si ripresenta in ogni ramo di questo webhook.
// ─────────────────────────────────────────────────────────────────────────────

export type EsitoProgramma =
  | { esito: "programmato"; giri: number }
  | { esito: "non-serve" }
  | { esito: "gia-programmato" }
  | { esito: "fallito"; motivo: string };

/**
 * Programma il passaggio dal prezzo del primo anno a quello di rinnovo.
 *
 * Non lancia mai: torna sempre un esito, perché chi chiama sta elaborando un
 * pagamento e non deve cadere per questo.
 */
export const programmaIlRincaro = async (
  subscriptionId: string,
  fascia: { piano: Piano; periodicita: Periodicita; fase: FasePro },
  // VOCE 100 (lettera 222): i giri restanti, se il checkout li ha scritti.
  giri?: number,
): Promise<EsitoProgramma> => {
  const programma = programmaDopoIlPrimoAnno(process.env, fascia, giri);
  if (!programma) return { esito: "non-serve" };

  try {
    // `from_subscription` crea un programma che ricalca l'abbonamento com'è
    // adesso: una fase sola, che parte da quando è partito lui. Serve per due
    // motivi — si riparte dalla data giusta invece di inventarla, e se un
    // programma esiste già Stripe rifiuta, che è esattamente il comportamento
    // che vogliamo (non se ne creano due).
    const creato = await stripe.subscriptionSchedules.create({
      from_subscription: subscriptionId,
    });

    const inizio = creato.phases[0]?.start_date;
    if (!inizio) return { esito: "fallito", motivo: "il programma nasce senza una data d'inizio" };

    await stripe.subscriptionSchedules.update(creato.id, {
      // ⚠️ `release`: quando il programma finisce, l'abbonamento **continua** per
      // conto suo. Il valore predefinito di Stripe è cancellarlo, e sarebbe il
      // guasto peggiore immaginabile — un cliente che paga regolarmente e a cui
      // l'abbonamento sparisce da solo dopo un anno.
      end_behavior: "release",
      phases: [
        {
          items: [{ price: programma.fasi[0].priceId, quantity: 1 }],
          start_date: inizio,
          iterations: programma.fasi[0].giri,
        },
        {
          // L'ultima fase non ha una durata: è quella che non finisce.
          items: [{ price: programma.fasi[1].priceId, quantity: 1 }],
        },
      ],
    });

    return { esito: "programmato", giri: programma.giriPrimaFase };
  } catch (e) {
    const messaggio = e instanceof Error ? e.message : String(e);
    // Stripe rifiuta se l'abbonamento ha già un programma. Non è un guasto: è la
    // riconsegna di un evento, o un secondo tentativo, e va distinta da un
    // errore vero — altrimenti nei log sembra che qualcosa si rompa ogni volta.
    if (/already (has|been) .*schedule/i.test(messaggio) || /subscription_schedule/i.test(messaggio)) {
      return { esito: "gia-programmato" };
    }
    return { esito: "fallito", motivo: messaggio.slice(0, 200) };
  }
};
