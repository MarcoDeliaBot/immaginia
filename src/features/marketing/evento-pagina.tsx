"use client";

// ─────────────────────────────────────────────────────────────────────────────
// L'EVENTO DI UNA PAGINA (30/7).
//
// Le pagine di marketing sono componenti server — non possono mandare un evento
// da sole. Questo pezzetto invisibile lo fa al montaggio, una volta.
//
// Perche' un componente e non una chiamata dentro la pagina: cosi' il controllo
// del consenso resta in UN posto solo (`eventoPixel`), e nessuna pagina puo'
// dimenticarselo.
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect } from "react";

import { eventoPixel } from "./consenso";
import type { EVENTI } from "./pixel";

export const EventoPagina = ({
  evento,
}: {
  evento: (typeof EVENTI)[keyof typeof EVENTI];
}) => {
  useEffect(() => {
    eventoPixel(evento);
  }, [evento]);
  return null;
};
