import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/*
 * public/sw.js is a plain service-worker script (not a module), so its helpers
 * are lifted out of the file's source and evaluated here, with a fake `caches`.
 */
const source = readFileSync(join(process.cwd(), "public/sw.js"), "utf8");

function lift(name: string): string {
  const body = new RegExp(String.raw`(?:async )?function ${name}\b[\s\S]*?\n}`).exec(source)?.[0];
  if (!body) throw new Error(`${name}() not found in public/sw.js`);
  return body;
}

const RUNTIME = "runtime";
type Req = string | { url: string };

type MatchOptions = { ignoreSearch?: boolean };

/** A cache key the way Cache Storage compares requests: path plus query, or path alone with ignoreSearch. */
function cacheKey(req: Req, opts?: MatchOptions): string {
  const url = new URL(typeof req === "string" ? req : req.url, "https://tally.test");
  return opts?.ignoreSearch ? url.pathname : url.pathname + url.search;
}

function findIn(store: Map<string, Response>, req: Req, opts?: MatchOptions): Response | undefined {
  const wanted = cacheKey(req, opts);
  return [...store].find(([k]) => cacheKey(k, opts) === wanted)?.[1];
}

/** A stand-in for the Cache Storage API: a static and a runtime cache, searched in that order like the real one. */
function fakeCaches(entries: { static?: Record<string, Response>; runtime?: Record<string, Response> }) {
  const stores = new Map<string, Map<string, Response>>([
    ["static", new Map(Object.entries(entries.static ?? {}))],
    [RUNTIME, new Map(Object.entries(entries.runtime ?? {}))],
  ]);
  return {
    open: async (name: string) => ({
      match: async (req: Req, opts?: MatchOptions) => findIn(stores.get(name) ?? new Map(), req, opts),
    }),
    match: async (req: Req, opts?: MatchOptions) =>
      [...stores.values()].map((store) => findIn(store, req, opts)).find(Boolean),
  };
}

// Evaluating our own checked-in source, in a test only.
function load(caches: ReturnType<typeof fakeCaches>) {
  return new Function(
    "caches",
    "RUNTIME_CACHE",
    `${lift("pageAssets")}\n${lift("cachedPage")}\n${lift("renderableFromCache")}\nreturn { pageAssets, renderableFromCache };`,
  )(caches, RUNTIME) as {
    pageAssets: (html: string) => string[];
    renderableFromCache: (req: { url: string }) => Promise<Response | null>;
  };
}

const { pageAssets } = load(fakeCaches({}));

/** A trimmed /groups page from a real Next 16 (Turbopack) production build. */
const REAL_PAGE = [
  `<link rel="stylesheet" href="/_next/static/chunks/2f6_d1u891eh6.css" data-precedence="next"/>`,
  `<script src="/_next/static/chunks/0cz1d0mv5g_q7.js" noModule=""></script>`,
  `<script src="/_next/static/chunks/2rv5jvl35qh22.js" async=""></script>`,
  `<link rel="preload" href="/_next/static/media/instrument_sans_variable-s.p.0ymrga9_nj69w.woff2" as="font"/>`,
  String.raw`<script>self.__next_f.push([1,"1:\"$Sreact.fragment\"\n2:\"/_next/static/chunks/0kkqah7aqsqcy.js\"\n3:\"/_next/static/chunks/2a5xa0xhswgjm.js\"\nc:I[27423,[\"$2\",\"$3\"],\"themeScript\"]\n:HL[\"/_next/static/chunks/2f6_d1u891eh6.css\",\"style\"]\n"])</script>`,
].join("");

describe("service worker: pageAssets", () => {
  it("reads a real Next 16 page: tags, chunk rows and style hints, once each", () => {
    expect(pageAssets(REAL_PAGE)).toEqual([
      "/_next/static/chunks/2f6_d1u891eh6.css",
      "/_next/static/chunks/2rv5jvl35qh22.js",
      "/_next/static/chunks/0kkqah7aqsqcy.js",
      "/_next/static/chunks/2a5xa0xhswgjm.js",
    ]);
  });

  it("skips nomodule polyfills in any case or attribute order", () => {
    const html = `<script nomodule src="/_next/static/chunks/p1.js"></script><script src="/_next/static/chunks/p2.js" noModule=""></script><script src="/_next/static/chunks/a.js"></script>`;
    expect(pageAssets(html)).toEqual(["/_next/static/chunks/a.js"]);
  });

  it("leaves out a polyfill's path even if it's named again elsewhere", () => {
    const html = `<script src="/_next/static/chunks/poly.js" noModule=""></script><link rel="preload" href="/_next/static/chunks/poly.js"/>`;
    expect(pageAssets(html)).toEqual([]);
  });

  it("keeps a real script whose path merely contains 'nomodule'", () => {
    expect(pageAssets(`<script src="/_next/static/chunks/nomodule-x.js"></script>`)).toEqual([
      "/_next/static/chunks/nomodule-x.js",
    ]);
  });

  it("ignores fonts, other extensions and version queries", () => {
    const html = `<link href="/_next/static/media/f.woff2"/><a href="/_next/static/data.json"></a><script src="/_next/static/chunks/a.js?dpl=abc"></script>`;
    expect(pageAssets(html)).toEqual(["/_next/static/chunks/a.js"]);
  });

  it("finds nothing in a page that isn't a Next page", () => {
    expect(pageAssets("<!doctype html><title>Offline</title>")).toEqual([]);
  });
});

