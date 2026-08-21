"use client";

// ─────────────────────────────────────────────────────────────────────────────
// SOLO SVILUPPO E PROVE: i modelli riservati agli abbonati, visti da chi NON
// paga (2/8, richiesta di Marco: «fai la pagina di anteprima in /dev»).
//
// ── PERCHÉ SERVE ──
// La corona sulla scheda e la finestra «Passa a Pro» esistono dal 21/7, ma
// oggi non si possono vedere sul sito vero, e per due ragioni indipendenti che
// non c'entrano col codice:
//   1. con la **beta aperta** chiunque risulta abbonato, quindi `shouldBlock`
//      è falso e la finestra non compare mai;
//   2. nessun modello del database è marcato Pro finché qualcuno non preme
//      «Solo Pro» nel pannello.
// Per guardare la funzione servirebbe quindi chiudere la beta e toccare i dati
// di produzione — due cose grosse per rispondere a «fammi vedere».
//
// ── ⚠️ COSA È VERO QUI E COSA È FINTO, DETTO PRIMA ──
// **Veri**: `TemplateCard` (la corona è la sua, non un disegno rifatto) e
// `SubscriptionModal` (la finestra è quella che vedono gli utenti, prezzi
// compresi — arrivano da `features/prezzi`).
// **Finto**: solo lo stato «non sei abbonato». Sul sito vero quello stato
// arriva da `/api/subscriptions/current`; qui è imposto, perché è esattamente
// la cosa che la beta aperta impedisce di ottenere.
//
// ⚠️ E questa pagina **NON dimostra che il server rifiuti**. È il pezzo che si
// vede, e basta: la serratura si prova altrove, in `e2e/smoke-modelli-pro.mjs`,
// chiamando l'API senza sessione. Tenerle separate è voluto — una pagina che
// mostra un lucchetto disegnato non dice niente sulla porta, ed è esattamente
// l'errore che questa release è nata per correggere.
//
// In produzione risponde 404, come tutte le `/dev/*`.
// ─────────────────────────────────────────────────────────────────────────────
import { notFound } from "next/navigation";

import { TemplateCard } from "@/app/(dashboard)/template-card";
import { useSubscriptionModal } from "@/features/subscriptions/store/use-subscription-modal";

/** Tre modelli finti: due riservati, uno libero — serve il contrasto. */
const MODELLI = [
  { id: "t1", name: "Il mio primo compleanno", width: 1080, height: 1350, isPro: true },
  { id: "t2", name: "Aperitivo in terrazza", width: 1080, height: 1350, isPro: false },
  { id: "t3", name: "Sagra della castagna", width: 1080, height: 1350, isPro: true },
];

export default function ModelliProPreviewPage() {
  if (
    process.env.NODE_ENV !== "development" &&
    process.env.NEXT_PUBLIC_E2E !== "true"
  ) {
    notFound();
  }

  const { onOpen } = useSubscriptionModal();

  // È la stessa riga che gira nella Dashboard e nel pannello Modelli
  // dell'editor: `if (template.isPro && shouldBlock) triggerPaywall()`.
  // Qui `shouldBlock` vale sempre `true` perché stiamo guardando la pagina con
  // gli occhi di chi non ha pagato — ed è l'unica cosa imposta a mano.
  const apri = (isPro: boolean | null) => {
    if (isPro) {
      onOpen();
      return;
    }
    // Un modello libero si aprirebbe nell'editor. Qui non c'è un editor da
    // aprire, e fingere una navigazione renderebbe la pagina una bugia: lo
    // dice e basta.
    window.alert("Modello libero: sul sito vero si aprirebbe nell'editor.");
  };

  return (
    // ⚠️ Niente <SubscriptionModal /> qui dentro: e' gia' montato per tutto il
    // sito in `components/modals.tsx`. La prima stesura lo montava anche qui e
    // in pagina comparivano DUE finestre sovrapposte — non si vedeva, perche'
    // erano identiche e una copriva l'altra: l'ha trovato Playwright,
    // rifiutandosi di scegliere fra due elementi uguali. Un difetto che si
    // vede solo se qualcuno guarda il DOM invece dello schermo.
    <main className="mx-auto w-full max-w-screen-lg px-4 py-8">
      <h1 className="text-[26px] font-bold text-foreground">
        Modelli riservati agli abbonati
      </h1>
      <p className="mt-2 max-w-prose text-[15px] leading-6 text-muted-foreground">
        Questa pagina mostra cosa vede <b>chi non ha l&apos;abbonamento</b>. La
        corona sulla scheda e la finestra che compare cliccandola sono i
        componenti veri del sito; l&apos;unica cosa imposta a mano è lo stato
        «non sei abbonato», che con la beta aperta non si otterrebbe.
      </p>
      <p
        data-testid="pro-preview-nota"
        className="mt-3 rounded-xl border border-amber-200 bg-amber-500/10 px-4 py-3 text-[14px] leading-6 text-amber-900"
      >
        ⚠️ Qui non si vede se il <b>server</b> rifiuta davvero: quella è
        un&apos;altra prova, e chiama l&apos;API senza sessione. Un lucchetto
        disegnato non dice niente sulla porta.
      </p>

      <div
        data-testid="pro-preview-griglia"
        className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"
      >
        {MODELLI.map((m) => (
          <TemplateCard
            key={m.id}
            imageSrc={null}
            title={m.name}
            description={`${m.width} × ${m.height} px`}
            width={m.width}
            height={m.height}
            isPro={m.isPro}
            onClick={() => apri(m.isPro)}
          />
        ))}
      </div>
    </main>
  );
}
