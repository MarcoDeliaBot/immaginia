export const PLANNER_LIVE_REFERENCE_VERSION = 1 as const;
export const PLANNER_LIVE_SNAPSHOT_VERSION = 1 as const;
export const PLANNER_LIVE_PATH_PREFIX = "/planner/live";
export const PLANNER_LIVE_SLUG_PATTERN = /^pl_[a-f0-9]{24}$/;

export type PlannerLivePlacement = "last" | "cover" | "both";
export type PlannerLiveStatus = "active" | "retired";

export interface PlannerLiveSectionV1 {
  id: string;
  title: string;
  body: string;
}

export interface PlannerLiveContentV1 {
  title: string;
  intro?: string;
  accentColor: string;
  sections: PlannerLiveSectionV1[];
}

export interface PlannerLiveRevisionSnapshotV1 {
  schemaVersion: typeof PLANNER_LIVE_SNAPSHOT_VERSION;
  status: PlannerLiveStatus;
  content: PlannerLiveContentV1;
  createdAt: string;
}

/**
 * Riferimento piccolo e versionato che il documento Planner conserva.
 * Non contiene proprietario, email o altri dati personali: il PDF ha bisogno
 * solo dello slug stabile, della revisione e dell'indirizzo pubblico canonico.
 */
export interface PlannerLivePageReferenceV1 {
  version: typeof PLANNER_LIVE_REFERENCE_VERSION;
  livePageId: string;
  slug: string;
  revision: number;
  publicUrl: string;
  placement: PlannerLivePlacement;
  label?: string;
}

export interface PlannerLivePrivatePage {
  id: string;
  plannerDocumentId: string;
  slug: string;
  status: PlannerLiveStatus;
  currentRevision: number;
  snapshot: PlannerLiveRevisionSnapshotV1;
  publicUrl: string;
  createdAt: string;
  updatedAt: string;
  retiredAt: string | null;
}

export type PlannerLivePublicPage =
  | {
      slug: string;
      status: "active";
      currentRevision: number;
      snapshot: PlannerLiveRevisionSnapshotV1;
      updatedAt: string;
    }
  | {
      slug: string;
      status: "retired";
      currentRevision: number;
      updatedAt: string;
    };

const singleLine = (value: unknown, limit: number) =>
  typeof value === "string"
    ? value.replace(/\s+/g, " ").trim().slice(0, limit)
    : "";

const paragraph = (value: unknown, limit: number) =>
  typeof value === "string"
    ? value.replace(/\r\n?/g, "\n").replace(/[\t ]+/g, " ").trim().slice(0, limit)
    : "";

const safeSectionId = (value: unknown, index: number) => {
  const candidate = singleLine(value, 48).toLowerCase().replace(/[^a-z0-9_-]/g, "-");
  return candidate.replace(/-+/g, "-").replace(/^-|-$/g, "") || `section-${index + 1}`;
};

export const isPlannerLiveSlug = (value: unknown): value is string =>
  typeof value === "string" && PLANNER_LIVE_SLUG_PATTERN.test(value);

/** Lo slug deriva soltanto da casualita crittografica: nessuna PII entra nell'URL. */
export const generatePlannerLiveSlug = (
  randomUuid: () => string = () => crypto.randomUUID(),
): string => {
  const random = randomUuid().toLowerCase().replace(/[^a-f0-9]/g, "");
  if (random.length < 24) throw new Error("planner-live-random-source-too-short");
  return `pl_${random.slice(0, 24)}`;
};

export const normalizePlannerLiveContent = (value: unknown): PlannerLiveContentV1 => {
  const input = value && typeof value === "object"
    ? value as Partial<PlannerLiveContentV1>
    : {};
  const title = singleLine(input.title, 100) || "Aggiornamenti del Planner";
  const intro = paragraph(input.intro, 600);
  const accentColor = typeof input.accentColor === "string" && /^#[0-9a-fA-F]{6}$/.test(input.accentColor)
    ? input.accentColor.toUpperCase()
    : "#6D28D9";
  const sections = Array.isArray(input.sections)
    ? input.sections.slice(0, 8).flatMap((raw, index) => {
      if (!raw || typeof raw !== "object") return [];
      const section = raw as Partial<PlannerLiveSectionV1>;
      const sectionTitle = singleLine(section.title, 80);
      const body = paragraph(section.body, 1_200);
      if (!sectionTitle && !body) return [];
      return [{
        id: safeSectionId(section.id, index),
        title: sectionTitle,
        body,
      }];
    })
    : [];
  return { title, intro: intro || undefined, accentColor, sections };
};

