import { fabric } from "fabric";

import { JSON_KEYS } from "@/features/editor/serialization-keys";
import {
  EDITOR_COMMAND_VERSION,
  MAX_COMMAND_JOURNAL_ENTRIES,
  editorCommandBatchSchema,
} from "@/features/editor/utils/editor-command-schema";
import type {
  EditorCommand,
  EditorCommandBatch,
  EditorCommandReceipt,
  EditorCommandResult,
  EditorCommandSource,
} from "@/features/editor/utils/editor-command-schema";
import { isGuide } from "@/features/editor/utils/grid-guides";
import { isLocked } from "@/features/editor/utils/lock";
import {
  ensureCanvasObjectIds,
  findCanvasObjectById,
  getEditorObjectId,
  newEditorObjectId,
} from "@/features/editor/utils/object-id";
import { normalizeWatermarkStack } from "@/features/editor/utils/watermark";

export * from "@/features/editor/utils/editor-command-schema";

// ⚠️ Confine di caricamento DIFFERITO (voce 95): raggiunto con import() a
// runtime, cosi' worker/kernel E la logica leggera del confine restano FUORI
// dal budget dell'apertura editor. Le semantiche (await/errore/atomicita')
// restano quelle del modulo.
const caricaJsonSenzaCongelare = (
  ...a: Parameters<typeof import("@/features/editor/utils/carica-async")["caricaJsonSenzaCongelare"]>
) => import("@/features/editor/utils/carica-async").then((m) => m.caricaJsonSenzaCongelare(...a));

interface ExecuteEditorCommandsOptions {
  canvas: fabric.Canvas;
  save: () => void;
  autoZoom: () => void;
  skipSave: React.MutableRefObject<boolean>;
  journal: React.MutableRefObject<EditorCommandReceipt[]>;
}

class CommandFailure extends Error {
  constructor(
    readonly code: Exclude<
      Extract<EditorCommandResult, { ok: false }>["error"]["code"],
      "VALIDATION_ERROR" | "BUSY" | "EXECUTION_ERROR"
    >,
    message: string,
  ) {
    super(message);
  }
}

const commandWithIds = (command: EditorCommand): EditorCommand => {
  const commandId = command.commandId ?? newEditorObjectId("cmd");
  if (command.type === "object.addText" || command.type === "object.addShape") {
    return {
      ...command,
      commandId,
      payload: {
        ...command.payload,
        objectId: command.payload.objectId ?? newEditorObjectId(),
      },
    } as EditorCommand;
  }
  return { ...command, commandId };
};

const getTargets = (
  canvas: fabric.Canvas,
  objectIds: string[],
  mutable = true,
): fabric.Object[] => {
  const targets = objectIds.map((objectId) => {
    const object = findCanvasObjectById(canvas, objectId);
    if (!object) {
      throw new CommandFailure(
        "OBJECT_NOT_FOUND",
        `Oggetto non trovato: ${objectId}`,
      );
    }
    if (
      mutable &&
      (object.name === "clip" ||
        isGuide(object) ||
        isLocked(object) ||
        ((object as any).isWatermark &&
          (object as any).watermarkMode === "export"))
    ) {
      throw new CommandFailure(
        "OBJECT_PROTECTED",
        `Oggetto protetto: ${objectId}`,
      );
    }
    return object;
  });
  return [...new Set(targets)];
};

const selectObjects = (canvas: fabric.Canvas, objects: fabric.Object[]) => {
  canvas.discardActiveObject();
  if (objects.length === 1) {
    canvas.setActiveObject(objects[0]);
  } else if (objects.length > 1) {
    canvas.setActiveObject(new fabric.ActiveSelection(objects, { canvas }));
  }
};

const setNestedProperty = (
  object: fabric.Object,
  property: "fill" | "stroke",
  value: string,
) => {
  if (object.type === "group") {
    (object as fabric.Group).forEachObject((child) =>
      setNestedProperty(child, property, value),
    );
    object.dirty = true;
  } else {
    object.set({ [property]: value });
  }
};

const makeStar = (width: number, height: number, options: fabric.IObjectOptions) => {
  const points: Array<{ x: number; y: number }> = [];
  const outerX = width / 2;
  const outerY = height / 2;
  for (let index = 0; index < 10; index += 1) {
    const radius = index % 2 === 0 ? 1 : 0.44;
    const angle = (Math.PI / 5) * index - Math.PI / 2;
    points.push({
      x: outerX + outerX * radius * Math.cos(angle),
      y: outerY + outerY * radius * Math.sin(angle),
    });
  }
  return new fabric.Polygon(points, options);
};

