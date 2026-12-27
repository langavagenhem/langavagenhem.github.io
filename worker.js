// Räknar fram rundor. Allt sker på telefonen, positionen skickas ingenstans.
// Kartdata sparas på telefonen. DV ändras bara när kartdatan byggs om.
const DV = '1';
// Orter du hämtat själv ligger i ett eget förråd och läggs ihop med resten
const egen = async p => { const c = self.caches ? await caches.open('egna').catch(() => null) : null, r = c && await c.match(new URL('egna/' + p, location.href.split('?')[0]).href); return r ? r.json() : null };
async function dfil(p) {
  const e = await egen(p).catch(() => null); if (!e) return dfil0(p);
  return new Response(JSON.stringify(/^\d/.test(p) ? e : (await (await dfil0(p)).json()).concat(e)))
}
async function dfil0(p) {
  const u = new URL('d/' + p + '?d=' + DV, location.href.split('?')[0]).href, c = self.caches ? await caches.open('data').catch(() => null) : null; let r = c && await c.match(u); if (r) return r;
  try { r = await fetch(u); if (!r.ok) throw r.status } catch (e) { r = c && await c.match(u, { ignoreSearch: true }); if (r) return r; throw e }
  if (c) { const k = r.clone(); c.keys(u, { ignoreSearch: true }).then(L => Promise.all(L.map(x => c.delete(x)))).then(() => c.put(u, k)).catch(() => {}) }
  return r
}
const BASE = [1, 1, 1, 1.05, 1.05, 1.1, 1.1, 1.2, 1.35, 1.45, 1.5, 1.8, 2.4, 3.2, 5]; // samma ordning som CLS i build.py
const SOFT = 1, LIT = 2, WALK = 4, CROSS = 8, WATER = 16, LOUD = 32, NATUR = 64, STAD = 128, SKOG = 256, LED = 512, MINF = .45;
// Kartan saknar uppgift om belysning på det mesta i tätort, så asfalterade vägar där räknas som upplysta
const ljus = f => f & LIT || (f & STAD && !(f & SOFT));
let PLATS = null, index, loaded = new Set(), rows = [], G = null, C = null, routes = [], KX, KY = 111335;

