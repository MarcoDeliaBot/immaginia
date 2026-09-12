import Stripe from "stripe";
import { Hono } from "hono";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { fasciaDaPriceIdIn, risolviPrezzoIn } from "@/features/prezzi/listino-prezzi";
import { preavvisoDellaRiga } from "@/features/prezzi/preavviso";
import { faseDovuta } from "@/features/prezzi/fase-dovuta";
import { primaAttivazionePagata } from "@/lib/server/prima-attivazione";
import { postiPromo } from "@/lib/server/promo";
import { indirizzoApp } from "@/lib/indirizzo-app";
import { messaggioRifiuto, venditaConsentitaA } from "@/lib/server/vendite-guardia";
import { legaConsensoAllaSessione, scriviConsenso } from "@/lib/server/consenso-ordine";
import { CODICI_LINGUA } from "@/lib/i18n/lingue";
import { localeStripe } from "@/features/legal/locale-stripe";

import {
  DAY_IN_MS,
  GIORNI_TOLLERANZA,
  eNonPagato,
  permessiAbbonamento,
  permessiCorrenti,
  statoAbbonamento,
} from "@/features/subscriptions/lib";
import { pianoDi } from "@/lib/server/abbonamento";
import { sendPaymentFailedEmail } from "@/lib/send-email";

