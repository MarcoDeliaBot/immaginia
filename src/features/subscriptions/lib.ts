import { subscriptions } from "@/db/schema";

// Esportata (16/7): serve anche al webhook Stripe per azzerare
// deliberatamente l'accesso su customer.subscription.deleted — vedi
// subscriptions.ts, altrimenti il giorno di grazia qui sotto lascerebbe
// comunque un giorno di accesso Pro dopo una cancellazione esplicita.
export const DAY_IN_MS = 86_400_000;

export const checkIsActive = (
  subscription: typeof subscriptions.$inferSelect,
) => {
  let active = false;

  if (
    subscription &&
    subscription.priceId &&
    subscription.currentPeriodEnd
  ) {
    active = subscription.currentPeriodEnd.getTime() + DAY_IN_MS > Date.now();
  }

  return active;
};
