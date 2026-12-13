// My Budget reminders. A GitHub Actions schedule calls this hourly. It reads only *when* reminders are due and where
// to push (mybudget_push/josh, which holds no reminder text), then sends an EMPTY push. The phone fills in the text
// from its own cache, so nothing about bills or documents passes through here. Safe to call any time: it only
// pushes when a reminder is due, and repeats replace the same notification instead of stacking.
import { json, vapidAuth } from '../../lib/us_server.js';
const PROJECT = 'our-budget-josh', API_KEY = 'AIzaSyBgpN52-Dw9DFdE7ZivGkDVx-d9cMmUzms';
const WINDOW = 90 * 60e3;

export const dueNow = (times, now) => times.some(t => t <= now + 5 * 60e3 && t > now - WINDOW);
const intOf = v => v && ('integerValue' in v ? Number(v.integerValue) : 'doubleValue' in v ? v.doubleValue : NaN);

export async function onRequest({ env }) {
  if (!env.VAPID_PUBLIC || !env.VAPID_PRIVATE_JWK) return json({ error: 'not_configured' }, 503);
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/mybudget_push/josh?key=${API_KEY}`);
  if (r.status === 404) return json({ sent: 0, reason: 'no_subscription' });
  if (!r.ok) return json({ error: 'read_failed', status: r.status }, 502);
  const f = (await r.json()).fields || {};
  const times = ((f.times && f.times.arrayValue.values) || []).map(intOf).filter(Number.isFinite);
  const subs = ((f.subs && f.subs.arrayValue.values) || []).map(v => v.mapValue && v.mapValue.fields.endpoint && v.mapValue.fields.endpoint.stringValue).filter(e => /^https:\/\//.test(e || ''));
  if (!dueNow(times, Date.now())) return json({ sent: 0, reason: 'nothing_due' });
  let sent = 0;
  for (const endpoint of subs) {
    try {
      const res = await fetch(endpoint, { method: 'POST', headers: { TTL: '3600', Urgency: 'normal', Authorization: await vapidAuth(endpoint, env), 'Content-Length': '0' } });
      if (res.ok) sent++;
    } catch (e) {}
  }
  return json({ sent });
}
