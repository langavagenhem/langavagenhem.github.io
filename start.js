// Startskärmen: ordbilden står still medan ett tunt streck springer ett varv runt skärmens kant. Strecket följer det som faktiskt blir klart.
// Visas varje gång sidan laddas, så att man aldrig ser kartan byggas upp.
(() => {
  const e = document.getElementById('splash'), l = e.querySelector('.varv path'); let klar = false, mal = .3, p = 0, fore = 0;
  // Appens egen bakgrund kommer fram först när startskärmen är borta
  const ljust = () => { const h = document.documentElement; h.classList.remove('startar'); h.style.background = ''; const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = matchMedia('(prefers-color-scheme:dark)').matches ? '#17191a' : '#f8f6f0' };
  window.startSteg = x => { mal = Math.max(mal, x) }; window.startKlar = () => { };
  // Skärmen: iPhone säger inte vilken modell den är, men måtten avslöjar det. Radien är glasets, i punkter.
  const hem = navigator.standalone === true || matchMedia('(display-mode:standalone)').matches, sta = innerWidth < innerHeight, w = innerWidth, h = hem && sta ? Math.max(innerHeight, screen.height) : innerHeight;
  const GLAS = { '375x812': 44, '414x896': devicePixelRatio > 2 ? 39 : 41.5, '390x844': 47.3, '428x926': 53.3, '393x852': 55, '430x932': 55, '402x874': 62, '420x912': 62, '440x956': 62 };
  const ios = /iPhone/.test(navigator.userAgent), matt = Math.min(screen.width, screen.height) + 'x' + Math.max(screen.width, screen.height);
  // Som app fyller den hela glaset. I en vanlig flik är ytan rak mellan webbläsarens fält.
  const radie = hem && !document.fullscreenElement ? ios ? GLAS[matt] || (h / w > 1.9 ? 55 : 0) : h / w > 1.9 ? 36 : 10 : 0;
  // iPhone suddar allt under klockan. Därför börjar linjen precis nedanför, går medurs runt skärmen och slutar på andra sidan i samma höjd.
  const topp = radie && ios ? Math.max(62, radie * 1.5287 + 1) : 0;
  // Runt kanten med Apples mjuka hörnkurva
  const kant = (w, h, R, i) => {
    const r = Math.max(0, R - i), x = w - i, y = h - i, n = v => +v.toFixed(2), K = [[1.5287, 0], [1.0885, 0], [.8684, 0], [.6315, .0749], [.3728, .1691], [.1691, .3728], [.0749, .6315], [0, .8684], [0, 1.0885], [0, 1.5287]];
    const horn = (f, bak) => { const P = (bak ? [...K].reverse() : K).map(([a, b]) => f(a * r, b * r).map(n).join(' ')); return 'L' + P[0] + 'C' + P.slice(1, 4).join(' ') + 'C' + P.slice(4, 7).join(' ') + 'C' + P.slice(7).join(' ') };
    if (topp) return `M${n(x)} ${topp}` + horn((a, b) => [x - a, y - b], 1) + horn((a, b) => [i + a, y - b]) + `L${i} ${topp}`;
    return `M${n(w / 2)} ${i}` + horn((a, b) => [x - a, i + b]) + horn((a, b) => [x - a, y - b], 1) + horn((a, b) => [i + a, y - b]) + horn((a, b) => [i + a, i + b], 1) + `L${n(w / 2)} ${i}`
  };
  e.style.height = h + 'px'; l.parentNode.setAttribute('viewBox', `0 0 ${w} ${h}`); l.setAttribute('d', kant(w, h, radie, 1));
  const lang = l.getTotalLength(); l.style.strokeDasharray = lang + ' ' + (lang + 20); l.style.strokeDashoffset = lang; l.style.opacity = 1;
  const ut = () => { ljust(); e.classList.add('ut'); document.body.classList.add('oppen'); setTimeout(() => e.remove(), 340) };
  const rita = t => {
    const d = Math.min(50, fore ? t - fore : 16); fore = t;
    // Mot målet i mjuk fart, och sakta vidare medan det väntar så att det aldrig står still
    p = klar ? Math.min(1, p + d * Math.max(.0016, (1 - p) * .007)) : p < mal ? Math.min(mal, p + d * Math.max(.0003, (mal - p) * .005)) : Math.min(.96, p + d * .00004);
    l.style.strokeDashoffset = lang * (1 - p); if (p >= 1) return void setTimeout(ut, 60); requestAnimationFrame(rita)
  };
  requestAnimationFrame(rita);
  window.startKlar = direkt => { if (klar === 2) return; if (direkt) { klar = 2; p = 1; ljust(); document.body.classList.add('oppen'); e.remove(); return } klar = true };
  // Bara om något gått riktigt fel, till exempel helt utan nät på en ny plats
  setTimeout(() => window.startKlar(), 12000)
})();
