// ─────────────────────────────────────────────────────────────────────────────
// L'ATTESTATO COME IMMAGINE (30/7).
//
// ── PERCHÉ SERVE, E PERCHÉ NON BASTAVA LA PAGINA ──
// Quest V2 rilascia attestati verificabili dal 24/7, e da allora si possono
// **mandare**: un indirizzo che chiunque apre e vede la firma. Ma un attestato
// si condivide su LinkedIn, su WhatsApp, in una storia — e lì non si apre
// niente: si vede un rettangolo. Senza immagine, il link di un traguardo ha lo
// stesso aspetto di un link qualunque, e nessuno lo apre.
//
// ── PERCHÉ UN'IMMAGINE VERA E NON UNO SCREENSHOT ──
// I crawler social non eseguono JavaScript e non scaricano i `data:` URL: la
// stessa lezione già pagata su `/d/[id]/og-image` e `/u/[handle]/og-image`. Qui
// si disegna l'immagine sul server e si servono i byte.
//
// ── ZERO LETTURE DEL DATABASE, E NON È UN DETTAGLIO ──
// L'attestato è **firmato dentro il token**: `verifyQuestCertificate` legge
// handle, livello e data dalla firma, senza chiedere niente a nessuno. Quindi
// questa rotta pubblica — che i crawler chiamano una volta per ogni
// condivisione, e le anteprime richiamano a ogni ricondivisione — non tocca
// Neon nemmeno una volta. È la stessa disciplina del 26/7, applicata prima che
// il problema esista invece che dopo.
//
// ── UN TOKEN MANOMESSO NON DÀ UN ERRORE ──
// Dà un'immagine che dice «attestato non valido», come fa la pagina. Un 404
// farebbe apparire il link rotto; qui il link funziona e racconta la verità,
// che è esattamente il punto di un attestato verificabile.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { ImageResponse } from "next/og";

import { verifyQuestCertificate } from "@/lib/quest-certificate";
import { descriviAttestato } from "@/lib/quest-certificate-labels";

export const runtime = "nodejs";

// ─────────────────────────────────────────────────────────────────────────────
// IL CARATTERE, E DUE STRADE SBAGLIATE PROVATE PRIMA
//
// Il disegnatore di immagini non conosce i CSS del sito: senza un file di font
// usa il suo, che ha **un peso solo**. Il risultato si legge, ma un titolo a 900
// e una didascalia a 400 vengono identici — su un attestato, che è un oggetto
// fatto per essere mostrato, la tipografia è metà del lavoro.
//
// **Primo tentativo**: leggere i file accanto a questo sorgente con
// `new URL("./font/…", import.meta.url)`. Non funziona e **non dà errore**: dopo
// la compilazione quell'indirizzo punta al pacchetto generato, non ai sorgenti;
// la lettura fallisce, scatta il ripiego e l'immagine esce col carattere di
// prima. L'ho scoperto solo perché il PNG pesava **esattamente** gli stessi
// 32.750 byte di prima.
//
// **Secondo tentativo**: scaricarli dall'origine della richiesta. Funzionava, ed
// era una piccola SSRF: l'origine si ricava dall'intestazione `Host`, che la
// manda il client. Bastava falsificarla per far scaricare al nostro server un
// file da un indirizzo scelto da qualcun altro. Scartato.
//
// **Quello che c'è adesso**: si legge dal disco, e `next.config.mjs` dichiara i
// due file fra quelli da portare nel pacchetto serverless. Nessuna rete, niente
// che dipenda da cosa il client racconta di sé. Si legge una volta per processo.
//
// Se mancassero lo stesso, si torna al carattere predefinito invece di
// rispondere 500: un'immagine coi pesi sbagliati è un difetto estetico, una che
// non carica fa sembrare rotto il sito a chi riceve il link.
// ─────────────────────────────────────────────────────────────────────────────
const caricaCaratteri = () => {
  try {
    const cartella = join(process.cwd(), "public", "font");
    return [
      {
        name: "Inter",
        data: readFileSync(join(cartella, "inter-400.woff")),
        weight: 400 as const,
        style: "normal" as const,
      },
      {
        name: "Inter",
        data: readFileSync(join(cartella, "inter-900.woff")),
        weight: 900 as const,
        style: "normal" as const,
      },
    ];
  } catch {
    return undefined;
  }
};

const CARATTERI = caricaCaratteri();

export const revalidate = 86_400;

const LARGHEZZA = 1200;
const ALTEZZA = 630;

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  const attestato = verifyQuestCertificate(decodeURIComponent(token));

  // Stessi colori della pagina: chi apre il link dopo aver visto l'anteprima
  // deve riconoscere la stessa cosa, non atterrare su un'altra grafica.
  const sfondo = "#0f1115";
  const accento = attestato ? "#34d399" : "#f87171";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: sfondo,
          padding: "72px 80px",
          color: "#f3f5f9",
          fontFamily: CARATTERI ? "Inter" : "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              background: "#8b5cf6",
              display: "flex",
            }}
          />
          <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: -0.5 }}>
            immaginia
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              fontSize: 26,
              fontWeight: 800,
              letterSpacing: 4,
              textTransform: "uppercase",
              color: accento,
              display: "flex",
            }}
          >
            {attestato ? "Attestato verificato" : "Attestato non valido"}
          </div>
          <div
            style={{
              fontSize: attestato ? 88 : 64,
              fontWeight: 900,
              lineHeight: 1.05,
              marginTop: 20,
              display: "flex",
            }}
          >
            {attestato
              ? descriviAttestato(attestato.kind, attestato.subject, { completo: false })
              : "Questa firma non corrisponde"}
          </div>
          {attestato && (
            <div
              style={{
                fontSize: 40,
                marginTop: 26,
                color: "#cbd5e1",
                display: "flex",
              }}
            >
              {`@${attestato.handle} · ${attestato.xp} XP`}
            </div>
          )}
        </div>

        <div style={{ fontSize: 26, color: "#94a3b8", display: "flex" }}>
          {attestato
            ? `Rilasciato il ${new Date(attestato.issuedAt).toLocaleDateString("it-IT", {
                day: "2-digit",
                month: "long",
                year: "numeric",
              })} · verificabile su immaginia.com`
            : "Chiedi a chi te lo ha mandato di ricopiare il link per intero"}
        </div>
      </div>
    ),
    {
      width: LARGHEZZA,
      height: ALTEZZA,
      ...(CARATTERI ? { fonts: CARATTERI } : {}),
      // Il ripiego sul carattere predefinito è SILENZIOSO per costruzione — è
      // il suo mestiere — e mi ha già ingannato una volta: l'immagine usciva
      // uguale e sembrava tutto a posto. Questa intestazione lo rende una cosa
      // che si può controllare da fuori, ed è quello che fa
      // `e2e/smoke-attestato-immagine.mjs`. Non espone niente di nostro.
      headers: { "x-immaginia-font": CARATTERI ? "inter" : "predefinito" },
    },
  );
}
