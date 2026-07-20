import Stripe from "stripe";
import { Hono } from "hono";
import { eq } from "drizzle-orm";
import { verifyAuth } from "@hono/auth-js";

import { checkIsActive, DAY_IN_MS } from "@/features/subscriptions/lib";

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
      return c.json({ data: { active: true, beta: true } });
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
      return c.json({ data: { active: true } });
    }

    const [subscription] = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.userId, auth.token.id));

    const active = checkIsActive(subscription);

    return c.json({
      data: {
        ...subscription,
        active,
      },
    });
  })
  .post("/checkout", verifyAuth(), async (c) => {
    const auth = c.get("authUser");

    if (!auth.token?.id) {
      return c.json({ error: "Unauthorized" }, 401);
    }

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
      if (event.type === "customer.subscription.updated") {
        const subscription = event.data.object as Stripe.Subscription;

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
            updatedAt: new Date(),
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
