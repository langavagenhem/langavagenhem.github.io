// Teman: en teknik (hur kartan ritas) och en färg (samma fem roller i karta, linjer, knappar och medaljer). Utan val är allt som vanligt.
const Tema = (() => {
  // p papper, i bläck, acc accent, sek andra färgen, r rundor på upplåst mark, g gator, sk från sällan till ofta
  const FARG = {
    rost: { n: 'Rost', p: '#f8f5ee', i: '#2a1a13', acc: '#b7391d', sek: '#d2a36c', gl: '#a9764a', vat: '#34302c', hav: '#c9c7c1', vl: '#6a625a', kv: ['#a5371c', '#8a2f1a', '#c25a35', '#6d4a35', '#5a3d2e', '#7f5a42', '#d9b48a', '#b4452a'], pk: ['#7c8768', '#929c80', '#5f6b50'], r: '#fff8ea', g: '#2b1c15', sk: ['#ecd9b4', '#d9b98a', '#a9b098', '#8a7a63', '#6e4a33', '#8d2f1b', '#b7391d', '#d2562f'], ri: ['#8a4a2c', '#c9a27a', '#efe2cc'] },
    oliv: { n: 'Oliv', p: '#f5f3e8', i: '#20261a', acc: '#d9473a', sek: '#b9c43c', gl: '#9aa632', vat: '#1f4a40', hav: '#1f4a40', vl: '#3a6a5c', kv: ['#8f9a2f', '#c9d63f', '#5d6126', '#3f4420', '#e2c257', '#ef8a5e', '#d9473a', '#a9b04a'], pk: ['#2f5a3c', '#4a6b3e', '#6f7d4a'], r: '#fffdf0', g: '#20230f', sk: ['#e6e3b8', '#d3d67a', '#c9d63f', '#8f9a2f', '#5d6126', '#2f5a3c', '#e2763f', '#d9473a'], ri: ['#2f5a3c', '#5b8573', '#cfdccb'] },
    bla: { n: 'Blå', p: '#f6f8fb', i: '#1c2f66', acc: '#e86a17', sek: '#6b962c', gl: '#5f7fe0', vat: '#3f63d6', hav: '#3f63d6', vl: '#6f8ce6', kv: ['#a9bff2', '#c9d8f8', '#7d9bea', '#5f7fe0', '#b7c9f5', '#9fb5e6', '#e9b23a', '#c7b3bb'], pk: ['#4f7a1e', '#6b962c', '#3c6118'], r: '#e86a17', g: '#ffffff', sk: ['#dce6fb', '#c3d3f8', '#a3baf2', '#7d9bea', '#5f7fe0', '#4f7a1e', '#e9b23a', '#e86a17'], ri: ['#4c7418', '#3f5fc4', '#c9d6fa'] },
    natt: { n: 'Natt', mork: 1, p: '#0a0b0e', i: '#f6efe4', acc: '#ff4b2b', sek: '#8fd6c4', gl: '#4640b0', vat: '#1a1c46', hav: '#141637', vl: '#343a8c', kv: ['#ff4b2b', '#d93a22', '#3a3590', '#2b2870', '#4a45ac', '#23205a', '#ff7a55', '#8fd6c4'], pk: ['#1f5a55', '#2f7a70', '#8fd6c4'], r: '#fff1e2', g: '#0d0e11', sk: ['#15163a', '#1f2058', '#2b2870', '#3a3590', '#4640b0', '#8e2f45', '#d93a22', '#ff4b2b'], ri: ['#1f6a5a', '#35508f', '#141a38'] }
  };
  const TEKNIK = { rutor: ['Rutor', 'rost'], jord: ['Jordlager', 'rost'], ringar: ['Ringar', 'bla'], glod: ['Glöd', 'natt'] };
  const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), sx = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { a = hx(a); b = hx(b); return sx(a.map((v, k) => v + (b[k] - v) * t)) }, gen = (h, a) => `rgba(${hx(h).join(',')},${a})`;
  let T = null; const minne = new Map();
  // Kartans egna färger, lager för lager
  function bas(t, P) {
    const m = (x, k) => mix(P.p, x, k), i = P.i, d = P.mork, tom = 'rgba(0,0,0,0)', B = {};
    const S = (ids, c) => { for (const l of ids.split(' ')) B[l] = c };
    S('gatunamn', mix(P.i, P.p, .25)); S('vattennamn', d ? mix(P.vl, i, .5) : mix(P.vat, i, .4)); S('platser', d ? P.pk[2] : mix(P.pk[2], i, .35)); S('omraden orter', i); S('gamla', m(i, .2)); S('slojan', P.p); S('ledp lednamn', i);
    S('led0', P.p); S('led1 ledV', mix(P.pk[d ? 2 : 0], i, .1)); S('grus grus2 grusvag stig', gen(mix(P.acc, i, .55), .55)); S('hojd', gen(i, .14)); S('jarnvag', gen(i, .22));
    if (t) { S('led0', tom); S('led1 ledV', gen(P.pk[d ? 2 : 0], .5)) }
    if (!t || t === 'ringar') {
      const s = t ? 1 : 0;
      S('bg', P.p); S('bebyggt', m(i, .035)); S('industri', m(i, .065)); S('berg', m(i, .08)); S('sand aker', m(P.sek, d ? .16 : .3)); S('gras', m(P.pk[0], .2)); S('kyrkogard plan', m(P.pk[0], .28)); S('planK', m(P.pk[0], .5)); S('skog', m(P.pk[0], d ? .5 : .4));
      S('vatten', s ? tom : d ? P.vat : P === FARG.rost ? '#d6d3cb' : m(P.vat, .5)); S('strandlinje back', s ? gen(i, .32) : d ? P.vl : m(P.vat, .6)); S('hus', s ? gen(i, .05) : m(i, d ? .14 : .1));
      S('litenK midK storK gangK', s ? tom : d ? P.p : m(i, .2)); S('liten gang mid stor', s ? gen(d ? i : P.i, d ? .13 : .12) : d ? m(i, .24) : mix(P.p, '#ffffff', .7)); if (s) S('hojd grus grus2 grusvag stig', gen(i, .1))
    } else if (t === 'glod') {
      const w = mix(P.p, P.gl, d ? .5 : .42); S('bg bebyggt industri berg sand aker gras kyrkogard plan planK skog vatten strandlinje back', P.p); S('vatten', P.p); S('strandlinje', gen(P.gl, .35)); S('hus hojd litenK midK storK gangK', tom); S('liten gang', gen(P.gl, .42)); S('mid stor', gen(P.gl, .62)); S('grus grus2 grusvag stig', gen(P.gl, .35)); S('jarnvag', gen(P.gl, .3))
    } else if (t === 'jord') {
      S('bg bebyggt industri berg sand aker gras kyrkogard plan planK skog', P.p); S('vatten', P.hav); S('strandlinje', P.p); S('back', P.hav); S('litenK midK storK gangK', tom); S('liten gang', gen(d ? P.i : P.g === '#ffffff' ? P.i : P.g, .26)); S('mid stor', gen(d ? P.i : P.g === '#ffffff' ? P.i : P.g, .42)); S('hus', gen(P.i, .07)); S('hojd grus grus2 grusvag stig jarnvag', gen(P.i, .1))
    } else {
      S('bg bebyggt industri berg', P.kv[3]); S('sand aker', P.kv[6]); S('gras plan kyrkogard', P.pk[1]); S('planK', P.pk[0]); S('skog', P.pk[0]); S('vatten', P.vat); S('strandlinje back', P.vl); S('litenK midK storK gangK', P.g); S('liten mid stor gang', P.g); S('hus', d ? 'rgba(255,240,225,.1)' : P.g === '#ffffff' ? gen(P.i, .16) : gen(P.g, .3)); S('hojd grus grus2 grusvag stig jarnvag', gen(P.g, .5))
    }
    return B
  }
  const hsl = c => { const [r, g, b] = c.map(v => v / 255), a = Math.max(r, g, b), z = Math.min(r, g, b), l = (a + z) / 2, d = a - z; if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)); let h = a === r ? ((g - b) / d) % 6 : a === g ? (b - r) / d + 2 : (r - g) / d + 4; return [(h * 60 + 360) % 360, s, l] };
  // En färg ur appens vanliga värld översatt till temats
  function en(h) {
    if (h.length === 4) h = '#' + [...h.slice(1)].map(x => x + x).join(''); h = h.toLowerCase(); if (T.egna.has(h)) return h;
    const P = T.P, [u, s, l] = hsl(hx(h));
    const cc = hx(h), kr = (Math.max(...cc) - Math.min(...cc)) / 255; if (s < .16 || kr < .06 || l > .97 || l < .06) { const y = P.mork ? Math.max(0, Math.min(1, (l - .095) / .84)) : 1 - Math.max(0, Math.min(1, (l - .08) / .89)); return mix(P.p, P.i, y) }
    if (u < 28 || u > 345) return l >= .55 ? mix(P.acc, P.mork ? P.i : P.p, Math.min(.92, (l - .55) / .45)) : mix(P.acc, P.mork ? P.p : P.i, Math.min(.92, (.55 - l) / .55));
    if (u < 70) return mix(P.sek, P.i, P.mork ? .1 : .25); if (u < 170) return mix(P.pk[P.mork ? 2 : 0], P.i, .1); return mix(P.vl, P.i, .3)
  }
  const farga = v => typeof v === 'string' ? /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v) ? en(v) : v : Array.isArray(v) ? v.map(farga) : v;
  const lager = (id, p, v) => { if (!T || typeof p !== 'string' || !/color|gradient/.test(p) || /transition/.test(p)) return v; if (T.vader && VADER[id]) return VADER[id](T.P); if (!/halo/.test(p) && T.B[id]) return T.B[id]; if (/halo/.test(p)) return T.t === 'rutor' ? T.P.p : T.P.p; return farga(v) };
  // I väderläget är marken bara papper och vatten
  const VADER = { bg: P => P.p, vatten: P => mix(P.p, P.vat, P.mork ? .8 : .14), strandlinje: P => mix(P.p, P.vat, P.mork ? 1 : .3) };
  function css(P) {
    const d = P.mork, y = d ? mix(P.p, P.i, .075) : mix(P.p, '#ffffff', .5), R = (ink, dim, yta, pa, sv, fi) => `--ink:${ink};--dim:${dim};--fill:${fi};--yta:${yta};--pa:${pa};--pak:${hx(pa).join(' ')};--pad:${mix(pa, ink, .28)};--svag:${hx(sv).join(' ')};--kant:${pa}`;
    return `html.tema{${R(P.i, mix(P.p, P.i, .58), y, d ? P.p : mix(P.p, '#ffffff', .5), P.i, gen(P.i, d ? .085 : .06))};--acc:${P.acc};--bak:${P.p};--svx:${d ? 1.7 : 1};--km:${d ? mix(P.p, P.i, .2) : y};--ram:0 0 0 .5px ${gen(P.i, d ? .12 : .07)};--bl:${d ? 'screen' : 'multiply'};color-scheme:${d ? 'dark' : 'light'}}html.tema .running #sheet,html.tema .running #kn{${d ? R(mix(P.p, P.i, .1), mix(P.p, P.i, .55), P.i, P.i, P.p, gen(P.p, .06)) : R(P.i, mix(P.p, P.i, .58), y, y, P.i, gen(P.i, .06))}}`
  }
  const stil = document.createElement('style'); document.head.append(stil);
  function satt(t, f) {
    t = TEKNIK[t] ? t : ''; f = FARG[f] ? f : t ? TEKNIK[t][1] : ''; const P = FARG[f];
    if (P) { T = { t, f, P, B: bas(t, P), id: t + '-' + f, egna: new Set([P.p, P.i, mix(P.p, P.i, .5), P.acc, P.sek, P.r, P.g, P.gl, ...P.kv, ...P.pk].map(x => x.toLowerCase())) }; const rik = t === 'rutor' || t === 'jord';
      // På upplåst mark är linjen ljus, på ny mark har den accenten
      T.v1 = rik && P.g !== '#ffffff' ? P.r : t === 'glod' && P.mork ? P.r : P.acc; T.v0 = rik && P.g !== '#ffffff' ? P.acc : mix(P.p, P.i, .55); T.kant = rik && P.g !== '#ffffff' ? P.g : P.p; if (T.v1 === T.kant) T.kant = P.i;
      T.blek = mix(T.v1, P.mork || rik ? P.kv[3] : P.p, .42); T.C = t === 'rutor' || t === 'jord' ? [.4, .6, .8, 1].map(a => mix(P.kv[5], T.v1, a)) : null;
      for (const c of [T.v1, T.v0, T.kant, T.blek, ...(T.C || [])]) T.egna.add(c.toLowerCase()); stil.textContent = css(P); document.documentElement.classList.add('tema') } else { T = null; stil.textContent = ''; document.documentElement.classList.remove('tema') }
    try { localStorage.setItem('run.tema', JSON.stringify([t, FARG[f] ? f : ''])) } catch { }
  }
  // Teknikerna är dolda tills vidare. Hade någon varit vald går appen tillbaka till det vanliga.
  const DOLD = true; let v = []; try { v = JSON.parse(localStorage.getItem('run.tema')) || [] } catch { } if (DOLD && v[0]) v = []; satt(v[0], v[1]);
  return { DOLD, get nu() { return T }, FARG, TEKNIK, satt, lager, farga, minne, mix, hx,
    // Alla färger som sätts på kartan går den här vägen. Originalet sparas, så att man alltid kan byta tillbaka.
    kapsla(map) { const s = map.setPaintProperty.bind(map), l = map.addLayer.bind(map); map.setPaintProperty = (id, p, x, o) => { if (/color|gradient/.test(p) && !/transition/.test(p)) minne.set(id + '|' + p, x); return s(id, p, lager(id, p, x), o) };
      map.addLayer = (L, f) => { if (L.id && L.id[0] !== '_' && L.paint) { const q = {}; for (const k in L.paint) { q[k] = L.paint[k]; if (/color|gradient/.test(k) && !/transition/.test(k)) { minne.set(L.id + '|' + k, L.paint[k]); q[k] = lager(L.id, k, L.paint[k]) } } L = { ...L, paint: q } } return l(L, f) };
      this.om = () => { for (const L of map.getStyle().layers) if (L.id[0] !== '_') for (const k in L.paint || {}) if (/color|gradient/.test(k) && !/transition/.test(k) && !minne.has(L.id + '|' + k)) minne.set(L.id + '|' + k, L.paint[k]); for (const [k, x] of minne) { const [id, p] = k.split('|'); if (map.getLayer(id)) s(id, p, lager(id, p, x)) } } }
  }
})();
