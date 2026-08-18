"use client";

// ─────────────────────────────────────────────────────────────────────────────
// I PEZZI DELLA COMMUNITY CHE SI POSSONO GUARDARE (voce 125)
//
// Sono componenti di sola presentazione, estratti dal dialogo per una ragione
// misurabile: `renderToStaticMarkup` li rende senza toccare l'anteprima PDF —
// che vive in un hook con effetti e non si rende fuori dal browser — e cosi' il
// MARCATO diventa verificabile. È li' che si vede se un cuore è un pulsante con
// un nome accessibile o un `div` colorato, e se un errore è un allarme
// annunciato o solo testo rosso.
//
// ⚠️ Le parole arrivano dall'alto (`testo`), non da `useI18n()` qui dentro. Non
// è cerimonia: un componente che si traduce da sé si può rendere solo con il
// motore i18n montato, e allora la prova misurerebbe quello. Il dizionario lo
// consulta il dialogo, una volta sola, e queste parti restano pure.
// ─────────────────────────────────────────────────────────────────────────────

import * as React from "react";
import { useId, type ReactNode } from "react";


import {
  PLANNER_COMMUNITY_LICENSES,
  type PlannerCommunityLicense,
  type PlannerCommunityReportReason,
} from "./planner-community-terms";
import type {
  PlannerPublicationFormErrors,
  PlannerPublicationFormValues,
} from "./planner-community-state";
import type { PlannerPublicationAuthor } from "./planner-style-api";

/**
 * Tutte le parole della Community, in un oggetto solo.
 *
 * ⚠️ È un tipo COMPLETO, non un `Record<string, string>` con dentro anche gli
 * oggetti: `licenses` e `reasons` sono mappe, e un'intersezione con un indice
 * di stringhe non è soddisfacibile — TypeScript la rifiuta e ha ragione. Chi
 * costruisce questo oggetto lo dichiari con questo tipo e basta.
 */
export interface PlannerCommunityTesto {
  favoriteAdd: string;
  favoriteRemove: string;
  favoriteCount: string;
  by: string;
  authorUnknown: string;
  licenseLabel: string;
  licenseNote: string;
  licenses: Record<PlannerCommunityLicense, string>;
  descriptionLabel: string;
  noDescription: string;
  copies: string;
  use: string;
  incompatible: string;
  report: string;
  reportReason: string;
  reportSend: string;
  reportCancel: string;
  reasons: Record<PlannerCommunityReportReason, string>;
  errors: Record<string, string>;
}

/**
 * L'attribuzione della scheda pubblica.
 *
 * ⚠️ Il nome può mancare e l'handle pure: sono due assenze diverse e nessuna
 * si riempie inventando. Senza handle non c'è profilo da aprire, e un
 * collegamento che non porta da nessuna parte è peggio di nessun collegamento.
 */
export function CommunityAuthorLine({
  author,
  testo,
}: {
  author: PlannerPublicationAuthor;
  testo: Pick<PlannerCommunityTesto, "by" | "authorUnknown">;
}) {
  const etichetta = author.name ?? (author.handle ? `@${author.handle}` : null);
  return (
    <p className="mt-2 text-[11px] font-bold text-muted-foreground" data-testid="planner-community-author">
      {testo.by}{" "}
      {author.profileHref && etichetta ? (
        <a
          href={author.profileHref}
          className="rounded text-foreground underline decoration-dotted underline-offset-2 hover:decoration-solid focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          data-testid="planner-community-author-link"
        >
          {etichetta}
        </a>
      ) : (
        <span>{etichetta ?? testo.authorUnknown}</span>
      )}
    </p>
  );
}

/**
 * ⚠️ Mostra SOLO la traduzione, mai il valore tecnico: `uso-personale` non è
 * una frase che qualcuno debba leggere, e una chiave grezza sullo schermo è il
 * modo più veloce per accorgersi di una traduzione mancante — dall'utente.
 */
