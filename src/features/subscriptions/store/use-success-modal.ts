import { create } from "zustand";

/**
 * ⚠️ IL MODALE SA QUALE PIANO E' STATO COMPRATO (10/8).
 *
 * Prima non lo sapeva, e diceva «Benvenuto in Pro» a chiunque: la chiave i18n
 * aveva «Pro» dentro il testo. Con il solo Pro in vendita era vero per caso —
 * il giorno dell'Ultra sarebbe stata una bugia sulla schermata che una persona
 * vede subito dopo aver pagato.
 *
 * `null` = non lo sappiamo: il modale allora non nomina nessun piano, invece
 * di nominarne uno a caso.
 */
type SuccessModalState = {
  isOpen: boolean;
  piano: string | null;
  onOpen: (piano?: string | null) => void;
  onClose: () => void;
};

export const useSuccessModal = create<SuccessModalState>((set) => ({
  isOpen: false,
  piano: null,
  onOpen: (piano = null) => set({ isOpen: true, piano: piano ?? null }),
  onClose: () => set({ isOpen: false }),
}));
