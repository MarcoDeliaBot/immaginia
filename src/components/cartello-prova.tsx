// ─────────────────────────────────────────────────────────────────────────────
// IL CARTELLO DEL SITO DI PROVA (2/8).
//
// ── PERCHE' ESISTE ──
// Un gemello identico all'originale non e' una comodita': e' una trappola. Chi
// lo apre non ha nessun modo di sapere dove si trova, e la prima volta che
// qualcuno modifica un progetto convinto di provare, lo scopre dopo. Il difetto
// non da' nessun errore, ed e' esattamente per questo che serve una cosa che si
// veda senza cercarla.
//
// ── ⚠️ COMPONENTE SERVER, DI PROPOSITO ──
// Legge `VERCEL_ENV` sul server e non manda niente al browser quando siamo in
// produzione: sul sito vero questo componente rende `null`, quindi non c'e'
// nessun rischio di vederlo comparire per un errore di variabile pubblica. Un
// avviso «sei in prova» sul sito vero sarebbe un danno di credibilita' peggiore
// del problema che risolve.
//
// ── PERCHE' MOSTRA L'IMPRONTA DEL DATABASE ──
// La domanda vera non e' «sono sul gemello?»: e' «il gemello sta scrivendo sui
// dati veri?». Su Vercel una variabile impostata per «tutti gli ambienti» fa
// parlare l'anteprima al database di produzione — ed e' il comportamento
// predefinito di chi la imposta senza pensarci. Le otto cifre qui si
// confrontano con quelle di `www.immaginia.com/api/health`: se sono uguali, il
// gemello NON e' un gemello.
// ─────────────────────────────────────────────────────────────────────────────

import { quadroEsecuzione } from "@/lib/ambiente-esecuzione";

export const CartelloProva = () => {
  const { eProduzione, ambiente, improntaDatabase } = quadroEsecuzione();
  if (eProduzione) return null;

  return (
    <div
      data-testid="cartello-prova"
      data-ambiente={ambiente}
      role="status"
      className="sticky top-0 z-[100] flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-b-2 border-amber-500 bg-amber-400 px-4 py-2 text-center text-[15px] font-semibold text-amber-950"
    >
      <span className="uppercase tracking-wide">
        {ambiente === "prova" ? "Sito di prova" : "Sviluppo"}
      </span>
      <span className="font-normal">
        Non è www.immaginia.com: quello che fai qui non conta.
      </span>
      <span className="rounded-full bg-amber-950/10 px-2.5 py-0.5 font-mono text-[13px] font-normal">
        database {improntaDatabase ?? "non configurato"}
      </span>
    </div>
  );
};