const createShape = (
  shape: "rectangle" | "circle" | "triangle" | "star",
  width: number,
  height: number,
  options: fabric.IObjectOptions,
): fabric.Object => {
  if (shape === "circle") {
    return new fabric.Ellipse({ ...options, rx: width / 2, ry: height / 2 });
  }
  if (shape === "triangle") {
    return new fabric.Triangle({ ...options, width, height });
  }
  if (shape === "star") return makeStar(width, height, options);
  return new fabric.Rect({ ...options, width, height });
};

const centerOnWorkspace = (canvas: fabric.Canvas, object: fabric.Object) => {
  const workspace = canvas.getObjects().find((candidate) => candidate.name === "clip");
  const center = workspace?.getCenterPoint();
  if (center) {
    // API interna già usata dall'editor: centra sul foglio, non sul viewport.
    // @ts-expect-error — Fabric omette _centerObject dalle definizioni pubbliche.
    canvas._centerObject(object, center);
  }
};

const restoreSnapshot = async (
  canvas: fabric.Canvas,
  json: string,
  activeObjectIds: string[],
) => {
  await caricaJsonSenzaCongelare(canvas, JSON.parse(json));
  ensureCanvasObjectIds(canvas);
  normalizeWatermarkStack(canvas);
  const objects = activeObjectIds
    .map((objectId) => findCanvasObjectById(canvas, objectId))
    .filter((object): object is fabric.Object => Boolean(object));
  selectObjects(canvas, objects);
  canvas.renderAll();
};

