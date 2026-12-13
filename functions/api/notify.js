// Gentle partner notifications. Sends an EMPTY web push (no content at all),
// so nothing about feelings or topics can ever reach a lock screen.
import { verify, getDoc, json, partnerOf, vapidAuth } from '../../lib/us_server.js';

export async function onRequestGet({ env }) { return json({ publicKey: env.VAPID_PUBLIC || null }); }

export async function onRequestPost({ request, env }) {
  const who = await verify(request); if (!who) return json({ error: 'not_signed_in' }, 401);
  if (!env.VAPID_PUBLIC || !env.VAPID_PRIVATE_JWK) return json({ error: 'not_configured' }, 503);
  let doc; try { doc = await getDoc(who.token, 'us_push/' + partnerOf(who.email)); } catch (e) { return json({ error: 'read_failed' }, 502); }
  const subs = (doc && doc.subs) || [];
  let sent = 0;
  for (const s of subs) {
    if (!s || !/^https:\/\//.test(s.endpoint || '')) continue;
    try {
      const r = await fetch(s.endpoint, { method: 'POST', headers: { TTL: '86400', Urgency: 'normal', Authorization: await vapidAuth(s.endpoint, env), 'Content-Length': '0' } });
      if (r.ok) sent++;
    } catch (e) {}
  }
  return json({ sent });
}
