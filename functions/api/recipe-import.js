// Recipe import for Fuel: fetch a recipe page and return just the recipe it publishes (schema.org Recipe JSON-LD,
// which most recipe sites include for Google). Phones can't read other sites directly, so this runs on our server.
// Only parsed recipe fields are returned, never the page itself, so this isn't useful as a general proxy.
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', frac12: '½', frac14: '¼', frac34: '¾', deg: '°', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', hellip: '…' };
export const clean = s => String(s ?? '')
  .replace(/<[^>]*>/g, ' ')
  .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : (ENT[e.toLowerCase()] ?? m))
  .replace(/\s+/g, ' ').replace(/ ([.,;:!?])/g, '$1').trim();
const minutes = iso => { const m = String(iso || '').match(/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/i); return m ? (+m[1] || 0) * 1440 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0; };
const typeIs = (o, t) => o && (o['@type'] === t || (Array.isArray(o['@type']) && o['@type'].includes(t)));
function findRecipe(node, depth = 0) {
  if (!node || typeof node !== 'object' || depth > 6) return null;
  if (Array.isArray(node)) { for (const x of node) { const r = findRecipe(x, depth + 1); if (r) return r; } return null; }
  if (typeIs(node, 'Recipe')) return node;
  for (const k of ['@graph', 'mainEntity', 'mainEntityOfPage', 'itemListElement']) { const r = findRecipe(node[k], depth + 1); if (r) return r; }
  return null;
}
function steps(ins) {
  if (!ins) return [];
  if (typeof ins === 'string') return clean(ins).split(/(?<=\.)\s+(?=[A-Z])|\n+/).map(s => s.trim()).filter(Boolean);
  if (Array.isArray(ins)) return ins.flatMap(steps);
  if (typeIs(ins, 'HowToSection')) return steps(ins.itemListElement);
  return [clean(ins.text || ins.name || '')].filter(Boolean);
}
const grams = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? Math.round(n) : null; };
export function parseRecipe(html) {
  const blocks = [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
  for (const b of blocks) {
    let data; try { data = JSON.parse(b.trim()); } catch (e) { try { data = JSON.parse(b.trim().replace(/[\u0000-\u001f]+/g, ' ')); } catch (e2) { continue; } }
    const r = findRecipe(data); if (!r) continue;
    const y = Array.isArray(r.recipeYield) ? r.recipeYield.join(' ') : r.recipeYield, sv = parseInt(String(y || '').match(/\d+/)?.[0], 10) || null;
    const nu = r.nutrition || {}, cal = grams(nu.calories);
    return {
      n: clean(r.name), sv, min: minutes(r.totalTime) || (minutes(r.prepTime) + minutes(r.cookTime)) || null,
      ing: (r.recipeIngredient || r.ingredients || []).map(clean).filter(Boolean),
      st: steps(r.recipeInstructions),
      m: cal ? [cal, grams(nu.proteinContent) || 0, grams(nu.carbohydrateContent) || 0, grams(nu.fatContent) || 0] : null,
    };
  }
  return null;
}

export async function onRequestGet({ request }) {
  let u; try { u = new URL(new URL(request.url).searchParams.get('url') || ''); } catch (e) { return json({ ok: false, error: 'That doesn’t look like a link.' }, 400); }
  if (!/^https?:$/.test(u.protocol) || /^(localhost|\d+\.\d+\.\d+\.\d+|\[.*\])$/i.test(u.hostname) || !u.hostname.includes('.')) return json({ ok: false, error: 'That doesn’t look like a recipe link.' }, 400);
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 9000);
  let html;
  try {
    const r = await fetch(u.toString(), { signal: ctl.signal, redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1', accept: 'text/html' } });
    if (!r.ok) return json({ ok: false, error: `The site said no (error ${r.status}). Try copying the recipe text instead.` }, 502);
    html = (await r.text()).slice(0, 4e6);
  } catch (e) { return json({ ok: false, error: 'Couldn’t reach that site. Try copying the recipe text instead.' }, 502); }
  finally { clearTimeout(timer); }
  const recipe = parseRecipe(html);
  if (!recipe || !recipe.ing.length) return json({ ok: false, error: 'No recipe found on that page. Try copying the recipe text instead.' }, 404);
  return json({ ok: true, recipe: { ...recipe, src: u.toString() } });
}