export const executeEditorCommands = async (
  options: ExecuteEditorCommandsOptions,
  input: unknown,
): Promise<EditorCommandResult> => {
  const parsed = editorCommandBatchSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message: parsed.error.issues
          .slice(0, 3)
          .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
          .join("; "),
      },
    };
  }

  if (options.skipSave.current) {
    return {
      ok: false,
      batchId: parsed.data.batchId,
      error: {
        code: "BUSY",
        message: "L'editor sta già completando un'altra operazione atomica.",
      },
    };
  }

  ensureCanvasObjectIds(options.canvas);
  const batchId = parsed.data.batchId ?? newEditorObjectId("batch");
  const source = parsed.data.source ?? "ui";
  const commands = parsed.data.commands.map(commandWithIds);
  const snapshot = JSON.stringify(options.canvas.toJSON(JSON_KEYS));
  const activeObjectIds = options.canvas
    .getActiveObjects()
    .map(getEditorObjectId)
    .filter((value): value is string => Boolean(value));
  const createdObjectIds: string[] = [];
  const affectedObjectIds = new Set<string>();
  let commandIndex = 0;

  options.skipSave.current = true;
  try {
    for (commandIndex = 0; commandIndex < commands.length; commandIndex += 1) {
      const command = commands[commandIndex];
      switch (command.type) {
        case "object.select": {
          const targets = getTargets(
            options.canvas,
            command.payload.objectIds,
            false,
          );
          selectObjects(options.canvas, targets);
          command.payload.objectIds.forEach((id) => affectedObjectIds.add(id));
          break;
        }
        case "object.addText": {
          const payload = command.payload;
          if (findCanvasObjectById(options.canvas, payload.objectId as string)) {
            throw new CommandFailure(
              "DUPLICATE_OBJECT_ID",
              `objectId già presente: ${payload.objectId}`,
            );
          }
          const object = new fabric.Textbox(payload.text, {
            width: payload.width ?? 420,
            fontSize: payload.fontSize ?? 48,
            fontFamily: "Inter",
            fill: payload.fill ?? "#000000",
            left: payload.left,
            top: payload.top,
          });
          (object as any).objectId = payload.objectId;
          if (payload.label) (object as any).label = payload.label;
          if (payload.left === undefined || payload.top === undefined) {
            centerOnWorkspace(options.canvas, object);
          }
          options.canvas.add(object);
          options.canvas.setActiveObject(object);
          createdObjectIds.push(payload.objectId as string);
          affectedObjectIds.add(payload.objectId as string);
          break;
        }
        case "object.addShape": {
          const payload = command.payload;
          if (findCanvasObjectById(options.canvas, payload.objectId as string)) {
            throw new CommandFailure(
              "DUPLICATE_OBJECT_ID",
              `objectId già presente: ${payload.objectId}`,
            );
          }
          const width = payload.width ?? 320;
          const height = payload.height ?? 320;
          const object = createShape(payload.shape, width, height, {
            left: payload.left,
            top: payload.top,
            fill: payload.fill ?? "#7C3AED",
            stroke: payload.stroke ?? "#000000",
            strokeWidth: payload.strokeWidth ?? 0,
          });
          (object as any).objectId = payload.objectId;
          if (payload.label) (object as any).label = payload.label;
          if (payload.left === undefined || payload.top === undefined) {
            centerOnWorkspace(options.canvas, object);
          }
          options.canvas.add(object);
          options.canvas.setActiveObject(object);
          createdObjectIds.push(payload.objectId as string);
          affectedObjectIds.add(payload.objectId as string);
          break;
        }
        case "object.set": {
          const targets = getTargets(options.canvas, command.payload.objectIds);
          targets.forEach((object) => {
            const { fill, stroke, label, ...patch } = command.payload.patch;
            if (fill !== undefined) setNestedProperty(object, "fill", fill);
            if (stroke !== undefined) setNestedProperty(object, "stroke", stroke);
            object.set(patch);
            if (label !== undefined) (object as any).label = label;
            object.setCoords();
          });
          selectObjects(options.canvas, targets);
          command.payload.objectIds.forEach((id) => affectedObjectIds.add(id));
          break;
        }
        case "object.move": {
          const targets = getTargets(options.canvas, command.payload.objectIds);
          targets.forEach((object) => {
            object.set({
              left: (object.left ?? 0) + command.payload.dx,
              top: (object.top ?? 0) + command.payload.dy,
            });
            object.setCoords();
          });
          selectObjects(options.canvas, targets);
          command.payload.objectIds.forEach((id) => affectedObjectIds.add(id));
          break;
        }
        case "object.delete": {
          const targets = getTargets(options.canvas, command.payload.objectIds);
          options.canvas.discardActiveObject();
          targets.forEach((object) => options.canvas.remove(object));
          command.payload.objectIds.forEach((id) => affectedObjectIds.add(id));
          break;
        }
        case "object.layer": {
          const targets = getTargets(options.canvas, command.payload.objectIds);
          targets.forEach((object) => {
            if (command.payload.action === "forward") options.canvas.bringForward(object);
            else if (command.payload.action === "backward") options.canvas.sendBackwards(object);
            else if (command.payload.action === "front") options.canvas.bringToFront(object);
            else options.canvas.sendToBack(object);
          });
          options.canvas
            .getObjects()
            .find((object) => object.name === "clip")
            ?.sendToBack();
          normalizeWatermarkStack(options.canvas);
          selectObjects(options.canvas, targets);
          command.payload.objectIds.forEach((id) => affectedObjectIds.add(id));
          break;
        }
        case "document.setBackground": {
          const workspace = options.canvas
            .getObjects()
            .find((object) => object.name === "clip");
          if (!workspace) {
            throw new CommandFailure("OBJECT_NOT_FOUND", "Workspace non trovato.");
          }
          workspace.set({ fill: command.payload.color });
          const workspaceId = getEditorObjectId(workspace);
          if (workspaceId) affectedObjectIds.add(workspaceId);
          break;
        }
        case "document.resize": {
          const workspace = options.canvas
            .getObjects()
            .find((object) => object.name === "clip");
          if (!workspace) {
            throw new CommandFailure("OBJECT_NOT_FOUND", "Workspace non trovato.");
          }
          workspace.set(command.payload);
          workspace.setCoords();
          const workspaceId = getEditorObjectId(workspace);
          if (workspaceId) affectedObjectIds.add(workspaceId);
          break;
        }
      }
    }

    ensureCanvasObjectIds(options.canvas);
    normalizeWatermarkStack(options.canvas);
    options.canvas.requestRenderAll();
    options.skipSave.current = false;
    options.save();
    if (commands.some((command) => command.type === "document.resize")) {
      options.autoZoom();
    }

    const receipt: EditorCommandReceipt = {
      version: EDITOR_COMMAND_VERSION,
      batchId,
      source,
      completedAt: new Date().toISOString(),
      commands,
      createdObjectIds,
      affectedObjectIds: [...affectedObjectIds],
    };
    options.journal.current = [
      ...options.journal.current,
      receipt,
    ].slice(-MAX_COMMAND_JOURNAL_ENTRIES);
    return { ok: true, ...receipt };
  } catch (error) {
    await restoreSnapshot(options.canvas, snapshot, activeObjectIds);
    options.skipSave.current = false;
    const failure = error instanceof CommandFailure ? error : null;
    return {
      ok: false,
      batchId,
      error: {
        code: failure?.code ?? "EXECUTION_ERROR",
        message:
          failure?.message ??
          (error instanceof Error ? error.message : "Comando non eseguito."),
        commandIndex,
      },
    };
  } finally {
    options.skipSave.current = false;
  }
};
