"use client";

// ─────────────────────────────────────────────────────────────────────────────
// IL PANNELLO DEL VALORE ACCANTO AL MODULO D'INGRESSO (voce 77, 9/8)
//
// Marco, 6/8: `/sign-in` e' la prima schermata che vede chi arriva da un invito
// o da una ricerca, e non diceva niente di cosa sia Immaginia.
//
// ⛔ LA REPOSITORY CHE MARCO AVEVA INDICATO NON E' STATA USATA, e non per
// pigrizia: `Nazia-99/Premium-Sign-Up-Login-UI` non ha nessun file di licenza,
// quindi per difetto sono tutti i diritti riservati — la regola 7 ammette
// MIT/Apache/BSD per il codice, tutto il resto solo come ispirazione. Qui c'e'
// la stessa IDEA (pannello diviso, valore accanto al modulo) rifatta col nostro
// sistema visivo: nessuna riga presa da li'.
//
// ⚠️ IL TITOLO NON NOMINA PIU' CANVA (voce 116, 13/8 — approvato da Marco
// il 12/8). Diceva «Tutto quello che Canva ti fa pagare, gratis»: un confronto
// diretto con un concorrente, cioe' una promessa scritta col metro di un
// altro. Adesso la pagina dice cosa E' Immaginia — «Il tuo studio creativo» —
// e sotto c'e' un SOTTOTITOLO nuovo (`auth.valore.sottotitolo`) che dice cosa
// ci si fa. Sono due chiavi del dizionario, tradotte in tutte e 36 le lingue:
// qui dentro non c'e' una parola di italiano.
//
// ⚠️ LE TRE RIGHE NON SONO SCRITTE A MANO QUI. Sono le stesse di
// `COSA_RESTA_GRATIS` in `features/prezzi/prezzi.ts` — l'elenco gia' approvato,
// che ha gia' pagato due correzioni sanguinose (la voce 88 ne ha tolte due
// FALSE: «8 immagini al minuto» quando il codice ne dava 8 ogni quindici, e uno
// sfondo «quante volte vuoi» che dal giorno dopo consumava quota). Passano dal
// dizionario perche' questa pagina e' tradotta in tutte le lingue supportate,
// e a tenere le due cose insieme c'e' `tests/ingresso-verita.test.ts`: se
// quell'elenco cambia, la pagina d'ingresso diventa rossa invece di continuare
// a promettere il vecchio.
// ─────────────────────────────────────────────────────────────────────────────
import { useI18n } from "@/lib/i18n";
import { enAuth } from "@/lib/i18n/en-auth";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

registraDizionarioExtra(enAuth);

const Spunta = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    className="mt-0.5 size-[18px] shrink-0"
    aria-hidden="true"
  >
    <path d="M4.5 12.5l5 5 10-11" />
  </svg>
);

export const PannelloValore = () => {
  const { t } = useI18n();
  const righe = ["auth.valore.uno", "auth.valore.due", "auth.valore.tre"] as const;

  return (
    <aside
      data-testid="ingresso-valore"
      // Il velo e' UNIFORME e non piu' un gradiente che al centro scende a 0,4:
      // sopra una foto chiara quel punto lasciava il testo a contrasto basso, e
      // il testo qui e' l'unica ragione per cui il pannello esiste.
      className="relative flex flex-col justify-end overflow-hidden bg-[url(/bg.jpg)] bg-cover bg-center px-5 py-7 sm:px-8 lg:px-12 lg:py-12"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(155deg,rgba(14,10,32,0.90),rgba(14,10,32,0.82))]"
      />
      <div className="relative z-[2] mx-auto w-full max-w-[420px] lg:mx-0 lg:max-w-[30rem]">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-primary-foreground/75">
          Immaginia
        </p>
        {/* h2, non h1: l'H1 della pagina e' il titolo del modulo (es.
            sign-up-card) — su /sign-up erano in due e l'audit SEO lo segnala.
            Questo pannello e' un aside, lo stesso su tutte le pagine d'ingresso. */}
        <h2 className="mt-2 text-balance font-display text-[26px] font-semibold leading-[1.15] tracking-[-0.02em] text-primary-foreground sm:text-[30px] lg:text-[38px]">
          {t("auth.valore.titolo")}
        </h2>
        <p className="mt-2.5 text-pretty text-[14px] leading-snug text-primary-foreground/80 lg:mt-3.5 lg:text-[16px]">
          {t("auth.valore.sottotitolo")}
        </p>
        <ul className="mt-4 space-y-2.5 lg:mt-6 lg:space-y-3.5">
          {righe.map((k) => (
            <li key={k} className="flex gap-2.5 text-[14px] leading-snug text-primary-foreground/90 lg:text-[15px]">
              <Spunta />
              <span>{t(k)}</span>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
};
