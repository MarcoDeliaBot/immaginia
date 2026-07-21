const cleanText = (value: unknown, max = 500): string | undefined => {
  if (typeof value !== "string") return undefined;
  const trimmed = value.replace(/\s+/g, " ").trim();
  return trimmed ? trimmed.slice(0, max) : undefined;
};

const cleanObjectId = (value: unknown): string | undefined => {
  if (typeof value !== "string" || value.length > 128) return undefined;
  const id = value.trim();
  return id && /^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(id) ? id : undefined;
};

const cleanPaint = (value: unknown): string | undefined => {
  const paint = cleanText(value, 80);
  if (!paint || /(?:data:|blob:|https?:|url\s*\()/i.test(paint)) return undefined;
  return paint;
};

const summarizeCanvas = (raw: string) => {
  try {
    const canvas = JSON.parse(raw);
    const objects = Array.isArray(canvas?.objects) ? canvas.objects : [];
    return {
      objectCount: objects.length,
      objects: objects.slice(0, 500).map((object: any) => ({
        objectId: cleanObjectId(object?.objectId),
        type: cleanText(object?.type, 40) ?? "unknown",
        label: cleanText(object?.label ?? object?.name, 120),
        text: cleanText(object?.text),
        left: typeof object?.left === "number" ? object.left : undefined,
        top: typeof object?.top === "number" ? object.top : undefined,
        width: typeof object?.width === "number" ? object.width : undefined,
        height: typeof object?.height === "number" ? object.height : undefined,
        fill: cleanPaint(object?.fill),
        locked: object?.locked === true || undefined,
        visible: object?.visible === false ? false : undefined,
      })),
      truncated: objects.length > 500,
    };
  } catch {
    return { objectCount: 0, objects: [], invalidJson: true };
  }
};

export const summarizeProjectDocument = (raw: string) => {
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.v === 2 && Array.isArray(parsed.pages)) {
      return {
        version: 2,
        activePageId:
          typeof parsed.activePageId === "string" ? parsed.activePageId : null,
        pageCount: parsed.pages.length,
        pagesTruncated: parsed.pages.length > 30,
        pages: parsed.pages.slice(0, 30).map((page: any, index: number) => ({
          id: typeof page?.id === "string" ? page.id : `page-${index + 1}`,
          name: cleanText(page?.name, 120) ?? "",
          ...summarizeCanvas(typeof page?.json === "string" ? page.json : ""),
        })),
      };
    }
  } catch {}
  return {
    version: 1,
    activePageId: null,
    pageCount: 1,
    pagesTruncated: false,
    pages: [{ id: "page-1", name: "", ...summarizeCanvas(raw) }],
  };
};
