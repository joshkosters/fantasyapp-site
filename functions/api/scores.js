// Backup route for /scores, used only when the phone can't read ESPN directly. Passes through a short list of
// public ESPN score feeds, cached briefly. Anything else is refused, so it isn't a general proxy.
const OK = [
  [/^\/apis\/site\/v2\/sports\/[a-z]+\/[a-z0-9.-]+\/scoreboard\?dates=\d{8}&limit=300(&groups=\d{1,3})?$/, 'https://site.api.espn.com', 15],
  [/^\/apis\/site\/v2\/sports\/[a-z]+\/[a-z0-9.-]+\/teams\/\d{1,7}\/schedule(\?seasontype=[1-5])?$/, 'https://site.api.espn.com', 600],
  [/^\/apis\/site\/v2\/sports\/racing\/nascar-(?:premier|secondary|truck)\/scoreboard\?dates=(\d{6}|\d{8})$/, 'https://site.api.espn.com', 15],
  [/^\/apis\/common\/v3\/sports\/football\/nfl\/athletes\/\d{1,9}(\/overview)?$/, 'https://site.web.api.espn.com', 600],
  [/^\/v2\/sports\/football\/leagues\/nfl\/events\/\d{1,12}\/competitions\/\d{1,12}\/competitors\/\d{1,4}\/roster\/\d{1,9}\/statistics\/0$/, 'https://sports.core.api.espn.com', 20],
  [/^\/v2\/sports\/[a-z]+\/leagues\/[a-z0-9.-]+\/events\/\d{1,12}\/competitions\/\d{1,12}\/odds$/, 'https://sports.core.api.espn.com', 600],
  [/^\/apis\/v2\/sports\/[a-z]+\/[a-z-]+\/standings\?(level=3|group=\d{1,3})$/, 'https://site.api.espn.com', 900],
];
export const target = p => { const r = OK.find(([re]) => re.test(p)); return r && { url: r[1] + p, ttl: r[2] }; };
export async function onRequestGet({ request }) {
  const t = target(new URL(request.url).searchParams.get('p') || '');
  if (!t) return new Response('{"error":"not_allowed"}', { status: 400, headers: { 'content-type': 'application/json' } });
  try {
    const r = await fetch(t.url, { cf: { cacheTtl: t.ttl, cacheEverything: true } });
    return new Response(r.body, { status: r.ok ? 200 : r.status === 404 ? 404 : 502, headers: { 'content-type': 'application/json', 'cache-control': `public, max-age=${r.ok ? t.ttl : 0}` } });
  } catch { return new Response('{"error":"unreachable"}', { status: 502, headers: { 'content-type': 'application/json' } }); }
}
