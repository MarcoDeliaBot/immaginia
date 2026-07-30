"use client";

// ─────────────────────────────────────────────────────────────────────────────
// ANTEPRIMA DELLE BACHECHE (30/7) — rotta-arnese, come `/dev/dashboard-preview`.
//
// `/board` e `/board/[id]` passano da `protectServer()`: senza una sessione VERA
// lato server rimandano al login, quindi una prova in browser non le raggiunge
// mai. È lo stesso motivo per cui la Dashboard ha la sua anteprima dal 22/7.
//
// Qui si montano i componenti VERI — `BoardsList` e `BoardView`, non copie —
// così una prova che passa qui dice qualcosa su ciò che vede una persona. Una
// finta pagina che somiglia a quella vera è il modo migliore per avere prove
// verdi su una schermata che non esiste (release 50, lezione già pagata).
//
// ── L'INDIRIZZO SI LEGGE IN UN EFFETTO, E NON È UN VEZZO ──
// La prima versione faceva `typeof window !== "undefined"` dentro il render: il
// server disegnava l'elenco, il browser disegnava la bacheca, e React buttava
// via l'HTML del server — errore #418, trovato dalla prova nel giro di un
// minuto. È il TERZO caso oggi della stessa famiglia, dopo «2 ore fa» e la data
// della scheda «riprendi». La regola è quella scritta in `useAreaAdmin`
// (rel. 57): al primo giro il browser disegna esattamente quello che ha
// disegnato il server, e l'indirizzo si guarda subito dopo.
//
// In produzione non esiste: `notFound()`.
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useState } from "react";
import { notFound } from "next/navigation";

import { BoardsList } from "@/app/(dashboard)/board/boards-list";
import { BoardView } from "@/app/(dashboard)/board/[id]/board-view";

export default function BachecaPreview() {
  // `?board=<id>` apre la bacheca singola; senza, si vede l'elenco. Un solo
  // indirizzo per due schermate, perché sono due passi dello stesso lavoro.
  const [id, setId] = useState<string | null>(null);
  useEffect(() => {
    setId(new URLSearchParams(window.location.search).get("board"));
  }, []);

  if (
    process.env.NODE_ENV !== "development" &&
    process.env.NEXT_PUBLIC_E2E !== "true"
  ) {
    notFound();
  }

  return (
    <main className="min-h-[100dvh] bg-muted p-6">
      <div className="mx-auto max-w-[1440px] rounded-2xl bg-white p-6">
        {id ? <BoardView boardId={id} /> : <BoardsList />}
      </div>
    </main>
  );
}
