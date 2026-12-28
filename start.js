// Startskärmen: RUN och ett rakt streck som växer från vänster. Strecket följer det som faktiskt blir klart.
// Visas varje gång sidan laddas, så att man aldrig ser kartan byggas upp.
(() => {
  const e = document.getElementById('splash'), l = e.querySelector('.strack'); let klar = false, mal = .3, p = 0, fore = 0;
  // Appens egen bakgrund kommer fram först när startskärmen är borta
  const ljust = () => { const h = document.documentElement; h.classList.remove('startar'); h.style.background = ''; const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = typeof Tema !== 'undefined' && Tema.nu ? Tema.nu.P.p : matchMedia('(prefers-color-scheme:dark)').matches ? '#17191a' : '#f8f6f0' };
  window.startSteg = x => { mal = Math.max(mal, x) }; window.startKlar = () => { };
  // Som app fyller den hela glaset, så att RUN ligger exakt där startbilden har det
  const hem = navigator.standalone === true || matchMedia('(display-mode:standalone)').matches;
  e.style.height = (hem && innerWidth < innerHeight ? Math.max(innerHeight, screen.height) : innerHeight) + 'px';
  const ut = () => { ljust(); window.startOppna && window.startOppna(); e.classList.add('ut'); document.body.classList.add('oppen'); setTimeout(() => e.remove(), 340) };
  const rita = t => {
    const d = Math.min(50, fore ? t - fore : 16); fore = t;
    // Mot målet i mjuk fart, och sakta vidare medan det väntar så att det aldrig står still
    p = klar ? Math.min(1, p + d * Math.max(.003, (1 - p) * .02)) : p < mal ? Math.min(mal, p + d * Math.max(.0003, (mal - p) * .005)) : Math.min(.96, p + d * .00004);
    l.style.transform = `scaleX(${p.toFixed(4)})`; if (p >= 1) return void ut(); requestAnimationFrame(rita)
  };
  requestAnimationFrame(rita);
  window.startKlar = direkt => { if (klar === 2) return; if (direkt) { klar = 2; p = 1; ljust(); document.body.classList.add('oppen'); e.remove(); return } klar = true };
  // Bara om något gått riktigt fel, till exempel helt utan nät på en ny plats
  setTimeout(() => window.startKlar(), 12000)
})();
