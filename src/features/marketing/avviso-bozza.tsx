// ─────────────────────────────────────────────────────────────────────────────
// L'AVVISO DI BOZZA, UN COMPONENTE SOLO (voce 183 t3, lettera 266).
//
// Prima stava dentro `tool-landing.tsx` con i colori scritti per il tema
// scuro delle pagine-strumento. Le pagine di marketing che lo adottano ora
// sono CHIARE: i colori diventano token a due temi (voce 199) — smeraldo
// ambra su fondo chiaro, ambra pallido su scuro — e l'uscita sulle pagine
// esistenti non cambia.
// ─────────────────────────────────────────────────────────────────────────────

export const AvvisoBozza = ({ testo }: { testo: string }) => (
  <p
    data-testid="strumento-avviso-bozza"
    data-bozza="true"
    className="mt-6 rounded-xl border border-amber-500/40 bg-amber-400/10 px-4 py-3 text-[14px] text-amber-700 dark:text-amber-200"
  >
    {testo}
  </p>
);
