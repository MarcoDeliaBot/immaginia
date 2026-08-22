"use client";

// ─────────────────────────────────────────────────────────────────────────────
// SCEGLI IL SOCIAL, POI LA FORMA (29/7 — richiesta di Marco).
//
// Prima: «Post social» creava direttamente un 1080×1080 e non chiedeva niente.
// Chi pubblica su TikTok si ritrovava un quadrato, e lo scopriva dopo.
//
// ── LE MISURE C'ERANO GIÀ, MANCAVA LA PORTA ──
// I formati per rete esistono dal 29/7 (voce 2k) dentro `NewDesignDialog`, ma
// quel dialogo si apriva da `banner.tsx` — un componente **non montato in
// nessuna pagina**, rimasto morto dopo la riprogettazione della Dashboard.
// Quindi il menu si poteva aprire solo da DENTRO l'editor, cioè solo dopo aver
// già scelto una misura. Terza volta in questo progetto che una funzione esiste
// e non ha un modo, per una persona, di arrivarci.
//
// ── PERCHÉ NON RIUSO `NewDesignDialog` COSÌ COM'È ──
// Quello è il selettore completo: quattro categorie, ventotto formati, pensato
// per chi sa cosa cerca. Qui il pubblico è dichiarato — «ragazzini che vogliono
// giocare» — e la domanda è una sola: **dove lo pubblichi**. Un elenco di
// ventotto voci con quattro schede sopra è la risposta a una domanda che non è
// stata fatta. L'elenco dei formati però è LO STESSO (`lib/social-formats.ts`):
// due sorgenti per le stesse misure vorrebbero dire aggiornarne una sola il
// giorno che Instagram cambia una proporzione.
//
// ── TRE SCELTE DI DISEGNO, TUTTE PER LA MANO DI CHI HA UNDICI ANNI ──
// · la **forma disegnata** a proporzione vera: un rettangolo alto dice
//   «verticale» a chi non sa cosa voglia dire 1080×1920. Il numero resta
//   scritto sotto, piccolo, per chi lo cerca;
// · **il nome della rete è il titolo del gruppo**, non un'etichetta accanto:
//   si scorre cercando «TikTok», non «1080×1920»;
// · **bersagli grandi e scorrimento verticale**: su telefono questa sarà la
//   schermata più toccata del prodotto, e un menu che si apre a tendina con
//   voci da 32px non si preme col pollice.
// ─────────────────────────────────────────────────────────────────────────────

import { Loader2, X } from "lucide-react";

import { useI18n } from "@/lib/i18n";
import { RETI_SOCIAL, formaDi, idFormato, type FormatoSocial } from "@/lib/social-formats";
import { enSocial } from "@/lib/i18n/en-social";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

// Le stringhe di questa superficie vivono fuori dal pacchetto iniziale
// (voce 32): chi le mostra le registra all'import. Sincrono di proposito —
// un caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enSocial);

interface SocialPickerProps {
  open: boolean;
  onClose: () => void;
  /** Crea il progetto con quelle misure e apre l'editor. */
  onCreate: (w: number, h: number) => void;
  creating?: boolean;
}

export const SocialPicker = ({ open, onClose, onCreate, creating }: SocialPickerProps) => {
  const { t } = useI18n();
  if (!open) return null;

  return (
    <div
      data-testid="social-picker"
      // ── z-[80] E NON z-[60] (trovato guardando uno screenshot, 29/7) ──
      // La barra di navigazione in basso (`sidebar.tsx`) e' `z-[70]`: con 60 il
      // menu ci finiva SOTTO, e su telefono l'ultima riga di formati si vedeva
      // tagliata a meta' — «Miniatura» e «Banner» coperte da Home/Progetti.
      // La mia prova non se n'era accorta: verificava che il menu ci fosse e
      // che scorresse, non CHI OCCUPA quel punto dello schermo. E' la stessa
      // famiglia del difetto di «Specchia» (rel. 47), dove Playwright passava
      // sopra un menu che un dito non poteva raggiungere.
      // 80 sta sotto il selettore completo (`z-[90]`), che resta il piu' alto.
      className="fixed inset-0 z-[80] flex items-end justify-center bg-[var(--sovrapposizione)] p-0 sm:items-center sm:p-6"
      onClick={onClose}
      role="presentation"
    >
      {/* `stopPropagation`: il clic sullo sfondo chiude, quello dentro no.
          Senza, scegliere un formato chiuderebbe il menu E creerebbe — e a
          volte solo la prima delle due cose, a seconda di dove si preme. */}
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-card shadow-2xl sm:max-h-[82vh] sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 className="text-[19px] font-bold text-foreground">
              {t("social.picker.title")}
            </h2>
            <p className="mt-0.5 text-min text-muted-foreground">
              {t("social.picker.subtitle")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            data-testid="social-picker-close"
            aria-label={t("common.close")}
            className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Il contenitore che scorre — «un menu a scorrimento», testuale nella
            richiesta. `min-h-0` non è decorativo: senza, in un flex column il
            figlio non si accorcia e la barra di scorrimento non compare mai. */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          {RETI_SOCIAL.map((rete) => (
            <section key={rete.id} className="mb-5 last:mb-1">
              <h3
                data-testid={`social-rete-${rete.id}`}
                className="mb-2 flex items-center gap-2 text-[15px] font-bold text-foreground"
              >
                <span className={`inline-block size-3 rounded-full ${rete.tinta}`} />
                {rete.nome}
              </h3>
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                {rete.formati.map((f) => (
                  <FormatoBottone
                    key={idFormato(rete, f)}
                    id={idFormato(rete, f)}
                    f={f}
                    creating={creating}
                    onCreate={onCreate}
                    etichetta={t(f.key)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
};

const FormatoBottone = ({
  f,
  id,
  creating,
  onCreate,
  etichetta,
}: {
  f: FormatoSocial;
  /** Unico DENTRO la rete: la sola chiave non basta piu (vedi idFormato). */
  id: string;
  creating?: boolean;
  onCreate: (w: number, h: number) => void;
  etichetta: string;
}) => (
  <button
    type="button"
    data-testid={`social-formato-${id}`}
    data-forma={formaDi(f)}
    disabled={creating}
    onClick={() => onCreate(f.w, f.h)}
    className="group flex min-h-[112px] flex-col items-center justify-end gap-2 rounded-2xl border border-border p-3 transition hover:border-violet-400 hover:bg-primary/5 disabled:opacity-60"
  >
    <span className="flex h-14 items-center justify-center">
      {creating ? (
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      ) : (
        // La proporzione VERA, non un'icona generica: è il contenuto che fa da
        // interfaccia, regola d'oro del progetto.
        <span
          className="rounded-[5px] border-2 border-border bg-muted transition group-hover:border-violet-400"
          style={{
            aspectRatio: `${f.w} / ${f.h}`,
            ...(f.w >= f.h ? { width: 52 } : { height: 52 }),
          }}
        />
      )}
    </span>
    <span className="w-full break-words text-center text-[13px] font-semibold leading-tight text-foreground">
      {etichetta}
    </span>
    <span className="text-[11.5px] tabular-nums text-muted-foreground">
      {f.w} × {f.h}
    </span>
  </button>
);
