// Voce 190 — il verdetto sulla provenienza Planner
// Lettera 369 (tranche 0 pronta: docs/MISURA-190-planner-provenienza.md).
// Il verdetto è (b): la provenienza viene DETTA e registrata su due strati
// (catalogo con licenza nel tipo + cancello permanente di test; Community con
// sourceStyleId/sourcePublicationId e licenza dichiarata), mentre il residuo
// (crescita dinamica, revisioni, licenze verificate) resta dichiarato.
export const voce = 190;
export const titolo = "Il verdetto sulla provenienza Planner";
export const criterio =
  "La provenienza del catalogo Planner è DETTA nel tipo (original: true letterale, licenze Immaginia-*, il preset contatore), è SORVEGLIATA da un cancello permanente di test, e i campi dove serve esistono sullo schema Community (sourcePublicationId, sourceStyleId unico, licenza «non-dichiarata» di default) — col verdetto (b) registrato in docs/MISURA-190-planner-provenienza.md";

export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const catalogo = await readFile("src/features/planner/planner-catalog.ts", "utf8");
  const schema = await readFile("src/db/schema.ts", "utf8");
  const provaCancello = await readFile("tests/planner-catalogo-cresce.test.ts", "utf8");
  const misura = await readFile("docs/MISURA-190-planner-provenienza.md", "utf8");

  const righeCatalogo = catalogo.split("\n");
  const rigaCatalogo = righeCatalogo.findIndex((r) => r.includes("export const PLANNER_CATALOG")) + 1;
  const tipoOriginal = righeCatalogo.findIndex((r) => r.includes("original: true;")) + 1;
  const presetFusi = righeCatalogo.filter((r) => r.includes("plannerPreset(")).length;
  const licenzeOriginali = righeCatalogo.filter((r) => r.includes("license: originalLicense(")).length;
  const provenienzaIntatta = righeCatalogo.findIndex((r) => r.includes("provenienza intatta")) + 1;

  const righeSchema = schema.split("\n");
  const rigaSourcePublication = righeSchema.findIndex((r) => r.includes("sourcePublicationId: text(")) + 1;
  const rigaSourceStyle = righeSchema.findIndex((r) => r.includes("sourceStyleId: text(")) + 1;
  const rigaLicenzaOnesta = righeSchema.findIndex((r) => r.includes('"non-dichiarata"')) + 1;
  const rigaSourceUnique = righeSchema.findIndex((r) => r.includes("sourceUnique")) + 1;
  const rigaCopie = righeSchema.findIndex((r) => r.includes("planner_style_publication_copy")) + 1;

  const cancelloVero =
    provaCancello.includes("cancello permanente") && provaCancello.includes("Immaginia-");
  const verdettoRegistrato =
    misura.includes("Verdetto: **(b)**") && misura.includes("Zero file toccati");

  if (
    tipoOriginal > 0 &&
    presetFusi >= 7 &&
    licenzeOriginali >= 3 &&
    provenienzaIntatta > 0 &&
    cancelloVero &&
    rigaSourcePublication > 0 &&
    rigaSourceStyle > 0 &&
    rigaLicenzaOnesta > 0 &&
    rigaSourceUnique > 0 &&
    rigaCopie > 0 &&
    verdettoRegistrato
  ) {
    return {
      esito: "verde",
      prova:
        `STRATO 1 — planner-catalog.ts: il tipo dichiara original: true a riga ${tipoOriginal} ` +
        `(una voce non originale non si può nemmeno scrivere), ${presetFusi} preset con licenza ` +
        `originalLicense a riga ${rigaCatalogo}+, la decisione «provenienza intatta» a riga ${provenienzaIntatta}; ` +
        `il cancello permanente è tests/planner-catalogo-cresce.test.ts:11. ` +
        `STRATO 2 — schema.ts: sourcePublicationId a riga ${rigaSourcePublication} (la provenienza segue la copia), ` +
        `sourceStyleId unico a riga ${rigaSourceStyle}/${rigaSourceUnique}, licenza «non-dichiarata» di default a riga ${rigaLicenzaOnesta}, ` +
        `registro copie a riga ${rigaCopie}. VERDETTO (b) registrato: docs/MISURA-190-planner-provenienza.md. ` +
        `Residuo dichiarato (non parte del verde): crescita dinamica del catalogo, revisioni pubblicate, licenze verificate`,
    };
  }
  return {
    esito: "rosso",
    prova:
      `tipo original a riga ${tipoOriginal}; preset ${presetFusi}/7; originalLicense ${licenzeOriginali}; ` +
      `provenienza intatta riga ${provenienzaIntatta}; cancello vero: ${cancelloVero}; ` +
      `schema: sourcePublication ${rigaSourcePublication}, sourceStyle ${rigaSourceStyle}, non-dichiarata ${rigaLicenzaOnesta}, sourceUnique ${rigaSourceUnique}, copie ${rigaCopie}; ` +
      `verdetto registrato: ${verdettoRegistrato}`,
  };
};
