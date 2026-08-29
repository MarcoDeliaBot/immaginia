"use client";

// ─────────────────────────────────────────────────────────────────────────────
// SOLO SVILUPPO: il tema unico del sito, guardabile e MISURABILE (voce 132).
// In produzione risponde 404.
//
// ── PERCHÉ ESISTE ──
// La voce 132 pretende due cose che nessuna prova unitaria può dire:
//  1. che il comando a tre vie CAMBI davvero il colore della pagina, e che la
//     scelta sopravviva a un ricaricamento;
//  2. che il contrasto stia sopra 4,5:1 sul testo e 3:1 sulle icone **in tutti
//     e due i temi e anche sotto il mouse** — e che sia MISURATO dipingendo i
//     colori su una tela, perché `getComputedStyle` restituisce `oklch(...)`
//     come stringa e una sonda che la legge come RGB inventa i numeri (già
//     pagato l'8/8: diceva 1,00 fra testo e fondo).
//
// Senza un posto dove i token globali sono dipinti su superfici vere, la
// seconda non si può fare: `smoke-admin-ui` misura i token `--adm-` della
// console, che sono un'altra tavolozza. Qui ci sono quelli di `globals.css`,
// cioè quelli che vedono marketing, ingresso, Dashboard, editor e strumenti.
//
// ⚠️ Le coppie qui sotto sono quelle VERE del progetto (testo su fondo, testo
// tenue su fondo, testo su pannello, testo su gradino, pulsante pieno): non
// sono una vetrina di colori, sono i posti dove il testo del sito finisce
// davvero. Aggiungerne una qui significa impegnarsi a tenerla sopra la soglia.
// ─────────────────────────────────────────────────────────────────────────────

import { notFound } from "next/navigation";

import { SelettoreTema, type EtichetteTema } from "@/components/tema/selettore-tema";
import { useTema } from "@/components/tema/fornitore-tema";

import "@/app/admin/admin-tema.css";

/** Le stesse parole della console: «Aspetto», Chiaro, Scuro, Automatico. */
const ETICHETTE: EtichetteTema = {
  gruppo: "Aspetto",
  giorno: "Chiaro",
  notte: "Scuro",
  sistema: "Automatico",
};

/**
 * Le coppie testo/fondo che la sonda misura.
 *
 * ⚠️ `data-coppia` è un gancio STABILE, non un testo: una prova agganciata a
 * una parola si rompe il giorno che la parola viene tradotta, in silenzio e
 * un'ora dopo (27/7).
 */
const COPPIE = [
  { id: "testo-su-fondo", classi: "bg-background text-foreground" },
  { id: "tenue-su-fondo", classi: "bg-background text-muted-foreground" },
  { id: "testo-su-superficie", classi: "bg-superficie text-foreground" },
  { id: "tenue-su-superficie", classi: "bg-superficie text-muted-foreground" },
  { id: "testo-su-gradino", classi: "bg-superficie-2 text-foreground" },
  { id: "tenue-su-gradino", classi: "bg-superficie-2 text-muted-foreground" },
  { id: "su-primario", classi: "bg-primary text-primary-foreground" },
  { id: "testo-su-carta", classi: "bg-card text-card-foreground" },
  { id: "tenue-su-muto", classi: "bg-muted text-muted-foreground" },
];

const ComandoCollegato = () => {
  const { scelta, imposta } = useTema();
  return (
    <SelettoreTema
      valore={scelta}
      onCambia={imposta}
      etichette={ETICHETTE}
      className="inline-flex gap-1 rounded-full border border-border p-1"
    />
  );
};

const ComandoConsole = () => {
  const { scelta, imposta } = useTema();
  return (
    <SelettoreTema
      valore={scelta}
      onCambia={imposta}
      etichette={ETICHETTE}
      pittura="css"
      // Dal 29/8 la console mostra le scene (sole/nuvole, luna/stelle, «A»):
      // qui sotto si vede la stessa cosa che monta /admin, così il comando
      // si guarda e si misura senza passare dalla console.
      variante="scena"
      className="adm-tema-gruppo"
    />
  );
};

export default function AnteprimaTema() {
  if (
    process.env.NODE_ENV !== "development" &&
    process.env.NEXT_PUBLIC_E2E !== "true"
  ) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-background p-6 text-foreground">
      <h1 className="text-2xl font-bold">Tema unico del sito</h1>

      {/* Il comando nella veste del resto del sito. */}
      <section className="mt-6" data-testid="zona-tailwind">
        <h2 className="mb-2 text-base font-semibold">Comando — veste del sito</h2>
        <ComandoCollegato />
      </section>

      {/* Lo stesso comando nella veste della console, dove lo stato «scelto»
          lo dipinge il CSS leggendo la radice. Sta dentro `.adm` perché è lì
          che vivono i token `--adm-`. */}
      <section className="mt-6 adm" data-testid="zona-console">
        <h2 className="mb-2 text-base font-semibold">Comando — veste della console</h2>
        <div style={{ background: "var(--adm-surface)", padding: 12, display: "inline-block" }}>
          <ComandoConsole />
        </div>
      </section>

      {/* Le superfici che la sonda misura. Testo a 15px: la regola del progetto
          è ≥13-15px, e una prova che misurasse micro-testo misurerebbe una
          cosa che non deve esistere. */}
      <section className="mt-8" data-testid="coppie">
        <h2 className="mb-2 text-base font-semibold">Coppie testo/fondo</h2>
        <div className="flex flex-wrap gap-3">
          {COPPIE.map((c) => (
            <p
              key={c.id}
              data-coppia={c.id}
              className={`${c.classi} rounded-lg border border-border px-4 py-3 text-[15px]`}
            >
              Testo di prova — {c.id}
            </p>
          ))}
        </div>
      </section>
    </div>
  );
}
