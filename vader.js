// Läser SMHI:s prognosfält utanför huvudtråden: regnet i hela Norden för en timme, en punkt var 2,5 km.
const PAR = 'precipitation_amount_mean', NX = 949, NY = 1069;
const URL_ = 'https://opendata-download-metfcst.smhi.se/api/category/snow1g/version/1/geotype/multipoint/time/';
const falt = new Map();
function slata(f, w, h) {
  let a = Float32Array.from(f), b = new Float32Array(a);
  for (let n = 0; n < 10; n++) {
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x, m = (a[i - 1] + a[i + 1] + a[i - w] + a[i + w]) / 4, l = f[i];
      b[i] = m < l - .049 ? Math.max(0, l - .049) : m > l + .049 ? l + .049 : m
    }
    [a, b] = [b, a]
  }
  return a
}
async function hamta(tid, x0, y0, w, h) {
  const c = new AbortController(), k = setTimeout(() => c.abort(), 2e4);
  let s; try { const r = await fetch(`${URL_}${tid}/parameter/${PAR}/data.json?with-geo=false`, { signal: c.signal }); if (!r.ok) throw r.status; s = await r.text() } finally { clearTimeout(k) }
  const nyckel = `"${PAR}":[`; let p = s.indexOf(nyckel); if (p < 0) throw 'format'; p += nyckel.length;
  const f = new Float32Array(w * h); let i = 0;
  while (i < NX * NY) {
    // Nästan allt är "0.0," och kan hoppas över direkt
    if (s.charCodeAt(p) === 48 && s.charCodeAt(p + 1) === 46 && s.charCodeAt(p + 2) === 48 && (s.charCodeAt(p + 3) === 44 || s.charCodeAt(p + 3) === 93)) { p += 4; i++; continue }
    let e = p; while (e < s.length && s.charCodeAt(e) !== 44 && s.charCodeAt(e) !== 93) e++;
    const v = +s.slice(p, e), x = i % NX - x0, y = (i / NX | 0) - y0;
    if (v >= .05 && v < 900 && x >= 0 && y >= 0 && x < w && y < h) f[y * w + x] = v;
    if (e >= s.length || s.charCodeAt(e) === 93) { i++; break } p = e + 1; i++
  }
  if (i !== NX * NY) throw 'längd ' + i;
  return slata(f, w, h)
}
// Hur långt molnen flyttar sig på en timme: den förskjutning som får två timmar att likna varandra bäst
function rorelse(a, b, w, h) {
  const S = 4, W = w / S | 0, H = h / S | 0, ned = f => { const o = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) s += f[(y * S + v) * w + x * S + u]; o[y * W + x] = s } return o };
  const A = ned(a), B = ned(b), R = 11, m = 45, x0 = Math.max(R, (W >> 1) - m), x1 = Math.min(W - R, (W >> 1) + m), y0 = Math.max(R, (H >> 1) - m), y1 = Math.min(H - R, (H >> 1) + m);
  const P = (dx, dy) => { let s = 0, q = 0, r = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const u = A[(y - dy) * W + x - dx], v = B[y * W + x]; s += u * v; q += u * u; r += v * v } return q && r ? s / Math.sqrt(q * r) : 0 };
  let b_ = [-1, 0, 0]; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const p = P(x, y) - .004 * Math.hypot(x, y); if (p > b_[0]) b_ = [p, x, y] }
  const [, x, y] = b_, c = P(x, y); if (c < .35 || Math.abs(x) === R || Math.abs(y) === R) return [0, 0];
  const fin = (l, r) => { const d = l - 2 * c + r; return d < 0 ? Math.max(-.5, Math.min(.5, (l - r) / (2 * d))) : 0 };
  return [(x + fin(P(x - 1, y), P(x + 1, y))) * S, (y + fin(P(x, y - 1), P(x, y + 1))) * S]
}
// Råprognosen anger regnet sedan start. En timmes regn är skillnaden mellan två klockslag.
const summa = new Map();
function hamtaSumma(namn, i, x0, y0, w, h) {
  const k = [namn, i, x0, y0].join(); if (summa.has(k)) return summa.get(k);
  const p = (async () => {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 2e4);
    try {
      const u = `https://thredds.met.no/thredds/dodsC/mepslatest/${namn}.dods?precipitation_amount_acc.precipitation_amount_acc[${i}:1:${i}][0:1:0][${y0}:1:${y0 + h - 1}][${x0}:1:${x0 + w - 1}]`;
      const r = await fetch(u.replace(/\[/g, '%5B').replace(/\]/g, '%5D'), { signal: c.signal }); if (!r.ok) throw r.status;
      const b = await r.arrayBuffer(), q = new TextDecoder('latin1').decode(b.slice(0, 4e3)).indexOf('\nData:\n'); if (q < 0 || b.byteLength < q + 15 + w * h * 4) throw 'format';
      const D = new DataView(b, q + 15), o = new Float32Array(w * h); for (let n = 0; n < o.length; n++) o[n] = D.getFloat32(n * 4); return o
    } finally { clearTimeout(t) }
  })();
  summa.set(k, p); p.catch(() => summa.delete(k)); if (summa.size > 60) summa.delete(summa.keys().next().value); return p
}
async function ra(m) {
  const i = m.h_ - m.K.h; if (i < 1 || i > 60) throw 'utanför';
  const [a, b] = await Promise.all([hamtaSumma(m.K.namn, i - 1, m.x0, m.y0, m.w, m.h), hamtaSumma(m.K.namn, i, m.x0, m.y0, m.w, m.h)]), o = new Float32Array(a.length);
  for (let n = 0; n < o.length; n++) { const v = b[n] - a[n]; if (v > .02 && v < 300) o[n] = v }
  return o
}
// Två prognoser vägs ihop: norska råprognosen ger formen, SMHI:s sammanvägning av många körningar ger hur troligt det är
const vag = (a, b) => {
  const q = a && b ? .5 : 1, o = new Uint8Array((a || b).length);
  for (let i = 0; i < o.length; i++) { const v = ((a ? a[i] : 0) + (b ? b[i] : 0)) * q; if (v > .012) o[i] = Math.max(0, Math.min(255, Math.round((10 * Math.log10(200 * v ** 1.6) + 10) * 4))) }
  return o
};
onmessage = async ({ data: m }) => {
  if (m.t === 'glom') { falt.clear(); summa.clear(); return }
  try {
    const [A, B] = await Promise.all([m.K ? ra(m).catch(() => null) : null, hamta(m.tid, m.x0, m.y0, m.w, m.h).catch(() => null)]); if (!A && !B) throw 'inget';
    const d = vag(A, B), H = 36e5, V = [];
    falt.set(m.h_, d); for (const k of [m.h_ - 1, m.h_]) { const a = falt.get(k), b = falt.get(k + 1); if (a && b && a.length === b.length) V.push([k, rorelse(a, b, m.w, m.h)]) }
    postMessage({ n: m.n, h_: m.h_, d, V })
  } catch (e) { postMessage({ n: m.n, h_: m.h_, fel: '' + e }) }
};
