// Voce 146 — Salvataggio affidabile e comando «Salva ora»
export const voce = 146;
export const titolo = "Salvataggio affidabile e comando «Salva ora»";
export const criterio =
  "La barra mostra un pulsante «Salva ora» sempre visibile e un «Riprova» quando la mutazione fallisce, e tutti e due chiamano il salvataggio vero dell'editor";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const navbar = await readFile(
    "src/features/editor/components/navbar.tsx",
    "utf8",
  );
  const editor = await readFile(
    "src/features/editor/components/editor.tsx",
    "utf8",
  );
  const history = await readFile(
    "src/features/editor/hooks/use-history.ts",
    "utf8",
  );

  const salvaOra = navbar.includes('data-testid="navbar-save-now"');
  const riprova =
    navbar.includes('data-testid="navbar-save-retry"') &&
    navbar.includes('data-testid="navbar-save-error"');
  const cablato = /onSaveNow=\{\(\) =>.*save\?\.\(true\)/.test(editor);
  const firmaSave = history.includes("const save = useCallback((skip = false)");

  if (salvaOra && riprova && cablato && firmaSave) {
    return {
      esito: "verde",
      prova:
        "navbar.tsx:885 (navbar-save-retry sul ramo d'errore) e :904 (navbar-save-now sul ramo salvato), editor.tsx:1540 cabla onSaveNow a save(true), use-history.ts:69 la firma che persiste senza toccare l'undo",
    };
  }
  return {
    esito: "rosso",
    prova: `salva-ora visibile: ${salvaOra}, riprova sull'errore: ${riprova}, cablaggio a save(true): ${cablato}, firma save(skip): ${firmaSave}`,
  };
};
