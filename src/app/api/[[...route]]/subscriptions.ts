import Stripe from "stripe";
import { Hono } from "hono";
import { eq } from "drizzle-orm";
import { verifyAuth } from "@hono/auth-js";

import {
  DAY_IN_MS,
  GIORNI_TOLLERANZA,
  eNonPagato,
  permessiAbbonamento,
  statoAbbonamento,
} from "@/features/subscriptions/lib";
import { sendPaymentFailedEmail } from "@/lib/send-email";

import { stripe } from "@/lib/stripe";
import { db } from "@/db/drizzle";
import { subscriptions, users } from "@/db/schema";

const app = new Hono()
  .post("/billing", verifyAuth(), async (c) => {
    const auth = c.get("authUser");

    if (!auth.token?.id) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const [subscription] = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.userId, auth.token.id));

    if (!subscription) {
      return c.json({ error: "No subscription found" }, 404);
    }

    const session = await stripe.billingPortal.sessions.create({
      customer: subscription.customerId,
      return_url: `${process.env.NEXT_PUBLIC_APP_URL}`,
    });

    if (!session.url) {
      return c.json({ error: "Failed to create session" }, 400);
    }

    return c.json({ data: session.url });
  })
  .get("/current", verifyAuth(), async (c) => {
    const auth = c.get("authUser");

    if (!auth.token?.id) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    // Beta aperta (decisione Marco 20/7): tutti gli utenti registrati possono
    // provare ogni funzione e far emergere bug. Per chiuderla in futuro basta
    // BETA_OPEN_ACCESS=false, senza modificare il codice o perdere Stripe.
    if (process.env.BETA_OPEN_ACCESS !== "false") {
      return c.json({ data: { ...permessiAbbonamento("attivo"), beta: true } });
    }

    // Eventuale allowlist proprietario / early-adopter, solo da ambiente.
    const ownerEmails = (process.env.OWNER_EMAILS ?? "")
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean);
    let email = auth.token.email?.toLowerCase();
    // Se il token non porta l'email, la leggo dal DB tramite l'id utente
    if (!email && auth.token.id) {
      const [u] = await db
        .select({ email: users.email })
        .from(users)
        .where(eq(users.id, auth.token.id));
      email = u?.email?.toLowerCase();
    }

    if (email && ownerEmails.includes(email)) {
      return c.json({ data: permessiAbbonamento("attivo") });
    }

    const [subscription] = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.userId, auth.token.id));

    // I permessi li decide il SERVER e il client li applica, non li ricalcola:
    // due regole nello stesso prodotto prima o poi dicono cose diverse. E' la
    // lezione di `canMoveTo` sulla Bacheca (25/7), scritta li' e valida qui.
    const stato = statoAbbonamento(subscription);

    return c.json({
      data: {
        ...subscription,
        ...permessiAbbonamento(stato),
      },
    });
  })
  .post("/checkout", verifyAuth(), async (c) => {
    const auth = c.get("authUser");

    if (!auth.token?.id) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    // ── I MESI GUADAGNATI DIVENTANO SCONTO (30/7, punto 1) ────────────────
    // Chi ha portato amici o mandato segnalazioni accettate ha maturato dei
    // MESI. Qui diventano un coupon Stripe al 100% per quel numero di mesi:
    // e' l'unico modo di regalare un mese senza toccare i soldi veri, e senza
    // la contabilita' che un premio in denaro porterebbe con se'.
    //
    // Il coupon si crea AL MOMENTO e vale una volta sola: un coupon
    // riutilizzabile e' un codice che gira, e un codice che gira non e' piu'
    // un premio — e' uno sconto per chiunque lo trovi.
    //
    // Tutto in un `try`: se la creazione fallisce si va al checkout SENZA
    // sconto. Bloccare un pagamento per non essere riusciti a fare un regalo
    // sarebbe il baratto sbagliato — i mesi restano contati e si applicano al
    // rinnovo dopo.
    let sconto: { coupon: string }[] | undefined;

    // ── 1 EURO IL PRIMO MESE PER CHI E' ENTRATO CON UN CODICE ──
    // Confermato da Marco il 30/7. Vale UNA volta e solo per chi non ha ancora
    // pagato: e' il suo primo mese, non uno sconto ricorrente.
    //
    // Viene PRIMA dei mesi guadagnati e li esclude a vicenda — Stripe applica
    // un coupon solo per sessione, e sommarli non avrebbe senso: chi ha mesi
    // guadagnati li usa interi, chi entra su invito paga un euro. Dare la
    // precedenza al primo mese sarebbe peggio: brucerebbe un premio da dodici
    // mesi per risparmiarne sei euro.
    try {
      const { statoPremi } = await import("@/lib/server/premi");
      const { mesiTotali } = await import("@/features/premi/premi");
      const { PREZZO_MESE } = await import("@/features/prezzi/prezzi");
      const stato = await statoPremi(auth.token.id);
      const conMesi = mesiTotali(stato.invitatiPaganti, stato.segnalazioniAccettate) > 0;
      if (stato.haUsatoUnCodice && !conMesi) {
        const coupon = await stripe.coupons.create({
          // In centesimi, e mai negativo: se un giorno il prezzo scendesse
          // sotto l'euro, uno sconto piu' grande del prezzo e' un errore di
          // Stripe — meglio nessuno sconto che una sessione che non si apre.
          amount_off: Math.max(1, Math.round((PREZZO_MESE - 1) * 100)),
          currency: "eur",
          duration: "once",
          max_redemptions: 1,
          name: "Primo mese a 1 € — invito",
          metadata: { userId: auth.token.id, motivo: "invito" },
        });
        sconto = [{ coupon: coupon.id }];
      }
    } catch {}

    try {
      const { statoPremi } = await import("@/lib/server/premi");
      const { mesiTotali } = await import("@/features/premi/premi");
      const stato = await statoPremi(auth.token.id);
      const mesi = mesiTotali(stato.invitatiPaganti, stato.segnalazioniAccettate);
      if (mesi > 0 && !sconto) {
        const coupon = await stripe.coupons.create({
          percent_off: 100,
          duration: "repeating",
          duration_in_months: mesi,
          max_redemptions: 1,
          name: `Premi Immaginia — ${mesi} mesi`,
          metadata: { userId: auth.token.id, mesi: String(mesi) },
        });
        sconto = [{ coupon: coupon.id }];
      }
    } catch {}

    const session = await stripe.checkout.sessions.create({
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}?success=1`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}?canceled=1`,
      payment_method_types: ["card", "paypal"],
      mode: "subscription",
      billing_address_collection: "auto",
      customer_email: auth.token.email || "",
      line_items: [
        {
          price: process.env.STRIPE_PRICE_ID,
          quantity: 1,
        },
      ],
      ...(sconto ? { discounts: sconto } : {}),
      metadata: {
        userId: auth.token.id,
      },
    });

    const url = session.url;
    
    if (!url) {
      return c.json({ error: "Failed to create session" }, 400);
    }

    return c.json({ data: url });
  })
  .post(
    "/webhook",
    async (c) => {
      const body = await c.req.text();
      const signature = c.req.header("Stripe-Signature") as string;

      let event: Stripe.Event;

      try {
        event = stripe.webhooks.constructEvent(
          body,
          signature,
          process.env.STRIPE_WEBHOOK_SECRET!
        );
      } catch (error) {
        return c.json({ error: "Invalid signature" }, 400);
      }

      if (event.type === "checkout.session.completed") {
        const session = event.data.object as Stripe.Checkout.Session;

        if (!session?.metadata?.userId) {
          return c.json({ error: "Invalid session" }, 400);
        }

        const subscription = await stripe.subscriptions.retrieve(
          session.subscription as string,
        );

        await db
          .insert(subscriptions)
          .values({
            status: subscription.status,
            userId: session.metadata.userId,
            subscriptionId: subscription.id,
            customerId: subscription.customer as string,
            priceId: subscription.items.data[0].price.product as string,
            currentPeriodEnd: new Date(
              subscription.current_period_end * 1000
            ),
            createdAt: new Date(),
            updatedAt: new Date(),
          });

        // ── IL PREMIO MATURA QUI (30/7, punto 1) ──
        // E' l'unico momento che non si puo' simulare creando account: chi ha
        // usato un codice invito diventa premiante quando PAGA, non quando si
        // iscrive. Premiare le iscrizioni sarebbe un invito a creare account
        // finti; un abbonamento finto costa piu' del premio.
        //
        // In un `try` suo: se la tabella dei premi non esiste ancora (v31 non
        // eseguita), il pagamento deve registrarsi lo stesso. Perdere un
        // abbonamento per un premio e' il baratto sbagliato.
        try {
          const { segnaPagato } = await import("@/lib/server/premi");
          await segnaPagato(session.metadata.userId);
        } catch {}
      }

      // BUG CORRETTO (16/7): filtrava su subscriptions.id (chiave primaria
      // interna, un UUID nostro) invece di subscriptions.subscriptionId
      // (l'id "sub_..." che arriva da Stripe) — la WHERE non trovava MAI la
      // riga, quindi l'UPDATE era un no-op silenzioso. Risultato pratico:
      // dopo il primo pagamento andato a buon fine (l'INSERT iniziale in
      // checkout.session.completed), currentPeriodEnd non si aggiornava PIÙ
      // ad ogni rinnovo — un abbonato che paga regolarmente avrebbe perso
      // l'accesso Pro al mese successivo nonostante il pagamento riuscito.
      if (event.type === "invoice.payment_succeeded") {
        const invoice = event.data.object as Stripe.Invoice;
        if (!invoice.subscription) {
          // fattura non legata a un abbonamento (es. addebito una tantum): niente da sincronizzare
          return c.json(null, 200);
        }

        const subscription = await stripe.subscriptions.retrieve(
          invoice.subscription as string,
        );

        await db
          .update(subscriptions)
          .set({
            status: subscription.status,
            currentPeriodEnd: new Date(
              subscription.current_period_end * 1000,
            ),
            updatedAt: new Date(),
          })
          .where(eq(subscriptions.subscriptionId, subscription.id));
      }

      // NUOVI (16/7): senza questi due eventi, il nostro DB non veniva MAI
      // informato quando Stripe cambia stato dell'abbonamento al di fuori di
      // un pagamento riuscito — in pratica un utente che cancella
      // dal Billing Portal (o un pagamento che fallisce in modo definitivo)
      // avrebbe mantenuto l'accesso Pro per sempre, perché currentPeriodEnd
      // restava fermo all'ultimo rinnovo pagato.
      // ───────────────────────────────────────────────────────────────────
      // L'ADDEBITO FALLITO: l'evento che non ascoltava nessuno (30/7)
      //
      // Prima di oggi non era gestito da nessuna parte: non lo sapeva chi paga,
      // non lo sapevamo noi. Il primo segnale sarebbe stato l'abbonamento che
      // sparisce settimane dopo — se Stripe e' configurato per cancellare;
      // altrimenti nemmeno quello.
      //
      // LA GUARDIA SUL `WHERE` NON E' UN DETTAGLIO. Stripe ritenta per
      // settimane e a ogni tentativo rimanda questo evento. Siccome i tre
      // giorni di tolleranza si contano da `updatedAt`, riscriverlo a ogni
      // tentativo renderebbe la tolleranza **infinita**, in silenzio. Quindi si
      // scrive SOLO se lo stato non era gia' uno di quelli non pagati: la data
      // resta quella del primo guasto, che e' l'unica che significhi qualcosa.
      // ───────────────────────────────────────────────────────────────────
      if (event.type === "invoice.payment_failed") {
        const invoice = event.data.object as Stripe.Invoice;
        if (!invoice.subscription) return c.json(null, 200);

        const [prima] = await db
          .select()
          .from(subscriptions)
          .where(eq(subscriptions.subscriptionId, invoice.subscription as string));

        if (prima && !eNonPagato(prima.status)) {
          await db
            .update(subscriptions)
            .set({ status: "past_due", updatedAt: new Date() })
            .where(eq(subscriptions.subscriptionId, invoice.subscription as string));

          // Si avvisa SUBITO, ed e' il motivo per cui la tolleranza serve: nove
          // volte su dieci e' una carta scaduta, non una persona che se ne va.
          // Se la mail non parte non si annulla niente: l'accesso e' gia' stato
          // aggiornato, e un errore di posta non deve diventare un errore di
          // fatturazione.
          try {
            const [utente] = await db
              .select({ email: users.email, name: users.name })
              .from(users)
              .where(eq(users.id, prima.userId));
            if (utente?.email) {
              await sendPaymentFailedEmail({
                to: utente.email,
                nome: utente.name ?? null,
                giorni: GIORNI_TOLLERANZA,
              });
            }
          } catch (errore) {
            console.error("[stripe] avviso di pagamento fallito non spedito", errore);
          }
        }
      }

      if (event.type === "customer.subscription.updated") {
        const subscription = event.data.object as Stripe.Subscription;

        const [prima] = await db
          .select()
          .from(subscriptions)
          .where(eq(subscriptions.subscriptionId, subscription.id));

        // `updatedAt` e' l'ancora dei tre giorni di tolleranza: si tocca solo
        // se lo stato CAMBIA davvero. Stripe manda questo evento anche mentre
        // ritenta l'addebito, e rinfrescare la data ad ogni giro allungherebbe
        // la tolleranza all'infinito senza che nessuno se ne accorga.
        const statoCambiato = prima?.status !== subscription.status;
        const restaNonPagato = eNonPagato(prima?.status) && eNonPagato(subscription.status);

        await db
          .update(subscriptions)
          .set({
            status: subscription.status,
            priceId:
              (subscription.items.data[0]?.price.product as string) ??
              undefined,
            currentPeriodEnd: new Date(
              subscription.current_period_end * 1000,
            ),
            ...(statoCambiato && !restaNonPagato ? { updatedAt: new Date() } : {}),
          })
          .where(eq(subscriptions.subscriptionId, subscription.id));
      }

      if (event.type === "customer.subscription.deleted") {
        const subscription = event.data.object as Stripe.Subscription;

        // FIX (verifica indipendente 16/7): checkIsActive() decide l'accesso
        // SOLO guardando currentPeriodEnd + 1 giorno di grazia (mai
        // "status") — impostare qui solo status:"canceled" non revoca nulla
        // in pratica. Su una cancellazione IMMEDIATA (non "a fine periodo",
        // quella la gestisce già customer.subscription.updated lasciando
        // currentPeriodEnd invariato fino alla scadenza pagata) Stripe non
        // tocca current_period_end, quindi senza questo l'utente avrebbe
        // tenuto Pro fino al rinnovo mai arrivato — settimane, non "per
        // sempre" ma comunque un buco reale. Portiamo currentPeriodEnd
        // indietro di ALMENO un giorno di grazia (non basta "ora": il
        // giorno di grazia lo riporterebbe comunque attivo) così il
        // controllo a data già esistente nega l'accesso da subito, senza
        // insegnare a checkIsActive() un secondo criterio (status) da
        // tenere sincronizzato ovunque.
        await db
          .update(subscriptions)
          .set({
            status: "canceled",
            currentPeriodEnd: new Date(Date.now() - DAY_IN_MS - 1_000),
            updatedAt: new Date(),
          })
          .where(eq(subscriptions.subscriptionId, subscription.id));
      }

      return c.json(null, 200);
    },
  );

export default app;
