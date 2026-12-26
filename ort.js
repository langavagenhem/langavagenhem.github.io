// Hämtar vägarna på en ny ort och gör om dem till samma rutor som build.py gör för Kalmar och Stockholm.
// Allt räknas på telefonen. Karttjänsten får bara veta vilken trakt det gäller, avrundat till hela rutor.
const TJANSTER = ['https://overpass.private.coffee/api/interpreter', 'https://ovp.dresel.systems/api/interpreter'];
const CLS = new Map('footway path cycleway pedestrian track bridleway living_street residential service unclassified road tertiary secondary primary steps'.split(' ').map((k, i) => [k, i]));
const GRUS = /gravel|ground|dirt|unpaved|compacted|earth|grass|sand|woodchips/, STOR = new Set(['motorway', 'trunk', 'primary', 'secondary']);
const NAT = 'forest|wood|farmland|meadow|grassland|heath|scrub|wetland|orchard|nature_reserve|beach|bare_rock', STADB = 'residential|commercial|retail|industrial|railway|construction|school|university|hospital';
const NATr = new Set(NAT.split('|')), SKOGr = new Set(['forest', 'wood']), STADr = new Set(STADB.split('|'));
const NAMN = /elljus|eljus|motionssp|motionssling|vandringsled|naturstig|kulturstig|slingan(?![\wåäö])|leden(?![\wåäö])|joggings|löpars|strövst/i, GEN = /^(kommunalt )?(elljus|eljus|motions)(spår|slinga|slingan|spåret)$/i;
const LED = { hiking: 'vandring', foot: 'vandring', walking: 'vandring', running: 'motion', fitness_trail: 'motion', mtb: 'mtb' };
const GATNAMN = /vägskäl|(?<![\wåäö])E\d+|väg \d|skoltrafik|hållbar|högstadi|skola$|kyrka$|,|\/|färjan$| (norra|södra|östra|västra)$|(vägen|gatan|gränd|stigen|allén|backen|plan|torget|skolan|väg|gata|korset|avfarten|infarten|sjukhus|kyrkogård)$/i;
const KY = 111.335, km = p => { let s = 0; for (let i = 1; i < p.length; i++) s += avs(p[i - 1], p[i]); return s }, avs = (a, b) => Math.hypot((a[0] - b[0]) * 111.585 * Math.cos(a[1] * Math.PI / 180), (a[1] - b[1]) * KY);
const r5 = v => Math.round(v * 1e5) / 1e5, ruta = p => Math.floor(Math.round(p[1] * 1e6) / 50000) + '_' + Math.floor(Math.round(p[0] * 1e6) / 100000);
const nyc = p => Math.round(p[0] * 1e7) * 4e9 + Math.round(p[1] * 1e7);