async function load(lon, lat, km, min = 0) {
  if (PLATS && D2(PLATS, [lon, lat]) > 45) { rows = []; loaded.clear(); G = null } PLATS = [lon, lat]; // ny del av landet, börja om
  if (!index) { const a = await dfil('index.json'); if (!a.ok) throw 'Kunde inte hämta kartan'; index = new Set(await a.json()) }
  const r = Math.max(1 + km * .32, min), dy = r / 110.6, dx = r / (111.3 * Math.cos(lat * Math.PI / 180)), want = [];
  for (let y = Math.floor((lat - dy) / .05); y <= Math.floor((lat + dy) / .05); y++)
    for (let x = Math.floor((lon - dx) / .1); x <= Math.floor((lon + dx) / .1); x++) { const k = y + '_' + x; if (index.has(k) && !loaded.has(k)) want.push(k) }
  if (!index.has(Math.floor(lat / .05) + '_' + Math.floor(lon / .1))) throw 'Kartan finns inte här än';
  if (!want.length && G) return;
  const got = await Promise.all(want.map(async k => { const a = await dfil(k + '.json'); if (!a.ok) throw 'Kunde inte hämta kartan'; return [k, await a.json()] }));
  for (const [k, a] of got) { loaded.add(k); for (const w of a) rows.push(w) }
  build(lat);
}
function build(lat) {
  varvC.clear();
  KX = 111585 * Math.cos(lat * Math.PI / 180);
  const id = new Map(), X = [], Y = [], A = [], B = [], L = [], K = [], F = [];
  const node = (x, y) => { const k = x * 1e8 + y; let i = id.get(k); if (i === undefined) { i = X.length; id.set(k, i); X.push(x / 1e6 * KX); Y.push(y / 1e6 * KY) } return i };
  for (const w of rows) { let x = w[2], y = w[3], a = node(x, y); for (let i = 4; i < w.length; i += 2) { x += w[i]; y += w[i + 1]; const b = node(x, y); if (a !== b) { A.push(a); B.push(b); L.push(Math.hypot(X[a] - X[b], Y[a] - Y[b])); K.push(w[0]); F.push(w[1]) } a = b } }
  const n = X.length, m = A.length, off = new Int32Array(n + 1), adj = new Int32Array(2 * m);
  for (let i = 0; i < m; i++) { off[A[i] + 1]++; off[B[i] + 1]++ } for (let i = 0; i < n; i++) off[i + 1] += off[i];
  const p = off.slice(); for (let i = 0; i < m; i++) { adj[p[A[i]]++] = i; adj[p[B[i]]++] = i }
  // sammanhängande vägnät. Öar med minst 300 punkter räknas som egna områden man kan springa i.
  const comp = new Int32Array(n).fill(-1), stor = [];
  for (let s = 0, c = 0; s < n; s++) if (comp[s] < 0) { const st = [s]; comp[s] = c; let k = 0; while (st.length) { const u = st.pop(); k++; for (let j = off[u]; j < off[u + 1]; j++) { const e = adj[j], v = A[e] === u ? B[e] : A[e]; if (comp[v] < 0) { comp[v] = c; st.push(v) } } } stor[c] = k; c++ }
  const grid = new Map(); for (let i = 0; i < n; i++) if (stor[comp[i]] >= 300) { const k = Math.floor(X[i] / 200) * 1e6 + Math.floor(Y[i] / 200); const g = grid.get(k); g ? g.push(i) : grid.set(k, [i]) }
  G = { id, X, Y, A, B, L, K, F, off, adj, n, m, grid, comp, D: new Float64Array(n), P: new Int32Array(n), done: new Uint8Array(n) };
}
let ONET = -1; // vägnätet där starten ligger, alla punkter hålls inom det
const snapStart = (x, y) => { ONET = -1; const n = snap(x, y); if (n >= 0) ONET = G.comp[n]; return n };
function snap(x, y) {
  const cx = Math.floor(x / 200), cy = Math.floor(y / 200); let b = -1, d = 1e18;
  for (let r = 0; r < 40; r++) { for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; for (const q of G.grid.get((cx + i) * 1e6 + cy + j) || []) { if (ONET >= 0 && G.comp[q] !== ONET) continue; const e = (G.X[q] - x) ** 2 + (G.Y[q] - y) ** 2; if (e < d) { d = e; b = q } } } if (b >= 0 && Math.sqrt(d) < r * 200) break }
  return b;
}
const ekey = e => { const a = G.A[e], b = G.B[e]; const f = i => Math.round(G.X[i] / KX * 1e5) + ',' + Math.round(G.Y[i] / KY * 1e5); const p = f(a), q = f(b); return p < q ? p + ' ' + q : q + ' ' + p };
// extra: 'grus' eller 'natur' ger förslag med annan karaktär än grundvalet
const hart = o => o.feel === 'asfalt';
// Vägar du valt bort eller gärna tar, som nycklar för varje bit
let UND = null, GAR = null, UK = '';
function valen(o) { const k = (o.undvik || []).length + '|' + (o.garna || []).length + '|' + (o.undvik || [''])[0] + '|' + (o.garna || [''])[0]; if (UK === k && UND && UND.length === G.m) return; UK = k; UND = new Uint8Array(G.m); GAR = new Uint8Array(G.m); const u = new Set(o.undvik || []), g = new Set(o.garna || []); if (u.size || g.size) for (let e = 0; e < G.m; e++) { const q = ekey(e); if (u.has(q)) UND[e] = 1; else if (g.has(q)) GAR[e] = 1 } }
// Hela vägen kring en punkt: samma vägtyp rakt fram åt båda håll, och gång- och cykelvägen bredvid
function gata(x, y, R_) {
  const { X, Y, A, B, L, K, off, adj } = G; let b = -1, bd = R_; for (let e = 0; e < G.m; e++) { const a = A[e], z = B[e]; if (Math.min(X[a], X[z]) - R_ > x || Math.max(X[a], X[z]) + R_ < x || Math.min(Y[a], Y[z]) - R_ > y || Math.max(Y[a], Y[z]) + R_ < y) continue; const vx = X[z] - X[a], vy = Y[z] - Y[a], l = vx * vx + vy * vy, t = l ? Math.max(0, Math.min(1, ((x - X[a]) * vx + (y - Y[a]) * vy) / l)) : 0, d = Math.hypot(X[a] + t * vx - x, Y[a] + t * vy - y) - (K[e] >= 6 && K[e] < 14 ? Math.max(10, R_ * .15) : 0); if (d < bd) { bd = d; b = e } } if (b < 0) return null;
  const ga = (e, n) => { const ut = []; let d = 0; while (d < 600) { const f = A[e] === n ? B[e] : A[e], r = Math.atan2(Y[n] - Y[f], X[n] - X[f]); let m = -1, mv = .6; for (let j = off[n]; j < off[n + 1]; j++) { const q = adj[j]; if (q === e || ut.includes(q) || q === b) continue; const v = A[q] === n ? B[q] : A[q]; let t = Math.abs(Math.atan2(Y[v] - Y[n], X[v] - X[n]) - r); if (t > Math.PI) t = 2 * Math.PI - t; if (K[q] !== K[e]) t += .35; if (t < mv) { mv = t; m = q } } if (m < 0) break; ut.push(m); d += L[m]; n = A[m] === n ? B[m] : A[m]; e = m } return ut };
  const a = ga(b, A[b]), z = ga(b, B[b]), es = [...a.reverse(), b, ...z]; let n = a.length ? (A[es[0]] === A[es[1]] || A[es[0]] === B[es[1]] ? B[es[0]] : A[es[0]]) : A[b]; const ns = [n]; for (const e of es) { n = A[e] === n ? B[e] : A[e]; ns.push(n) }
  const med = new Set(es); for (let e = 0; e < G.m; e++) { if (med.has(e) || L[e] < 4) continue; const mx = (X[A[e]] + X[B[e]]) / 2, my = (Y[A[e]] + Y[B[e]]) / 2, r = Math.atan2(Y[B[e]] - Y[A[e]], X[B[e]] - X[A[e]]); for (let i = 1; i < ns.length; i++) { const p = ns[i - 1], q = ns[i], vx = X[q] - X[p], vy = Y[q] - Y[p], l = vx * vx + vy * vy; if (!l) continue; const t = ((mx - X[p]) * vx + (my - Y[p]) * vy) / l; if (t < 0 || t > 1 || Math.hypot(X[p] + t * vx - mx, Y[p] + t * vy - my) > 20) continue; let u = Math.abs(Math.atan2(vy, vx) - r) % Math.PI; if (Math.min(u, Math.PI - u) < .35) { med.add(e); break } } }
  return { line: ns.map(ll), keys: [...med].map(ekey) };
}
function costs(o, extra) {
  valen(o);
  const vk = o.vikt && o.vikt.k.length ? new Map(o.vikt.k.map((k, i) => [k, o.vikt.v[i]])) : null; C = new Float64Array(G.m); G.old = new Float32Array(G.m);
  for (let e = 0; e < G.m; e++) {
    const k = G.K[e], f = G.F[e]; let c = BASE[k];
    if (k >= 11 && k <= 13 && f & WALK) c *= .75;
    if (f & CROSS) c *= o.pass === 'lugnt' ? 1.3 : 2.5;
    if (o.pass === 'intervaller' && k === 1) c *= 1.3;
    if (o.pass !== 'lugnt' && k === 14) c *= 3;
    if (o.pass === 'snabbt' && f & SOFT) c *= 1.25;
    if (o.feel === 'vatten' && !(f & WATER)) c *= 1.9;
    if (o.feel === 'tyst') c *= f & LOUD ? 2 : 1;
    if (o.feel === 'grus' && !(f & SOFT)) c *= 1.9;
    if (o.feel === 'land') c *= (f & NATUR ? 1 : 1.7) * (f & STAD ? 1.5 : 1);
    if (o.feel === 'skog') c *= (f & SKOG ? 1 : 1.9) * (f & STAD ? 1.3 : 1);
    if (o.feel === 'led' && !(f & LED)) c *= 2.2;
    if (o.feel === 'asfalt' && f & SOFT) c *= 2.2;
    if (!hart(o)) c *= (f & STAD ? 1.3 : 1) * (f & SOFT ? 1 : 1.15);
    if (extra === 'grus' && !(f & SOFT)) c *= 1.7;
    if (extra === 'natur') c *= (f & NATUR ? 1 : 1.5) * (f & STAD ? 1.5 : 1);
    if (vk) { const x = vk.get(ekey(e)) ?? o.vikt.ovr; G.old[e] = x; c *= 1 + (o.feel === 'nya' ? (x ? 2.6 + x : 0) : .9 * x) }
    if (f & LOUD) c *= 2.1;
    if (UND[e]) c *= 9; else if (GAR[e]) c *= .5;
    C[e] = G.L[e] * c;
  }
}
function path(s, t, used) {
  const { X, Y, A, B, off, adj, D, P, done } = G; D.fill(1e18); P.fill(-1); done.fill(0);
  const hn = [s], hk = [0], h = u => 1.3 * Math.hypot(X[u] - X[t], Y[u] - Y[t]); D[s] = 0;
  const push = (n, k) => { let i = hn.length; hn.push(n); hk.push(k); while (i) { const p = (i - 1) >> 1; if (hk[p] <= k) break; hn[i] = hn[p]; hk[i] = hk[p]; i = p } hn[i] = n; hk[i] = k };
  const pop = () => { const r = hn[0], n = hn.pop(), k = hk.pop(), l = hn.length; if (l) { let i = 0; for (; ;) { let c = 2 * i + 1; if (c >= l) break; if (c + 1 < l && hk[c + 1] < hk[c]) c++; if (hk[c] >= k) break; hn[i] = hn[c]; hk[i] = hk[c]; i = c } hn[i] = n; hk[i] = k } return r };
  while (hn.length) { const u = pop(); if (done[u]) continue; done[u] = 1; if (u === t) break; for (let j = off[u]; j < off[u + 1]; j++) { const e = adj[j], v = A[e] === u ? B[e] : A[e]; if (done[v]) continue; const nd = D[u] + C[e] * (used.has(e) ? 5 : 1); if (nd < D[v]) { D[v] = nd; P[v] = e; push(v, nd + h(v)) } } }
  if (s !== t && P[t] < 0) return null; const r = []; let u = t; while (u !== s) { const e = P[u]; r.push(e); u = A[e] === u ? B[e] : A[e] } return r.reverse();
}
// Tar bort återvändsgränder och små extra slingor (under 8 % av rundan)
function clean(es, s) {
  const total = es.reduce((a, e) => a + G.L[e], 0), max = Math.min(1200, total * .08); let ns = [s], ds = [0], out = [], last = new Map([[s, 0]]);
  for (const e of es) {
    const u = ns[ns.length - 1], v = G.A[e] === u ? G.B[e] : G.A[e], d = ds[ds.length - 1] + G.L[e]; const at = last.get(v);
    if (at !== undefined && (d - ds[at] < max || out[out.length - 1] === e)) { for (let i = at + 1; i < ns.length; i++) if (last.get(ns[i]) === i) last.delete(ns[i]); ns.length = at + 1; ds.length = at + 1; out.length = at; continue }
    out.push(e); ns.push(v); ds.push(d); if (at === undefined || v !== s) last.set(v, ns.length - 1);
  }
  return { es: out, ns, len: ds[ds.length - 1] };
}
function through(wp, lim) { const used = new Set(); let es = []; for (let i = 1; i < wp.length; i++) { const p = path(wp[i - 1], wp[i], used); if (!p) return null; for (const e of p) used.add(e); es = es.concat(p) } const R = clean(es, wp[0], lim); return R.es.length ? Object.assign(R, { wp }) : null }
// Söker utåt från hela rundan samtidigt. Där två sökningar möts finns en väg som lämnar rundan och kommer tillbaka på ett annat ställe.
function omvagar(R) {
  const { A, B, L, off, adj, old } = G, inne = new Set(R.es), cum = [0], cny = [0]; for (const e of R.es) { cum.push(cum[cum.length - 1] + L[e]); cny.push(cny[cny.length - 1] + (old && old[e] ? 0 : L[e])) }
  const K = new Map(), hn = [], hk = [], push = (n, k) => { let i = hn.length; hn.push(n); hk.push(k); while (i) { const p = (i - 1) >> 1; if (hk[p] <= k) break; hn[i] = hn[p]; hk[i] = hk[p]; i = p } hn[i] = n; hk[i] = k };
  const pop = () => { const r = [hn[0], hk[0]], n = hn.pop(), k = hk.pop(), l = hn.length; if (l) { let i = 0; for (; ;) { let c = 2 * i + 1; if (c >= l) break; if (c + 1 < l && hk[c + 1] < hk[c]) c++; if (hk[c] >= k) break; hn[i] = hn[c]; hk[i] = hk[c]; i = c } hn[i] = n; hk[i] = k } return r };
  R.ns.forEach((n, i) => { if (!K.has(n)) { K.set(n, { k: 0, i, d: 0, ny: 0, e: -1, klar: false }); push(n, 0) } });
  const max = 750, nytt = e => old && old[e] ? 0 : L[e], M = [];
  while (hn.length) { const [u, k] = pop(), a = K.get(u); if (a.klar || k > a.k) continue; a.klar = true; for (let j = off[u]; j < off[u + 1]; j++) { const e = adj[j]; if (inne.has(e)) continue; const v = A[e] === u ? B[e] : A[e], d = a.d + L[e]; if (d > max) continue; const q = K.get(v), kk = k + C[e] * (nytt(e) ? .55 : 1.5); if (q && q.klar) { if (q.i !== a.i && a.e !== e && q.e !== e) M.push([u, v, e]); continue } if (!q || kk < q.k) { K.set(v, { k: kk, i: a.i, d, ny: a.ny + nytt(e), e, klar: false }); push(v, kk) } } }
  const F = [], tak = Math.min(1500, Math.max(500, R.len * .18));
  for (const [u, v, e] of M) { let a = K.get(u), b = K.get(v), p = u, q = v; if (a.i > b.i) { [a, b] = [b, a];[p, q] = [q, p] } const bit = cum[b.i] - cum[a.i], extra = a.d + L[e] + b.d - bit, ny = a.ny + nytt(e) + b.ny - (cny[b.i] - cny[a.i]); if (extra < 80 || extra > tak || bit > Math.max(800, R.len * .3) || ny < 200) continue; F.push({ p, q, e, i: a.i, j: b.i, ny, v: ny - .55 * extra }) }
  F.sort((x, y) => y.v - x.v); const ut = [], till = n => { const r = []; let a = K.get(n); while (a.e >= 0) { r.push(a.e); n = A[a.e] === n ? B[a.e] : A[a.e]; a = K.get(n) } return r };
  for (const f of F.slice(0, 60)) { if (ut.length >= 4) break; if (ut.some(x => f.i < x.j && f.j > x.i)) continue; const bit = till(f.p).reverse().concat(f.e, till(f.q)); if (new Set(bit).size < bit.length) continue; const N = clean(R.es.slice(0, f.i).concat(bit, R.es.slice(f.j)), R.ns[0]); if (!bit.every(e => N.es.includes(e)) || N.ns[N.ns.length - 1] !== R.ns[R.ns.length - 1]) continue; const ns = [R.ns[f.i]]; for (const e of bit) { const u = ns[ns.length - 1]; ns.push(A[e] === u ? B[e] : A[e]) } if (N.len - R.len < 60) continue; ut.push({ N, ns, extra: N.len - R.len, i: f.i, j: f.j }) }
  return ut;
}
// lang = 1 ger en rund slinga, högre ger en utdragen som når längre ut
function loop(s, km, th, ph, lang = 1) {
  const T = km * 1000, bred = lang > 1 ? .62 : 1; let r = T / (2 * Math.PI * 1.25), best = null;
  for (let i = 0; i < 7; i++) {
    const wp = [s];
    for (const f of [.27 + ph, .5, .73 - ph]) { const a = f * 2 * Math.PI, u = r * lang * (1 - Math.cos(a)), v = r * bred * Math.sin(a), n = snap(G.X[s] + u * Math.cos(th) - v * Math.sin(th), G.Y[s] + u * Math.sin(th) + v * Math.cos(th)); if (n >= 0 && n !== wp[wp.length - 1]) wp.push(n) } wp.push(s);
    const R = through(wp); if (!R) break; R.off = Math.abs(R.len - T) / T; if (!best || R.off < best.off) best = R; if (R.off < .025) break; r *= Math.min(1.7, Math.max(.6, T / R.len));
  }
  return best;
}
function judge(R, o) {
  const { X, Y, L, K, F } = G, seen = new Set(); let w = 0, lit = 0, soft = 0, big = 0, loud = 0, rep = 0, cross = 0, st = 0, old = 0, nat = 0, stad = 0, skog = 0, led = 0, gam = 0;
  for (const e of R.es) { const f = F[e], l = L[e]; if (seen.has(e) || G.old[e]) gam += l; if (seen.has(e)) rep += l; seen.add(e); if (f & WATER) w += l; if (ljus(f)) lit += l; if (f & SOFT) soft += l; if (f & LOUD) loud += l; if (f & CROSS) cross++; if (f & NATUR) nat += l; if (f & STAD) stad += l; if (f & SKOG) skog += l; if (f & LED) led += l; if (K[e] >= 11 && K[e] <= 13 && !(f & WALK)) big += l; if (K[e] === 14) st += l; old += l * G.old[e] }
  const S = []; let d = 0; for (let i = 1; i < R.ns.length; i++) { const a = R.ns[i - 1], b = R.ns[i], l = Math.hypot(X[a] - X[b], Y[a] - Y[b]), n = Math.max(1, Math.ceil(l / 25)); for (let j = 0; j < n; j++) S.push([X[a] + (X[b] - X[a]) * j / n, Y[a] + (Y[b] - Y[a]) * j / n, d + l * j / n]); d += l }
  const g = new Map(), k = (x, y) => Math.floor(x / 30) * 1e6 + Math.floor(y / 30); for (const p of S) { const q = k(p[0], p[1]); g.has(q) ? g.get(q).push(p) : g.set(q, [p]) }
  let par = 0; for (const p of S) { let hit = 0; for (let i = -1; i < 2 && !hit; i++) for (let j = -1; j < 2 && !hit; j++) for (const q of g.get(k(p[0] + i * 30, p[1] + j * 30)) || []) { const a = Math.abs(q[2] - p[2]); if (a > 200 && d - a > 200 && Math.hypot(q[0] - p[0], q[1] - p[1]) < 30) { hit = 1; break } } par += hit }
  let turns = 0; for (let i = 2; i < S.length - 2; i += 2) { const a = Math.atan2(S[i][1] - S[i - 2][1], S[i][0] - S[i - 2][0]), b = Math.atan2(S[i + 2][1] - S[i][1], S[i + 2][0] - S[i][0]); let t = Math.abs(a - b); if (t > Math.PI) t = 2 * Math.PI - t; if (t > 1) turns++ }
  const T = R.len, km = T / 1000; Object.assign(R, { seen, water: w / T, lit: lit / T, soft: soft / T, quiet: 1 - loud / T, fresh: 1 - old / T, nytt: 1 - gam / T, natur: nat / T, stad: stad / T, skog: skog / T, led: led / T, par: par / S.length });
  const want = { vatten: R.water, tyst: R.quiet, nya: R.nytt * 1.6, grus: R.soft, land: R.natur * .6 + (1 - R.stad) * .4, skog: R.skog, led: R.led, asfalt: 1 - R.soft }[o.feel] || 0;
  R.score = R.off * 9 + R.par * 5 + big / T * 3 - want * 2.2 + (turns / km) * (o.pass === 'lugnt' ? .05 : .14) + (cross / km) * (o.pass === 'lugnt' ? 0 : .06) + st / 300 - R.fresh * .8;
  let und = 0, gar = 0; for (const e of R.es) { if (UND[e]) und += L[e]; if (GAR[e]) gar += L[e] } R.und = und / T; R.score += loud / T * 1.8 + und / T * 9 - Math.min(.3, gar / T) * 2;
  if (!hart(o)) R.score += R.stad * .9 - R.natur * .5 - R.soft * .7;
  return R;
}
const ll = i => [+(G.X[i] / KX).toFixed(6), +(G.Y[i] / KY).toFixed(6)];
// Underlaget i ordning längs rundan: [km, 1 för grus och stig]
const ytor = es => { const o = []; for (const e of es) { const m = G.F[e] & SOFT ? 1 : 0, l = G.L[e] / 1000, p = o[o.length - 1]; if (p && p[1] === m) p[0] += l; else o.push([l, m]) } return o.map(([l, m]) => [+l.toFixed(3), m]) };
// Det som bryter rytmen: övergångar, trappor och tvära svängar, med plats längs rundan
const stopp = R => { const { X, Y, L, K, F } = G, o = []; let d = 0; R.es.forEach((e, i) => { if (F[e] & CROSS) o.push([d + L[e] / 2, 1]); else if (K[e] === 14) o.push([d, 2]); if (i && L[e] > 5 && L[R.es[i - 1]] > 5) { const [a, b, c] = [R.ns[i - 1], R.ns[i], R.ns[i + 1]]; let t = Math.abs(Math.atan2(Y[b] - Y[a], X[b] - X[a]) - Math.atan2(Y[c] - Y[b], X[c] - X[b])); if (t > Math.PI) t = 2 * Math.PI - t; if (t > 1.1) o.push([d, .5]) } d += L[e] }); return o.map(([k, v]) => [+(k / 1000).toFixed(3), v]) };
const send = R => ({ stopp: stopp(R), enkel: R.enkel, till: R.till, ytor: ytor(R.es), line: R.ns.map(ll), km: R.len / 1000, water: R.water, lit: R.lit, soft: R.soft, delar: R.delar, varv: R.varv, slinga: R.slinga, quiet: R.quiet, natur: R.natur, stad: R.stad, skog: R.skog, led: R.led, und: R.und, fresh: R.fresh, nytt: R.nytt, omr: R.omr, wp: R.wp.slice(1, -1).map(ll) });
// ---- Bort till en slinga, runt den, och tillbaka
let slingor = [], varvC = new Map();
const D2 = (a, b) => { const k = 111.585 * Math.cos(a[1] * Math.PI / 180); return Math.hypot((a[0] - b[0]) * k, (a[1] - b[1]) * 111.335) };
function kedja(l) { // bitarna i en slinga i rätt ordning, som ett varv
  const P = l.g.slice(); let c = P.shift().slice();
  while (P.length) { const e = c[c.length - 1]; let b = 0, bd = 1e9, rev = false; P.forEach((g, i) => { const a = D2(g[0], e), z = D2(g[g.length - 1], e); if (a < bd) { bd = a; b = i; rev = false } if (z < bd) { bd = z; b = i; rev = true } }); const g = P.splice(b, 1)[0]; c = c.concat(rev ? g.slice().reverse() : g) }
  return c;
}
function narmast(l, p) { let m = 1e9; const k = 111.585 * Math.cos(p[1] * Math.PI / 180); for (const g of l.g) for (let i = 1; i < g.length; i++) { const ax = (g[i - 1][0] - p[0]) * k, ay = (g[i - 1][1] - p[1]) * 111.335, bx = (g[i][0] - p[0]) * k, by = (g[i][1] - p[1]) * 111.335, L = (bx - ax) ** 2 + (by - ay) ** 2, t = L ? Math.max(0, Math.min(1, -(ax * (bx - ax) + ay * (by - ay)) / L)) : 0; m = Math.min(m, Math.hypot(ax + t * (bx - ax), ay + t * (by - ay))) } return m }
const langd = es => es.reduce((a, e) => a + G.L[e], 0);
const noder = (s, es) => { const ns = [s]; let u = s; for (const e of es) { u = G.A[e] === u ? G.B[e] : G.A[e]; ns.push(u) } return ns };
// Varvet på kartans vägar. Null om det inte går att följa eller blir fel längd.
function varv(l) { if (!varvC.has(l.i)) varvC.set(l.i, varv0(l)); return varvC.get(l.i) }
function varv0(l) {
  const c = kedja(l), pts = [c[0]]; let d = 0; for (let i = 1; i < c.length; i++) { d += D2(c[i - 1], c[i]); if (d > .1) { pts.push(c[i]); d = 0 } }
  const wp = pts.map(p => snap(p[0] * KX, p[1] * KY)).filter((n, i, a) => n >= 0 && n !== a[i - 1]); if (wp.length < 4) return null; wp.push(wp[0]);
  const keep = C; C = new Float64Array(G.m); for (let e = 0; e < G.m; e++) C[e] = G.L[e] * (G.F[e] & LED ? 1 : 2.5);
  const R = through(wp, 70); C = keep; if (!R || R.ns[0] !== R.ns[R.ns.length - 1]) return null;
  return Math.abs(R.len / 1000 - l.km) > Math.max(.4, l.km * .25) ? null : R;
}
// Vägen till och från slingan ska vara kort: underlaget väger mindre där än i resten av rundan
const rakt = () => { for (let e = 0; e < G.m; e++) { const c = C[e] / G.L[e]; if (c > 1.3) C[e] = G.L[e] * 1.3 * (c / 1.3) ** .4 } };
function viaSlinga(s, l, T, o, flera) {
  const V = varv(l); if (!V) return null; const X = G.X, Y = G.Y; let b = 0, bd = 1e18; V.ns.forEach((n, i) => { const d = (X[n] - X[s]) ** 2 + (Y[n] - Y[s]) ** 2; if (d < bd) { bd = d; b = i } });
  // hitta första punkten på slingan som vägen dit når
  const on = new Map(); V.ns.forEach((n, i) => { if (!on.has(n)) on.set(n, i) }); let ut = V.ns[b] === s ? [] : path(s, V.ns[b], new Set()); if (!ut) return null;
  let q = noder(s, ut), i = q.findIndex(n => on.has(n)); if (i < 0) return null; ut = ut.slice(0, i); const j = on.get(q[i]), m = V.es.length, runt = V.es.slice(j % m).concat(V.es.slice(0, j % m));
  let hem = ut.length ? path(q[i], s, new Set([...ut, ...V.es])) : []; if (!hem) return null; if (langd(hem) > 1.12 * langd(ut)) hem = ut.slice().reverse();
  const a = langd(ut) / 1000, L = V.len / 1000, h = langd(hem) / 1000; let n = 1; const vikt = k => Math.abs(a + h + k * L - T) / T + .05 * (k - 1) + Math.max(0, (a + h) / (a + h + k * L) - .45); if (T && flera) for (let k = 2; k <= 3; k++) if (vikt(k) < vikt(n)) n = k;
  let es = ut.slice(); for (let k = 0; k < n; k++) es = es.concat(runt); es = es.concat(hem); const ns = noder(s, es); if (ns[ns.length - 1] !== s) return null;
  const mid = noder(q[i], runt), R = { es, ns, len: langd(es), off: 0, wp: [s, q[i], mid[mid.length >> 1], s] }; judge(R, o); return Object.assign(R, { delar: [a, L, h], varv: n, slinga: l.n || 'Motionsspår' });
}
let hist = [], last = null, job = 0;
// Vilka gatubitar ligger längs ett spår? Båda ändarna och mitten ska ligga nära, och spåret ska ha följt biten.
const rutM = new Map();
async function rut(k) { if (!rutM.has(k)) { if (rutM.size > 14) rutM.delete(rutM.keys().next().value); rutM.set(k, dfil(k + '.json').then(r => r.json()).catch(() => [])) } return rutM.get(k) }
// Underlaget längs ett spår. Varje bit av spåret läggs på den väg som passar bäst, med motstånd mot att hoppa mellan vägar, så att gångvägen bredvid inte räknas också.
async function ytan(S, spar) {
  if (!index) index = new Set(await (await dfil('index.json')).json()); const M = [0, 0, 0, 0, 0, 0, 0], Q = S.find(q => q.length > 1); if (!Q) return M;
  const kx = 111585 * Math.cos(Q[0][1] * Math.PI / 180), ky = 111335, C = 24, P = [], H = new Map(), rutor = new Set(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const q of S) for (let i = 1, ny = true; i < q.length; i++) {
    const u = q[i - 1][0] * kx, v = q[i - 1][1] * ky, X = q[i][0] * kx - u, Y = q[i][1] * ky - v, L = Math.hypot(X, Y); if (!L) continue; const n = Math.max(1, Math.round(L / 10));
    for (let t = 0; t < n; t++) { const x = u + X * (t + .5) / n, y = v + Y * (t + .5) / n, k = Math.floor(x / C) * 1e7 + Math.floor(y / C), h = H.get(k); h ? h.push(P.length) : H.set(k, [P.length]); P.push({ x, y, a: X / L, b: Y / L, l: L / n, ny, k: new Map() }); ny = false; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); rutor.add(Math.floor(y / ky / .05) + '_' + Math.floor(x / kx / .1)) }
  }
  for (const r of rutor) if (index.has(r)) for (const g of await rut(r)) {
    let x = g[2], y = g[3]; for (let i = 4; i < g.length; i += 2) {
      const U = x / 1e6 * kx, Z = y / 1e6 * ky; x += g[i]; y += g[i + 1]; const X = x / 1e6 * kx, Y = y / 1e6 * ky; if (Math.max(U, X) < x0 - 22 || Math.min(U, X) > x1 + 22 || Math.max(Z, Y) < y0 - 22 || Math.min(Z, Y) > y1 + 22) continue;
      const dx = X - U, dy = Y - Z, L = Math.hypot(dx, dy); if (!L) continue; const sedd = new Set();
      for (let t = 0, n = Math.ceil(L / C); t <= n; t++) { const cx = Math.floor((U + dx * t / n) / C), cy = Math.floor((Z + dy * t / n) / C); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) sedd.add((cx + a) * 1e7 + cy + b) }
      for (const c of sedd) for (const p of H.get(c) || []) { const q = P[p], t = Math.max(0, Math.min(1, ((q.x - U) * dx + (q.y - Z) * dy) / L / L)), d = Math.hypot(U + dx * t - q.x, Z + dy * t - q.y); if (d > 22) continue; const k = (d / 8) ** 2 + 2.5 * (1 - Math.abs(q.a * dx + q.b * dy) / L), f = q.k.get(g); if (f === undefined || k < f) { q.k.set(g, k); if (spar) (q.w || (q.w = new Map())).set(g, [U + dx * t, Z + dy * t]) } }
    }
  }
  // Bästa kedjan av vägar genom hela spåret
  let F = null; const B = []; const slut = i => { if (!F) return; let g = null, b = 1e18; for (const [k, v] of F) if (v < b) { b = v; g = k } for (; i >= 0 && g; i--) { const q = P[i]; if (spar) q.r = q.w.get(g); M[0] += q.l; [SOFT, NATUR, WATER, SKOG, LED, STAD].forEach((f, n) => { if (g[1] & f) M[n + 1] += q.l }); g = B[i].get(g) } };
  P.forEach((q, i) => {
    if (q.ny || !q.k.size) { slut(i - 1); F = null } let mb = 1e18, mg = null; if (F) for (const [g, v] of F) if (v < mb) { mb = v; mg = g }
    const N = new Map(), T = new Map(); for (const [g, k] of q.k) { const s = F && F.get(g); if (!F) { N.set(g, k); T.set(g, null) } else if (s !== undefined && s <= mb + 6) { N.set(g, s + k); T.set(g, g) } else { N.set(g, mb + 6 + k); T.set(g, mg) } }
    B.push(T); if (N.size) F = N
  }); slut(P.length - 1);
  if (spar) { spar.lat = Math.round(Q[0][1] / 2) * 2; const f = nplan(spar.lat) / kx, g = NK / ky; let V = null; for (const q of P) { if (q.ny) spar.push(V = []); const r = q.r || [q.x, q.y]; V.push([r[0] * f, r[1] * g]) } }
  return M.map(Math.round)
}
// Nätet av allt du sprungit. Varje spår läggs på nätet punkt för punkt: finns där redan en väg följs den, annars byggs en ny. Därför hänger varje runda alltid ihop, och gångväg och körbana bredvid varandra blir ett streck.
const NAT = { x: [], y: [], a: [], b: [], v: [], f: [], g: [], H: new Map(), K: new Map(), E: [], R: new Map() }, NK = 111335, NC = 24, ncell = (x, y) => Math.floor(x / NC) * 1e7 + Math.floor(y / NC);
// Meter i ett plan som är rätt för latituden inom varje område. Områdena ligger långt isär och möts aldrig.
const nplan = lat => 111585 * Math.cos((Math.round(lat / 2) * 2) * Math.PI / 180);
function nnod(x, y, a, b, f) { const N = NAT, i = N.x.length; N.x.push(x); N.y.push(y); N.a.push(a * a - b * b); N.b.push(2 * a * b); N.v.push(1); N.g.push([]); N.f.push(f); const k = ncell(x, y), h = N.H.get(k); h ? h.push(i) : N.H.set(k, [i]); return i }
function nkant(i, j) { const N = NAT, k = i < j ? i * 4194304 + j : j * 4194304 + i; let e = N.K.get(k); if (e === undefined) { e = N.E.length; N.E.push([i, j]); N.K.set(k, e); N.g[i].push([j, e]); N.g[j].push([i, e]) } return e }
// Kortaste vägen längs nätet mellan två noder som ligger nära varandra
function nvag(i, j, max) { const N = NAT, D = new Map([[i, 0]]), F = new Map(), Q = [i]; while (Q.length) { let m = 0; for (let q = 1; q < Q.length; q++) if (D.get(Q[q]) < D.get(Q[m])) m = q; const u = Q.splice(m, 1)[0], d = D.get(u); if (u === j) { const V = []; let c = j; while (c !== i) { const [p, e] = F.get(c); V.push(e); c = p } return V } for (const [w, e] of N.g[u]) { const l = d + Math.hypot(N.x[w] - N.x[u], N.y[w] - N.y[u]); if (l <= max && l < (D.get(w) ?? 1e9)) { if (!D.has(w)) Q.push(w); D.set(w, l); F.set(w, [u, e]) } } } return null }
function nlagg(at, S, lat0) {
  const N = NAT, ut = new Set(), f = lat0;
  for (const P of S) { let nu = -1;
    for (let i = 0; i < P.length; i++) {
      const [x, y] = P[i], p = P[Math.max(0, i - 1)], q = P[Math.min(P.length - 1, i + 1)], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, a = (q[0] - p[0]) / L, b = (q[1] - p[1]) / L, ca = a * a - b * b, cb = 2 * a * b;
      let bast = -1, m = 1e9; const cx = Math.floor(x / NC), cy = Math.floor(y / NC), gr = nu >= 0 ? N.g[nu] : [];
      for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const n of N.H.get((cx + u) * 1e7 + cy + v) || []) {
        if (N.f[n] !== f) continue; const d = Math.hypot(N.x[n] - x, N.y[n] - y); if (d > 19) continue; const l = Math.hypot(N.a[n], N.b[n]) || 1, c = (N.a[n] * ca + N.b[n] * cb) / l; if (c < .2 && d > 9 && N.g[n].length < 3) continue;
        const k = d + 4 * (1 - c) - (n === nu ? 3 : gr.some(z => z[0] === n) ? 5 : 0); if (k < m) { m = k; bast = n }
      }
      if (bast < 0) bast = nnod(x, y, a, b, f); else if (bast !== nu) { N.a[bast] += ca; N.b[bast] += cb; const w = Math.min(12, ++N.v[bast]), t = (x - N.x[bast]) * -b + (y - N.y[bast]) * a; if (N.g[bast].length < 3) { const fk = ncell(N.x[bast], N.y[bast]); N.x[bast] -= b * t / w; N.y[bast] += a * t / w; const nk = ncell(N.x[bast], N.y[bast]); if (nk !== fk) { const h = N.H.get(fk); h.splice(h.indexOf(bast), 1); const z = N.H.get(nk); z ? z.push(bast) : N.H.set(nk, [bast]) } } }
      if (nu >= 0 && bast !== nu) { const d = Math.hypot(N.x[bast] - N.x[nu], N.y[bast] - N.y[nu]), V = nvag(nu, bast, d * 1.35 + 14); if (V) for (const e of V) ut.add(e); else ut.add(nkant(nu, bast)) }
      nu = bast
    }
  }
  N.R.set(at, Int32Array.from(ut).sort())
}
// Linjerna för ett urval: antal pass per bit, utjämnat längs varje sträcka, och mjuka kurvor
function nrita(ids, forst) {
  const N = NAT, n = new Int32Array(N.E.length); for (const at of ids) { const R = N.R.get(at); if (R) for (const e of R) n[e]++ }
  const G = new Map(); N.E.forEach(([i, j], e) => { if (!n[e]) return; (G.get(i) || G.set(i, []).get(i)).push([j, e]); (G.get(j) || G.set(j, []).get(j)).push([i, e]) });
  const D = (i, j) => Math.hypot(N.x[i] - N.x[j], N.y[i] - N.y[j]), bort = new Set(), gr = i => G.get(i).filter(z => !bort.has(z[1])), kedja = (i, z, sedd) => { const V = [i], E = []; let [j, e] = z; for (;;) { V.push(j); E.push(e); sedd.add(e); const g = gr(j); if (g.length !== 2) break; const m = g[0][1] === e ? g[1] : g[0]; if (sedd.has(m[1])) break; [j, e] = m } return [V, E] };
  // Stumpar, små öglor och stegpinnar som bara är brus i spåren tas bort. Varje ände av en runda får finnas kvar om den är längre än så.
  for (let varv = 0; varv < 2; varv++) { const S = new Set(); for (const i of [...G.keys()]) { const g = gr(i); if (g.length < 3) continue; for (const z of g) { if (S.has(z[1])) continue; const [V, E] = kedja(i, z, S), s = V[V.length - 1], l = V.reduce((a, v, k) => k ? a + D(V[k - 1], v) : 0, 0), slut = gr(s).length;
    if (slut === 1 && l < 38) E.forEach(e => bort.add(e)); else if (slut > 2 && l < 90) { const mx = Math.max(...E.map(e => n[e])), medel = L => L.reduce((a, e) => a + n[e], 0) / L.length, me = medel(E); E.forEach(e => bort.add(e)); const M = kort(i, s, l * 1.6 + 12); if (!M || medel(M) < me) E.forEach(e => bort.delete(e)); else M.forEach(e => n[e] = Math.max(n[e], mx)) } } } }
  function kort(i, j, max) { const d = new Map([[i, 0]]), F = new Map(), Q = [i]; while (Q.length) { Q.sort((a, b) => d.get(b) - d.get(a)); const u = Q.pop(); if (u === j) { const V = []; let c = j; while (c !== i) { const [p, e] = F.get(c); V.push(e); c = p } return V } for (const [w, e] of gr(u)) { const l = d.get(u) + D(u, w); if (l <= max && l < (d.get(w) ?? 1e9)) { if (!d.has(w)) Q.push(w); d.set(w, l); F.set(w, [u, e]) } } } return null }
  const S = new Set(), K = []; const ta = i => { for (const z of gr(i)) if (!S.has(z[1])) K.push(kedja(i, z, S)) }; for (const i of G.keys()) if (gr(i).length !== 2) ta(i); for (const i of G.keys()) ta(i);
  // Knutpunkter flyttas inte, resten slätas ut
  const F = []; let max = 0; const niva = v => Math.round(Math.log(v) / Math.log(1.18));
  for (const [V, E] of K) {
    let P = V.map(i => [N.x[i], N.y[i]]); const ring = V[0] === V[V.length - 1]; for (let r = 0; r < 2; r++) P = P.map((p, i) => i && i < P.length - 1 ? [p[0] * .5 + (P[i - 1][0] + P[i + 1][0]) * .25, p[1] * .5 + (P[i - 1][1] + P[i + 1][1]) * .25] : p);
    const c = E.map((_, i) => { const w = E.slice(Math.max(0, i - 4), i + 5).map(e => forst ? forst[e] : n[e]).sort((a, b) => a - b); return w[w.length >> 1] }); for (const v of c) if (v > max) max = v;
    const kx = nplan(N.f[V[0]]), ge = p => [+(p[0] / kx).toFixed(6), +(p[1] / NK).toFixed(6)]; let a = 0;
    for (let i = 1; i <= c.length; i++) if (i === c.length || (forst ? c[i] !== c[a] : niva(c[i]) !== niva(c[a]))) { const q = P.slice(a, i + 1), m = c.slice(a, i).sort((x, y) => x - y)[(i - a) >> 1]; let l = 0; for (let t = 1; t < q.length; t++) l += Math.hypot(q[t][0] - q[t - 1][0], q[t][1] - q[t - 1][1]); F.push({ type: 'Feature', properties: forst ? { f: m, km: l / 1e3 } : { n: m, km: l / 1e3 }, geometry: { type: 'LineString', coordinates: q.map(ge) } }); a = i }
  }
  const O = F.slice().sort((a, b) => a.properties.n - b.properties.n), T = O.reduce((a, f) => a + f.properties.km, 0), kv = q => { let s = 0; for (const f of O) { s += f.properties.km; if (s >= T * q) return f.properties.n } return 1 };
  return { geo: { type: 'FeatureCollection', features: F }, max, steg: [1, kv(.45), kv(.82), max] }
}
// Ett spår görs om till punkter var tionde meter, på den väg det hör till när kartan har den
async function nspar(S) { const ut = []; await ytan(S, ut); return ut }
let nlev = null;
function nlevande() { if (nlev) return nlev; const N = NAT; nlev = new Uint8Array(N.x.length); for (const R of N.R.values()) for (const e of R) { nlev[N.E[e][0]] = 1; nlev[N.E[e][1]] = 1 } return nlev }
// Vilka delar av en runda som redan är sprungna, som andelar av längden
function ngammalt(L, utom) {
  const N = NAT, l = utom ? nnoder([...N.R.keys()].filter(k => !utom.includes(k))) : nlevande(), f = Math.round(L[0][1] / 2) * 2, kx = nplan(f), B = []; let T = 0;
  for (let i = 1; i < L.length; i++) { const u = L[i - 1][0] * kx, v = L[i - 1][1] * NK, X = L[i][0] * kx - u, Y = L[i][1] * NK - v, d = Math.hypot(X, Y); if (!d) continue; const n = Math.max(1, Math.round(d / 10)), a = X / d, b = Y / d, ca = a * a - b * b, cb = 2 * a * b;
    for (let t = 0; t < n; t++) { const x = u + X * (t + .5) / n, y = v + Y * (t + .5) / n, cx = Math.floor(x / NC), cy = Math.floor(y / NC); let g = 0; for (let p = -1; p < 2 && !g; p++) for (let q = -1; q < 2 && !g; q++) for (const m of N.H.get((cx + p) * 1e7 + cy + q) || []) { if (!l[m] || N.f[m] !== f) continue; const D = Math.hypot(N.x[m] - x, N.y[m] - y); if (D < 9 || D < 20 && (N.a[m] * ca + N.b[m] * cb) / (Math.hypot(N.a[m], N.b[m]) || 1) > .3) { g = 1; break } } const s = B[B.length - 1]; if (s && s[1] === g) s[0] += d / n; else B.push([d / n, g]); T += d / n } }
  for (; B.length > 1;) { let i = 0; for (let k = 1; k < B.length; k++) if (B[k][0] < B[i][0]) i = k; if (B[i][0] >= 60) break; const a = B[i - 1], c = B[i + 1]; if (a && c) B.splice(i - 1, 3, [a[0] + B[i][0] + c[0], a[1]]); else if (a) B.splice(i - 1, 2, [a[0] + B[i][0], a[1]]); else B.splice(0, 2, [c[0] + B[0][0], c[1]]) }
  return B.map(([d, g]) => [d / (T || 1), g])
}
const nut = () => { const N = NAT, d = L => { let f = 0; return Array.from(L, v => { const r = v - f; f = v; return r }) }, r = v => Math.round(v * 10); return JSON.stringify({ v: 1, x: d(N.x.map(r)), y: d(N.y.map(r)), a: N.a.map(r), b: N.b.map(r), n: N.v, f: N.f, E: d(N.E.flat()), R: [...N.R].map(([k, R]) => [k, d(R)]) }) };
function nin(t) { const N = NAT, o = JSON.parse(t), s = L => { let f = 0; return L.map(v => f += v) }; if (o.v !== 1) return; N.f = o.f; N.a = o.a.map(v => v / 10); N.b = o.b.map(v => v / 10); N.v = o.n; N.x = s(o.x).map(v => v / 10); N.y = s(o.y).map(v => v / 10); N.g = N.x.map(() => []); N.H.clear(); N.x.forEach((x, i) => { const k = ncell(x, N.y[i]), h = N.H.get(k); h ? h.push(i) : N.H.set(k, [i]) }); const E = s(o.E); N.E = []; N.K.clear(); for (let i = 0; i < E.length; i += 2) nkant(E[i], E[i + 1]); N.R = new Map(o.R.map(([k, R]) => [k, Int32Array.from(s(R))])); nlev = null }
// Varje stadsdels gator är punkter var tjugonde meter, med riktning. En punkt är sprungen när nätet går där åt samma håll.
let DELAR = null, delS = null;
function ndelar(D) {
  DELAR = D.map(d => { const f = Math.round(d.g[0][0][1] / 2) * 2, kx = nplan(f), P = []; let i = 0, x = 0, y = 0; const n = () => { let r = 0, h = 0, b; do { b = d.p.charCodeAt(i++) - 63; r |= (b & 31) << h; h += 5 } while (b >= 32); return r & 1 ? ~(r >> 1) : r >> 1 }; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let q = 0; i < d.p.length; q++) { y += n(); x += n(); const X = x / 1e5 * kx, Y = y / 1e5 * NK, v = (d.v.charCodeAt(q) - 48) / 36 * Math.PI; P.push([X, Y, Math.cos(2 * v), Math.sin(2 * v)]); x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y) } { const mx = P.reduce((a, p) => a + p[0], 0) / P.length, my = P.reduce((a, p) => a + p[1], 0) / P.length, m = P.reduce((a, p) => Math.hypot(p[0] - mx, p[1] - my) < Math.hypot(a[0] - mx, a[1] - my) ? p : a); d.c = [m[0] / kx, m[1] / NK] } return { n: d.n, s: d.s, g: d.g, c: d.c, f, kx, P, b: [x0 - 25, y0 - 25, x1 + 25, y1 + 25] } })
}
function nnoder(ids) { const N = NAT, l = new Uint8Array(N.x.length); for (const at of ids) { const R = N.R.get(at); if (R) for (const e of R) { l[N.E[e][0]] = 1; l[N.E[e][1]] = 1 } } return l }
function nandel(ids, tyst) {
  const N = NAT, l = nnoder(ids); if (!tyst) delS = l;
  const ut = []; DELAR.forEach((d, i) => { const [a, b, c, e] = d.b; let nara = false; for (let k = 0; k < l.length && !nara; k++) nara = !!l[k] && N.f[k] === d.f && N.x[k] > a && N.x[k] < c && N.y[k] > b && N.y[k] < e; let h = 0; if (nara) for (const p of d.P) if (nsprungen(p, d.f, l)) h++; ut.push({ i, n: d.n, s: d.s, c: d.c, har: h * .02 >= .2 ? h * .02 : 0, av: d.P.length * .02 }) }); return ut
}
function nsprungen(p, f, l) { const N = NAT, cx = Math.floor(p[0] / NC), cy = Math.floor(p[1] / NC); for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const m of N.H.get((cx + u) * 1e7 + cy + v) || []) { if (!l[m] || N.f[m] !== f) continue; const D = Math.hypot(N.x[m] - p[0], N.y[m] - p[1]); if (D < 8 || D < 21 && (N.a[m] * p[2] + N.b[m] * p[3]) / (Math.hypot(N.a[m], N.b[m]) || 1) > .3) return true } return false }
// Det som är kvar att springa i en stadsdel, som korta streck
function nkvar(i) { const d = DELAR[i], K = []; for (const p of d.P) if (!nsprungen(p, d.f, delS)) { const v = Math.atan2(p[3], p[2]) / 2, a = Math.cos(v) * 10.5, b = Math.sin(v) * 10.5; K.push([[(p[0] - a) / d.kx, (p[1] - b) / NK], [(p[0] + a) / d.kx, (p[1] + b) / NK]]) } return { K, g: d.g } }
// Månaden varje gata sprangs första gången, och hur stadsdelen fylldes på
function ntider(L, i) {
  const N = NAT, fm = new Int16Array(N.E.length).fill(999), nm = new Int16Array(N.x.length).fill(999); let mx = 0;
  for (const [at, m] of L) { mx = Math.max(mx, m); const R = N.R.get(at); if (R) for (const e of R) { if (m < fm[e]) fm[e] = m; for (const n of N.E[e]) if (m < nm[n]) nm[n] = m } }
  const geo = nrita(L.map(x => x[0]), fm).geo, H = new Array(mx + 1).fill(0), d = DELAR && DELAR[i];
  if (d) for (const p of d.P) { const cx = Math.floor(p[0] / NC), cy = Math.floor(p[1] / NC); let b = 999; for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const m of N.H.get((cx + u) * 1e7 + cy + v) || []) { if (nm[m] >= b || N.f[m] !== d.f) continue; const D = Math.hypot(N.x[m] - p[0], N.y[m] - p[1]); if (D < 8 || D < 21 && (N.a[m] * p[2] + N.b[m] * p[3]) / (Math.hypot(N.a[m], N.b[m]) || 1) > .3) b = nm[m] } if (b < 999) H[b]++ }
  return { geo, H, tot: d ? d.P.length : 0 }
}
// Planen för en stadsdel: rundor som tillsammans tar gatorna som är kvar. Varje runda börjar längst bort och tar sedan den närmaste gatan som är ny, så länge det finns kilometer kvar till vägen hem.
let planN = 0;
async function planen(o) {
  const nr = ++planN, d = DELAR[o.i], l = delS, alla = d.P.length, P = d.P.filter(p => !nsprungen(p, d.f, l)).map(p => [p[0] / d.kx, p[1] / NK, p[2], p[3]]), har = alla - P.length; if (!P.length) return { n: 0, R: [] };
  const bort = Math.max(...P.map(p => D2(p, [o.lon, o.lat]))); await load(o.lon, o.lat, o.km, Math.min(bort + .4, 13)); if (nr !== planN) return null; costs(o);
  const { X, Y, A, B, L, K, F, off, adj, n, m } = G, s = snapStart(o.lon * KX, o.lat * KY); if (s < 0) return null; const T = o.km * 1000;
  // Vilka punkter tar varje väg?
  const R_ = 24, H = new Map(), Q = P.map(p => [p[0] * KX, p[1] * KY, p[2], p[3]]); let x0 = 1e18, y0 = 1e18, x1 = -1e18, y1 = -1e18; Q.forEach((p, i) => { const k = Math.floor(p[0] / R_) * 1e7 + Math.floor(p[1] / R_), h = H.get(k); h ? h.push(i) : H.set(k, [i]); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]) });
  const tar = new Map(), kvar = new Uint8Array(P.length); let nas = 0;
  for (let e = 0; e < m; e++) {
    const a = A[e], b = B[e]; if (Math.max(X[a], X[b]) < x0 - 15 || Math.min(X[a], X[b]) > x1 + 15 || Math.max(Y[a], Y[b]) < y0 - 15 || Math.min(Y[a], Y[b]) > y1 + 15 || G.comp[a] !== G.comp[s] || UND[e] || !L[e]) continue;
    const u = (X[b] - X[a]) / L[e], v = (Y[b] - Y[a]) / L[e], c = u * u - v * v, q = 2 * u * v, S = new Set();
    for (let t = 0, N = Math.max(1, Math.ceil(L[e] / 12)); t <= N; t++) { const x = X[a] + (X[b] - X[a]) * t / N, y = Y[a] + (Y[b] - Y[a]) * t / N, cx = Math.floor(x / R_), cy = Math.floor(y / R_); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const p of H.get((cx + i) * 1e7 + cy + j) || []) if (Math.hypot(Q[p][0] - x, Q[p][1] - y) < 14 && Q[p][2] * c + Q[p][3] * q > .3) S.add(p) }
    if (S.size) { tar.set(e, [...S]); for (const p of S) if (!kvar[p]) { kvar[p] = 1; nas++ } }
  }
  const vinst = e => { const t = tar.get(e); let c = 0; if (t) for (const p of t) c += kvar[p]; return c }, ny = e => { const c = vinst(e); return c > 0 && c * 20 >= Math.min(L[e], 60) * .4 }, start = nas, D = new Float64Array(n), M = new Int32Array(n), klar = new Int32Array(n), Pe = new Int32Array(n); let st = 0;
  // Kortaste vägen till första noden som uppfyller villkoret
  const sok = (fran, mal, vikt) => {
    st++; const hn = [fran], hk = [0]; D[fran] = 0; M[fran] = st; Pe[fran] = -1; const push = (q, k) => { let i = hn.length; hn.push(q); hk.push(k); while (i) { const p = (i - 1) >> 1; if (hk[p] <= k) break; hn[i] = hn[p]; hk[i] = hk[p]; i = p } hn[i] = q; hk[i] = k }, pop = () => { const r = hn[0], q = hn.pop(), k = hk.pop(), z = hn.length; if (z) { let i = 0; for (; ;) { let c = 2 * i + 1; if (c >= z) break; if (c + 1 < z && hk[c + 1] < hk[c]) c++; if (hk[c] >= k) break; hn[i] = hn[c]; hk[i] = hk[c]; i = c } hn[i] = q; hk[i] = k } return r };
    while (hn.length) { const u = pop(); if (klar[u] === st) continue; klar[u] = st; if (mal(u)) { const r = []; let q = u; while (q !== fran) { const e = Pe[q]; r.push(e); q = A[e] === q ? B[e] : A[e] } return [u, r.reverse()] } for (let j = off[u]; j < off[u + 1]; j++) { const e = adj[j], v = A[e] === u ? B[e] : A[e]; if (klar[v] === st) continue; const k = D[u] + vikt(e); if (M[v] !== st || k < D[v]) { D[v] = k; M[v] = st; Pe[v] = e; push(v, k) } } } return null
  };
  const bas = new Float32Array(m); for (let e = 0; e < m; e++) bas[e] = L[e] * Math.min(2, BASE[K[e]]) * (F[e] & LOUD ? 1.25 : 1) * (UND[e] ? 9 : 1);
  sok(s, () => false, e => L[e]); const hem = D.slice(), nadd = M.slice(), st0 = st, ut = [], t0 = Date.now(), langst = Math.max(alla * .012, 3);
  while (nas > langst && ut.length < 60 && Date.now() - t0 < 6000) {
    const fore = nas, anv = new Set(), vikt = e => bas[e] * (anv.has(e) ? 2.4 : 1); let es = [], u = s, len = 0;
    const ta = r => { for (const e of r) { es.push(e); anv.add(e); len += L[e]; const t = tar.get(e); if (t) for (const p of t) if (kvar[p]) { kvar[p] = 0; nas-- } } };
    let fj = -1, fd = -1, nj = -1, nd = 1e18; for (const e of tar.keys()) if (ny(e)) { const h = nadd[A[e]] === st0 ? hem[A[e]] : 0; if (h > fd && h < T * .43) { fd = h; fj = e } if (h < nd) { nd = h; nj = e } } if (fj < 0) fj = nj; if (fj < 0) break;
    const f = sok(s, q => q === A[fj] || q === B[fj], e => bas[e] * (ny(e) ? .5 : 1)); if (!f) break; ta(f[1]); u = f[0]; let sist = -1;
    for (; ;) {
      const z = sok(u, q => { for (let j = off[q]; j < off[q + 1]; j++) if (ny(adj[j])) return true; return false }, vikt); if (!z) break;
      const [v, r] = z, fe = r.length ? r[r.length - 1] : sist, ri = fe < 0 ? null : (() => { const w = A[fe] === v ? B[fe] : A[fe]; return Math.atan2(Y[v] - Y[w], X[v] - X[w]) })(); let e = -1, bv = 9;
      for (let j = off[v]; j < off[v + 1]; j++) { const q = adj[j]; if (!ny(q)) continue; const w = A[q] === v ? B[q] : A[q]; let t = ri === null ? 0 : Math.abs(Math.atan2(Y[w] - Y[v], X[w] - X[v]) - ri); if (t > Math.PI) t = 2 * Math.PI - t; if (t < bv) { bv = t; e = q } }
      const w = A[e] === v ? B[e] : A[e]; if (es.length && len + r.reduce((a, q) => a + L[q], 0) + L[e] + hem[w] * 1.06 > T) break; ta(r); ta([e]); u = w; sist = e
    }
    const h = sok(u, q => q === s, e => bas[e] * (anv.has(e) ? 1.7 : 1)); if (!h) break; ta(h[1]); const ns = noder(s, es), k = ns.length, R = judge({ es, ns, len, off: 0, wp: [s, ns[k >> 2], ns[k >> 1], ns[(k * 3) >> 2], s] }, o); R.ger = fore - nas; if (!R.ger) break; ut.push(R);
    await new Promise(r => setTimeout(r)); if (nr !== planN) return null
  }
  if (!ut.length) return { n: 0, R: [] }; ut.sort((a, b) => b.ger - a.ger); let c = har; for (const R of ut) { c += R.ger; R.till = c / alla }
  const tagit = start - nas, rest = nas > langst ? Math.ceil((nas - langst) / (tagit / ut.length)) : 0; return { n: ut.length + rest, R: ut.slice(0, 12).map(send) }
}
async function natet(o) {
  if (o.op === 'plan') return planen(o);
  if (o.op === 'tider') return ntider(o.L, o.i);
  if (o.op === 'delar') { if (o.D) ndelar(o.D); return nandel(o.L, o.tyst) }
  if (o.op === 'kvar') return nkvar(o.i);
  if (o.op === 'in') { if (o.s) try { nin(o.s) } catch { } return [...NAT.R.keys()] }
  if (o.op === 'lagg') { const ok = []; for (const [at, S] of o.L) try { const P = await nspar(S); if (P.lat === undefined) continue; nlagg(at, P, P.lat); ok.push(at) } catch (e) { console.log('nät', '' + e) } nlev = null; return ok }
  if (o.op === 'bort') { for (const at of o.L) NAT.R.delete(at); nlev = null; return 1 }
  if (o.op === 'visa') return nrita(o.L);
  // Kilometer gata som var nya när rundan sprangs, i tur och ordning
  if (o.op === 'nya') { const N = NAT, sedd = new Uint8Array(N.E.length); return o.L.map(at => { let d = 0; for (const e of N.R.get(at) || []) if (!sedd[e]) { sedd[e] = 1; const [i, j] = N.E[e]; d += Math.hypot(N.x[i] - N.x[j], N.y[i] - N.y[j]) } return d / 1e3 }) }
  if (o.op === 'gammalt') return ngammalt(o.L, o.utom);
  if (o.op === 'ut') return nut()
}
async function stigar(T) {
  if (!index) index = new Set(await (await dfil('index.json')).json()); const ut = [], ytor = [];
  for (const S of T) {
    const Q = S.find(q => q.length), K = new Set(); ut.push(K); ytor.push([]); if (!Q) continue; const kx = 111585 * Math.cos(Q[0][1] * Math.PI / 180), ky = 111335, C = 20, H = new Map(), rutor = new Set(); let d = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    const satt = (x, y) => { const k = Math.floor(x / C) * 1e7 + Math.floor(y / C), h = H.get(k); h ? h.push(x, y, d) : H.set(k, [x, y, d]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); rutor.add(Math.floor(y / ky / .05) + '_' + Math.floor(x / kx / .1)) };
    for (const q of S) { d += 1e4; for (let i = 0; i < q.length; i++) { const x = q[i][0] * kx, y = q[i][1] * ky; if (i) { const u = q[i - 1][0] * kx, v = q[i - 1][1] * ky, L = Math.hypot(x - u, y - v), n = Math.min(200, Math.floor(L / 8)); for (let t = 1; t <= n; t++) { d += L / (n + 1); satt(u + (x - u) * t / (n + 1), v + (y - v) * t / (n + 1)) } d += L / (n + 1) } satt(x, y) } }
    const nara = (x, y) => { let b = 324, s = -1; const cx = Math.floor(x / C), cy = Math.floor(y / C); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const h = H.get((cx + i) * 1e7 + cy + j); if (h) for (let q = 0; q < h.length; q += 3) { const e = (h[q] - x) ** 2 + (h[q + 1] - y) ** 2; if (e < b) { b = e; s = h[q + 2] } } } return s };
    const f = (x, y) => Math.round(x / 10) + ',' + Math.round(y / 10);
    for (const r of rutor) if (index.has(r)) for (const w of await rut(r)) {
      let x = w[2], y = w[3], a = null; for (let i = 4; i < w.length; i += 2) {
        const u = x, v = y; x += w[i]; y += w[i + 1]; const X = x / 1e6 * kx, Y = y / 1e6 * ky; if (X < x0 - 20 || X > x1 + 20 || Y < y0 - 20 || Y > y1 + 20) { a = null; continue }
        const U = u / 1e6 * kx, Z = v / 1e6 * ky, L = Math.hypot(X - U, Y - Z); a = a === null ? nara(U, Z) : a; const b = nara(X, Y); let ok = a >= 0 && b >= 0 && L > 2 && Math.abs(a - b) > L * .5 && Math.abs(a - b) < L * 2 + 25;
        for (let t = 25; ok && t < L; t += 25) ok = nara(U + (X - U) * t / L, Z + (Y - Z) * t / L) >= 0;
        if (ok) { const p = f(u, v), q = f(x, y), k = p < q ? p + ' ' + q : q + ' ' + p; K.add(k) } a = b
      }
    }
  }
  for (let i = 0; i < T.length; i++) ytor[i] = await ytan(T[i]); return { K: ut.map(k => [...k]), Y: ytor }
}
const iomr = (x, y, g) => { let r = false; for (const q of g) for (let i = 1; i < q.length; i++) { const a = q[i - 1], b = q[i]; if ((b[1] > y) !== (a[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) r = !r } return r };
async function omrade(o, me) {
  const g = o.omr.g, V = g.flat(), max = Math.max(...V.map(p => D2(p, [o.lon, o.lat]))); await load(o.lon, o.lat, o.km, Math.min(max + .3, 14)); if (me !== job) return null; costs(o);
  const s = snapStart(o.lon * KX, o.lat * KY); if (s < 0) throw 'Hittar ingen väg här'; const { X, Y, A, B, L, K, F } = G, inne = new Uint8Array(G.m), mal = [], T = o.km * 1000, nya = o.feel === 'nya';
  for (let e = 0; e < G.m; e++) { inne[e] = iomr((X[A[e]] + X[B[e]]) / 2 / KX, (Y[A[e]] + Y[B[e]]) / 2 / KY, g) ? 1 : 0; if (!inne[e]) C[e] *= 1.7; else if (!nya || !G.old[e]) { C[e] *= .8; if (K[e] !== 8 && K[e] !== 14 && L[e] > 8 && G.comp[A[e]] === G.comp[s] && !UND[e]) mal.push(e) } }
  if (mal.length < 4) return [];
  let fro = 11; const slump = () => (fro = (fro * 16807) % 2147483647) / 2147483647, all = [], bana = Math.sqrt(mal.reduce((a, e) => a + L[e], 0) / 1000) * 260;
  for (let t = 0; t < 64; t++) {
    const c = A[mal[Math.floor(slump() * mal.length)]], n = 4 + t % 4; let r = Math.min(bana * 1.6, T / 9), bast = null;
    for (let i = 0; i < 5; i++) {
      const N = mal.filter(e => Math.hypot(X[A[e]] - X[c], Y[A[e]] - Y[c]) < r).map(e => A[e]); if (N.length < 3) { r *= 1.5; continue }
      // Hållpunkter som ligger långt från varandra, i ordning runt mitten
      const P = [N[Math.floor(slump() * N.length)]]; while (P.length < n) { let b = -1, m = 0; for (let q = 0; q < 24; q++) { const k = N[Math.floor(slump() * N.length)], d = Math.min(...P.map(p => Math.hypot(X[p] - X[k], Y[p] - Y[k]))); if (d > m) { m = d; b = k } } if (b < 0 || m < 60) break; P.push(b) }
      const mx = P.reduce((a, p) => a + X[p], 0) / P.length, my = P.reduce((a, p) => a + Y[p], 0) / P.length, v0 = Math.atan2(Y[s] - my, X[s] - mx), v = p => { let a = Math.atan2(Y[p] - my, X[p] - mx) - v0; while (a < 0) a += 2 * Math.PI; return a }; P.sort((a, b) => v(a) - v(b)); if (t % 2) P.reverse();
      const R = through([s, ...P, s]); if (!R || !R.es.length) break; R.off = Math.abs(R.len - T) / T; if (!bast || R.off < bast.off) bast = R; if (R.off < .03) break; r *= Math.min(1.6, Math.max(.55, T / R.len))
    }
    await new Promise(r => setTimeout(r)); if (me !== job) return null; if (!bast) continue; judge(bast, o); let ny = 0, dar = 0; for (const e of bast.seen) if (inne[e]) { dar += L[e]; if (!G.old[e]) ny += L[e] } bast.omr = ny / 1000; bast.score = nya ? 0 : bast.score * .8; bast.score += bast.off * 7 - (nya ? ny : dar) / T * 6 + bast.par * 1.5 + (1 - bast.quiet) * 1.5 + bast.und * 9; all.push(bast)
  }
  return all.sort((a, b) => a.score - b.score)
}
// Enkel väg hem: från platser man kan åka till, eller härifrån
async function hemat(o, me) {
  const M = o.hem.mal, T = o.km, p0 = M; let K = o.hem.har ? [['', ...o.hem.har]] : o.hem.L.map(x => [...x, D2([x[1], x[2]], p0)]).filter(x => x[4] < 14.5 && x[4] > .6);
  if (!o.hem.har) { K.sort((a, b) => Math.abs(a[4] * 1.27 - T) - Math.abs(b[4] * 1.27 - T)); const V = []; for (const x of K) if (V.length < 18 && !V.some(y => D2([x[1], x[2]], [y[1], y[2]]) < .7)) V.push(x); K = V }
  if (!K.length) throw 'Hittar ingen plats att åka till'; await load(p0[0], p0[1], 1, Math.max(...K.map(x => D2([x[1], x[2]], p0))) + .8); if (me !== job) return null; costs(o);
  const s = snapStart(p0[0] * KX, p0[1] * KY), all = []; if (s < 0) throw 'Hittar ingen väg här';
  for (const extra of o.hem.har ? [null, 'grus', 'natur'] : [null]) { costs(o, extra); for (const [n, x, y] of K) { const a = snap(x * KX, y * KY); if (a < 0 || a === s || Math.hypot(G.X[a] - x * KX, G.Y[a] - y * KY) > 350) continue; const es = path(a, s, new Set()); await new Promise(r => setTimeout(r)); if (me !== job) return null; if (!es) continue; const ns = noder(a, es), k = ns.length, len = langd(es), R = judge({ es, ns, len, off: o.hem.har ? 0 : Math.abs(len / 1000 - T) / T, wp: [a, ns[k >> 2], ns[k >> 1], ns[(k * 3) >> 2], s] }, o); R.enkel = n || 'här'; all.push(R) } }
  costs(o); if (!all.length) throw 'Hittar ingen väg hem'; const val = [], lika = (R, P) => { let c = 0; for (const e of R.seen) if (P.seen.has(e)) c += G.L[e]; return c / Math.min(R.len, P.len) }; all.sort((a, b) => a.score - b.score);
  for (const av of [.12, .22, 9]) { for (const R of av > 1 ? all.sort((a, b) => a.off - b.off) : all) if (val.length < (av > 1 ? 3 : 6) && R.off < av && !val.some(P => P === R || lika(R, P) > .72)) val.push(R); if (val.length > 2) break } return val
}
onmessage = async ({ data: o }) => {
  if (o.t === 'nat') { let r = null; try { r = await natet(o) } catch (e) { console.log('nät', '' + (e && e.stack || e)) } postMessage({ id: o.id, r }); return }
  if (o.t === 'ytor') { let Y = null; try { Y = []; for (const S of o.T) Y.push(await ytan(S)) } catch (e) { Y = null } postMessage({ t: 'ytor', Y }); return }
  if (o.t === 'stigar') { let r; try { r = await stigar(o.T) } catch (e) { r = { K: o.T.map(() => []), Y: [] } } postMessage({ t: 'stigar', ...r }); return }
  try {
    if (o.t === 'restore') {
      ++job; last = o; await load(o.lon, o.lat, o.km, o.min || 0); costs(o); snapStart(o.routes[0].line[0][0] * KX, o.routes[0].line[0][1] * KY);
      routes = o.routes.map(q => {
        const ns = q.line.map(p => G.id.get(Math.round(p[0] * 1e6) * 1e8 + Math.round(p[1] * 1e6))), wps = q.wp.map(p => snap(p[0] * KX, p[1] * KY)), es = []; let ok = ns.every(n => n !== undefined);
        for (let i = 1; ok && i < ns.length; i++) { let b = -1; for (let j = G.off[ns[i - 1]]; j < G.off[ns[i - 1] + 1]; j++) { const e = G.adj[j]; if ((G.A[e] === ns[i] || G.B[e] === ns[i]) && (b < 0 || G.L[e] < G.L[b])) b = e } if (b < 0) ok = false; else es.push(b) }
        const s = ok ? ns[0] : snap(q.line[0][0] * KX, q.line[0][1] * KY); if (!ok) return null;
        return judge({ es, ns, wp: [s, ...wps, s], len: es.reduce((a, e) => a + G.L[e], 0), off: 0 }, o);
      });
      postMessage({ t: 'restored', job: o.job, routes: routes.map(R => R && send(R)) }); return;
    }
    if (o.t === 'ordna') { routes = o.o.map(i => routes[i]); return }
    if (o.t === 'klar') { hist = []; return }
    if (o.t === 'nyort') { index = null; return }
    if (o.t === 'slingor') { slingor = o.l; return }
    // Vald slinga: dit, runt och hem från där du är
    if (o.t === 'slinga') {
      const me = ++job, l = slingor.find(x => x.i === o.i), p = [o.lon, o.lat]; if (!l) return; const d = narmast(l, p); if (d > 14) throw 'Slingan ligger för långt bort'; last = o;
      await load(o.lon, o.lat, o.km, d + l.km / 2.5 + .6); if (me !== job) return; costs(o); rakt(); const R = viaSlinga(snapStart(o.lon * KX, o.lat * KY), l, 0, o); costs(o); if (!R) throw 'Slingan går inte att följa';
      routes = [R]; hist = []; postMessage({ t: 'routes', job: o.job, routes: routes.map(send) }); return;
    }
    // En runda du sprungit förr. Spåret följs på kartans gator, även fram och tillbaka på samma väg.
    if (o.t === 'folj') {
      const me = ++job; last = o; await load(o.lon, o.lat, o.km); if (me !== job) return; const K = new Set((await stigar([[o.S]])).K[0]); if (me !== job) return; costs(o);
      const spara = C.slice(); for (let e = 0; e < G.m; e++) C[e] = G.L[e] * (K.has(ekey(e)) ? 1 : 6);
      const P = o.S.map(p => [p[0] * KX, p[1] * KY]), wp = [snapStart(P[0][0], P[0][1])]; let d = 0; for (let i = 1; i < P.length; i++) { const L = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]), n = Math.max(1, Math.ceil(L / 40)); for (let t = 1; t <= n; t++) { d += L / n; if (d >= 200) { d = 0; const u = snap(P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t / n, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t / n); if (u >= 0 && u !== wp[wp.length - 1]) wp.push(u) } } } wp.push(wp[0]);
      const tom = new Set(); let es = []; for (let i = 1; i < wp.length; i++) { const p = path(wp[i - 1], wp[i], tom); if (p) for (const e of p) { if (es.length && es[es.length - 1] === e && G.L[e] < 90) es.pop(); else es.push(e) } else throw 'Rundan går inte att följa här' }
      C = spara; const ns = [wp[0]]; let len = 0; for (const e of es) { const u = ns[ns.length - 1]; if (G.A[e] !== u && G.B[e] !== u) throw 'Rundan går inte att följa här'; ns.push(G.A[e] === u ? G.B[e] : G.A[e]); len += G.L[e] } if (es.length < 4) throw 'Rundan går inte att följa här';
      const m = wp.length, R = judge({ es, ns, len, off: 0, wp: [wp[0], wp[m >> 2], wp[m >> 1], wp[(m * 3) >> 2], wp[0]] }, o); routes = [R]; hist = []; postMessage({ t: 'routes', job: o.job, routes: [send(R)] }); return
    }
    // Omvägen: gator intill rundan som du aldrig sprungit. Svaret är några förslag, det bästa först.
    if (o.t === 'omvag') { const R = routes[o.r]; if (!R || !G) return; const F = omvagar(R); R.omv = F; postMessage({ t: 'omvag', job: o.job, r: o.r, F: F.map(f => ({ line: f.ns.map(ll), bort: R.ns.slice(f.i, f.j + 1).map(ll), extra: f.extra / 1000 })) }); return }
    if (o.t === 'omta') {
      const R = routes[o.r], f = R && R.omv && R.omv[o.i]; if (!f) { postMessage({ t: 'nej', job: o.job }); return }
      const N = f.N, m = N.ns.length; N.off = 0; N.wp = [N.ns[0], N.ns[m >> 2], N.ns[m >> 1], N.ns[(m * 3) >> 2], N.ns[0]]; N.enkel = R.enkel; hist.push({ r: o.r, R }); routes[o.r] = judge(N, last); postMessage({ t: 'edit', job: o.job, r: o.r, route: send(routes[o.r]), left: hist.length }); return;
    }
    if (o.t === 'gata') { const g = G && gata(o.lon * KX, o.lat * KY, o.r || 45); postMessage({ t: 'gata', id: o.id, g }); return }
    if (o.t === 'flip') { const R = routes[o.r]; if (R) { R.es.reverse(); R.ns.reverse(); R.wp.reverse(); if (R.delar) R.delar.reverse() } return }
    if (o.t === 'angra') { const h = hist.pop(); if (h) { routes[h.r] = h.R; postMessage({ t: 'edit', job: o.job, r: h.r, route: send(h.R), left: hist.length }) } return }
    // Rundan dragen med fingret: bara biten runt punkten räknas om, resten ligger kvar
    if (o.t === 'dra') {
      const R = routes[o.r]; if (!R) return; const c = [0]; for (const e of R.es) c.push(c[c.length - 1] + G.L[e] / 1000);
      let i = c.findIndex(x => x >= o.k - o.w), j = c.findIndex(x => x >= o.k + o.w); if (i < 0) i = 0; if (j < 0) j = R.es.length; const n = snap(o.lon * KX, o.lat * KY);
      const ute = R.es.slice(0, i).concat(R.es.slice(j)), used = new Set(ute), a = n < 0 ? null : path(R.ns[i], n, used); if (a) for (const e of a) used.add(e); const b = a && path(n, R.ns[j], used);
      const N = b && clean(R.es.slice(0, i).concat(a, b, R.es.slice(j)), R.ns[0], 180); if (!N || !N.es.length) { postMessage({ t: 'nej', job: o.job }); return }
      N.off = 0; const m = N.ns.length; N.wp = [N.ns[0], N.ns[m >> 2], N.ns[m >> 1], N.ns[(m * 3) >> 2], N.ns[0]]; N.enkel = R.enkel; hist.push({ r: o.r, R }); routes[o.r] = judge(N, last); postMessage({ t: 'edit', job: o.job, r: o.r, route: send(routes[o.r]), left: hist.length }); return;
    }
    const me = ++job; last = o; const p0 = [o.lon, o.lat];
    if (o.hem) { const val = await hemat(o, me); if (!val) return; routes = val; hist = []; postMessage({ t: 'routes', job: o.job, routes: val.map(send) }); return }
    if (o.omr) {
      const all = await omrade(o, me); if (!all) return; const val = [], lika = (R, P) => { let c = 0; for (const e of R.seen) if (P.seen.has(e)) c += G.L[e]; return c / Math.min(R.len, P.len) };
      for (const [av, lim] of [[.08, .6], [.15, .75], [.4, .85]]) { for (const R of all) if (val.length < 5 && R.off < av && !val.some(P => P === R || lika(R, P) > lim)) val.push(R); if (val.length > 2) break }
      if (!val.length) throw 'Hittar ingen ny runda där'; costs(o); routes = val; hist = []; postMessage({ t: 'routes', job: o.job, routes: val.map(send) }); return
    }
    // slingor som ger ungefär rätt längd när man räknar vägen dit och hem
    const nara = slingor.map(l => ({ l, d: narmast(l, p0) })).filter(x => x.l.km >= .9 && x.d * 2.4 + x.l.km < o.km * 1.35 && x.d * 2.4 + 3 * x.l.km > o.km * .6).map(x => { const h = x.d * 2.5; let b = 9; for (let k = 1; k <= 3; k++) b = Math.min(b, Math.abs(h + k * x.l.km - o.km) / o.km + .3 * (k - 1)); return { ...x, b } }).sort((a, b) => a.b - b.b).slice(0, 7);
    await load(o.lon, o.lat, o.km, nara.length ? Math.max(...nara.map(x => x.d + Math.min(3, x.l.km / 2.5) + .4)) : 0); if (me !== job) return; costs(o);
    const s = snapStart(o.lon * KX, o.lat * KY), all = []; if (s < 0) throw 'Hittar ingen väg här';
    // Olika sorters rundor: runda, utdragna, extra grus och extra natur
    const plan = []; for (let i = 0; i < 14; i++) plan.push([null, i / 14, (i % 2) * .05, 1]); for (let i = 0; i < 9; i++) plan.push([null, (i + .3) / 9, 0, 1.4]);
    if (!hart(o)) { for (let i = 0; i < 9; i++) plan.push(['grus', (i + .5) / 9, .02, i % 2 ? 1.35 : 1]); for (let i = 0; i < 9; i++) plan.push(['natur', (i + .7) / 9, .02, i % 2 ? 1 : 1.35]) }
    if (o.km > 24) { const h = plan.filter((_, i) => i % 2 === 0); plan.length = 0; plan.push(...h) }
    const run = async list => { let now; for (const [x, a, ph, lang] of list) { if (x !== now) { costs(o, x); now = x } const R = loop(s, o.km, a * 2 * Math.PI, ph, lang); if (R && R.off < .6) all.push(judge(R, o)); await new Promise(r => setTimeout(r)); if (me !== job) return false } return true };
    costs(o); if (!await run(plan)) return;
    if (!all.some(R => R.off < .1) && !await run(Array.from({ length: 28 }, (_, i) => [null, (i + .5) / 14, i < 14 ? .12 : -.1, 1]))) return;
    costs(o);
    let good = all.filter(R => R.off < .04); if (good.length < 8) good = all.filter(R => R.off < .1); if (!good.length) { good = all.sort((a, b) => a.off - b.off).slice(0, 4); good.forEach(R => R.score = R.off) }
    const pick = [], same = (R, P) => { let c = 0; for (const e of R.seen) if (P.seen.has(e)) c += G.L[e]; return c / Math.min(R.len, P.len) };
    const antal = o.feel === 'backigt' ? 14 : 6; for (const lim of antal > 6 ? [.45, .65, .8] : [.45, .65]) while (pick.length < antal) { let b = null, bv = 1e9; for (const R of good) { if (pick.includes(R)) continue; const ov = pick.length ? Math.max(...pick.map(P => same(R, P))) : 0; if (ov >= lim) continue; const v = R.score + ov * 1.5; if (v < bv) { bv = v; b = R } } if (!b) break; pick.push(b) }
    if (!pick.length) throw 'Hittar ingen runda härifrån'; rakt(); const via = [], prova = async (flera, max) => { for (const x of nara) { if (s < 0 || via.length >= max) break; const R = viaSlinga(s, x.l, o.km, o, flera); await new Promise(r => setTimeout(r)); if (me !== job) return false; if (R && (!flera || R.varv > 1)) { const del = (R.delar[0] + R.delar[2]) / (R.len / 1000), av = Math.abs(R.len / 1000 - o.km) / o.km; R.b = av + .3 * (R.varv - 1) + Math.max(0, del - .45); if (av < (R.len / 1000 < o.km ? .2 : .3) && del < .62) via.push(R) } } return true };
    // Ett varv går först. Flera varv är reserv, bara när ingen slinga passar på ett.
    if (!await prova(false, 9)) return; if (!via.length && !await prova(true, 1)) return; costs(o);
    if (o.feel === 'nya') { const m = pick.reduce((a, R) => a + R.nytt, 0) / pick.length; for (let i = via.length; i--;) if (via[i].nytt < m) via.splice(i, 1) } via.sort((a, b) => a.b - b.b); const olika = []; for (const R of via) if (olika.length < 3 && !olika.some(Q => Q.slinga === R.slinga || same(R, Q) > .75)) olika.push(R);
    pick.splice(1, 0, ...olika); routes = pick; hist = []; postMessage({ t: 'routes', job: o.job, routes: pick.map(send) });
  } catch (e) { postMessage({ t: 'fel', job: o.job, text: typeof e === 'string' ? e : 'Något gick fel, försök igen', detail: '' + (e && e.stack || e) }) }
};