import { stripe } from "@/lib/stripe";
import { db } from "@/db/drizzle";
import { assegnazioniCorrenti } from "@/lib/server/assegna-piano";
import {
  chiaviDi,
  dataFinePeriodo,
  idAbbonamentoDi,
} from "@/features/subscriptions/stripe-payload";
import { subscriptions, users } from "@/db/schema";
import {
  cancellazionePiuRecente,
  soggettoDi,
  liberaEvento,
  prenotaEvento,
} from "@/lib/server/stripe-idempotenza";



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
      // ── 151: il 404 HA DUE CAUSE, e una non è un errore ──────────────────
      // Chi ha un piano ASSEGNATO A MANO (voce 66, assegna-piano) non ha
      // nessuna riga di abbonamento: per definizione. Per lui il portale
      // Stripe non ha senso — e il 404 generico sembrava un difetto del sito.
      // Se c'è un'assegnazione, lo diciamo con un codice suo (409) e NON
      // tocciamo Stripe. È una lettura in più solo su questo percorso.
      const [assegnazione] = await assegnazioniCorrenti([auth.token.id]).catch(() => []);
      if (assegnazione) {
        return c.json(
          {
            error: "piano-assegnato",
            piano: assegnazione.piano,
            ...(assegnazione.scadeIl ? { scadeIl: assegnazione.scadeIl } : {}),
          },
          409,
        );
      }
      return c.json({ error: "No subscription found" }, 404);
    }

    const session = await stripe.billingPortal.sessions.create({
      customer: subscription.customerId,
      return_url: indirizzoApp(),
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
      // La fonte esce col resto (voce 92, tranche 2): la scheda del piano su
      // /account distingue il regalo della beta da un abbonamento, e farlo
      // sapere al client è l'intero scopo di questa tranche.
      return c.json({
        data: { ...permessiAbbonamento("attivo"), fonte: "beta" as const, beta: true },
      });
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
      return c.json({
        data: { ...permessiAbbonamento("attivo"), fonte: "allowlist" as const },
      });
    }

    const [subscription] = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.userId, auth.token.id));

    // I permessi li decide il SERVER e il client li applica, non li ricalcola:
    // due regole nello stesso prodotto prima o poi dicono cose diverse. E' la
    // lezione di `canMoveTo` sulla Bacheca (25/7), scritta li' e valida qui.
    const stato = statoAbbonamento(subscription);

    // ── VOCE 102 (lettera 222): IL PREAVVISO DELL'AUMENTO IN /CURRENT ──
    // È calcolato dal 17/8 ma nessuna rotta lo restituiva. Il posto naturale
    // è qui: la stessa risposta che dice «attivo» dice anche «da questa data
    // costerà quello» — l'account può mostrarlo senza una richiesta sua.
    // VOCE 100 (lettera 260): la data dell'aumento deriva dalla PRIMA
    // attivazione (12 mesi), non dalla fine del periodo corrente. Senza
    // memoria il verso è prudente: null («non so quando», non «domani»).
    let preavviso: ReturnType<typeof preavvisoDellaRiga> = null;
    if (subscription) {
      try {
        const { primaAttivazionePagata } = await import("@/lib/server/prima-attivazione");
        const prima = await primaAttivazionePagata(
          auth.token.id,
          subscription.customerId,
        );
        preavviso = preavvisoDellaRiga(process.env, subscription, new Date(), prima);
      } catch {
        // il verso prudente: senza memoria il preavviso non si mostra
      }
    }
    // ── VOCE 92, TRANCHE 2: IL CLIENT LO SA ──────────────────────────────────
    // A beta chiusa la riga `subscription` da sola dice «scaduto» anche a chi
    // è coperto dalla promessa beta storica (o da un'assegnazione): qui sotto
    // passa il RISOLUTORE UNICO, così il browser vede `active: true` con la
    // `fonte` giusta lo stesso giorno in cui si mette `BETA_OPEN_ACCESS=false`,
    // invece di scoprirlo da 17 superfici chiuse e una scheda «Piano Gratis».
    // `email` può essere undefined se il token non la portava: a `pianoDi`
    // basta, la richiede solo per l'allowlist.
    const risolto = await pianoDi(auth.token.id, email);

    return c.json({
      data: {
        ...subscription,
        ...permessiCorrenti(stato, risolto),
        preavviso,
      },
    });
  })
  .post(
    "/checkout",
    verifyAuth(),
    // ── ⚠️ IL BROWSER MANDA UNA SCELTA, NON UN PREZZO (8/8, blocco 4) ────────
    // Fino a oggi questa era una POST **vuota**: nessun corpo, nessun
    // parametro, e il prezzo veniva da un'unica variabile scritta a mano dentro
    // `line_items`. Con tre piani e due periodicita' non bastava piu'.
    //
    // Quello che il browser puo' dire e' **solo** «quale piano» e «mensile o
    // annuale». Non un identificativo di prezzo, non una cifra, non una fascia:
    // se la fascia arrivasse da qui, chiunque sappia scrivere una parola in una
    // richiesta si regalerebbe la tariffa dei primi 500. La fascia la conta il
    // server, sotto.
    zValidator(
      "json",
      z.object({
        piano: z.enum(["pro", "ultra"]),
        periodicita: z.enum(["mensile", "annuale"]),
        // ── ⚠️ LE DUE SPUNTE, E SONO DUE FATTI DIVERSI (8/8) ────────────────
        // `obbligoDiPagare` è il riconoscimento dell'art. 51 comma 2: senza,
        // **il consumatore non è vincolato dal contratto**. È la sanzione più
        // dura del Codice del Consumo, e per questo qui è `literal(true)`: una
        // richiesta che non la porta non è un ordine valido, e viene rifiutata
        // dal validatore prima ancora di arrivare al codice.
        //
        // `attivazioneImmediata` è l'art. 51 comma 8, ed è **facoltativa**:
        // cambia solo che cosa si rimborsa in caso di recesso. Chi non la
        // spunta viene rimborsato per intero.
        obbligoDiPagare: z.literal(true),
        attivazioneImmediata: z.boolean(),
        // ── ⚠️ IN CHE LINGUA HA LETTO L'ORDINE (9/8) ────────────────────────
        // Questa il browser la può dire, e deve: è l'unico che sa in che lingua
        // era la pagina su cui il cliente ha spuntato le due caselle. Il server
        // non ha modo di ricavarla — non c'è nessuna colonna «lingua» su
        // `user`, e l'intestazione del browser dice le preferenze del
        // dispositivo, non la scelta fatta col selettore in alto.
        //
        // Non è un dato di comodo: la conferma d'ordine è un documento
        // contrattuale, e mandarla in una lingua che il cliente non ha mai
        // scelto vuol dire adempiere l'art. 51 comma 7 solo sulla carta.
        lingua: z.enum(CODICI_LINGUA),
      }),
    ),
    async (c) => {
    const auth = c.get("authUser");

    if (!auth.token?.id) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const { piano, periodicita, attivazioneImmediata, lingua } = c.req.valid("json");

    // ── ⚠️ LA CASSA SI APRE SOLO SE IL SERVER DICE DI SÌ (10/8) ──────────────
    // Prima di oggi qui non c'era **niente**: l'interruttore del lancio lo
    // guardava soltanto la pagina `/acquista`, cioè la protezione stava nella
    // grafica. Una richiesta scritta a mano da un account qualunque otteneva
    // una sessione di pagamento **live** mentre il sito dichiarava «non si può
    // comprare nulla».
    //
    // ⚠️ Sta **prima** di tutto il resto — prima dei premi, dei coupon, del
    // consenso, del cliente Stripe — perché ognuna di quelle righe scrive
    // qualcosa: un coupon creato, una riga di consenso, un cliente nuovo. Un
    // rifiuto che arriva dopo lascia in giro le tracce di un ordine che non
    // doveva nemmeno cominciare.
    const permesso = await venditaConsentitaA(auth.token.id, piano);
    if (!permesso.ok) {
      return c.json(
        { error: messaggioRifiuto(permesso.motivo), motivo: permesso.motivo },
        403,
      );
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
    // Quanti mesi questo buono consuma. Viaggia fino al webhook nei metadata:
    // e' li' che la spesa si scrive, e li' non c'e' piu' modo di ricavarla.
    let mesiPremio = 0;
    /** Il riferimento provvisorio della spesa prenotata: il webhook lo conferma, la scadenza lo libera. */
    let premioPrenotazione: string | null = null;
    /** L'id della riga di sconto prenotata (corsa 2): la scadenza della cassa la toglie. */
    let invitoPrenotazione: string | null = null;
    // VOCE 95: il codice di chi ha invitato, se lo sconto dell'invito parte.
    // Viaggia nei metadata fino al webhook, che consuma uno dei cinque slot
    // mensili DEL CODICE al pagamento — non alla cassa, perche' un carrello
    // abbandonato non deve bruciare un posto.
    let codiceInvito: string | null = null;

    // ── ⚠️ IL «PRIMO MESE A 1 €» È STATO TOLTO L'8/8, PER ORDINE DI MARCO ────
    // La correzione vincolante al mandato di lancio elimina tre cose dal
    // listino — 4,90 · 9,90 · «primo mese a 1 €» — e sostituisce l'ultima con
    // la promozione dei primi 500, che è **un prezzo**, non uno sconto.
    //
    // Non era solo una decisione commerciale: quel coupon era già rotto per
    // costruzione e sarebbe esploso il giorno del lancio. Calcolava lo sconto
    // come `PREZZO_MESE - 1`, cioè sulla fascia del primo anno, e con tre
    // fasce e due periodicità sbagliava in tre modi diversi. Sulla promozione
    // dei primi 500 lo sconto sarebbe stato **più grande del prezzo** e Stripe
    // avrebbe rifiutato la sessione: un pagamento che non si apre. Sull'annuale
    // avrebbe tolto 6,90 su 79 — che non è «il primo mese a 1 €».
    // Il commento diceva di aver previsto il caso, ma `Math.max(1, …)` protegge
    // solo dal negativo, non dallo sconto più grande del prezzo.

    // ── ⚠️ LA REGOLA NON STA PIÙ QUI DENTRO (8/8, blocco L5) ────────────────
    // La decisione «premio automatico oppure campo per il codice» è una riga
    // sola e vive in `features/premi/sconti.ts`, dove si può importare e
    // provare: questa rotta è `server-only`, quindi finché la condizione stava
    // scritta qui **nessuna prova poteva vederla**. Ci sono dentro due cose che
    // sbagliate costano soldi veri — il premio in mesi che non deve toccare
    // l'annuale, e il fatto che Stripe non accetta buono e campo insieme.
    //
    // ── ⚠️ E SI GUARDA IL SALDO, NON IL MATURATO (9/8) ──────────────────────
    // `mesiTotali` conta i meriti, e un merito non si consuma: chi ha portato
    // tre amici li ha portati per sempre. Fino al 9/8 era quello il numero che
    // arrivava qui, quindi lo stesso saldo si incassava **a ogni cassa aperta**
    // — disdici, riabbonati, e Stripe riceve un secondo buono da tre mesi. Il
    // tetto di dodici non lo ferma: e' un tetto sul saldo, non sul totale
    // incassato. `mesiDisponibili` sottrae quello che e' gia' stato speso.
    try {
      // ── ⚠️ LA LETTURA DEL SALDO E LA PRENOTAZIONE DELLA SPESA SUCCEDONO
      // NELLO STESSO ISTANTE, SOTTO LUCCHETTO (voce 289, tranche 0 della 248,
      // 3/9). Prima qui si leggeva `statoPremi` — col `db` di neon-http, fuori
      // da ogni transazione — e la spesa la scriveva il webhook DOPO il viaggio
      // della persona su Stripe: 24 ORE fra lettura e scrittura. Due casse
      // aperte insieme leggevano lo stesso saldo e ricevevano due buoni pieni
      // (misurato: `buoni=[3,3] regalati=6` su un saldo di 3; 189,60 € a
      // persona, ripetibili). Adesso `prenotaPremioAllaCassa` prende il lock
      // della persona, legge il saldo DENTRO la transazione, decide con la
      // stessa regola pura di prima e scrive una prenotazione nella stessa
      // transazione: la finestra e' zero. Il buono di Stripe resta FUORI dal
      // lock (una chiamata HTTP a terzi dentro un lock e' una fila che aspetta
      // un server altrui); se non nasce, la prenotazione si libera subito.
      // La regola resta `scontoAllaCassa` e il saldo resta `mesiDisponibili`:
      // cambia DOVE si leggono, non cosa dicono.
      const { prenotaPremioAllaCassa, annullaPrenotazionePremio } = await import("@/lib/server/premi");
      const { mesiDisponibili } = await import("@/features/premi/premi");
      const { scontoAllaCassa } = await import("@/features/premi/sconti");
      // ⚠️ In un oggetto e non in una `let`: la decisione nasce dentro la
      // chiusura del lucchetto, e TypeScript non segue le assegnazioni fatte
      // in una chiusura — restringerebbe la variabile al valore iniziale.
      const scelta: { decisione: ReturnType<typeof scontoAllaCassa> } = { decisione: { tipo: "campo" } };
      const prenotazione = await prenotaPremioAllaCassa(auth.token.id, (stato) => {
        const mesi = mesiDisponibili(
          stato.invitatiPaganti,
          stato.segnalazioniAccettate,
          stato.mesiSpesi,
        );
        const decisione = scontoAllaCassa({ mesiMaturati: mesi, periodicita });
        scelta.decisione = decisione;
        return decisione.tipo === "premio" ? decisione.mesi : 0;
      });
      const decisione = scelta.decisione;
      /** Vero solo se il buono e' nato davvero: decide chi passa al ramo dell'invito. */
      let premioConcesso = false;
      if (decisione.tipo === "premio" && prenotazione.mesi > 0 && prenotazione.riferimento) {
        try {
          const coupon = await stripe.coupons.create({
            percent_off: 100,
            duration: "repeating",
            duration_in_months: decisione.mesi,
            max_redemptions: 1,
            name: `Premi Immaginia — ${decisione.mesi} mesi`,
            metadata: { userId: auth.token.id, mesi: String(decisione.mesi) },
          });
          sconto = [{ coupon: coupon.id }];
          mesiPremio = decisione.mesi;
          premioPrenotazione = prenotazione.riferimento;
          premioConcesso = true;
        } catch (e) {
          // Il buono non e' nato: i mesi tornano al saldo ADESSO, non fra 24 ore.
          await annullaPrenotazionePremio(prenotazione.riferimento);
          throw e;
        }
      }
      // Se la regola diceva «premio» ma il lucchetto ha trovato il saldo gia'
      // prenotato da un'altra cassa, `premioConcesso` resta falso: e' esattamente
      // la corsa, chiusa dalla parte giusta — e questa cassa passa al ramo
      // dell'invito come una cassa senza premio, perche' lo e'.
      // ── LO SCONTO DELL'INVITO ALL'ANNUALE (voce 95, decisa da Marco il 28/8) ──
      // Solo se il premio non c'e' (uno sconto per persona, e quello maturato
      // vale il 100%), solo sull'ANNUALE (Marco: «se paga il mensile non ci
      // sono sconti aggiuntivi»), solo entro un mese dall'iscrizione e solo se
      // il codice di chi invita non ha gia' scontato 5 amici questo mese. Le
      // regole sono pure in `features/premi/sconti.ts` e hanno le loro prove;
      // qui c'e' solo la cassa: coupon a un uso, 20% della prima fattura
      // annuale, e se qualcosa alza si va avanti senza sconto.
      if (!premioConcesso) {
        const { scontoInvitoAnnuale, SCONTO_INVITO_PERCENTUALE } = await import(
          "@/features/premi/sconti"
        );
        const { usoInvito, giorniDiIscrizione, prenotaScontoInvito, annullaPrenotazioneSconto } = await import(
          "@/lib/server/premi"
        );
        const uso = await usoInvito(auth.token.id);
        if (uso) {
          const giorni = await giorniDiIscrizione(auth.token.id);
          // ── ⚠️ CORSA 2 (tranche 0 della 248, 3/9): `scontiDelMese` si leggeva
          // qui, fuori da ogni transazione, e la riga la scriveva il webhook
          // dopo Stripe. Cinque amici alle casse insieme leggevano tutti «4 su
          // 5». Adesso `prenotaScontoInvito` conta e scrive nello stesso
          // lucchetto — la chiave e' il CODICE, che e' cio' che ha il tetto — e
          // la regola `scontoInvitoAnnuale` resta pura: viene solo chiamata
          // dentro il lucchetto, col conteggio letto li'.
          const prenotazioneInvito = await prenotaScontoInvito(uso.codice, auth.token.id, (usati) =>
            scontoInvitoAnnuale({
              periodicita,
              haUso: true,
              iscrittoDaGiorni: giorni ?? Number.POSITIVE_INFINITY,
              scontiGiaUsatiQuestoMese: usati,
            }).tipo === "sconto",
          );
          if (prenotazioneInvito.concesso) {
            try {
              const coupon = await stripe.coupons.create({
                percent_off: SCONTO_INVITO_PERCENTUALE,
                duration: "once",
                max_redemptions: 1,
                name: "Invito Immaginia — 2 mesi extra sull'annuale",
                metadata: { userId: auth.token.id, codice: uso.codice },
              });
              sconto = [{ coupon: coupon.id }];
              codiceInvito = uso.codice;
              invitoPrenotazione = prenotazioneInvito.id;
            } catch (e) {
              // Il buono non e' nato: lo slot del mese torna al codice ADESSO.
              await annullaPrenotazioneSconto(prenotazioneInvito.id);
              throw e;
            }
          }
        }
      }
    } catch (e) {
      // ⚠️ QUESTO `catch` ERA VUOTO, ed era il piu' caro di tutti. `/beta`
      // promette «i mesi guadagnati li trovi gia' scontati alla cassa»: se
      // qualcosa qui dentro alza — la tabella dei premi non c'e', Neon
      // tossisce, l'`import()` va male — il cliente **paga il prezzo pieno con
      // i suoi mesi maturati in mano**, e l'unico che se ne accorge e' lui.
      // Non si blocca il pagamento per un regalo mancato, ma lo si SCRIVE.
      console.error("[premi] sconto NON applicato alla cassa:", auth.token.id, e);
    }

    // ── ⚠️ LA FASCIA LA DECIDE IL SERVER, CONTANDO I POSTI ───────────────────
    // `postiPromo()` legge quanti dei 500 sono presi. È una **previsione**, non
    // una prenotazione: fra qui e il pagamento l'utente può abbandonare il
    // carrello, e assegnare il posto adesso vorrebbe dire bruciarlo per un
    // carrello mai concluso. Il posto definitivo si assegna nel webhook, quando
    // il pagamento è avvenuto davvero — è la stessa scelta già fatta per il
    // premio referral, e c'è un cancello che la difende.
    const promo = piano === "pro" ? await postiPromo() : null;

    // ── RIUSARE IL CLIENTE STRIPE CHE ESISTE GIÀ ─────────────────────────────
    // Passando solo `customer_email`, Stripe crea un cliente NUOVO a ogni
    // sessione: al secondo acquisto nascono due clienti con la stessa email, e
    // il portale — che apre quello salvato in tabella — potrebbe finire su
    // quello sbagliato. Cioè «cambia piano» e «aggiorna la carta» lavorerebbero
    // su un cliente diverso da quello che paga. (Letto QUI anche per la
    // memoria della voce 100: il customerId sopravvive a un cambio email.)
    const [esistente] = await db
      .select({ customerId: subscriptions.customerId })
      .from(subscriptions)
      .where(eq(subscriptions.userId, auth.token.id));

    // ── ⚠️ LA FASCIA LA DECIDE IL SERVER, CONTANDO I POSTI ───────────────────
    // `postiPromo()` legge quanti dei 500 sono presi. È una **previsione**, non
    // una prenotazione: fra qui e il pagamento l'utente può abbandonare il
    // carrello, e assegnare il posto adesso vorrebbe dire bruciarlo per un
    // carrello mai concluso. Il posto definitivo si assegna nel webhook, quando
    // il pagamento è avvenuto davvero — è la stessa scelta già fatta per il
    // premio referral, e c'è un cancello che la difende.
    //
    // ── VOCE 100 (lettera 222): IL PREZZO INIZIALE NON RIPARTE ──
    // La fase esce da `faseDovuta`: con una prima attivazione pagata in
    // memoria, i dodici mesi NON ricominciano — chi disdice e riattiva non
    // riparte da 7,90 (né da 5,90). ⚠️ La memoria RILANCIA se il database tace:
    // ripiegare su «persona nuova» regalerebbe il prezzo di lancio a chi l'ha
    // già usato — e il checkout risponde 503, come per il consenso.
    const prima = piano === "pro"
      ? await primaAttivazionePagata(auth.token.id, esistente?.customerId ?? null)
      : null;
    const { fase: faseDecisa, giriRimasti } = faseDovuta({
      postiRimasti: promo?.rimasti,
      periodicita,
      primaAttivazione: prima,
      adesso: new Date(),
    });
    const fase = faseDecisa;

    const prezzo = risolviPrezzoIn(process.env, piano, periodicita, fase);
    // ⚠️ SI RIFIUTA, NON SI RIPIEGA. Se il prezzo di quella fascia non è
    // configurato, ripiegare su un altro vorrebbe dire far pagare a qualcuno
    // una cifra diversa da quella che ha appena letto sulla pagina. Un errore
    // chiaro è meglio di un addebito sbagliato.
    if (!prezzo) {
      return c.json(
        { error: "Prezzo non configurato", piano, periodicita, fase },
        400,
      );
    }

    // Quello che deve sopravvivere al giro su Stripe e tornare indietro nel
    // webhook. ⚠️ La **fascia** è la parte che conta: due clienti possono pagare
    // 5,90 per motivi diversi, e al rinnovo devono succedere due cose diverse.
    // ── ⚠️ IL CONSENSO SI SCRIVE PRIMA DI APRIRE LA CASSA ────────────────────
    // Non dopo, e non «se riesce». Aprire una sessione di pagamento senza aver
    // registrato il riconoscimento dell'obbligo di pagare vuol dire incassare
    // da un contratto a cui il consumatore **non e' vincolato** (art. 51 c.2).
    // Quindi qui NON c'e' un `try` che lascia passare: se la scrittura fallisce,
    // il checkout fallisce con lei. E' il verso opposto a quello dei premi, e la
    // ragione e' che il baratto e' opposto.
    // ⚠️ Il `try` NON lascia passare: rilancia con un nome. Serve solo a
    // distinguere «il consenso non si è scritto» da «Stripe ha rifiutato», che
    // fino al 10/8 uscivano tutti e due come `internal` — cioè come niente.
    let consensoId: string;
    try {
      consensoId = await scriviConsenso({
        userId: auth.token.id,
        piano,
        periodicita,
        fase,
        prezzoCentesimi: prezzo.centesimi,
        obbligoDiPagare: true,
        attivazioneImmediata,
        lingua,
      });
    } catch (e) {
      const dettaglio = e instanceof Error ? e.message : String(e);
      console.error("[ordine] consenso NON scritto:", auth.token.id, dettaglio);
      return c.json(
        {
          error: "consenso-non-scritto",
          ...(permesso.modo === "collaudo" ? { dettaglio: dettaglio.slice(0, 300) } : {}),
        },
        503,
      );
    }

    const nostriDati = {
      userId: auth.token.id,
      piano,
      periodicita,
      fase,
      consensoId,
      // ⚠️ Solo se c'e' davvero un buono: una chiave a «0» su ogni sessione
      // farebbe leggere al webhook una spesa che non esiste. E i metadata di
      // Stripe sono stringhe, sempre.
      ...(mesiPremio > 0 ? { mesiPremio: String(mesiPremio) } : {}),
      // VOCE 100 (lettera 222): i giri che RESTANO del primo anno, per chi
      // riattiva entro i dodici mesi. Solo se c'è: un «undefined» sui metadata
      // farebbe leggere al webhook un numero che non esiste.
      ...(giriRimasti !== undefined ? { giriRimasti: String(giriRimasti) } : {}),
      // La prenotazione della spesa (corsa 1): il webhook la conferma con l'id
      // dell'abbonamento, `checkout.session.expired` la libera.
      ...(premioPrenotazione ? { premioPrenotazione } : {}),
      // VOCE 95: solo se lo sconto dell'invito e' davvero partito. Il webhook
      // legge questa chiave per consumare uno dei cinque slot del mese.
      ...(codiceInvito ? { invitoSconto: codiceInvito } : {}),
      ...(invitoPrenotazione ? { invitoPrenotazione } : {}),
    };

    // ── ⚠️ UN PAGAMENTO CHE NON SI APRE DEVE DIRE PERCHÉ (10/8) ──────────────
    // Al primo collaudo vero questa chiamata è fallita e il cliente — cioè io,
    // in prova — ha ricevuto `{"error":"internal"}`: il gestore globale degli
    // errori inghiotte il messaggio di proposito (può contenere pezzi della
    // stringa di connessione), e la causa restava solo nei registri di Vercel.
    // Su una cassa è il peggior posto dove nasconderla: chi paga vede un errore
    // muto, e noi lo scopriamo se e quando qualcuno ce lo scrive.
    //
    // Stripe, quando rifiuta, dice **sempre** la causa esatta — un metodo di
    // pagamento non abilitato, un prezzo di un altro account, un campo in
    // conflitto. Quel messaggio finisce nei registri **sempre**, e nella
    // risposta **solo in collaudo**: al pubblico non si mostrano i dettagli
    // interni di un fornitore.
    let session: Stripe.Checkout.Session;
    try {
      session = await stripe.checkout.sessions.create({
      // ── ⚠️ SI TORNA IN DASHBOARD, NON ALLA RADICE (10/8) ──────────────────
      // La conferma a schermo **non si vedeva mai**, e il motivo era una riga
      // sola: la radice fa `if (session?.user) redirect("/dashboard")`, e un
      // redirect butta via la stringa di richiesta. Chi paga e' sempre loggato
      // — la cassa pretende la sessione — quindi `?success=1` spariva SEMPRE,
      // per tutti, e `SubscriptionAlert` non apriva niente. L'unico riscontro
      // dell'acquisto restava l'estratto conto.
      //
      // Si punta direttamente dove la persona sta andando comunque.
      // ⚠️ IL PIANO VIAGGIA NELL'INDIRIZZO (10/8): la conferma a schermo
      // diceva «Benvenuto in Pro» a chiunque, Ultra compreso, perche' la
      // chiave i18n aveva «Pro» dentro. Qui il piano lo sappiamo, ed e'
      // l'unico posto in cui lo sappiamo con certezza.
      success_url: `${indirizzoApp()}/dashboard?success=1&piano=${piano}`,
      cancel_url: `${indirizzoApp()}/dashboard?canceled=1`,
      // ── ⚠️ I METODI DI PAGAMENTO NON SI ELENCANO QUI (10/8) ───────────────
      // C'era `payment_method_types: ["card", "paypal"]`, e al primo collaudo
      // live ha fatto cadere **l'intera sessione**: «The payment method type
      // provided: paypal is invalid. Please ensure the provided type is
      // activated in your dashboard». PayPal non è attivo sull'account, e un
      // elenco scritto a mano che nomina un metodo spento non offre un metodo
      // in meno — impedisce il pagamento **del tutto**, anche con la carta.
      //
      // Omettendo il campo, Stripe usa i metodi **davvero abilitati**
      // sull'account: oggi la carta, e PayPal comparirà da solo il giorno in
      // cui Marco lo accende, senza toccare il codice. Un elenco cablato è una
      // seconda verità accanto a quella del cruscotto, e le due divergono al
      // primo cambiamento — che qui vuol dire una cassa che non si apre.

      mode: "subscription",
      // ── ⚠️ ANCHE LA PAGINA DI STRIPE PARLA LA SUA LINGUA (9/8) ────────────
      // Senza, il cliente passa da una schermata d'ordine nella sua lingua a
      // una cassa in inglese e torna a una conferma nella sua lingua: il
      // momento in cui si tira fuori la carta è l'unico in inglese, ed è il
      // peggiore in cui far dubitare qualcuno.
      //
      // ⚠️ `localeStripe` è una LISTA DI PERMESSI, non una conversione. Stripe
      // rifiuta una sessione con un locale che non conosce — cioè un pagamento
      // che non si apre — e sette delle nostre trentadue lingue non sono nel
      // suo elenco. Quando non c'è, non si passa niente e Stripe sceglie da sé.
      ...(localeStripe(lingua) ? { locale: localeStripe(lingua)! } : {}),
      billing_address_collection: "auto",
      ...(esistente?.customerId
        ? { customer: esistente.customerId }
        : { customer_email: auth.token.email || "" }),
      line_items: [
        {
          price: prezzo.priceId,
          quantity: 1,
        },
      ],
      // ── ⚠️ O IL BUONO O IL CAMPO, MAI TUTTI E DUE (8/8, blocco L5) ────────
      // Stripe rifiuta una sessione che porta insieme `discounts` e
      // `allow_promotion_codes`: sarebbe **un pagamento che non si apre**. Qui
      // l'esclusione è scritta come un `if/else` su una cosa sola, quindi non
      // si può sbagliare per distrazione aggiungendo un campo più in basso.
      //
      // E il campo è la metà che mancava: `/prezzi` promette da giorni «hai un
      // codice sconto? si inserisce alla cassa», e alla cassa non c'era **dove
      // scriverlo**. Chi ha già dei mesi maturati non lo vede, ed è giusto: un
      // mese di Pro vale 7,90 €, più di qualunque codice promozionale — il
      // campo gli chiederebbe di rinunciare al di più per il di meno.
      ...(sconto ? { discounts: sconto } : { allow_promotion_codes: true }),
      metadata: nostriDati,
      // Anche sull'abbonamento, non solo sulla sessione: gli eventi di rinnovo
      // e di cambio piano non vedono i metadata della sessione, e senza questi
      // il webhook non saprebbe più da quale fascia viene chi rinnova.
      subscription_data: { metadata: nostriDati },
      // ⚠️ Serve solo al collaudo, e si chiede sempre perché una sessione creata
      // «in modo diverso» non è la sessione che il cliente riceverà. Espandere
      // il prezzo è l'unico modo di leggere `tax_behavior` — cioè se l'IVA è
      // dentro il prezzo — senza una seconda chiamata a Stripe.
      expand: ["line_items.data.price.product"],
      });
    } catch (e) {
      const dettaglio = e instanceof Error ? e.message : String(e);
      // ⚠️ `code` su un errore di Stripe spesso **c'è ma è vuoto**: la prima
      // stesura stampava la stringa «undefined», che è peggio di niente perché
      // sembra un valore. Si ripiega sul `type`, che c'è sempre.
      const campo = (k: string) =>
        e && typeof e === "object" && (e as Record<string, unknown>)[k] != null
          ? String((e as Record<string, unknown>)[k])
          : null;
      const codice = campo("code") ?? campo("type");
      console.error("[stripe] sessione NON creata:", piano, periodicita, codice, dettaglio);
      return c.json(
        {
          error: "checkout-non-aperto",
          ...(permesso.modo === "collaudo"
            ? { codice, dettaglio: dettaglio.slice(0, 400) }
            : {}),
        },
        502,
      );
    }

    await legaConsensoAllaSessione(consensoId, session.id);

    const url = session.url;
    
    if (!url) {
      return c.json({ error: "Failed to create session" }, 400);
    }

    // ── ⚠️ IL RIEPILOGO DEL COLLAUDO (10/8) ──────────────────────────────────
    // Marco chiede di verificare prodotto, importo, periodicità, IVA inclusa,
    // campo del codice promozionale, email e metadata, indirizzi di ritorno e
    // annullamento. Quei dati stanno nell'oggetto che **abbiamo appena creato**:
    // farseli dire da qui è più onesto che andarli a guardare sul cruscotto
    // Stripe, perché è la sessione vera, quella su cui il cliente atterra.
    //
    // ⚠️ Esce **solo in collaudo**, e solo a chi la guardia ha già autorizzato
    // — cioè al superuser. In `aperte` la risposta resta quella di sempre: un
    // indirizzo e basta. Un diagnostico che sopravvive al lancio è un
    // diagnostico che prima o poi finisce nelle mani sbagliate.
    //
    // ⚠️ E l'identificativo esce **oscurato**: le ultime sei lettere bastano a
    // ritrovarla, e un `cs_live_…` intero in una conversazione è un indirizzo
    // di pagamento che chiunque legga può aprire.
    if (permesso.modo === "collaudo") {
      const riga = session.line_items?.data?.[0];
      const prezzoEspanso =
        riga?.price && typeof riga.price === "object" ? riga.price : null;
      return c.json({
        data: url,
        collaudo: {
          sessione: `…${session.id.slice(-6)}`,
          modo: session.mode,
          stato: session.status,
          email: session.customer_email ?? session.customer_details?.email ?? null,
          totale: session.amount_total,
          valuta: session.currency,
          codicePromozionale: session.allow_promotion_codes === true,
          lingua: session.locale ?? null,
          ritorno: session.success_url,
          annullamento: session.cancel_url,
          metadata: session.metadata,
          prezzo: prezzoEspanso
            ? {
                id: `…${String(prezzoEspanso.id).slice(-6)}`,
                importo: prezzoEspanso.unit_amount,
                // «inclusive» = l'IVA è dentro il prezzo scritto sul listino.
                iva: prezzoEspanso.tax_behavior,
                ricorrenza: prezzoEspanso.recurring?.interval ?? null,
                ogni: prezzoEspanso.recurring?.interval_count ?? null,
              }
            : null,
          // ⚠️ Il NOME, non l'identificativo: «prodotto corretto» si verifica
          // leggendo «Immaginia Pro», non confrontando una stringa opaca.
          prodotto:
            prezzoEspanso?.product && typeof prezzoEspanso.product === "object"
              ? ((prezzoEspanso.product as { name?: string }).name ?? null)
              : null,
        },
      });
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

      // ── ⚠️ LO STESSO EVENTO NON SI ELABORA DUE VOLTE (8/8, blocco 4) ───────
      // Stripe **ritenta**, e può consegnare anche in parallelo alla prima
      // volta. Fino a oggi qui non c'era nessuna protezione: un
      // `checkout.session.completed` riconsegnato faceva un secondo `INSERT`
      // nella tabella `subscription` — una seconda riga per lo stesso
      // abbonamento. E quella tabella è quella **contata** per i 500 posti
      // promozionali, quindi una riga doppia ruba un posto a 5,90 a qualcuno.
      //
      // La prenotazione è **una istruzione sola** con la chiave primaria a fare
      // da serratura: fra un `SELECT` e un `INSERT` ci starebbe un'altra
      // consegna, e leggerebbero entrambe «non c'è».
      const soggettoEvento = soggettoDi(event);
      const presa = await prenotaEvento({
        id: event.id,
        type: event.type,
        created: event.created,
        soggetto: soggettoEvento,
      });
      // Riconsegna: si risponde bene e non si fa niente. Rispondere male
      // farebbe ritentare Stripe all'infinito su un evento già elaborato.
      if (presa === "gia-visto") return c.json({ ok: true, gia: true }, 200);
      // ⚠️ Database irraggiungibile: si RIFIUTA. È il verso opposto a quello di
      // `mcp-idempotenza.ts`, e va detto perché copiare quella scelta
      // sembrerebbe naturale: lì un doppione raro è meglio di un servizio
      // bloccato, qui il lavoro fallirebbe comunque e proseguire vorrebbe dire
      // eseguirlo con la protezione spenta nel momento peggiore. Il 503 fa
      // ritentare Stripe, che è esattamente quello che serve.
      if (presa === "database-giu") {
        return c.json({ error: "Registro eventi non raggiungibile" }, 503);
      }

      // ⚠️ Da qui in poi ogni uscita che NON è «lavoro concluso» deve liberare
      // la prenotazione, altrimenti il ritentativo di Stripe verrebbe scartato
      // e il pagamento non sarebbe registrato **mai più**. Si passerebbe da un
      // doppione a un abbonamento pagato che non esiste nel database.
      const arrenditi = async (messaggio: string, stato: 400 | 503) => {
        await liberaEvento(event.id);
        return c.json({ error: messaggio }, stato);
      };

      try {
      if (event.type === "checkout.session.completed") {
        const session = event.data.object as Stripe.Checkout.Session;

        if (!session?.metadata?.userId) {
          return arrenditi("Invalid session", 400);
        }

        const subscription = await stripe.subscriptions.retrieve(
          session.subscription as string,
        );

        // ⚠️ Non `subscription.current_period_end`: dalla versione 2025-03-31
        // dell'API quel campo sta sull'ELEMENTO, e qui arrivava `undefined`.
        // `new Date(undefined * 1000)` non alza: e' `Invalid Date`, che passa
        // i controlli di tipo e va a rompersi dentro il driver del database,
        // molto lontano dal punto in cui la lettura e' andata storta.
        const finePeriodo = dataFinePeriodo(subscription);
        if (!finePeriodo) {
          console.error(
            "[stripe] fine periodo illeggibile al primo pagamento",
            subscription.id,
            "chiavi:",
            chiaviDi(subscription),
          );
          return c.json({ error: "fine-periodo-illeggibile", id: subscription.id }, 500);
        }

        await db
          .insert(subscriptions)
          .values({
            status: subscription.status,
            userId: session.metadata.userId,
            subscriptionId: subscription.id,
            customerId: subscription.customer as string,
            // ── ⚠️ QUI C'ERA IL PRODOTTO, NON IL PREZZO (corretto l'8/8) ────
            // La colonna si chiama `priceId` e conteneva
            // `price.product` — cioè `prod_...` invece di `price_...`. Nessuno
            // se n'era accorto perché finora serviva solo come «campo non
            // vuoto» in una guardia. Ma tutto il blocco 4 poggia sul
            // riconoscere la **fascia** da quel valore: con il prodotto dentro,
            // `fasciaDaPriceId` non avrebbe trovato corrispondenza **mai**, e
            // `pianoDelPrezzo` avrebbe risposto «pro» a chiunque comprasse
            // l'Ultra. Un guasto perfettamente silenzioso: nessun errore, solo
            // il livello sbagliato.
            priceId: subscription.items.data[0].price.id,
            // ⚠️ Non `subscription.current_period_end`: dalla versione
            // 2025-03-31 dell'API quel campo sta sull'ELEMENTO, e qui
            // arrivava `undefined` → `Invalid Date` → l'INSERT alzava. Il
            // lettore capisce tutte e due le forme; il controllo qui sotto
            // esiste perche' una data mancante non deve diventare una riga
            // scritta a meta'.
            currentPeriodEnd: finePeriodo,
            createdAt: new Date(),
            updatedAt: new Date(),
          });

        // ── ⚠️ IL POSTO FRA I PRIMI 500 SI ASSEGNA QUI, E NON PRIMA ──────────
        // Qui, perché è l'unico momento in cui il pagamento è avvenuto
        // davvero: al checkout si sa solo che qualcuno ha aperto una pagina di
        // Stripe, e assegnare lì vorrebbe dire bruciare i posti a 5,90 con dei
        // carrelli abbandonati.
        //
        // ⚠️ E la fascia si legge dal **prezzo davvero pagato**, non dai
        // metadati che abbiamo scritto noi al checkout. I metadati dicono cosa
        // *volevamo* far pagare; il prezzo dice cosa la carta ha pagato, e
        // fra i due l'unico che conta è il secondo.
        //
        // In un `try` suo, come il premio: se la tabella non esiste ancora
        // (migrazione v42 non eseguita), il pagamento deve registrarsi lo
        // stesso. Perdere un abbonamento incassato per un posto in una
        // classifica è il baratto sbagliato — e il posto si recupera a mano,
        // l'abbonamento no.
        const fasciaComprata = fasciaDaPriceIdIn(
          process.env,
          subscription.items.data[0].price.id,
        );

        try {
          if (fasciaComprata?.fase === "primi500") {
            const { assegnaPosto } = await import("@/lib/server/posti-promo");
            const posto = await assegnaPosto(session.metadata.userId, subscription.id);
            if (posto) {
              console.log(
                `[promo] posto ${posto.numero} ${posto.nuovo ? "assegnato" : "gia' suo"}`,
              );
            }
          }
        } catch (e) {
          console.error("[promo] posto non assegnato", e);
        }

        // ── ⚠️ IL RINCARO DOPO DODICI MESI SI PROGRAMMA ADESSO ───────────────
        // Stripe **non** passa dal prezzo del primo anno a quello di rinnovo da
        // solo: senza questa chiamata i due prezzi di rinnovo non li userebbe
        // mai nessuno, e il rincaro scritto sulla pagina dei prezzi non
        // avverrebbe. Non è configurazione: è metà della decisione commerciale.
        //
        // Chi non deve cambiare — i primi 500, l'Ultra, chi è già al rinnovo —
        // lo decide la funzione pura, che torna «non serve». Qui non c'è nessun
        // `if` sulle fasce, apposta: le regole stanno in un posto solo e hanno
        // le loro prove.
        //
        // In un `try` suo, come il posto e come il premio: un pagamento già
        // incassato non si perde per una programmazione. Chi resta senza
        // programma paga il prezzo scontato più a lungo del dovuto — costa
        // qualche euro a noi; perdere l'abbonamento costerebbe il cliente.
        try {
          if (fasciaComprata) {
            const { programmaIlRincaro } = await import("@/lib/server/programma-prezzo");
            // VOCE 100 (lettera 222): i giri restanti scritti al checkout, se
            // c'erano — chi riattiva non riparte dai dodici giri pieni.
            const giri = Number(session.metadata?.giriRimasti ?? "");
            const r = await programmaIlRincaro(
              subscription.id,
              fasciaComprata,
              Number.isInteger(giri) && giri > 0 ? giri : undefined,
            );
            if (r.esito === "fallito") {
              console.error("[prezzo] rincaro NON programmato", subscription.id, r.motivo);
            } else if (r.esito === "programmato") {
              console.log(`[prezzo] rincaro programmato dopo ${r.giri} giri`, subscription.id);
            }
          }
        } catch (e) {
          console.error("[prezzo] rincaro non programmato", e);
        }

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
        } catch (e) {
          // Chi ha portato questa persona non riceve il suo mese, e senza
          // questa riga non lo saprebbe nessuno.
          console.error("[premi] pagamento NON segnato:", session.metadata.userId, e);
        }

        // ── E LO SCONTO DELL'INVITO SI CONSUMA QUI (voce 95) ─────────────────
        // La cassa puo' essere abbandonata a meta': consumare uno dei cinque
        // slot mensili del codice alla cassa li brucerebbe per chi ci ripensa.
        // Come per il premio, il fatto si scrive quando il pagamento e' vero.
        if (session.metadata.invitoSconto) {
          try {
            const { registraScontoInvito } = await import("@/lib/server/premi");
            await registraScontoInvito(
              session.metadata.invitoSconto,
              session.metadata.userId,
            );
          } catch (e) {
            console.error("[premi] sconto invito NON registrato:", session.metadata.userId, e);
          }
        }

        // ── ⚠️ E IL PREMIO SI SPENDE QUI, NON ALLA CASSA (9/8) ───────────────
        // Il buono lo crea la rotta di checkout, ma «creato» non vuol dire
        // «incassato»: fra la cassa e il pagamento c'e' un carrello che si puo'
        // abbandonare, e segnare la spesa li' brucerebbe i mesi di chi ci
        // ripensa. E' la stessa scelta gia' fatta due volte qui sopra — il
        // posto fra i primi 500 e il premio per l'invito maturano al pagamento,
        // non al carrello — e il commento del posto promo la chiama per nome.
        //
        // Senza questa riga il saldo non caleremmo mai: chi disdice e si
        // riabbona riceve **un altro buono dello stesso valore**, e cosi' a
        // ogni giro. Non e' una frode da parte sua, e' una porta lasciata
        // aperta da noi.
        //
        // Il riferimento e' l'id dell'abbonamento, con un indice unico sotto:
        // una riconsegna dell'evento non raddoppia la spesa, e un
        // riabbonamento vero — che e' un altro id — passa.
        try {
          const { segnaSpeso, confermaPrenotazionePremio } = await import("@/lib/server/premi");
          const mesiSpesi = Number(session.metadata.mesiPremio ?? 0);
          // ── ⚠️ DAL 3/9 LA SPESA E' GIA' SCRITTA (corsa 1): la cassa l'ha
          // prenotata sotto lucchetto, e qui si CONFERMA riscrivendo il
          // riferimento provvisorio con l'id dell'abbonamento. `segnaSpeso`
          // resta al suo posto e col suo riferimento: dopo la conferma e' un
          // no-op per l'indice unico, e per le sessioni nate PRIMA di questa
          // cura — senza prenotazione nei metadata — e' ancora la scrittura.
          const esitoConferma = await confermaPrenotazionePremio(
            session.metadata.premioPrenotazione,
            subscription.id,
          );
          if (esitoConferma === "guasto" || (session.metadata.premioPrenotazione && esitoConferma === "assente")) {
            // ⚠️ Non e' piu' un errore da ingoiare: senza conferma la riga resta
            // provvisoria e una scadenza la libererebbe DOPO un pagamento vero.
            console.error("[premi] prenotazione NON confermata:", subscription.id, session.metadata.premioPrenotazione, esitoConferma);
          }
          if (mesiSpesi > 0) {
            await segnaSpeso(session.metadata.userId, mesiSpesi, subscription.id);
          }
        } catch (e) {
          // ⚠️ Se questa non passa, lo stesso saldo si puo' incassare di nuovo
          // alla cassa dopo: e' il difetto del doppio incasso, chiuso il 9/8,
          // che tornerebbe vivo in silenzio.
          console.error("[premi] spesa NON registrata:", subscription.id, e);
        }

        // ── LA CONFERMA D'ORDINE (9/8) ───────────────────────────────────────
        // È un obbligo dell'art. 51 comma 7 del Codice del Consumo, e va
        // adempiuto **al più tardi prima che l'esecuzione del servizio abbia
        // inizio**: siccome l'abbonamento si accende con l'INSERT qui sopra,
        // questo è il momento.
        //
        // ⚠️ IN UN `try` SUO, E QUI LA RAGIONE È PIÙ FORTE CHE ALTROVE. Per il
        // posto promo e per il premio il commento dice «un pagamento incassato
        // non si perde per un premio». Per l'email il rischio non è perdere il
        // pagamento: è **duplicarlo**. Un'eccezione qui salirebbe al `catch`
        // grande in fondo, che risponde 503 dopo aver liberato la prenotazione
        // dell'evento — e il ritentativo di Stripe, non trovando più la
        // serratura, rifarebbe l'INSERT in `subscription`. Cioè due righe per
        // lo stesso abbonamento, in una tabella che è quella contata per i 500
        // posti promozionali. Un errore di posta diventerebbe un posto a 5,90
        // rubato a qualcun altro.
        //
        // ⚠️ E si manda una volta sola. La deduplica degli eventi protegge dalla
        // riconsegna, non da un fallimento a metà: se il ramo cadesse dopo
        // l'invio, il ritentativo rispedirebbe la conferma. Il segno in
        // `consenso_ordine` chiude quella finestra e, soprattutto, rende
        // interrogabile «a chi non è arrivata».
        try {
          const { consensoDellaSessione, segnaConfermaInviata } = await import(
            "@/lib/server/consenso-ordine"
          );
          const { sendOrderConfirmationEmail } = await import("@/lib/send-email");
          const { prezzoDopoUnAnno } = await import("@/features/prezzi/passaggio-fascia");
          const { VERSIONE_TERMINI } = await import("@/features/legal/versione");
          const { prezzoCentesimi } = await import("@/features/prezzi/listino");

          const consenso = await consensoDellaSessione(session.id);
          if (consenso?.confermaInviata) {
            console.log("[ordine] conferma gia' spedita", session.id);
          } else {
            const [utente] = await db
              .select({ email: users.email, name: users.name })
              .from(users)
              .where(eq(users.id, session.metadata.userId));

            // ⚠️ La fascia viene dal prezzo DAVVERO pagato; i metadati sono la
            // riserva. È la stessa regola già scritta per il posto promo: i
            // metadati dicono cosa volevamo far pagare, il prezzo dice cosa la
            // carta ha pagato, e su un documento contrattuale conta il secondo.
            const piano = fasciaComprata?.piano ?? session.metadata.piano;
            const periodicita =
              fasciaComprata?.periodicita ?? session.metadata.periodicita;

            if (!utente?.email) {
              console.error("[ordine] conferma non spedita: utente senza email");
            } else if (piano !== "pro" && piano !== "ultra") {
              console.error("[ordine] conferma non spedita: piano ignoto", piano);
            } else if (periodicita !== "mensile" && periodicita !== "annuale") {
              console.error("[ordine] conferma non spedita: periodicita ignota");
            } else {
              const fase = fasciaComprata?.fase ?? null;
              // Il prezzo del contratto è quello congelato al consenso; se la
              // riga non c'è si ricalcola dal listino, che è la stessa fonte da
              // cui era stato scritto.
              const ricorrente =
                consenso?.prezzoCentesimi ??
                prezzoCentesimi(piano, periodicita, fase ?? "primoAnno");

              // ── ⚠️ NELLA SUA LINGUA, NON NELLA NOSTRA (9/8) ──────────────
              // La lingua sta nel consenso perché è la lingua in cui gli
              // abbiamo presentato l'ordine. Se il consenso non c'è (riga
              // scritta prima del 9/8, o migrazione non eseguita) si ripiega
              // sull'inglese: chi arriva qui senza consenso è quasi certamente
              // un caso di prova, e l'inglese lo capisce più gente.
              const lingua = consenso?.lingua ?? "en";
              const { spunteDi } = await import(
                "@/features/legal/conferma-testi/spunte"
              );
              const spunte = await spunteDi(lingua);

              const spedita = await sendOrderConfirmationEmail(utente.email, {
                lingua,
                nome: utente.name,
                piano,
                periodicita,
                fase,
                ricorrenteCentesimi: ricorrente,
                // Quello che la carta ha pagato adesso: con un premio referral
                // può essere zero, e scrivere il ricorrente sarebbe falso.
                pagatoOggiCentesimi: session.amount_total ?? ricorrente,
                rinnovoCentesimi: fasciaComprata
                  ? prezzoDopoUnAnno(process.env, fasciaComprata)
                  : null,
                dataOrdine: consenso?.createdAt ?? new Date(session.created * 1000),
                prossimoRinnovo: finePeriodo,
                attivazioneImmediata: consenso?.attivazioneImmediata ?? false,
                terminiVersione: consenso?.terminiVersione ?? VERSIONE_TERMINI,
                urlBase: process.env.NEXT_PUBLIC_APP_URL ?? "https://www.immaginia.com",
                // ⚠️ Il testo VERO delle caselle, letto dal dizionario che le
                // ha mostrate. Non una parafrasi: la conferma deve poter
                // dimostrare che cosa c'era scritto sullo schermo.
                spuntaPagare: spunte.pagare,
                spuntaAttivazione: spunte.attivazione,
              });

              if (spedita && consenso) await segnaConfermaInviata(consenso.id);
              if (!spedita) {
                // ⚠️ Rumoroso apposta. È l'unica email di Immaginia la cui
                // assenza costa: senza, l'art. 57 comma 4 azzera quello che si
                // può trattenere in caso di recesso.
                console.error("[ordine] CONFERMA NON SPEDITA", session.id, utente.email);
              }
            }
          }
        } catch (e) {
          console.error("[ordine] conferma d'ordine non spedita", e);
        }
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
        // ⚠️ NIENTE PIU' `invoice.subscription` NUDO, E NIENTE PIU' 200 MUTO.
        // Quel campo esiste solo fino alla versione 2024-06-20 dell'API: su un
        // endpoint piu' recente era `undefined`, il ramo usciva **con 200** e
        // la data di rinnovo non si aggiornava mai piu' — chi paga risultava
        // scaduto al primo rinnovo, e sul cruscotto Stripe l'evento risultava
        // consegnato con successo. Adesso il lettore prova tutte le forme, e se
        // non trova niente lo **scrive**, invece di tacere.
        const idAbb = idAbbonamentoDi(invoice);
        if (!idAbb) {
          console.warn(
            "[stripe] fattura senza abbonamento, ignorata:",
            invoice.id,
            "motivo:",
            invoice.billing_reason ?? "n/d",
            "chiavi:",
            chiaviDi(invoice),
          );
          return c.json({ ok: true, ignorato: "fattura senza abbonamento" }, 200);
        }

        // ── ⚠️ NON SI RESUSCITA UN ABBONAMENTO CANCELLATO ────────────────────
        // La deduplica protegge dalla RICONSEGNA dello stesso evento; questa è
        // un'altra cosa, e la deduplica non la vede perché sono eventi diversi
        // con identificativi diversi. `customer.subscription.deleted` porta la
        // fine del periodo un giorno nel passato, ed è così che si toglie
        // l'accesso. Se questa fattura viene consegnata **dopo** — Stripe non
        // garantisce l'ordine, e i ritentativi si sovrappongono alle consegne
        // originali — la riga sotto riscrive quella data nel futuro e chi ha
        // disdetto torna dentro. Nessun errore, nessun log.
        if (await cancellazionePiuRecente(soggettoEvento, event.created)) {
          return c.json({ ok: true, ignorato: "cancellazione piu recente" }, 200);
        }

        const subscription = await stripe.subscriptions.retrieve(idAbb);
        const fine = dataFinePeriodo(subscription);
        if (!fine) {
          console.error(
            "[stripe] incasso senza fine periodo leggibile",
            subscription.id,
            "chiavi:",
            chiaviDi(subscription),
          );
          return c.json({ error: "fine-periodo-illeggibile", id: subscription.id }, 500);
        }

        await db
          .update(subscriptions)
          .set({
            status: subscription.status,
            currentPeriodEnd: fine,
            updatedAt: new Date(),
          })
          .where(eq(subscriptions.subscriptionId, subscription.id));
        // Un incasso e' la cosa piu' importante che succede a questo prodotto:
        // si scrive nel registro, con l'id, cosi' si puo' ritrovare.
        console.log(
          "[stripe] incasso registrato",
          subscription.id,
          "stato:",
          subscription.status,
          "fino al:",
          fine.toISOString(),
        );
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
        // Stessa correzione del ramo dell'incasso, e qui il silenzio costava di
        // piu': senza questo ramo non parte **la mail** a chi ha la carta
        // scaduta, e la prima cosa che nota il cliente e' l'abbonamento sparito.
        const idFallito = idAbbonamentoDi(invoice);
        if (!idFallito) {
          console.warn(
            "[stripe] pagamento fallito su una fattura senza abbonamento:",
            invoice.id,
            "chiavi:",
            chiaviDi(invoice),
          );
          return c.json({ ok: true, ignorato: "fattura senza abbonamento" }, 200);
        }
        console.warn("[stripe] pagamento fallito", idFallito, "fattura:", invoice.id);

        const [prima] = await db
          .select()
          .from(subscriptions)
          .where(eq(subscriptions.subscriptionId, idFallito));

        if (prima && !eNonPagato(prima.status)) {
          await db
            .update(subscriptions)
            .set({ status: "past_due", updatedAt: new Date() })
            .where(eq(subscriptions.subscriptionId, idFallito));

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
        // ⚠️ Qui la vecchia lettura non usciva con 200: faceva
        // `new Date(undefined * 1000)` = Invalid Date, l'UPDATE alzava, il
        // `catch` grande rispondeva 503 e Stripe ritentava **per sempre**.
        const fineAggiornata = dataFinePeriodo(subscription);
        if (!fineAggiornata) {
          console.error(
            "[stripe] aggiornamento senza fine periodo leggibile",
            subscription.id,
            "chiavi:",
            chiaviDi(subscription),
          );
          return c.json({ error: "fine-periodo-illeggibile", id: subscription.id }, 500);
        }

        // ⚠️ Stessa guardia del ramo della fattura, e serve per lo stesso
        // motivo: anche questo ramo riscrive `currentPeriodEnd`, quindi
        // consegnato dopo una cancellazione riporterebbe dentro chi ha
        // disdetto. Sono eventi diversi: la deduplica non li vede.
        if (await cancellazionePiuRecente(subscription.id, event.created)) {
          return c.json({ ok: true, ignorato: "cancellazione piu recente" }, 200);
        }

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
            // ⚠️ Il PREZZO, non il prodotto — vedi il commento lungo nel ramo
            // `checkout.session.completed`. Questa è la seconda delle due
            // scritture, ed è quella che conta di più: è il ramo che vede i
            // **cambi di piano**, cioè il momento in cui il livello cambia
            // davvero e va riletto giusto.
            priceId: subscription.items.data[0]?.price.id ?? undefined,
            currentPeriodEnd: fineAggiornata,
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

      // ── UN PAGAMENTO CHE TORNA INDIETRO TOGLIE IL PREMIO (8/8, blocco L6) ──
      //
      // ⚠️ È la metà che con la vecchia colonna `pagato` non si poteva scrivere:
      // per toglierlo bisognava riscriverla, cioè cancellare il fatto che quel
      // mese era stato riconosciuto. Adesso si scrive un `annullato` **accanto**
      // al `pagato`, e resta leggibile che cosa è successo e quando.
      //
      // Perché conta: il premio matura al primo incasso proprio per rendere
      // costoso l'imbroglio. Un rimborso, o una contestazione della carta,
      // riporta a zero quel costo — e senza questo ramo il premio resterebbe
      // maturato per sempre. Con carte rubate è il giro più semplice che ci sia.
      //
      // 🔑 **Serve un gesto di Marco perché questo ramo si accenda**: nel
      // cruscotto Stripe, l'endpoint del webhook deve essere iscritto anche a
      // `charge.refunded` e `charge.dispute.created`. Finché non lo è, Stripe
      // quegli eventi non ce li manda e questo codice non gira mai: non è
      // rotto, è muto — ed è la ragione per cui sta scritto qui e nella
      // roadmap invece che solo nel commit.
      if (event.type === "checkout.session.expired") {
        // ── LA CASSA ABBANDONATA LIBERA LA PRENOTAZIONE (corsa 1, 3/9) ──
        // «Un carrello abbandonato non deve bruciare i mesi di nessuno» (9/8)
        // resta vero: la prenotazione scritta alla cassa torna al saldo qui,
        // quando Stripe dice che quella sessione non si paghera' piu'. Tocca
        // SOLO righe provvisorie: una spesa confermata ha un altro riferimento.
        const scaduta = event.data.object as Stripe.Checkout.Session;
        // E lo stesso per lo sconto d'invito (corsa 2): la riga prenotata alla
        // cassa si toglie, e lo slot del mese torna al codice.
        const idSconto = scaduta?.metadata?.invitoPrenotazione ?? null;
        if (idSconto) {
          try {
            const { annullaPrenotazioneSconto } = await import("@/lib/server/premi");
            const tolta = await annullaPrenotazioneSconto(idSconto);
            console.log(`[premi] cassa scaduta: sconto d'invito ${tolta ? "liberato" : "gia' assente"}`, idSconto);
          } catch (e) {
            console.error("[premi] sconto d'invito NON liberato alla scadenza:", idSconto, e);
          }
        }
        const riferimento = scaduta?.metadata?.premioPrenotazione ?? null;
        if (riferimento) {
          try {
            const { annullaPrenotazionePremio } = await import("@/lib/server/premi");
            const liberata = await annullaPrenotazionePremio(riferimento);
            console.log(`[premi] cassa scaduta: prenotazione ${liberata ? "liberata" : "gia' assente"}`, riferimento);
          } catch (e) {
            console.error("[premi] prenotazione NON liberata alla scadenza:", riferimento, e);
          }
        }
        return c.json({ ok: true });
      }

      if (event.type === "charge.refunded" || event.type === "charge.dispute.created") {
        // ── ⚠️ NON BASTAVA `metadata.userId` SULL'ADDEBITO (10/8) ─────────────
        // I metadata che scriviamo noi stanno sulla **sessione** e
        // sull'**abbonamento**; Stripe non li copia sul `Charge`. Quindi
        // `oggetto.metadata?.userId` e' quasi sempre `undefined`, e il ramo non
        // faceva niente — senza una riga di log. Un rimborso lasciava il premio
        // maturato per sempre, che e' esattamente la meta' per cui il registro
        // in coda era stato costruito.
        //
        // Adesso si risale: addebito → fattura → abbonamento → la nostra riga.
        const addebito = event.data.object as {
          id?: string;
          invoice?: string | { id?: string } | null;
          metadata?: Record<string, string>;
        };
        let userId = addebito.metadata?.userId ?? null;
        if (!userId) {
          try {
            const idFattura =
              typeof addebito.invoice === "string"
                ? addebito.invoice
                : (addebito.invoice?.id ?? null);
            if (idFattura) {
              const fattura = await stripe.invoices.retrieve(idFattura);
              const idAbbonamento = idAbbonamentoDi(fattura);
              if (idAbbonamento) {
                const [riga] = await db
                  .select({ userId: subscriptions.userId })
                  .from(subscriptions)
                  .where(eq(subscriptions.subscriptionId, idAbbonamento));
                userId = riga?.userId ?? null;
              }
            }
          } catch (e) {
            console.error("[stripe] risalita al cliente fallita:", addebito.id, e);
          }
        }

        if (!userId) {
          // Rumoroso: un rimborso di cui non sappiamo dire di CHI e' non e' un
          // non-evento, e' una cosa da guardare a mano.
          console.error(
            "[stripe] " + event.type + " senza cliente riconoscibile:",
            addebito.id,
            "chiavi:",
            chiaviDi(addebito),
          );
          return c.json({ ok: true, ignorato: "cliente non riconoscibile" }, 200);
        }

        console.warn("[stripe] " + event.type + " per", userId, "addebito:", addebito.id);
        try {
          const { annullaPremio } = await import("@/lib/server/premi");
          await annullaPremio(userId);
        } catch (e) {
          console.error("[premi] annullamento NON registrato:", userId, e);
        }
      }

      return c.json(null, 200);
      } catch (errore) {
        // ⚠️ Il lavoro è fallito a metà: si restituisce l'evento al mittente e
        // si chiede a Stripe di riprovare. Senza il `liberaEvento` la
        // prenotazione resterebbe lì e il ritentativo verrebbe scartato in
        // silenzio — cioè un pagamento incassato che da noi non esiste.
        console.error("[stripe:webhook] evento fallito", event.id, event.type, errore);
        return arrenditi("Elaborazione fallita, riprova", 503);
      }
    },
  );

export default app;