function fragor([v, s, o, n]) {
  const b = [s, v, n, o].map(x => +x.toFixed(4)).join();
  return [`[out:json][timeout:90][bbox:${b}];rel[type=route][route~"(^|;)(hiking|foot|walking|running|fitness_trail|mtb)($|;)"]->.r;(way[highway~"^(${[...CLS.keys()].join('|')}|motorway|trunk|(motorway|trunk|primary|secondary|tertiary)_link)$"];way(r.r)(${b}););out body qt;>;out skel qt;.r out body qt;nwr[~"^(amenity|man_made)$"~"^(drinking_water|toilets|water_tap|water_well)$"];out center qt;node[place~"^(city|town|village|suburb|hamlet|quarter|neighbourhood|island)$"];out center qt;node[railway~"^(station|halt|tram_stop)$"][name];out center qt;node[highway=bus_stop][name];out center qt;`,
    `[out:json][timeout:90][bbox:${b}];rel[natural=water]->.w;(way[natural~"^(coastline|water)$"];way[waterway=river];way(r.w)(${b}););out geom(${b}) qt;(way[landuse~"^(${NAT}|${STADB})$"];way[natural~"^(${NAT})$"];way[leisure=nature_reserve];way[amenity~"^(school|university|hospital)$"];rel[type=multipolygon][landuse~"^(${NAT}|${STADB})$"];rel[type=multipolygon][natural~"^(${NAT})$"];rel[type=multipolygon][leisure=nature_reserve];rel[type=multipolygon][amenity~"^(school|university|hospital)$"];);out geom qt;`]
}
// Rutnät på ungefär 25 meter med vilken miljö det är. Ytor fylls rad för rad, hål faller ut av sig själva.
const SX = .0004, SY = .00022;
class Natet {
  constructor(v, s, o, n) { this.x = v; this.y = s; this.w = Math.ceil((o - v) / SX) + 2; this.h = Math.ceil((n - s) / SY) + 2; this.a = new Uint8Array(this.w * this.h) }
  fyll(R, bit) {
    const K = []; let y0 = 1e9, y1 = -1e9;
    for (const r of R) for (let i = 1; i < r.length; i++) { let ax = (r[i - 1][0] - this.x) / SX, ay = (r[i - 1][1] - this.y) / SY, bx = (r[i][0] - this.x) / SX, by = (r[i][1] - this.y) / SY; if (ay === by) continue; if (ay > by) [ax, ay, bx, by] = [bx, by, ax, ay]; K.push([ay, by, ax, (bx - ax) / (by - ay)]); if (ay < y0) y0 = ay; if (by > y1) y1 = by }
    if (!K.length) return; K.sort((a, b) => a[0] - b[0]); let AK = [], k = 0;
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(this.h, Math.ceil(y1)); y++) {
      const m = y + .5; while (k < K.length && K[k][0] <= m) AK.push(K[k++]); AK = AK.filter(e => e[1] > m); const X = AK.map(e => e[2] + (m - e[0]) * e[3]).sort((a, b) => a - b);
      for (let i = 0; i + 1 < X.length; i += 2) { const a = Math.max(0, Math.round(X[i])), b = Math.min(this.w, Math.max(Math.round(X[i + 1]), Math.round(X[i]) + 1)); for (let x = a; x < b; x++) this.a[y * this.w + x] |= bit }
    }
  }
  vid(x, y) { const i = Math.trunc((x - this.x) / SX), j = Math.trunc((y - this.y) / SY); return i >= 0 && j >= 0 && i < this.w && j < this.h ? this.a[j * this.w + i] : 0 }
}
const cell = (x, y) => Math.round(y / .0005) * 1e6 + Math.round(x / .001);
const linje = (S, p) => { for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, d] = p[i], n = Math.max(1, Math.ceil(Math.max(Math.abs(a - c) / .0006, Math.abs(b - d) / .0003))); for (let j = 0; j <= n; j++) S.add(cell(a + (c - a) * j / n, b + (d - b) * j / n)) } };
const intill = (S, x, y) => { const c = cell(x, y); for (const i of [-1e6, 0, 1e6]) for (const j of [-1, 0, 1]) if (S.has(c + i + j)) return true; return false };
function enkla(p, tol = .00004) {
  if (p.length < 3) return p; const K = new Uint8Array(p.length), st = [[0, p.length - 1]]; K[0] = K[p.length - 1] = 1;
  while (st.length) { const [a, b] = st.pop(), [x0, y0] = p[a], dx = (p[b][0] - x0) * .55, dy = p[b][1] - y0, L = Math.hypot(dx, dy); let m = 0, k = 0; for (let i = a + 1; i < b; i++) { const ex = (p[i][0] - x0) * .55, ey = p[i][1] - y0, d = L > 1e-9 ? Math.abs(dy * ex - dx * ey) / L : Math.hypot(ex, ey); if (d > m) { m = d; k = i } } if (m > tol) { K[k] = 1; st.push([a, k], [k, b]) } }
  return p.filter((_, i) => K[i])
}
const former = P => P.map(p => enkla(p).map(q => [r5(q[0]), r5(q[1])]));
const andar = P => { const M = new Map(); for (const p of P) for (const q of [p[0], p[p.length - 1]]) M.set(nyc(q), (M.get(nyc(q)) || 0) + 1); return [...M.values()].filter(v => v % 2).length };
// Delar upp i sammanhängande nät och skalar bort återvändsstumpar, så att bara slingor blir kvar
function slingor(W) {
  const adj = new Map(), src = new Map(), pt = new Map(), till = (a, b) => { let s = adj.get(a); if (!s) adj.set(a, s = new Set()); s.add(b) }, sk = (a, b) => a + '|' + b;
  for (const [i, p] of W) for (let j = 1; j < p.length; j++) { const a = nyc(p[j - 1]), b = nyc(p[j]); if (a === b) continue; pt.set(a, p[j - 1]); pt.set(b, p[j]); till(a, b); till(b, a); src.set(sk(a, b), i); src.set(sk(b, a), i) }
  const q = [...adj.keys()].filter(n => adj.get(n).size === 1);
  while (q.length) { const n = q.pop(), A = adj.get(n); if (A.size !== 1) continue; const m = [...A][0]; A.clear(); adj.get(m).delete(n); if (adj.get(m).size === 1) q.push(m) }
  const sett = new Set(), ut = [];
  for (const n of adj.keys()) {
    if (sett.has(n) || !adj.get(n).size) continue; const st = [n], C = []; sett.add(n); while (st.length) { const a = st.pop(); C.push(a); for (const b of adj.get(a)) if (!sett.has(b)) { sett.add(b); st.push(b) } }
    let kn = C.filter(c => adj.get(c).size !== 2); if (!kn.length) kn = [C[0]]; const KN = new Set(kn), g = [], ids = new Set(), klar = new Set();
    for (const k of kn) for (const b of adj.get(k)) { if (klar.has(sk(k, b))) continue; const p = [k, b]; klar.add(sk(k, b)); klar.add(sk(b, k)); ids.add(src.get(sk(k, b))); while (!KN.has(p[p.length - 1]) && adj.get(p[p.length - 1]).size === 2) { const e = p[p.length - 1], c = [...adj.get(e)].find(x => x !== p[p.length - 2]); klar.add(sk(e, c)); klar.add(sk(c, e)); ids.add(src.get(sk(e, c))); p.push(c) } g.push(p.map(x => pt.get(x))) }
    ut.push([g, ids])
  }
  return ut
}
const mjuk = (t, h) => t.surface ? GRUS.test(t.surface) : h === 'track' ? t.tracktype !== 'grade1' : h === 'path' && !(t.bicycle === 'designated' || t.segregated || /^(excellent|good)$/.test(t.smoothness));
// Underlag som saknas: först det vägen hänger ihop med, sedan vad som är vanligast på likadana vägar i trakten
function underlag(W, N) {
  const n = W.length, svar = W.map(w => w.sf ? GRUS.test(w.sf) : null), ny = W.map(w => { const m = w.p[w.p.length >> 1], v = N.vid(m[0], m[1]), e = v & 4 ? 's' : v & 2 ? 'k' : v & 1 ? 'n' : 'a', { h, gc, lit, fw } = w; return [[h, e, gc, lit, fw, w.namn], [h, e, gc, fw, w.namn], [h, e, gc, fw], [h, e, gc], [h, gc], [h]].map((k, i) => i + k.join('|')) }), T = new Map();
  for (let i = 0; i < n; i++) if (svar[i] !== null) for (const k of ny[i]) { let t = T.get(k); if (!t) T.set(k, t = [0, 0]); t[+svar[i]] += W[i].L }
  const nod = new Map(), A = w => [nyc(w.p[0]), nyc(w.p[w.p.length - 1])], slakt = w => w.h + '|' + w.gc + '|' + (w.fw === 'sidewalk' || w.fw === 'crossing');
  W.forEach((w, i) => { for (const q of A(w)) { const l = nod.get(q); l ? l.push(i) : nod.set(q, [i]) } });
  for (let varv = 0; varv < 6; varv++) { const nya = []; for (let i = 0; i < n; i++) { if (svar[i] !== null || W[i].jamn) continue; const r = new Set(), s = slakt(W[i]); for (const q of A(W[i])) for (const j of nod.get(q)) if (j !== i && svar[j] !== null && slakt(W[j]) === s) r.add(svar[j]); if (r.size === 1) nya.push([i, [...r][0]]) } if (!nya.length) break; for (const [i, v] of nya) svar[i] = v }
  return svar.map((v, i) => { if (v !== null) return v; if (W[i].jamn) return false; for (const k of ny[i]) { const t = T.get(k); if (t && t[0] + t[1] >= 3) return t[1] > t[0] } return /^(path|track|bridleway)$/.test(W[i].h) })
}
function bygg(A, M, [v, s, o, n], vill) {
  const nod = new Map(), vag = [], rel = [], plats = [], ort = [], stn = new Map(), buss = new Map();
  for (const e of A.elements) {
    const t = e.tags;
    if (e.type === 'node' && !t) { nod.set(e.id, [e.lon, e.lat]); continue }
    if (e.type === 'way' && e.nodes && !e.center) { vag.push(e); continue } if (e.type === 'relation' && e.members && !e.center) { rel.push(e); continue } if (!t) continue;
    const x = e.lon === undefined ? e.center && e.center.lon : e.lon, y = e.lat === undefined ? e.center && e.center.lat : e.lat; if (x === undefined) continue; const privat = /^(private|no)$/.test(t.access);
    if (/^(drinking_water|toilets)$/.test(t.amenity) || /^water_(tap|well)$/.test(t.man_made)) { if (privat || t.access === 'customers' || t.disused === 'yes') continue; const vat = t.drinking_water !== 'no' && (t.amenity === 'drinking_water' || t.drinking_water === 'yes' && !!t.man_made); if (vat || t.amenity === 'toilets') plats.push([r5(x), r5(y), vat ? 'v' : 't']) }
    else if (t.place && t.name) ort.push([x, y, t['name:sv'] || t.name, t.place]);
    else if (t.name) {
      const m = t.name.replace(/\s*(T-bana|tunnelbanestation|station|stn)$/i, '').trim(); if (m.length < 3 || m.length > 22 || t.usage === 'tourism' || privat || t.disused || t.abandoned || t.historic) continue; const p = [r5(x), r5(y)];
      if (t.railway) { if (/^(miniature|funicular)$/.test(t.station)) continue; const k = t.station === 'subway' || t.subway === 'yes' ? 'u' : t.railway === 'tram_stop' || t.station === 'light_rail' ? 's' : 't'; if (!stn.has(m) || k === 't') stn.set(m, [p, k]) } else if (!GATNAMN.test(m)) { const l = buss.get(m); l ? l.push(p) : buss.set(m, [p]) }
    }
  }
  const pts = e => e.nodes.map(i => nod.get(i)).filter(Boolean);
  // Leder
  const RL = new Map(), av = new Map(), del = new Map();
  for (const r of rel) { const t = r.tags || {}, x = (t.route || '').split(';').map(a => a.trim()).find(a => LED[a]); if (!x || t.state === 'proposed') continue; const namn = t.name || t.ref || ''; let k = LED[x]; if (k === 'vandring' && (/motionss|elljus|\d\s?km(?!\w)|slinga|spår/i.test(namn) || t.lit === 'yes') && (!t.network || t.network === 'lwn')) k = 'motion'; RL.set(r.id, [namn, k, /^(rwn|nwn|iwn)$/.test(t.network)]); for (const m of r.members) if (m.type === 'way' && m.role !== 'approach' && m.role !== 'connection') { const l = av.get(m.ref); l ? l.push(r.id) : av.set(m.ref, [r.id]) } }
  // Miljö och vatten
  const N = new Natet(v, s, o, n), vatten = new Set(), buller = new Set();
  const styck = g => { const R = []; let c = []; for (const q of g || []) if (q) c.push([q.lon, q.lat]); else { if (c.length > 1) R.push(c); c = [] } if (c.length > 1) R.push(c); return R };
  for (const e of M.elements) {
    const t = e.tags || {}, k = [t.landuse, t.natural, t.leisure, t.amenity], bit = (k.some(a => NATr.has(a)) ? 1 : 0) | (k.some(a => SKOGr.has(a)) ? 2 : 0) | (k.some(a => STADr.has(a)) ? 4 : 0);
    if (e.type === 'way') { const G = styck(e.geometry); if (bit) { const g = G[0]; if (g && g.length > 3 && nyc(g[0]) === nyc(g[g.length - 1])) N.fyll([g], bit) } else for (const g of G) linje(vatten, g) }
    else if (e.members && bit) N.fyll(e.members.filter(m => m.type === 'way').flatMap(m => styck(m.geometry)), bit)
  }
  // Vägarna
  const W = [], lys = [], gen = new Set(), namngiv = new Map();
  for (const e of vag) {
    const t = e.tags || {}, h = (t.highway || '').replace('_link', ''), p = pts(e); if (p.length < 2) continue;
    for (const i of av.get(e.id) || []) if (RL.has(i)) { const l = del.get(i); l ? l.push(p) : del.set(i, [p]) }
    if (!h) continue; if (STOR.has(h)) linje(buller, p); if (!CLS.has(h) || t.area === 'yes') continue;
    if (/^(private|no)$/.test(t.access) && !/^(yes|designated|permissive)$/.test(t.foot) || /^(no|private|use_sidepath)$/.test(t.foot) || t.footway === 'sidewalk' && t.access === 'private') continue;
    const gar = ['sidewalk', 'sidewalk:both', 'sidewalk:left', 'sidewalk:right'].some(k => /^(both|left|right|yes)$/.test(t[k])), m = mjuk(t, h), c = CLS.get(h), namn = t.name || '', i = W.length, L_ = (av.get(e.id) || []).filter(r => RL.has(r));
    W.push({ c, f: (t.lit === 'yes' ? 2 : 0) | (gar ? 4 : 0) | (t.footway === 'crossing' || t.cycleway === 'crossing' ? 8 : 0) | (L_.some(r => RL.get(r)[1] !== 'mtb') ? 512 : 0), p, h, sf: t.surface || '', L: km(p), gc: t.bicycle === 'designated' || !!t.segregated, lit: t.lit || '?', fw: t.footway || t.service || '', jamn: t.tracktype === 'grade1' || /^(excellent|good)$/.test(t.smoothness), namn: !!namn });
    if (!L_.length && [0, 1, 2, 4, 5].includes(c)) { if (GEN.test(namn.trim())) { lys.push(i); gen.add(i) } else if (namn && NAMN.test(namn)) { const l = namngiv.get(namn); l ? l.push(i) : namngiv.set(namn, [i]) } else if (t.lit === 'yes' && (m || h === 'path' || h === 'track')) lys.push(i) }
  }
  if (!W.length) throw 'inga vägar';
  const led = [], extra = new Set(), stort = n => n && n[0].toUpperCase() + n.slice(1), summa = P => P.reduce((a, p) => a + km(p), 0), d1 = v => Math.round(v * 10) / 10;
  for (const [i, P] of del) { const [m, k, lang] = RL.get(i), L = summa(P); if (L >= .4) led.push({ n: m, t: k, km: lang ? null : d1(L), rund: !lang && andar(P) <= 2, g: former(P) }) }
  const ortv = p => { let b = 3.5, m = ''; for (const q of ort) { const d = avs(p, q) * (/^(town|village|suburb)$/.test(q[3]) ? 1 : 3); if (d < b) { b = d; m = q[2] } } return m };
  const rn = new Set(); for (const [i, P] of del) if (RL.get(i)[1] !== 'mtb') for (const p of P) for (const q of p) rn.add(nyc(q));
  let kvar = new Set(gen);
  for (const [g, ids] of slingor(lys.map(i => [i, W[i].p]))) {
    const L = summa(g), P = g.flat(), V = P.map(q => N.vid(q[0], q[1])); if (L < .8 || L > 12 || P.filter(q => rn.has(nyc(q))).length > .25 * P.length || ![...ids].some(i => gen.has(i)) && V.filter(x => x & 2).length < .45 * V.length || V.filter(x => x & 4).length > .4 * V.length) continue;
    for (const i of ids) { kvar.delete(i); extra.add(i) } led.push({ n: stort((ortv([P.reduce((a, q) => a + q[0], 0) / P.length, P.reduce((a, q) => a + q[1], 0) / P.length]) + ' elljusspår').trim()), t: 'motion', km: d1(L), rund: true, g: former(g) })
  }
  let hop = []; const tre = i => { const p = W[i].p; return [p[0], p[p.length - 1], p[p.length >> 1]] };
  for (const i of kvar) { const T = hop.filter(x => x.some(j => tre(i).some(a => tre(j).some(b => avs(a, b) < .4)))); hop = hop.filter(x => !T.includes(x)).concat([[i, ...T.flat()]]) }
  for (const x of hop) { const P = x.map(i => W[i].p), L = summa(P); if (L < .5) continue; led.push({ n: stort((ortv(P[0][0]) + ' motionsspår').trim()), t: 'motion', km: d1(L), rund: false, g: former(P) }); for (const i of x) extra.add(i) }
  const redan = new Set(led.map(l => l.n.toLowerCase()));
  for (const [m, ids] of namngiv) { const P = ids.map(i => W[i].p), L = summa(P); if (L < .6 || redan.has(m.toLowerCase())) continue; led.push({ n: m, t: /elljus|eljus|motion|jogging|löpar/i.test(m) ? 'motion' : 'vandring', km: d1(L), rund: andar(P) <= 2 && L < 15, g: former(P) }); for (const i of ids) extra.add(i) }
  // Rutorna: vägen delas där miljön ändras och vid rutgränser
  const mj = underlag(W, N), R = new Map(vill.map(k => [k, []]));
  W.forEach((w, i) => {
    const f = w.f | (mj[i] ? 1 : 0) | (extra.has(i) ? 512 : 0), p = w.p, S = []; for (let j = 1; j < p.length; j++) { const x = (p[j - 1][0] + p[j][0]) / 2, y = (p[j - 1][1] + p[j][1]) / 2, b = N.vid(x, y); S.push([ruta(p[j - 1]), (intill(vatten, x, y) ? 16 : 0) | (intill(buller, x, y) ? 32 : 0) | (b & 4 ? 128 : b & 1 ? 64 : 0) | (b & 2 && !(b & 4) ? 256 : 0)]) }
    for (let a = 0; a < S.length;) { let b = a; while (b < S.length && S[b][0] === S[a][0] && S[b][1] === S[a][1]) b++; const T = R.get(S[a][0]); if (T) { let x = Math.round(p[a][0] * 1e6), y = Math.round(p[a][1] * 1e6); const rad = [w.c, f | S[a][1], x, y]; for (let j = a + 1; j <= b; j++) { const X = Math.round(p[j][0] * 1e6), Y = Math.round(p[j][1] * 1e6); rad.push(X - x, Y - y); x = X; y = Y } T.push(rad) } a = b }
  });
  const hp = [...stn].map(([m, [p, k]]) => [m, ...p, k]);
  for (const [m, P] of buss) { const c = [P.reduce((a, q) => a + q[0], 0) / P.length, P.reduce((a, q) => a + q[1], 0) / P.length], q = P.reduce((a, b) => avs(b, c) < avs(a, c) ? b : a); if (stn.has(m) || avs(q, c) > .6) continue; let g = 0; for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) if (N.vid(q[0] + i * .0025, q[1] + j * .0014) & 3) g++; if (g >= 12) hp.push([m, ...q, 'b']) }
  return { rutor: [...R], leder: led, platser: plats, hallplatser: hp, namn: ort.filter(q => q[3] !== 'city').map(q => [q[2], r5(q[0]), r5(q[1]), q[3], 0]) }
}
async function fraga(q) {
  let fel; for (let i = 0; i < 3; i++) { const c = new AbortController(), t = setTimeout(() => c.abort(), 75000); try { const r = await fetch(TJANSTER[i % 2], { method: 'POST', body: new URLSearchParams({ data: q }), signal: c.signal, referrerPolicy: 'strict-origin-when-cross-origin' }); if (!r.ok) throw r.status; const j = await r.json(); if (j.remark && /error|timed out/i.test(j.remark)) throw j.remark; return j } catch (e) { fel = e; if (i) await new Promise(o => setTimeout(o, 2500)) } finally { clearTimeout(t) } } throw fel
}
// vill: rutorna som ska hämtas, som i index.json
const lada = K => { const Y = K.map(k => +k.split('_')[0]), X = K.map(k => +k.split('_')[1]); return [Math.min(...X) * .1, Math.min(...Y) * .05, Math.max(...X) * .1 + .1, Math.max(...Y) * .05 + .05] };
self.onmessage = async ({ data: m }) => {
  try {
    const L = lada(m.vill), [a, b] = fragor(L), A = await fraga(a); postMessage({ steg: 1 }); const M = await fraga(b); postMessage({ steg: 2 });
    postMessage({ klar: bygg(A, M, L, m.vill) })
  } catch (e) { postMessage({ fel: '' + e }) }
};
if (typeof module !== 'undefined') module.exports = { fragor, bygg, lada };