export const createPlannerLiveSnapshot = (
  content: unknown,
  status: PlannerLiveStatus,
  now = Date.now(),
): PlannerLiveRevisionSnapshotV1 => ({
  schemaVersion: PLANNER_LIVE_SNAPSHOT_VERSION,
  status,
  content: normalizePlannerLiveContent(content),
  createdAt: new Date(now).toISOString(),
});

export const parsePlannerLiveSnapshot = (
  value: unknown,
): PlannerLiveRevisionSnapshotV1 | null => {
  let parsed = value;
  if (typeof parsed === "string") {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      return null;
    }
  }
  if (!parsed || typeof parsed !== "object") return null;
  const input = parsed as Partial<PlannerLiveRevisionSnapshotV1>;
  if (input.schemaVersion !== PLANNER_LIVE_SNAPSHOT_VERSION) return null;
  if (input.status !== "active" && input.status !== "retired") return null;
  if (typeof input.createdAt !== "string" || !Number.isFinite(Date.parse(input.createdAt))) return null;
  return {
    schemaVersion: PLANNER_LIVE_SNAPSHOT_VERSION,
    status: input.status,
    content: normalizePlannerLiveContent(input.content),
    createdAt: new Date(input.createdAt).toISOString(),
  };
};

const isLocalHttpHost = (hostname: string) =>
  hostname === "localhost"
  || hostname === "127.0.0.1"
  || hostname === "::1"
  || hostname.startsWith("10.")
  || hostname.startsWith("192.168.")
  || /^172\.(1[6-9]|2\d|3[01])\./.test(hostname);

export const createPlannerLivePublicUrl = (slug: string, origin: string): string => {
  if (!isPlannerLiveSlug(slug)) throw new Error("planner-live-invalid-slug");
  const parsed = new URL(origin);
  const safeProtocol = parsed.protocol === "https:"
    || (parsed.protocol === "http:" && isLocalHttpHost(parsed.hostname));
  if (!safeProtocol || parsed.username || parsed.password) {
    throw new Error("planner-live-invalid-origin");
  }
  return new URL(`${PLANNER_LIVE_PATH_PREFIX}/${slug}`, parsed.origin).toString();
};

export const normalizePlannerLiveReference = (
  value: unknown,
): PlannerLivePageReferenceV1 | undefined => {
  if (!value || typeof value !== "object") return undefined;
  const input = value as Partial<PlannerLivePageReferenceV1>;
  if (input.version !== PLANNER_LIVE_REFERENCE_VERSION) return undefined;
  if (typeof input.livePageId !== "string" || !/^[a-zA-Z0-9_-]{8,80}$/.test(input.livePageId)) return undefined;
  if (!isPlannerLiveSlug(input.slug)) return undefined;
  if (!Number.isInteger(input.revision) || Number(input.revision) < 1) return undefined;
  if (!(["last", "cover", "both"] as const).includes(input.placement as PlannerLivePlacement)) return undefined;
  if (typeof input.publicUrl !== "string" || input.publicUrl.length > 300) return undefined;
  try {
    const url = new URL(input.publicUrl);
    const expected = createPlannerLivePublicUrl(input.slug, url.origin);
    if (url.toString() !== expected) return undefined;
  } catch {
    return undefined;
  }
  const label = singleLine(input.label, 72);
  return {
    version: PLANNER_LIVE_REFERENCE_VERSION,
    livePageId: input.livePageId,
    slug: input.slug,
    revision: Number(input.revision),
    publicUrl: input.publicUrl,
    placement: input.placement as PlannerLivePlacement,
    label: label || undefined,
  };
};

export const plannerLiveAppearsOnPage = (
  reference: PlannerLivePageReferenceV1 | undefined,
  pageNumber: number,
  pageCount: number,
) => !!reference && (
  reference.placement === "both"
  || (reference.placement === "cover" && pageNumber === 1)
  || (reference.placement === "last" && pageNumber === pageCount)
);

export const plannerLiveReferenceFromPage = (
  page: PlannerLivePrivatePage,
  placement: PlannerLivePlacement = "last",
): PlannerLivePageReferenceV1 => ({
  version: PLANNER_LIVE_REFERENCE_VERSION,
  livePageId: page.id,
  slug: page.slug,
  revision: page.currentRevision,
  publicUrl: page.publicUrl,
  placement,
});