export function CommunityLicenseBadge({
  license,
  testo,
}: {
  license: PlannerCommunityLicense;
  testo: Pick<PlannerCommunityTesto, "licenseLabel" | "licenses">;
}) {
  return (
    <p className="mt-1 text-[10px] font-bold text-muted-foreground" data-testid="planner-community-license">
      {testo.licenseLabel}: {testo.licenses[license]}
    </p>
  );
}

export function CommunityFavoriteButton({
  favorited,
  favoriteCount,
  pending,
  testo,
  onToggle,
}: {
  favorited: boolean;
  favoriteCount: number;
  pending: boolean;
  testo: Pick<PlannerCommunityTesto, "favoriteAdd" | "favoriteRemove" | "favoriteCount">;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      // Lo stato lo dice `aria-pressed`, non il colore: un cuore pieno e uno
      // vuoto sono identici per chi non vede la differenza di tinta.
      aria-pressed={favorited}
      disabled={pending}
      onClick={onToggle}
      data-testid="planner-community-favorite"
      className="min-h-11 rounded-xl border border-border bg-background px-3 text-[12px] font-black transition hover:border-primary/35 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {favorited ? testo.favoriteRemove : testo.favoriteAdd}
      <span className="ml-2 font-bold text-muted-foreground">
        {favoriteCount} {testo.favoriteCount}
      </span>
    </button>
  );
}

const Errore = ({ id, children }: { id: string; children: ReactNode }) => (
  <p id={id} role="alert" className="mt-1 text-[11px] font-bold text-red-700">
    {children}
  </p>
);

/**
 * I due campi che l'autore compila prima di pubblicare.
 *
 * ⚠️ L'errore è un ALLARME collegato al campo (`aria-describedby` +
 * `aria-invalid`), non testo rosso a fianco: senza il collegamento, chi naviga
 * con la tastiera sente il nome del campo e non sa perché non va avanti.
 */
export function CommunityPublishFields({
  values,
  errors,
  testo,
  onChange,
}: {
  values: PlannerPublicationFormValues;
  errors: PlannerPublicationFormErrors;
  testo: Pick<PlannerCommunityTesto, "descriptionLabel" | "licenseLabel" | "licenseNote" | "licenses" | "errors">;
  onChange: (values: PlannerPublicationFormValues) => void;
}) {
  const idDescrizione = useId();
  const idLicenza = useId();
  const idErroreDescrizione = `${idDescrizione}-errore`;
  const idErroreLicenza = `${idLicenza}-errore`;
  return (
    <div className="rounded-xl border border-border/70 bg-muted/30 p-2">
      <label htmlFor={idDescrizione} className="mb-1 block text-[11px] font-bold">
        {testo.descriptionLabel}
      </label>
      <textarea
        id={idDescrizione}
        value={values.description}
        rows={2}
        aria-invalid={errors.description ? true : undefined}
        aria-describedby={errors.description ? idErroreDescrizione : undefined}
        onChange={(evento) => onChange({ ...values, description: evento.target.value })}
        className="w-full rounded-xl border border-border bg-background px-2 py-1 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        data-testid="planner-community-description"
      />
      {errors.description ? (
        <Errore id={idErroreDescrizione}>{testo.errors[errors.description]}</Errore>
      ) : null}

      <label htmlFor={idLicenza} className="mb-1 mt-2 block text-[11px] font-bold">
        {testo.licenseLabel}
      </label>
      <select
        id={idLicenza}
        value={values.license}
        aria-invalid={errors.license ? true : undefined}
        aria-describedby={errors.license ? idErroreLicenza : undefined}
        onChange={(evento) => onChange({ ...values, license: evento.target.value })}
        className="min-h-11 w-full rounded-xl border border-border bg-background px-2 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        data-testid="planner-community-license-select"
      >
        {PLANNER_COMMUNITY_LICENSES.map((licenza) => (
          <option key={licenza} value={licenza}>
            {testo.licenses[licenza]}
          </option>
        ))}
      </select>
      {errors.license ? <Errore id={idErroreLicenza}>{testo.errors[errors.license]}</Errore> : null}
      <p className="mt-1 text-[10px] text-muted-foreground">{testo.licenseNote}</p>
    </div>
  );
}
