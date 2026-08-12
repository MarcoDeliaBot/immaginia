import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";
import { request } from "node:https";

import { PLANNER_ICS_MAX_BYTES } from "./planner-calendar-ics";

const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 8_000;
type ResolvedAddress = { address: string; family: number };

export class PlannerCalendarFeedError extends Error {
  constructor(public readonly code: "calendar-feed-blocked" | "calendar-provider-unavailable" | "calendar-too-large") {
    super(code);
    this.name = "PlannerCalendarFeedError";
  }
}

const blockedV4 = new BlockList();
for (const [network, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8],
  ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24],
  ["192.31.196.0", 24], ["192.52.193.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16],
  ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4],
  ["240.0.0.0", 4],
] as const) blockedV4.addSubnet(network, prefix, "ipv4");
const blockedV6 = new BlockList();
for (const [network, prefix] of [
  ["::", 128], ["::1", 128], ["::ffff:0:0", 96], ["64:ff9b::", 96],
  ["64:ff9b:1::", 48], ["100::", 64], ["2001::", 23], ["2001:db8::", 32],
  ["2002::", 16], ["3fff::", 20], ["fc00::", 7], ["fe80::", 10],
  ["fec0::", 10], ["ff00::", 8],
] as const) blockedV6.addSubnet(network, prefix, "ipv6");

export const plannerCalendarAddressAllowed = (address: string): boolean => {
  const version = isIP(address);
  return version === 4
    ? !blockedV4.check(address, "ipv4")
    : version === 6 && !blockedV6.check(address, "ipv6");
};

export const normalizePlannerCalendarFeedUrl = (raw: string) => {
  const normalized = raw.trim().replace(/^webcal:/i, "https:");
  let url: URL;
  try {
    url = new URL(normalized);
  } catch {
    throw new PlannerCalendarFeedError("calendar-feed-blocked");
  }
  const hostname = url.hostname.toLowerCase().replace(/\.$/, "");
  if (
    url.protocol !== "https:"
    || url.username
    || url.password
    || url.hash
    || (url.port && url.port !== "443")
    || !hostname
    || hostname === "localhost"
    || hostname.endsWith(".localhost")
    || hostname.endsWith(".local")
    || hostname.endsWith(".internal")
  ) throw new PlannerCalendarFeedError("calendar-feed-blocked");
  url.hostname = hostname;
  return url;
};

const requestSignal = (parent?: AbortSignal) => parent
  ? AbortSignal.any([parent, AbortSignal.timeout(TIMEOUT_MS)])
  : AbortSignal.timeout(TIMEOUT_MS);

const resolvePublic = async (hostname: string, parent?: AbortSignal) => {
  if (isIP(hostname)) {
    if (!plannerCalendarAddressAllowed(hostname)) throw new PlannerCalendarFeedError("calendar-feed-blocked");
    return [{ address: hostname, family: isIP(hostname) as 4 | 6 }];
  }
  const signal = requestSignal(parent);
  const addresses = await new Promise<ResolvedAddress[]>((resolve) => {
    let settled = false;
    const finish = (value: ResolvedAddress[]) => {
      if (settled) return;
      settled = true;
      signal.removeEventListener("abort", onAbort);
      resolve(value);
    };
    const onAbort = () => finish([]);
    signal.addEventListener("abort", onAbort, { once: true });
    void lookup(hostname, { all: true, verbatim: true }).then(finish, () => finish([]));
  });
  if (signal.aborted) throw new PlannerCalendarFeedError("calendar-provider-unavailable");
  if (!addresses.length || addresses.some(({ address }) => !plannerCalendarAddressAllowed(address))) {
    throw new PlannerCalendarFeedError("calendar-feed-blocked");
  }
  return addresses;
};

const readPinnedHttps = async (url: URL, signal?: AbortSignal): Promise<{ status: number; location?: string; contentType: string; body: string }> => {
  const addresses = await resolvePublic(url.hostname, signal);
  const pinned = addresses[0];
  return await new Promise((resolve, reject) => {
    const req = request({
      protocol: "https:",
      hostname: pinned.address,
      family: pinned.family,
      port: 443,
      path: `${url.pathname}${url.search}`,
      servername: url.hostname,
      method: "GET",
      headers: {
        Host: url.host,
        Accept: "text/calendar,text/plain;q=0.8,*/*;q=0.1",
        "Accept-Encoding": "identity",
        "User-Agent": "Immaginia-Planner-Calendar/1.0",
      },
      timeout: TIMEOUT_MS,
      signal: requestSignal(signal),
    }, (response) => {
      const chunks: Buffer[] = [];
      let total = 0;
      response.on("data", (chunk: Buffer) => {
        total += chunk.length;
        if (total > PLANNER_ICS_MAX_BYTES) {
          req.destroy(new PlannerCalendarFeedError("calendar-too-large"));
          return;
        }
        chunks.push(Buffer.from(chunk));
      });
      response.on("end", () => resolve({
        status: response.statusCode ?? 502,
        location: response.headers.location,
        contentType: String(response.headers["content-type"] ?? "").toLowerCase(),
        body: Buffer.concat(chunks).toString("utf8"),
      }));
    });
    req.on("timeout", () => req.destroy(new PlannerCalendarFeedError("calendar-provider-unavailable")));
    req.on("error", (error) => reject(
      error instanceof PlannerCalendarFeedError
        ? error
        : new PlannerCalendarFeedError("calendar-provider-unavailable"),
    ));
    req.end();
  });
};

export const fetchPlannerCalendarFeed = async (rawUrl: string, signal?: AbortSignal) => {
  let url = normalizePlannerCalendarFeedUrl(rawUrl);
  for (let redirect = 0; redirect <= MAX_REDIRECTS; redirect += 1) {
    if (signal?.aborted) throw new PlannerCalendarFeedError("calendar-provider-unavailable");
    const response = await readPinnedHttps(url, signal);
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      if (!response.location || redirect === MAX_REDIRECTS) throw new PlannerCalendarFeedError("calendar-feed-blocked");
      url = normalizePlannerCalendarFeedUrl(new URL(response.location, url).toString());
      continue;
    }
    if (response.status < 200 || response.status >= 300) throw new PlannerCalendarFeedError("calendar-provider-unavailable");
    if (response.contentType && !/^(?:text\/calendar|text\/plain|application\/octet-stream)(?:;|$)/.test(response.contentType)) {
      throw new PlannerCalendarFeedError("calendar-feed-blocked");
    }
    return response.body;
  }
  throw new PlannerCalendarFeedError("calendar-feed-blocked");
};
