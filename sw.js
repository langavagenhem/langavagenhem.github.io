// Håller appen startklar utan nät. En ny version hämtas alltid hel innan den tas i bruk.
const FORE = 'app-'; let senaste = null;
const versioner = async () => { const L = []; for (const k of await caches.keys()) if (k.startsWith(FORE) && await (await caches.open(k)).match('_klar')) L.push(+k.slice(FORE.length)); return L.sort((a, b) => b - a) };
async function hamta(v) {
  if ((await versioner()).includes(v)) return true;
  const r = await fetch('./?v=' + v + '.' + Date.now(), { cache: 'no-store' }), html = await r.text();
  if (!r.ok || !html.includes('app.js?v=' + v + '"')) return false;
  const L = [...html.matchAll(/(?:src|href)="([^"#:]+)"/g)].map(m => m[1]).concat('worker.js?v=' + v, 'trita.js?v=' + v, 'vader.js?v=' + v, 'ort.js?v=' + v, 'medalj.js?v=' + v, 'lib/three.js?v=0.187.0', 'lib/bokstav.js?v=1'), c = await caches.open(FORE + v);
  await Promise.all([...new Set(L)].map(async u => { const gammal = /^(lib|icon)/.test(u) && await caches.match(u), q = gammal || await fetch(u, { cache: 'no-cache' }); if (!q.ok) throw u; await c.put(u, q) }));
  await c.put('./', new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } })); await c.put('_klar', new Response('1')); senaste = null;
  for (const k of await caches.keys()) if (k.startsWith(FORE) && +k.slice(FORE.length) < v) await caches.delete(k); senaste = null;
  return true
}
oninstall = () => skipWaiting();
// När den här filen är ny kan sidan som är öppen vara gammal. Den tillfrågas om sin version och byts ut direkt om den är gammal eller inte svarar.
const fraga = c => new Promise(ok => { const k = new MessageChannel(), t = setTimeout(() => ok(0), 1500); k.port1.onmessage = e => { clearTimeout(t); ok(+e.data || 0) }; c.postMessage({ vem: 1 }, [k.port2]) });
onactivate = e => e.waitUntil((async () => {
  await clients.claim();
  try {
    const v = +(await (await fetch('v.txt?' + Date.now(), { cache: 'no-store' })).text()).trim(); if (!v || !await hamta(v)) return;
    for (const c of await clients.matchAll({ type: 'window' })) if (await fraga(c) < 178) c.navigate('./?v=' + v + '.' + Date.now()).catch(() => {}) // väntar inte in bytet, då låser det sig
  } catch {}
})());
onmessage = e => { if (e.data && e.data.hamta) e.waitUntil(hamta(e.data.hamta).catch(() => false).then(ok => e.ports[0] && e.ports[0].postMessage(ok))) };
onfetch = e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode === 'navigate') {
    if (!/\/(index\.html)?$/.test(u.pathname)) return;
    e.respondWith((async () => { const [n] = await versioner(), sparad = async () => n && (await caches.open(FORE + n)).match('./'); if (n && !(parseInt(u.searchParams.get('v')) > n)) return sparad(); try { return await fetch(e.request) } catch (x) { return await sparad() || Response.error() } })()); return
  }
  if (/\.(js|css|png|json)$/.test(u.pathname) && !u.pathname.includes('/d/') && !u.pathname.endsWith('sw.js')) e.respondWith((async () => { const [n] = await (senaste ||= versioner()), r = n && await (await caches.open(FORE + n)).match(e.request); return r || await caches.match(e.request) || fetch(e.request) })())
};
