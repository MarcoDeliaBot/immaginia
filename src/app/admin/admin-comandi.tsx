"use client";

// ─────────────────────────────────────────────────────────────────────────────
// LA PALETTE DEI COMANDI (fase 2, 8/8)
//
// Il prototipo ha una lente nella testata e un riquadro Ctrl+K. Qui c'è la cosa
// vera, e il confine è dichiarato:
//
// ⚠️ CERCA LE AREE DELLA CONSOLE, NON GLI UTENTI E NON I TEMPLATE. Il prototipo
// scriveva «Cerca utenti, template, comandi…», ma una ricerca sugli utenti
// vorrebbe una rotta che oggi non esiste — e un campo che cerca e non trova
// niente è peggio di un campo che non c'è: è la stessa «finta» di
// `/rimuovi-sfondo`. Quando ci sarà la rotta, questa palette la ospita senza
// cambiare forma. Fino ad allora la scritta dice quello che fa davvero.
//
// Il confronto ignora accenti e maiuscole: chi scrive «moderazione» di fretta
// non deve sapere dove cade l'accento per trovare la voce.
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useMemo, useRef, useState } from "react";

import { VOCI_NAV } from "./admin-nav";
import type { AreaAdmin } from "./admin-sidebar";

// ⚠️ L'intervallo dei segni diacritici si scrive con gli ESCAPE `\u0300-\u036f`,
// mai coi caratteri veri: un segno combinante nel sorgente è invisibile sullo
// schermo, si attacca al carattere che lo precede e si perde al primo strumento
// che tocca il file. È la stessa famiglia della trappola dei caratteri di
// controllo che l'8/8 ha prodotto un cancello morto e verde insieme.
// Nemmeno `\p{Diacritic}`: pretende un bersaglio ES2018 e qui il bersaglio è
// ES2017.
const SEGNI_DIACRITICI = /[\u0300-\u036f]/g;

const semplifica = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(SEGNI_DIACRITICI, "");

export const PaletteComandi = ({
  aperta,
  onChiudi,
  onScegli,
}: {
  aperta: boolean;
  onChiudi: () => void;
  onScegli: (a: AreaAdmin) => void;
}) => {
  const [testo, setTesto] = useState("");
  const [scelta, setScelta] = useState(0);
  const campo = useRef<HTMLInputElement | null>(null);

  // Aprendola si riparte da zero: una palette che ricorda la ricerca di ieri
  // costringe a cancellare prima di poter cercare.
  useEffect(() => {
    if (!aperta) return;
    setTesto("");
    setScelta(0);
    campo.current?.focus();
  }, [aperta]);

  const risultati = useMemo(() => {
    const q = semplifica(testo.trim());
    if (!q) return VOCI_NAV;
    return VOCI_NAV.filter((v) => semplifica(v.label).includes(q));
  }, [testo]);

  // La riga scelta non può restare oltre la fine quando l'elenco si accorcia.
  const attiva = Math.min(scelta, Math.max(0, risultati.length - 1));

  if (!aperta) return null;

  const tasti = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setScelta((s) => Math.min(s + 1, risultati.length - 1));
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setScelta((s) => Math.max(s - 1, 0));
    }
    if (e.key === "Enter" && risultati[attiva]) {
      e.preventDefault();
      onScegli(risultati[attiva].id);
    }
  };

  return (
    <>
      <div className="adm-tendina adm-tendina-aperta" onClick={onChiudi} aria-hidden="true" />
      <div
        className="adm-palette"
        role="dialog"
        aria-modal="true"
        aria-label="Cerca un'area o esegui un comando"
        data-testid="admin-palette"
      >
        <input
          ref={campo}
          type="text"
          className="adm-palette-campo"
          data-testid="admin-palette-campo"
          placeholder="Vai a un'area della console…"
          autoComplete="off"
          value={testo}
          onChange={(e) => {
            setTesto(e.target.value);
            setScelta(0);
          }}
          onKeyDown={tasti}
        />
        <ul className="adm-palette-lista">
          {risultati.map((v, i) => (
            <li key={v.id}>
              <button
                type="button"
                data-testid={`admin-palette-${v.id}`}
                className={
                  i === attiva ? "adm-palette-voce adm-palette-scelta" : "adm-palette-voce"
                }
                onMouseEnter={() => setScelta(i)}
                onClick={() => onScegli(v.id)}
              >
                {v.icona}
                {v.label}
              </button>
            </li>
          ))}
          {risultati.length === 0 && (
            <li className="adm-palette-vuoto" data-testid="admin-palette-vuoto">
              Nessuna area con questo nome.
            </li>
          )}
        </ul>
      </div>
    </>
  );
};
