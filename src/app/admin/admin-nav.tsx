// ─────────────────────────────────────────────────────────────────────────────
// LE VOCI DELLA BARRA, RAGGRUPPATE (fase 2, 8/8)
//
// Il prototipo ha una barra a rotaia con le voci divise in tre gruppi:
// «Controllo», «Prodotto», «Infrastruttura». Le aree vere della console però
// non sono le sei del prototipo — quelle erano inventate per il mockup. Qui
// stanno le SEI VERE (`AREE_ADMIN`, in piedi dal 30/7) distribuite nei tre
// gruppi del prototipo, che è quello che il prompt chiedeva: adattare la
// struttura del prototipo alle sezioni reali, non forzare le sue.
//
// La corrispondenza, dichiarata perché Marco la possa correggere:
//   Controllo      → Tutto · Numeri · Persone
//   Prodotto       → Contenuti · Moderazione
//   Infrastruttura → Sistema
//
// ⚠️ «Tutto» NON è stata rinominata «Panoramica» come nel prototipo. Non è
// pigrizia: «Tutto» mostra il pannello intero in una schermata sola, ed è il
// modo in cui questa pagina si usa col Ctrl+F del browser — sta scritto nel
// commento che l'ha creata. «Panoramica» prometterebbe un riassunto che non c'è.
//
// ⚠️ DUE ICONE SONO NUOVE, e disegnate nella stessa lingua delle altre (riquadro
// 24, solo tratto, spessore 1,7): «Numeri» e «Moderazione» non hanno una
// corrispondente nel prototipo, perché lì quelle sezioni non esistono. Le altre
// quattro sono le sue, prese tali e quali.
// ─────────────────────────────────────────────────────────────────────────────
import type { AreaAdmin } from "./admin-sidebar";

interface VoceNav {
  id: AreaAdmin;
  label: string;
  icona: React.ReactNode;
}

interface GruppoNav {
  titolo: string;
  voci: VoceNav[];
}

const S = ({ children }: { children: React.ReactNode }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
    {children}
  </svg>
);

export const GRUPPI_NAV: GruppoNav[] = [
  {
    titolo: "Controllo",
    voci: [
      {
        id: "tutto",
        label: "Tutto",
        // del prototipo: i quattro riquadri della «Panoramica»
        icona: (
          <S>
            <rect x="3" y="3" width="7" height="9" rx="1.5" />
            <rect x="14" y="3" width="7" height="5" rx="1.5" />
            <rect x="14" y="12" width="7" height="9" rx="1.5" />
            <rect x="3" y="16" width="7" height="5" rx="1.5" />
          </S>
        ),
      },
      {
        id: "numeri",
        label: "Numeri",
        // nuova, stessa lingua: tre colonne e la linea di base
        icona: (
          <S>
            <path d="M3.5 20.5h17" />
            <rect x="5" y="11" width="4" height="6" rx="1.2" />
            <rect x="11.5" y="6.5" width="4" height="10.5" rx="1.2" />
            <rect x="18" y="14" width="2.5" height="3" rx="1" />
          </S>
        ),
      },
      {
        id: "persone",
        label: "Persone",
        // del prototipo: «Utenti»
        icona: (
          <S>
            <circle cx="9" cy="8" r="3.2" />
            <path d="M3.5 20c0-3.2 2.5-5.4 5.5-5.4s5.5 2.2 5.5 5.4" />
            <path d="M16.5 6.2a3 3 0 0 1 0 5.6M17 14.8c2.1.5 3.5 2.4 3.5 5.2" />
          </S>
        ),
      },
    ],
  },
  {
    titolo: "Prodotto",
    voci: [
      {
        id: "contenuti",
        label: "Contenuti",
        // del prototipo: «Template»
        icona: (
          <S>
            <rect x="3" y="3" width="18" height="18" rx="2.5" />
            <path d="M3 9h18M9 21V9" />
          </S>
        ),
      },
      {
        id: "moderazione",
        label: "Moderazione",
        // nuova, stessa lingua: lo scudo con la spunta
        icona: (
          <S>
            <path d="M12 3.2l7 2.6v5.4c0 4.3-2.9 7.6-7 9.6-4.1-2-7-5.3-7-9.6V5.8z" />
            <path d="M9.2 12.1l2 2 3.6-3.8" />
          </S>
        ),
      },
    ],
  },
  {
    titolo: "Infrastruttura",
    voci: [
      {
        id: "sistema",
        label: "Sistema",
        // del prototipo: i due ripiani del rack
        icona: (
          <S>
            <rect x="3" y="4" width="18" height="7" rx="2" />
            <rect x="3" y="13" width="18" height="7" rx="2" />
            <path d="M7 7.5h.01M7 16.5h.01" />
          </S>
        ),
      },
    ],
  },
];

/** Tutte le voci in fila, per la palette dei comandi e per i controlli. */
export const VOCI_NAV: VoceNav[] = GRUPPI_NAV.flatMap((g) => g.voci);
