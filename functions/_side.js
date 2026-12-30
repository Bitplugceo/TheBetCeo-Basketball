/* Design (owner's order of 29 Dec 2026, number 9): the six engines in one app. A page on another address opens with a browser bar in an app on the home screen of an iPhone, so basketball's address
   also shows the five other engines, each in a folder of its own: /ice-hockey/, /american-football/, /tennis/, /baseball/ and /football/. Nothing is copied: each file is fetched from the engine's
   own page, so a new version of an engine stands here at once. When that page does not answer, a small file comes from its repository. */
export const SIDES = { "ice-hockey": "TheBetCeo-Ice-Hockey", "american-football": "TheBetCeo-American-Football", tennis: "TheBetCeo-Tennis", baseball: "TheBetCeo-Baseball", football: "TheBetCeo-Football" };
const TYPES = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", json: "application/json; charset=utf-8", webmanifest: "application/manifest+json; charset=utf-8", png: "image/png" };
/* LOCKED NOTE #100: chosen by the owner, see LOCKED-NOTES.md. */
const FILES = /^(index\.html|sw-app\.js|manifest\.(?:json|webmanifest)|apple-touch-icon\.png|icons\/[a-z0-9-]+\.png)$/; /* what an app needs, and nothing else of the repository */
export async function side(name, request, get = fetch) {
  const url = new URL(request.url), say = (status, text) => new Response(text, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
  if (!SIDES[name]) return say(404, "no such engine");
  if (request.method !== "GET" && request.method !== "HEAD") return say(405, "only reading");
  if (url.pathname === "/" + name) return new Response(null, { status: 308, headers: { Location: "/" + name + "/" + url.search } });
  const file = url.pathname.slice(name.length + 2) || "index.html"; if (!FILES.test(file)) return say(404, "no such file");
  const type = TYPES[file.split(".").pop()], page = file === "index.html", tag = request.headers.get("If-None-Match");
  for (const from of ["https://thebetceo-" + name + ".pages.dev/" + (page ? "" : file)].concat(page ? [] /* the page is joined when it is published and does not stand in the repository */ : ["https://raw.githubusercontent.com/Bitplugceo/" + SIDES[name] + "/main/" + file])) {
    let r = null; try { r = await get(from, { headers: tag ? { "If-None-Match": tag } : {}, signal: AbortSignal.timeout(8000) }); } catch (_e) { continue; }
    if (r.status !== 200 && !(r.status === 304 && tag)) continue;
    /* a page that stands in for a file that is missing is not that file */
    if (r.status === 200 && !page && from.includes(".pages.dev/") && /text\/html/.test(r.headers.get("Content-Type") || "")) continue;
    const h = new Headers({ "Content-Type": type, "Cache-Control": "public, max-age=0, must-revalidate", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin" }), e = r.headers.get("ETag"); if (e) h.set("ETag", e);
    return new Response(r.status === 304 || request.method === "HEAD" ? null : r.body, { status: r.status, headers: h });
  }
  return say(502, "the engine's page does not answer right now");
}