const page = (html: string, init: ResponseInit = {}) =>
  new Response(html, { status: 200, headers: { "content-type": "text/html; charset=utf-8" }, ...init });
const asset = () => new Response("/* js */", { status: 200 });
const PAGE = `<script src="/_next/static/chunks/a.js"></script><link rel="stylesheet" href="/_next/static/chunks/b.css"/>`;
const req = { url: "https://tally.test/groups" };

describe("service worker: assetLookup", () => {
  // Evaluating our own checked-in source, in a test only.
  const assetLookup = new Function("self", `${lift("assetLookup")}\nreturn assetLookup;`)({
    location: { origin: "https://tally.test" },
  }) as (url: string) => { ignoreSearch: boolean } | undefined;

  it("matches hashed build files whatever their version query", () => {
    expect(assetLookup("https://tally.test/_next/static/chunks/a.js?dpl=1")).toEqual({ ignoreSearch: true });
    expect(assetLookup("/_next/static/media/f.woff2")).toEqual({ ignoreSearch: true });
  });

  it("matches everything else exactly", () => {
    expect(assetLookup("https://tally.test/manifest.webmanifest?v=2")).toBeUndefined();
    expect(assetLookup("https://tally.test/groups?_rsc=abc")).toBeUndefined();
  });
});

describe("service worker: renderableFromCache", () => {
  it("serves a cached page when everything it needs is cached", async () => {
    const caches = fakeCaches({
      runtime: { "/groups": page(PAGE), "/_next/static/chunks/a.js": asset(), "/_next/static/chunks/b.css": asset() },
    });
    expect(await load(caches).renderableFromCache(req)).not.toBeNull();
  });

  it("gives up when a chunk is missing, so the offline page shows instead", async () => {
    const caches = fakeCaches({ runtime: { "/groups": page(PAGE), "/_next/static/chunks/a.js": asset() } });
    expect(await load(caches).renderableFromCache(req)).toBeNull();
  });

  it("finds an asset whatever its version query", async () => {
    const html = `<script src="/_next/static/chunks/a.js?dpl=new"></script>`;
    const caches = fakeCaches({ runtime: { "/groups": page(html), "/_next/static/chunks/a.js?dpl=old": asset() } });
    expect(await load(caches).renderableFromCache(req)).not.toBeNull();
  });

  it("prefers the copy from the last online visit over the one precached at install", async () => {
    const stale = `<script src="/_next/static/chunks/old.js"></script>`;
    const fresh = `<script src="/_next/static/chunks/new.js"></script>`;
    const caches = fakeCaches({
      static: { "/groups": page(stale) },
      runtime: { "/groups": page(fresh), "/_next/static/chunks/new.js": asset() },
    });
    const served = await load(caches).renderableFromCache(req);
    expect(await served?.text()).toBe(fresh);
  });

  it("never serves a cached error or redirect", async () => {
    const error = fakeCaches({ runtime: { "/groups": page("<h1>Not found</h1>", { status: 404 }) } });
    expect(await load(error).renderableFromCache(req)).toBeNull();
    const redirect = fakeCaches({ runtime: { "/groups": new Response(null, { status: 302, headers: { location: "/" } }) } });
    expect(await load(redirect).renderableFromCache(req)).toBeNull();
  });

  it("serves a cached file that isn't a page as it is", async () => {
    const pdf = new Response("%PDF", { status: 200, headers: { "content-type": "application/pdf" } });
    expect(await load(fakeCaches({ runtime: { "/groups": pdf } })).renderableFromCache(req)).toBe(pdf);
  });

  it("has nothing for a page that was never visited", async () => {
    expect(await load(fakeCaches({})).renderableFromCache(req)).toBeNull();
  });
});
