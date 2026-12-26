// Startskärmen: ordbilden står still medan ett tunt streck springer ett varv runt skärmens kant. Strecket följer det som faktiskt blir klart.
// Visas bara när appen startar på nytt, inte när en ny version laddas in.
(() => {
  const e = document.getElementById('splash'), l = e.querySelector('.varv path'); let klar = false, igang = false, mal = .3, p = 0, fore = 0;
  try { igang = !!sessionStorage.getItem('igang'); sessionStorage.setItem('igang', '1') } catch { }
  window.startSteg = x => { mal = Math.max(mal, x) }; window.startKlar = () => { };
  if (igang) { e.remove(); return }
  // Skärmen: iPhone säger inte vilken modell den är, men måtten avslöjar det. Radien är glasets, i punkter.
  const hem = navigator.standalone === true || matchMedia('(display-mode:standalone)').matches, sta = innerWidth < innerHeight, w = innerWidth, h = hem && sta ? Math.max(innerHeight, screen.height) : innerHeight;
  const GLAS = { '375x812': 44, '414x896': devicePixelRatio > 2 ? 39 : 41.5, '390x844': 47.3, '428x926': 53.3, '393x852': 55, '430x932': 55, '402x874': 62, '420x912': 62, '440x956': 62 };
  const ios = /iPhone/.test(navigator.userAgent), matt = Math.min(screen.width, screen.height) + 'x' + Math.max(screen.width, screen.height);
  // Som app fyller den hela glaset. I en vanlig flik är ytan rak mellan webbläsarens fält.
  const radie = hem && !document.fullscreenElement ? ios ? GLAS[matt] || (h / w > 1.9 ? 55 : 0) : h / w > 1.9 ? 36 : 10 : 0;
  // Ett varv från mitten upptill, medurs, med Apples mjuka hörnkurva
  const kant = (w, h, R, i) => {
    const r = Math.max(0, R - i), x = w - i, y = h - i, n = v => +v.toFixed(2), K = [[1.5287, 0], [1.0885, 0], [.8684, 0], [.6315, .0749], [.3728, .1691], [.1691, .3728], [.0749, .6315], [0, .8684], [0, 1.0885], [0, 1.5287]];
    const horn = (f, bak) => { const P = (bak ? [...K].reverse() : K).map(([a, b]) => f(a * r, b * r).map(n).join(' ')); return 'L' + P[0] + 'C' + P.slice(1, 4).join(' ') + 'C' + P.slice(4, 7).join(' ') + 'C' + P.slice(7).join(' ') };
    return `M${n(w / 2)} ${i}` + horn((a, b) => [x - a, i + b]) + horn((a, b) => [x - a, y - b], 1) + horn((a, b) => [i + a, y - b]) + horn((a, b) => [i + a, i + b], 1) + `L${n(w / 2)} ${i}`
  };
  e.style.height = h + 'px'; l.parentNode.setAttribute('viewBox', `0 0 ${w} ${h}`); l.setAttribute('d', kant(w, h, radie, 1));
  const lang = l.getTotalLength(); l.style.strokeDasharray = lang + ' ' + (lang + 20); l.style.strokeDashoffset = lang; l.style.opacity = 1;
  const ut = () => { document.body.classList.add('oppnar'); e.classList.add('ut'); window.startOppna && window.startOppna(); setTimeout(() => e.remove(), 320); setTimeout(() => document.body.classList.remove('oppnar'), 1500) };
  const rita = t => {
    const d = Math.min(50, fore ? t - fore : 16); fore = t;
    // Mot målet i mjuk fart, och sakta vidare medan det väntar så att det aldrig står still
    p = klar ? Math.min(1, p + d * Math.max(.0016, (1 - p) * .007)) : p < mal ? Math.min(mal, p + d * Math.max(.0003, (mal - p) * .005)) : Math.min(.96, p + d * .00004);
    l.style.strokeDashoffset = lang * (1 - p); if (p >= 1) return void setTimeout(ut, 60); requestAnimationFrame(rita)
  };
  requestAnimationFrame(rita);
  window.startKlar = direkt => { if (klar === 2) return; if (direkt) { klar = 2; p = 1; e.remove(); return } klar = true };
  setTimeout(() => window.startKlar(), 3000)
})();
