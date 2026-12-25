// Sends today's alerts to the phone. Runs on GitHub once a day, and reads everything from the ALERTS secret.
// It never prints the alerts, because the logs of a public repository are public.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

export function todays(code, now, test) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: code.z || 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now).map(x => [x.type, x.value]));
  const day = `${p.year}-${p.month}-${p.day}`, list = code.t.filter(x => x[0] === day).map(([, t, b], i) => ({ t, b, g: day + '-' + i }));
  const out = list.length > 4 ? [...list.slice(0, 3), { t: `${list.length - 3} more today`, b: 'Open the app to see them.', g: day + '-more' }] : list;
  if (test) out.unshift({ t: 'Alerts are on', b: 'You will hear from ' + (code.n || 'the app') + ' on the days that matter.', g: 'test' });
  return { day, out, last: code.t.length ? code.t[code.t.length - 1][0] : '' };
}

async function main() {
  const raw = (process.env.ALERTS || '').trim();
  if (!raw) { console.log('No ALERTS secret yet. Make the code in the app and save it as a secret named ALERTS.'); return; }
  let code; try { code = JSON.parse(raw); } catch { throw new Error('The ALERTS secret is not a complete code. Copy it again from the app.'); }
  const push = createRequire(import.meta.url)('web-push');
  push.setVapidDetails('https://github.com/' + (process.env.GITHUB_REPOSITORY || 'owner/app'), code.k.p, code.k.d);
  const { day, out, last } = todays(code, new Date(), process.env.TEST === '1');
  if (last && last < day) console.log('::warning::The dates in the code have run out. Make a new code in the app.');
  for (const m of out) {
    try { await push.sendNotification(code.s, JSON.stringify(m), { TTL: 43200, urgency: 'high' }); }
    catch (e) { throw new Error(e.statusCode === 404 || e.statusCode === 410 ? 'The phone no longer accepts this code. Make a new one in the app.' : 'Sending failed with status ' + (e.statusCode || 'unknown')); }
  }
  console.log(`Sent ${out.length}.`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch(e => { console.error('::error::' + e.message); process.exit(1); });
