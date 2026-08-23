"use client";

// ─────────────────────────────────────────────────────────────────────────────
// CONDIVIDERE UNA BACHECA (30/7).
//
// ── COSA SI PUÒ E COSA NO, DETTO SUBITO ──
// **Non c'è il lavoro simultaneo.** Due persone sulla stessa bacheca nello
// stesso momento non si vedono muovere le schede a vicenda: l'ultima scrittura
// vince e l'altra se ne accorge ricaricando. Arriva col server nostro, ed è
// scritto nel riquadro qui sotto — perché una condivisione che sembra Google
// Docs e non lo è fa perdere lavoro alla seconda persona.
//
// ── DUE RUOLI, E LA RAGIONE DEL SECONDO ──
// **Editor** sposta e aggiunge; **lettore** guarda. Il lettore non è un
// dettaglio da spuntare: serve per far vedere l'avanzamento a un cliente senza
// che possa spostargli le schede sotto le mani.
//
// ── SI INVITA CHI HA GIÀ UN ACCOUNT, E SE NON CE L'HA LO DICIAMO ──
// Non partono mail d'invito con un link: se l'indirizzo non ha un account, il
// server risponde «non registrato» e lo si scrive. Far finta di aver invitato
// qualcuno che non riceverà niente è una bugia che si scopre solo quando la
// persona non arriva.
// ─────────────────────────────────────────────────────────────────────────────
import { useState } from "react";
import { Loader2, UserPlus, X } from "lucide-react";
import { toast } from "sonner";

export interface Membro {
  userId: string;
  nome: string | null;
  email: string | null;
  handle: string | null;
  ruolo: string;
}

export const ShareBoard = ({
  boardId,
  membri,
  sonoProprietario,
  onCambiato,
  suFondoScuro = false,
}: {
  boardId: string;
  membri: Membro[];
  sonoProprietario: boolean;
  onCambiato: () => void;
  /** Il pulsante vive dentro la bacheca: su viola il grigio non si vede. */
  suFondoScuro?: boolean;
}) => {
  const [aperto, setAperto] = useState(false);
  const [email, setEmail] = useState("");
  const [ruolo, setRuolo] = useState<"editor" | "lettore">("editor");
  const [invio, setInvio] = useState(false);

  const invita = async () => {
    const pulito = email.trim();
    if (!pulito || invio) return;
    setInvio(true);
    try {
      const r = await fetch(`/api/boards/${boardId}/membri`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: pulito, ruolo }),
      });
      const b = await r.json().catch(() => null);
      if (!r.ok) {
        toast.error(
          b?.error === "non-registrato"
            ? "Questo indirizzo non ha ancora un account su Immaginia."
            : "Non è stato possibile aggiungere questa persona.",
        );
        return;
      }
      setEmail("");
      toast.success("Persona aggiunta alla bacheca.");
      onCambiato();
    } finally {
      setInvio(false);
    }
  };

  const togli = async (m: Membro) => {
    if (!window.confirm(`Togliere ${m.nome ?? m.email ?? "questa persona"} dalla bacheca?`)) {
      return;
    }
    await fetch(`/api/boards/${boardId}/membri/${m.userId}`, { method: "DELETE" });
    toast.success("Persona rimossa.");
    onCambiato();
  };

  return (
    <div className="relative">
      <button
        type="button"
        data-testid="board-condividi"
        onClick={() => setAperto((v) => !v)}
        // ⚠️ Il ramo CHIARO non prende i token del tema (23/8). Il pulsante
        // vive dentro la bacheca, sopra una sfumatura scelta dall'utente che
        // non segue il tema: `text-foreground` di notte diventava quasi bianco
        // sopra un fondo rimasto chiaro e la scritta spariva dentro il bordo —
        // «un riquadro vuoto», misurato 1,03. Bordo e velo dell'hover seguono
        // lo stesso inchiostro fisso, cosi' l'hover SCURISCE il fondo invece di
        // schiarire il testo, che e' la regola della grafica.
        className={`flex h-10 items-center gap-2 rounded-xl border px-3.5 text-nota font-semibold transition ${
          suFondoScuro
            ? "border-white/50 text-primary-foreground hover:bg-card/15"
            : "border-su-chiaro/25 text-su-chiaro hover:bg-su-chiaro/10"
        }`}
      >
        <UserPlus className="size-4" />
        {membri.length > 1 ? `In ${membri.length}` : "Condividi"}
      </button>

      {aperto && (
        <div
          data-testid="board-condivisione"
          className="absolute right-0 z-20 mt-2 w-[340px] rounded-2xl border bg-card p-4 shadow-xl"
        >
          <div className="mb-3 flex items-start justify-between gap-2">
            <p className="text-base font-bold text-foreground">Chi vede questa bacheca</p>
            <button
              type="button"
              onClick={() => setAperto(false)}
              aria-label="Chiudi"
              className="rounded p-1 text-muted-foreground transition hover:bg-muted"
            >
              <X className="size-3.5" />
            </button>
          </div>

          <ul className="mb-3 space-y-1.5">
            {membri.map((m) => (
              <li
                key={m.userId}
                data-testid={`membro-${m.userId}`}
                className="flex items-center justify-between gap-2 rounded-lg bg-muted px-3 py-2"
              >
                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-medium text-foreground">
                    {m.nome ?? m.handle ?? m.email ?? "senza nome"}
                  </span>
                  <span className="block text-min text-muted-foreground">
                    {m.ruolo === "proprietario"
                      ? "proprietario"
                      : m.ruolo === "lettore"
                        ? "può solo guardare"
                        : "può modificare"}
                  </span>
                </span>
                {sonoProprietario && m.ruolo !== "proprietario" && (
                  <button
                    type="button"
                    data-testid={`membro-togli-${m.userId}`}
                    onClick={() => void togli(m)}
                    aria-label="Togli dalla bacheca"
                    className="shrink-0 rounded p-1 text-muted-foreground transition hover:bg-rose-500/10 hover:text-rose-600"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </li>
            ))}
          </ul>

          {sonoProprietario ? (
            <>
              <div className="flex gap-2">
                <input
                  data-testid="condividi-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") void invita();
                  }}
                  placeholder="email della persona"
                  className="h-10 min-w-0 flex-1 rounded-lg border px-3 text-[14px] outline-none focus:border-primary"
                />
                <select
                  data-testid="condividi-ruolo"
                  value={ruolo}
                  onChange={(e) => setRuolo(e.target.value as "editor" | "lettore")}
                  className="h-10 shrink-0 rounded-lg border px-2 text-min outline-none"
                >
                  <option value="editor">modifica</option>
                  <option value="lettore">guarda</option>
                </select>
              </div>
              <button
                type="button"
                data-testid="condividi-aggiungi"
                onClick={() => void invita()}
                disabled={!email.trim() || invio}
                className="mt-2 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary text-nota font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
              >
                {invio ? <Loader2 className="size-4 animate-spin" /> : <UserPlus className="size-4" />}
                Aggiungi alla bacheca
              </button>
              <p className="mt-2.5 text-min leading-5 text-muted-foreground">
                Chi aggiungi la trova fra le sue bacheche. <b>Non si lavora
                contemporaneamente</b>: se siete in due sulla stessa scheda vince
                l&apos;ultima modifica, e ci si accorge ricaricando.
              </p>
            </>
          ) : (
            <p className="text-[13px] leading-5 text-muted-foreground">
              Solo chi ha creato la bacheca può aggiungere o togliere persone.
            </p>
          )}
        </div>
      )}
    </div>
  );
};
