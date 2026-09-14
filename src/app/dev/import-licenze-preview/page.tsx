"use client";

import { VistaImportLicenze, type RigaImport } from "@/app/admin/import-licenze/vista";

// ─────────────────────────────────────────────────────────────────────────────
// LA PREVIEW DELLA CONSOLE «IMPORT CON LICENZA» (lettera 395).
//
// Come le altre preview /dev: quella che si salta nella prova browser è la
// sessione e il database, NON la vista. Le tre righe sono le tre sorgenti del
// sorvegliante (yft-design, Elementor, Gutenberg) con tre licenze diverse, e
// la vista che filtra per fonte qui è la STESSA che monta la console vera.
// ─────────────────────────────────────────────────────────────────────────────

const RIGHE: RigaImport[] = [
  {
    chiave: "cartello-yft",
    nome: "Cartello mercato",
    spdx: "MIT",
    fonte: "yft-design di prova",
    url: "https://esempio.invalid/cartello.yft",
    email: "anna@esempio.it",
    updatedAt: "2026-09-14 10:00",
  },
  {
    chiave: "poster-elementor",
    nome: "Poster elemento",
    spdx: "CC0-1.0",
    fonte: "export elementor di prova",
    url: "https://esempio.invalid/poster.json",
    email: "bruno@esempio.it",
    updatedAt: "2026-09-14 09:30",
  },
  {
    chiave: "post-gutenberg",
    nome: "Mercato del sabato",
    spdx: "CC-BY-4.0",
    fonte: "post gutenberg di prova",
    url: "https://esempio.invalid/post",
    email: "carla@esempio.it",
    updatedAt: "2026-09-14 09:00",
  },
];

export default function PaginaPreview() {
  return (
    <main className="mx-auto max-w-4xl space-y-4 p-6" data-testid="import-licenze-preview">
      <h1 className="text-xl font-semibold">Import con licenza · preview</h1>
      <VistaImportLicenze righe={RIGHE} />
    </main>
  );
}
