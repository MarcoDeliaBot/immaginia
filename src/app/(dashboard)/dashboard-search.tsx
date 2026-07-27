"use client";

// ─────────────────────────────────────────────────────────────────────────────
// LA RICERCA CONDIVISA FRA TESTATA E CONTENUTO (27/7, riallineamento desktop).
//
// Il riferimento approvato mette la barra di ricerca **nella testata**, in alto
// e larga, con `Ctrl + K`. Fino a ieri stava dentro il Cockpit, cioè dentro il
// contenuto: era già uscita dal blocco di creazione (dove sembrava servire a
// creare), ma restava nella pagina invece che nell'applicazione.
//
// Spostarla in testata crea un problema di dati: la testata vive nel `layout`,
// il filtro dei progetti vive nella pagina, e sono due alberi diversi.
//
// Tre strade, e perché questa:
// · **stato nella pagina** — impossibile, la testata sta sopra;
// · **parametro nella URL** — linkabile, ma scriverebbe nella cronologia a ogni
//   tasto premuto, e un `router.replace` per lettera è lento e rumoroso;
// · **un contesto minuscolo** — quello che c'è qui: stato locale, immediato,
//   nessun giro di rete, e il `layout` resta un componente server che si limita
//   a montare il provider.
//
// `useDashboardSearch` funziona anche FUORI dal provider e torna uno stato
// inerte. Serve perché la stessa testata compare nell'anteprima di sviluppo e
// in pagine che non hanno una griglia da filtrare: un componente che esplode
// quando manca il contesto costringe a montare il provider ovunque, anche dove
// non significa niente.
// ─────────────────────────────────────────────────────────────────────────────

import { createContext, useContext, useMemo, useState } from "react";

interface SearchState {
  search: string;
  setSearch: (value: string) => void;
}

const DashboardSearchContext = createContext<SearchState | null>(null);

export const DashboardSearchProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [search, setSearch] = useState("");
  const value = useMemo(() => ({ search, setSearch }), [search]);
  return (
    <DashboardSearchContext.Provider value={value}>
      {children}
    </DashboardSearchContext.Provider>
  );
};

/** Fuori dal provider torna uno stato inerte invece di lanciare. */
export const useDashboardSearch = (): SearchState => {
  const context = useContext(DashboardSearchContext);
  return context ?? { search: "", setSearch: () => {} };
};
