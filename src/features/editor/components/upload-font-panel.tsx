"use client";

// ─────────────────────────────────────────────────────────────────────────────
// CARICA FONT (resto voce 138/140, PROMPT 5) — il pannello nel selettore font.
//
// L'utente carica un SUO font (.ttf/.otf/.woff2, max 5 MB), dichiara di avere
// il diritto d'uso, e il font: (1) viene validato coi magic number LATO
// CLIENT per il riscontro immediato e RIDATO alla rotta che rifà la
// validazione sul server (fiducia zero sul client); (2) entra nei «Miei font»
// del selettore; (3) si registra con FontFace per l'uso immediato.
//
// ── PRIVACY ── l'elenco dei font caricati vive in localStorage del browser:
// nessun elenco condiviso fra utenti, nessun font admin.
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useState } from "react";
import { Loader2, Upload, X } from "lucide-react";

import { useI18n } from "@/lib/i18n";

const CHIAVE_MIEI = "immaginia.font-mie";
const TETTO_BYTES = 5 * 1024 * 1024;

export interface FontMio {
  nome: string;
  url: string;
}

/** I font caricati dall'utente su QUESTO browser (localStorage). */
export const leggiFontMiei = (): FontMio[] => {
  try {
    const raw = localStorage.getItem(CHIAVE_MIEI);
    const lista = raw ? (JSON.parse(raw) as FontMio[]) : [];
    return Array.isArray(lista) ? lista : [];
  } catch {
    return [];
  }
};

const salvaFontMiei = (lista: FontMio[]) => {
  try {
    localStorage.setItem(CHIAVE_MIEI, JSON.stringify(lista));
  } catch {}
};

/** Registra i font dell'utente nel documento (FontFace), una volta sola per
 * nome: serve AFFANCCHÉ il selettore mostri il testo col font vero. */
export const registraFontMiei = async (): Promise<FontMio[]> => {
  const miei = leggiFontMiei();
  for (const f of miei) {
    try {
      if (document.fonts.check(`16px "${f.nome}"`)) continue;
      const face = new FontFace(f.nome, `url(${f.url})`);
      await face.load();
      document.fonts.add(face);
    } catch {
      /* un font che il browser non sa leggere non blocca gli altri */
    }
  }
  return miei;
};

export const UploadFontPanel = ({
  onAggiunta,
}: {
  onAggiunta: (font: FontMio) => void;
}) => {
  const { t } = useI18n();
  const [aperto, setAperto] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [licenza, setLicenza] = useState(false);
  const [invio, setInvio] = useState(false);
  const [errore, setErrore] = useState<string | null>(null);

  /** I primi 4 byte del file, letti nel browser: stesso controllo del server. */
  const magicOk = async (f: File): Promise<boolean> => {
    const testa = new Uint8Array(await f.slice(0, 4).arrayBuffer());
    const ttf = testa[0] === 0x00 && testa[1] === 0x01 && testa[2] === 0x00 && testa[3] === 0x00;
    const otto = testa[0] === 0x4f && testa[1] === 0x54 && testa[2] === 0x54 && testa[3] === 0x4f;
    const wof2 = testa[0] === 0x77 && testa[1] === 0x4f && testa[2] === 0x46 && testa[3] === 0x32;
    return ttf || otto || wof2;
  };

  const invia = async (f: File) => {
    setInvio(true);
    setErrore(null);
    try {
      if (!(await magicOk(f))) {
        setErrore(t("font.uploadErrore"));
        return;
      }
      const form = new FormData();
      form.append("file", f);
      form.append("licenza", "1");
      const r = await fetch("/api/fonts-upload", { method: "POST", body: form });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j?.ok || !j.url || !j.nome) {
        setErrore(j?.error === "font-dimensione" ? t("font.uploadTetto") : t("font.uploadErrore"));
        return;
      }
      // FontFace immediato: il testo lo si vede senza ricaricare l'editor.
      try {
        const face = new FontFace(j.nome, `url(${j.url})`);
        await face.load();
        document.fonts.add(face);
      } catch {
        /* il font non si è caricato nel documento: si segnala, non si blocca */
      }
      const miei = leggiFontMiei().filter((x) => x.nome !== j.nome);
      miei.unshift({ nome: j.nome, url: j.url });
      salvaFontMiei(miei.slice(0, 20));
      onAggiunta({ nome: j.nome, url: j.url });
      setFile(null);
      setLicenza(false);
      setAperto(false);
    } catch {
      setErrore(t("font.uploadErrore"));
    } finally {
      setInvio(false);
    }
  };


  return (
    <div className="border-b p-4">
      {!aperto ? (
        <button
          type="button"
          data-testid="font-upload-apri"
          onClick={() => setAperto(true)}
          className="flex w-full items-center gap-2 rounded-xl border border-dashed px-3 py-2.5 text-[14px] font-medium text-muted-foreground transition hover:bg-muted"
        >
          <Upload className="size-4" /> {t("font.upload")}
        </button>
      ) : (
        <div className="space-y-2 rounded-xl border p-3" data-testid="font-upload-panello">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold text-foreground">{t("font.upload")}</span>
            <button
              type="button"
              aria-label={t("font.uploadChiudi")}
              onClick={() => { setAperto(false); setErrore(null); }}
              className="rounded p-1 text-muted-foreground hover:bg-muted"
            >
              <X className="size-4" />
            </button>
          </div>
          <input
            type="file"
            accept=".ttf,.otf,.woff2"
            data-testid="font-upload-file"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              setFile(f);
              setErrore(null);
              if (f && f.size > TETTO_BYTES) {
                setErrore(t("font.uploadTetto"));
              }
            }}
            className="w-full rounded-xl border p-2 text-sm"
          />
          <p className="text-[12px] text-muted-foreground">{t("font.uploadFormats")}</p>
          <label className="flex items-start gap-2 text-[12px] text-muted-foreground">
            <input
              type="checkbox"
              data-testid="font-upload-licenza"
              checked={licenza}
              onChange={(e) => setLicenza(e.target.checked)}
              className="mt-0.5"
            />
            {t("font.license")}
          </label>
          <button
            type="button"
            data-testid="font-upload-invia"
            disabled={!file || !licenza || invio || !!errore}
            onClick={() => file && void invia(file)}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-primary-foreground disabled:opacity-40"
          >
            {invio ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
            {t("font.uploadInvia")}
          </button>
          {errore && <p className="text-[12px] text-red-600">{errore}</p>}
        </div>
      )}
    </div>
  );
};
