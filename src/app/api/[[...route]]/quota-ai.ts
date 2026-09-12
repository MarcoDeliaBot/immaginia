// ─────────────────────────────────────────────────────────────────────────────
// QUANTE OPERAZIONI AI MI RESTANO QUESTO MESE (voce 88, 8/8).
//
// Una rotta sola, che risponde a una domanda sola — la stessa forma di
// `/api/spazio`, e per la stessa ragione: il riquadro nell'account deve poter
// mostrare un limite **prima** che qualcuno lo incontri. «Un limite che si
// scopre il giorno in cui si incontra è un limite che fa arrabbiare» sta
// scritto sopra `spazio-card.tsx` dal 31/7, e vale identico qui.
//
// ⚠️ IL NUMERO LO CALCOLA `statoQuota`, LA STESSA FUNZIONE CHE BLOCCA. Se la
// barra e il blocco facessero due conti diversi, il caso in cui divergono è
// precisamente quello che rovina la giornata a qualcuno: la barra dice «te ne
// restano tre» e il pulsante risponde «hai finito». Chi guarda non pensa «c'è
// un difetto», pensa che gli sia stato tolto qualcosa.
// ─────────────────────────────────────────────────────────────────────────────
import { Hono } from "hono";
import { verifyAuth } from "@hono/auth-js";

import { statoQuota, statoQuotaGiorno } from "@/features/ai/quota";
import { consumoDelGiorno, consumoDelMese } from "@/lib/server/consumo-ai";
import { tettoAiDi, tettoAiGiornoDi } from "@/lib/server/quota-persona";
import { pianoPerLeQuote } from "@/lib/server/abbonamento";

const app = new Hono().get("/", verifyAuth(), async (c) => {
  const me = c.get("authUser").token?.id;
  if (!me) return c.json({ error: "Unauthorized" }, 401);
  // Il piano che PAGA, non quello della beta aperta: durante la beta
  // `puoUsareIlPro` dice sì a chiunque, e mostrare 400 operazioni a un account
  // gratuito per poi fermarlo a 40 sarebbe la peggiore delle due bugie. È la
  // stessa distinzione già scritta in `/api/spazio`.
  const piano = await pianoPerLeQuote(me, c.get("authUser").token?.email);
  // VOCE 162: accanto al mese, la finestra corta. Stessa legge del blocco:
  // la barra dice «quante te ne restano OGGI» con la stessa funzione che poi
  // ferma il pulsante — se divergono, qualcuno si vede togliere qualcosa.
  const [mese, giorno, tetto, tettoGiorno] = await Promise.all([
    consumoDelMese(me),
    consumoDelGiorno(me),
    // VOCE 161 (lettera 218): la barra passa dal LETTORE UNICO — mostra anche
    // i regali del superuser e il freno dell'admin, non solo il piano.
    tettoAiDi(me, piano),
    // VOCE 161 T2 (lettera 269): anche il tetto giornaliero dal lettore unico.
    tettoAiGiornoDi(me, piano),
  ]);
  return c.json({
    data: { ...statoQuota(mese, piano, tetto), piano, giorno: statoQuotaGiorno(giorno, piano, tettoGiorno) },
  });
});

export default app;
