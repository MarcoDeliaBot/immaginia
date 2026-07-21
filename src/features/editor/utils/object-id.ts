import { fabric } from "fabric";

const OBJECT_ID_PREFIX = "obj";

const randomToken = () => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}_${Math.random().toString(36).slice(2)}`;
};

export const newEditorObjectId = (prefix = OBJECT_ID_PREFIX) =>
  `${prefix}_${randomToken()}`;

export const getEditorObjectId = (
  object: fabric.Object | null | undefined,
): string | null => {
  const value = (object as any)?.objectId;
  return typeof value === "string" && value.trim() ? value : null;
};

/**
 * Assegna un'identità persistente a un oggetto Fabric. Se l'id esiste già
 * nel canvas (caso tipico: clone/duplica), ne crea uno nuovo invece di
 * lasciare due bersagli ambigui per command layer, AI e futuro MCP.
 */
export const ensureEditorObjectId = (
  object: fabric.Object,
  usedIds: Set<string>,
): string => {
  const current = getEditorObjectId(object);
  const objectId = current && !usedIds.has(current)
    ? current
    : newEditorObjectId();
  (object as any).objectId = objectId;
  usedIds.add(objectId);
  return objectId;
};

/** Normalizza tutti gli oggetti top-level e restituisce true se ha riparato dati. */
export const ensureCanvasObjectIds = (canvas: fabric.Canvas): boolean => {
  const usedIds = new Set<string>();
  let changed = false;
  canvas.getObjects().forEach((object) => {
    const before = getEditorObjectId(object);
    const after = ensureEditorObjectId(object, usedIds);
    if (before !== after) changed = true;
  });
  return changed;
};

/** Assegna l'id al nuovo oggetto tenendo conto di quelli già presenti. */
export const ensureAddedObjectId = (
  canvas: fabric.Canvas,
  object: fabric.Object,
): string => {
  const usedIds = new Set(
    canvas
      .getObjects()
      .filter((candidate) => candidate !== object)
      .map(getEditorObjectId)
      .filter((value): value is string => Boolean(value)),
  );
  return ensureEditorObjectId(object, usedIds);
};

export const findCanvasObjectById = (
  canvas: fabric.Canvas,
  objectId: string,
): fabric.Object | undefined =>
  canvas
    .getObjects()
    .find((object) => getEditorObjectId(object) === objectId);
