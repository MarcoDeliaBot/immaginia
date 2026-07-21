import { z } from "zod";

export const EDITOR_COMMAND_VERSION = 1 as const;
export const MAX_COMMANDS_PER_BATCH = 50;
export const MAX_COMMAND_JOURNAL_ENTRIES = 200;

export const editorObjectIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(128)
  .regex(/^[A-Za-z0-9][A-Za-z0-9._:-]*$/, "objectId non valido");

const finiteNumber = (min: number, max: number) =>
  z.number().finite().min(min).max(max);

const isCssColor = (value: string) => {
  if (/^#[0-9a-f]{3,8}$/i.test(value)) return true;
  if (/^(rgb|hsl)a?\([\d\s.,%+\-/]+\)$/i.test(value)) return true;
  if (/^[a-z]{3,24}$/i.test(value)) {
    return typeof CSS === "undefined" || CSS.supports("color", value);
  }
  return false;
};

const colorSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .refine(isCssColor, "colore CSS non valido");

const objectIdsSchema = z.array(editorObjectIdSchema).min(1).max(100);
const commandIdSchema = editorObjectIdSchema.optional();

const selectCommandSchema = z.object({
  version: z.literal(EDITOR_COMMAND_VERSION),
  commandId: commandIdSchema,
  type: z.literal("object.select"),
  payload: z.object({ objectIds: objectIdsSchema }).strict(),
}).strict();

const addTextCommandSchema = z.object({
  version: z.literal(EDITOR_COMMAND_VERSION),
  commandId: commandIdSchema,
  type: z.literal("object.addText"),
  payload: z.object({
    objectId: editorObjectIdSchema.optional(),
    text: z.string().min(1).max(10_000),
    left: finiteNumber(-100_000, 100_000).optional(),
    top: finiteNumber(-100_000, 100_000).optional(),
    width: finiteNumber(20, 20_000).optional(),
    fontSize: finiteNumber(6, 1_000).optional(),
    fill: colorSchema.optional(),
    label: z.string().trim().max(120).optional(),
  }).strict(),
}).strict();

const addShapeCommandSchema = z.object({
  version: z.literal(EDITOR_COMMAND_VERSION),
  commandId: commandIdSchema,
  type: z.literal("object.addShape"),
  payload: z.object({
    objectId: editorObjectIdSchema.optional(),
    shape: z.enum(["rectangle", "circle", "triangle", "star"]),
    left: finiteNumber(-100_000, 100_000).optional(),
    top: finiteNumber(-100_000, 100_000).optional(),
    width: finiteNumber(4, 20_000).optional(),
    height: finiteNumber(4, 20_000).optional(),
    fill: colorSchema.optional(),
    stroke: colorSchema.optional(),
    strokeWidth: finiteNumber(0, 1_000).optional(),
    label: z.string().trim().max(120).optional(),
  }).strict(),
}).strict();

const setObjectCommandSchema = z.object({
  version: z.literal(EDITOR_COMMAND_VERSION),
  commandId: commandIdSchema,
  type: z.literal("object.set"),
  payload: z.object({
    objectIds: objectIdsSchema,
    patch: z.object({
      fill: colorSchema.optional(),
      stroke: colorSchema.optional(),
      strokeWidth: finiteNumber(0, 1_000).optional(),
      opacity: finiteNumber(0, 1).optional(),
      angle: finiteNumber(-36_000, 36_000).optional(),
      visible: z.boolean().optional(),
      label: z.string().trim().max(120).optional(),
    }).strict().refine(
      (patch) => Object.keys(patch).length > 0,
      "patch vuota",
    ),
  }).strict(),
}).strict();

const moveObjectCommandSchema = z.object({
  version: z.literal(EDITOR_COMMAND_VERSION),
  commandId: commandIdSchema,
  type: z.literal("object.move"),
  payload: z.object({
    objectIds: objectIdsSchema,
    dx: finiteNumber(-100_000, 100_000),
    dy: finiteNumber(-100_000, 100_000),
  }).strict(),
}).strict();

const deleteObjectCommandSchema = z.object({
  version: z.literal(EDITOR_COMMAND_VERSION),
  commandId: commandIdSchema,
  type: z.literal("object.delete"),
  payload: z.object({ objectIds: objectIdsSchema }).strict(),
}).strict();

const layerObjectCommandSchema = z.object({
  version: z.literal(EDITOR_COMMAND_VERSION),
  commandId: commandIdSchema,
  type: z.literal("object.layer"),
  payload: z.object({
    objectIds: objectIdsSchema,
    action: z.enum(["forward", "backward", "front", "back"]),
  }).strict(),
}).strict();

const backgroundCommandSchema = z.object({
  version: z.literal(EDITOR_COMMAND_VERSION),
  commandId: commandIdSchema,
  type: z.literal("document.setBackground"),
  payload: z.object({ color: colorSchema }).strict(),
}).strict();

const resizeCommandSchema = z.object({
  version: z.literal(EDITOR_COMMAND_VERSION),
  commandId: commandIdSchema,
  type: z.literal("document.resize"),
  payload: z.object({
    width: finiteNumber(16, 20_000),
    height: finiteNumber(16, 20_000),
  }).strict(),
}).strict();

export const editorCommandSchema = z.discriminatedUnion("type", [
  selectCommandSchema,
  addTextCommandSchema,
  addShapeCommandSchema,
  setObjectCommandSchema,
  moveObjectCommandSchema,
  deleteObjectCommandSchema,
  layerObjectCommandSchema,
  backgroundCommandSchema,
  resizeCommandSchema,
]);

export const editorCommandBatchSchema = z.object({
  version: z.literal(EDITOR_COMMAND_VERSION),
  batchId: editorObjectIdSchema.optional(),
  source: z.enum(["ui", "ai", "mcp", "replay"]).optional(),
  commands: z
    .array(editorCommandSchema)
    .min(1)
    .max(MAX_COMMANDS_PER_BATCH),
}).strict();

export type EditorCommand = z.infer<typeof editorCommandSchema>;
export type EditorCommandBatch = z.infer<typeof editorCommandBatchSchema>;
export type EditorCommandSource = NonNullable<EditorCommandBatch["source"]>;

export interface EditorCommandReceipt {
  version: typeof EDITOR_COMMAND_VERSION;
  batchId: string;
  source: EditorCommandSource;
  completedAt: string;
  commands: EditorCommand[];
  createdObjectIds: string[];
  affectedObjectIds: string[];
}

export type EditorCommandResult =
  | ({ ok: true } & EditorCommandReceipt)
  | {
      ok: false;
      batchId?: string;
      error: {
        code:
          | "VALIDATION_ERROR"
          | "BUSY"
          | "OBJECT_NOT_FOUND"
          | "OBJECT_PROTECTED"
          | "DUPLICATE_OBJECT_ID"
          | "EXECUTION_ERROR";
        message: string;
        commandIndex?: number;
      };
    };
