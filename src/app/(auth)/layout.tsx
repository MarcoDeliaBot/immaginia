import { PannelloValore } from "@/features/auth/components/pannello-valore";

// ─────────────────────────────────────────────────────────────────────────────
// IL TELAIO DELLE PAGINE D'INGRESSO (voce 77, 9/8 — richiesta di Marco del 6/8)
//
// Prima: il modulo da 420px centrato su una foto scurita, e basta. Adesso e'
// un PANNELLO DIVISO — il valore accanto al modulo invece che da nessuna parte.
//
// ⚠️ SU SCHERMO STRETTO IL VALORE STA SOPRA, E RESTA CORTO. Metterlo sotto
// vorrebbe dire che chi arriva da un invito vede un modulo nudo (il difetto di
// partenza); metterlo alto quanto sullo schermo largo spingerebbe il modulo
// sotto la piega, cioe' farebbe scorrere chi voleva solo entrare. Misurato a
// 375x812: il pannello prende 232px e il modulo comincia dentro la prima
// schermata.
//
// ⚠️ Il telaio vale per TUTTE le pagine di questa cartella — ingresso,
// registrazione, password dimenticata, reimposta, verifica email — quindi il
// testo del pannello parla di Immaginia in generale e non dell'accesso: su
// «reimposta la password» un invito a iscriversi sarebbe fuori luogo.
//
// ⚠️ Non tocca NIENTE di `sign-in-card`: i tre modi d'ingresso (password,
// Google, GitHub), il messaggio che distingue i casi d'errore e il rimbalzo su
// `/account?erroreCollegamento=` restano dove sono. E' il confine scritto nella
// voce, ed e' anche il motivo per cui le prove d'ingresso non dovevano cambiare.
// ─────────────────────────────────────────────────────────────────────────────
interface AuthLayoutProps {
  children: React.ReactNode;
}

const AuthLayout = ({ children }: AuthLayoutProps) => {
  return (
    <div className="grid min-h-[100dvh] grid-rows-[auto_1fr] lg:grid-cols-[1.02fr_1fr] lg:grid-rows-1">
      <PannelloValore />
      <main className="flex items-center justify-center bg-background px-3 py-6 sm:p-6 lg:p-10">
        <div className="h-auto w-full max-w-[420px]">{children}</div>
      </main>
    </div>
  );
};

export default AuthLayout;
