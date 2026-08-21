"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader } from "lucide-react";
import Link from "next/link";

import { usePaywall } from "@/features/subscriptions/hooks/use-paywall";

import { ResponseType, useGetTemplates } from "@/features/projects/api/use-get-templates";
import { useCreateProject } from "@/features/projects/api/use-create-project";

import { useI18n } from "@/lib/i18n";
import { toast } from "sonner";
import { useBrandKit } from "@/features/brand/api/use-brand-kit";
import { brandApplicabile } from "@/features/brand/brand-apply";

import { TemplateCard } from "./template-card";
import { DataUnavailable } from "./data-unavailable";
import { enDash } from "@/lib/i18n/en-dash";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

// Le stringhe di questa superficie vivono fuori dal pacchetto iniziale
// (voce 32): chi le mostra le registra all'import. Sincrono di proposito —
// un caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enDash);

/** Dove si ricorda la scelta. Lo stesso nome che usa la barra laterale. */
const CHIAVE_BRAND_TEMPLATE = "immaginia.templates.conBrand";

export const TemplatesSection = () => {
  const { t } = useI18n();
  const { shouldBlock, triggerPaywall } = usePaywall();
  const router = useRouter();
  const mutation = useCreateProject();
  const [busyId, setBusyId] = useState<string | null>(null);

  // ── «PER IL TUO BRAND» (30/7) ──
  // Il Creative Cockpit chiedeva template «coi colori e i caratteri gia'
  // dentro». Non un filtro: su un catalogo di poche decine di modelli, mostrare
  // solo quelli che PER CASO usano i tuoi colori darebbe quasi sempre una
  // sezione vuota — peggio di una sezione assente.
  //
  // L'interruttore compare solo se il kit attivo cambierebbe davvero qualcosa:
  // un pulsante che si preme, risponde e non fa niente e' il difetto della
  // release 50.
  const { data: kit } = useBrandKit();
  const conBrandPossibile = brandApplicabile(kit);
  // ── LA CASELLA SI RICORDA (30/7) ──
  // Si riazzerava a ogni apertura della Dashboard: chi lavora sempre col
  // proprio marchio doveva riaccenderla ogni volta, e una preferenza che si
  // dimentica insegna a non usarla.
  //
  // Si legge in un EFFETTO e non durante il render: `localStorage` non esiste
  // sul server, e leggerlo li' darebbe due HTML diversi fra server e browser.
  // Oggi ci sono cascato tre volte in un giorno — «2 ore fa», la data della
  // scheda «riprendi», e l'anteprima delle bacheche — quindi vale la pena che
  // la regola resti scritta accanto al codice che la rispetta.
  const [conBrand, setConBrand] = useState(false);
  useEffect(() => {
    try {
      setConBrand(localStorage.getItem(CHIAVE_BRAND_TEMPLATE) === "1");
    } catch {}
  }, []);

  const cambiaConBrand = (acceso: boolean) => {
    setConBrand(acceso);
    try {
      localStorage.setItem(CHIAVE_BRAND_TEMPLATE, acceso ? "1" : "0");
    } catch {}
  };

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
  } = useGetTemplates({ page: "1", limit: "12" });

  // Il json non arriva più nella lista template (taglio egress Neon 22/7): lo
  // carico dal singolo GET /templates/:id solo quando l'utente sceglie il
  // template, così la dashboard non scarica i disegni di tutti in anticipo.
  const onClick = async (template: ResponseType["data"][0]) => {
    if (template.isPro && shouldBlock) {
      triggerPaywall();
      return;
    }
    if (busyId) return;
    setBusyId(template.id);
    let json: string | null = null;
    try {
      const res = await fetch(`/api/projects/templates/${template.id}`);
      // 402 = «serve l'abbonamento». Dal 2/8 il controllo sta anche nel
      // server, e questo ramo esiste perché il rifiuto ARRIVI ALL'UTENTE: la
      // riga sopra apre il paywall quando il client sa già che il modello è
      // riservato, ma se il client non lo sapesse — elenco vecchio in cache,
      // modello diventato Pro un minuto fa — senza questo il clic non
      // produrrebbe NIENTE. Un rifiuto silenzioso si legge come un guasto.
      if (res.status === 402) {
        setBusyId(null);
        triggerPaywall();
        return;
      }
      if (res.ok) {
        const body = await res.json();
        if (typeof body?.data?.json === "string") json = body.data.json;
      }
    } catch {}
    if (!json) {
      setBusyId(null);
      return;
    }

    // Il brand si applica al JSON PRIMA che il progetto esista: cosi' nasce gia'
    // giusto. Applicarlo dopo, nell'editor, vorrebbe dire un passo di annulla
    // che riporta a un disegno mai visto — e la prima cosa che si vedrebbe
    // sarebbe il template coi colori di qualcun altro.
    let nota: string | null = null;
    if (conBrand && conBrandPossibile) {
      const { applicaBrand } = await import("@/features/brand/brand-apply");
      const esito = applicaBrand(json, kit ?? null);
      json = esito.json;
      // Si dice quanto e' cambiato, e si dice anche quando NON e' cambiato
      // niente: un template fatto di sole foto non ha colori da sostituire, e
      // senza messaggio sembrerebbe che l'interruttore sia rotto.
      nota =
        esito.colori || esito.caratteri
          ? t("dash.brandApplied", { n: esito.colori + esito.caratteri })
          : t("dash.brandNothing");
    }

    mutation.mutate(
      {
        name: t("dash.templateProjectName", { name: template.name }),
        json,
        width: template.width,
        height: template.height,
      },
      {
        onSuccess: ({ data }) => {
          if (nota) toast.success(nota);
          router.push(`/editor/${data.id}`);
        },
        onSettled: () => setBusyId(null),
      },
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <h3 className="font-semibold text-lg">
          {t("templates.title")}
        </h3>
        <div className="flex items-center justify-center h-32">
          <Loader className="size-6 text-muted-foreground animate-spin" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-4">
        <h3 className="font-semibold text-lg">
          {t("templates.title")}
        </h3>
        <DataUnavailable error={error} onRetry={() => void refetch()} />
      </div>
    );
  }

  if (!data?.length) {
    return null;
  }

  return (
    // `data-testid` sulla sezione: un ancoraggio che non dipende da una parola
    // tradotta. Il titolo cambia in trentadue lingue, questo no.
    <div data-testid="templates-section">
      {/* «Template», non «Parti da un template» (28/7, visto guardando la
          pagina intera): la stessa identica frase compariva DUE VOLTE nella
          stessa schermata — come pulsante nella scheda «Crea» e come titolo di
          questa sezione, in tutte e trentadue le lingue. Due cose diverse con
          lo stesso nome insegnano che il nome non vuol dire niente.
          La regola che ne esce: le sezioni si chiamano come le voci di menu
          (nomi), i pulsanti dicono che cosa fanno (azioni). `templates.title`
          esiste già tradotta ovunque: nessuna chiave nuova. */}
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-[19px] font-bold text-foreground">{t("templates.title")}</h2>
        <div className="flex items-center gap-4">
        {conBrandPossibile && (
          <label
            data-testid="templates-brand-toggle"
            className="flex cursor-pointer items-center gap-2 text-[14px] font-medium text-muted-foreground"
          >
            <input
              type="checkbox"
              data-testid="templates-brand-check"
              checked={conBrand}
              onChange={(e) => cambiaConBrand(e.target.checked)}
              className="size-4 accent-violet-600"
            />
            {t("dash.forYourBrand")}
          </label>
        )}
        <Link
          href="/modelli"
          data-testid="templates-see-all"
          className="inline-flex items-center gap-1 text-[14px] font-semibold text-marchio-testo transition hover:text-marchio-testo"
        >
          {t("dash.templates.seeAll")}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
        </div>
      </div>
      {/* Card più piccole delle card progetto (27/7, riferimento approvato):
          quattro su schermo largo erano quasi mezzo schermo l'una, e i template
          finivano per pesare più dei progetti. Sei per riga li riporta al ruolo
          che hanno: un punto di partenza, non il contenuto principale. */}
      {/* La riga restava mezza vuota perche' si chiedevano QUATTRO template a
          una griglia da sei: non era la larghezza, era il `limit`. Adesso ne
          arrivano fino a dodici e se ne mostrano sei, quindi la riga si riempie
          sempre — e con meno di sei le colonne si adattano invece di lasciare
          una superficie bianca. */}
      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {data?.slice(0, 6).map((template) => (
          <TemplateCard
            key={template.id}
            title={template.name}
            // NON `|| ""`: la stringa vuota in `next/image` faceva sparire
            // tutta la sezione (28/7). `null` disegna il segnaposto.
            imageSrc={template.thumbnailUrl}
            onClick={() => onClick(template)}
            disabled={mutation.isPending || busyId !== null}
            description={`${template.width} x ${template.height} px`}
            width={template.width}
            height={template.height}
            isPro={template.isPro}
          />
        ))}
      </div>
    </div>
  );
};
