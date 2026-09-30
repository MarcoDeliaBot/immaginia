"use client";

// ─────────────────────────────────────────────────────────────────────────────
// LA VISTA DEL RIQUADRO (lettera 454): il testo viaggia nelle chiavi i18n
// (admin.campagna.*), presenti nei 36 dizionari — la console si legge anche
// nelle altre lingue dell'admin, come tutto il prodotto.
// ─────────────────────────────────────────────────────────────────────────────
import { useI18n } from "@/lib/i18n";
import { enAdmin } from "@/lib/i18n/en-admin";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

// il pezzo en-admin va registrato chi lo usa (regola dei pezzi di dizionario)
registraDizionarioExtra(enAdmin);

export interface RigaSorgente {
  sorgente: string | null;
  iscritti: number;
}

export const VistaCampagna = ({
  righe,
  ultimi30,
  sempre,
  stato,
}: {
  righe: readonly RigaSorgente[];
  ultimi30: number;
  sempre: number;
  stato: "ok" | "vietato" | "irraggiungibile";
}) => {
  const { t } = useI18n();

  if (stato === "vietato") {
    return (
      <section className="rounded-2xl border bg-card p-5" data-testid="campagna-vietato">
        <h1 className="text-xl font-semibold">{t("admin.campagna.titolo")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">401</p>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border bg-card p-5" data-testid="campagna-riquadro">
      <h1 className="text-xl font-semibold">{t("admin.campagna.titolo")}</h1>
      <p className="mt-1 text-sm text-muted-foreground" data-testid="campagna-finestra">
        {t("admin.campagna.finestra", { n: String(ultimi30), s: String(sempre) })}
      </p>

      {righe.length === 0 ? (
        <p className="mt-4 text-sm" data-testid="campagna-vuoto">
          {t("admin.campagna.vuoto")}
        </p>
      ) : (
        <table className="mt-4 w-full text-sm" data-testid="campagna-tabella">
          <thead>
            <tr className="text-left text-muted-foreground">
              <th className="py-1">{t("admin.campagna.sorgente")}</th>
              <th className="py-1">{t("admin.campagna.iscritti")}</th>
            </tr>
          </thead>
          <tbody>
            {righe.map((riga) => (
              <tr key={riga.sorgente ?? "-"} data-testid="campagna-riga">
                <td className="py-1">
                  {riga.sorgente === null || riga.sorgente === ""
                    ? t("admin.campagna.senzasorgente")
                    : riga.sorgente}
                </td>
                <td className="py-1">{riga.iscritti}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
};
