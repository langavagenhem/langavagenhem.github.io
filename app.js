{
const V='95',$=i=>document.getElementById(i),B=document.body.classList;
// Allt sparas bara på telefonen
const db=new Promise(ok=>{try{const q=indexedDB.open('run',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>ok(q.result);q.onerror=()=>ok(null)}catch{ok(null)}});
const las_=async k=>{const d=await db;if(!d)return;return new Promise(ok=>{const q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>ok(q.result);q.onerror=()=>ok()})},skriv_=async(k,v)=>{const d=await db;if(!d)return false;return new Promise(ok=>{try{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>ok(true);t.onerror=t.onabort=()=>ok(false)}catch{ok(false)}})};
// Allt krypteras med AES-256. Nyckeln skapas på telefonen och kan aldrig läsas ut ur den.
// Den används först när den gått att läsa tillbaka efter en omstart, så att inget kan låsas in av misstag.
const nyckel=(async()=>{try{if(!self.crypto||!crypto.subtle)return null;const n=await las_('nyckel');if(n)return n;await skriv_('nyckel',await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']))}catch{}return null})();
let ko=Promise.resolve();
const kv={async get(k){const v=await las_(k),n=await nyckel;if(v&&v.iv&&v.c){if(!n)return;try{return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:v.iv,additionalData:new TextEncoder().encode(k)},n,v.c)))}catch{return}}if(n&&v!==undefined)kv.set(k,v);return v},
 set(k,v){const t=v===undefined?'null':JSON.stringify(v),p=ko.then(async()=>{const n=await nyckel;if(!n)return skriv_(k,JSON.parse(t));const iv=crypto.getRandomValues(new Uint8Array(12));return skriv_(k,{iv,c:await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(k)},n,new TextEncoder().encode(t))})}).catch(()=>false);ko=p;return p}};
// Visas appen inuti någon annans sida ska den inte göra något alls
if(top!==self)throw document.body.textContent='';
const W={feel:[['land','i naturen'],['vatten','längs vattnet'],['grus','på grus'],['asfalt','på asfalt'],['backigt','med backar'],['upplyst','där det är upplyst'],['skog','i skogen'],['tyst','där det är tyst'],['led','längs leder']]};
// Sex val som gör skillnad. Ritade på samma rutnät som övriga ikoner.
const TYPER=[['grus','Grus','<g fill="currentColor" stroke="none"><circle cx="12" cy="7.800" r="2"/><circle cx="6.600" cy="16" r="2"/><circle cx="17.400" cy="16" r="2"/></g>'],['land','Natur','<path d="M12 4l5.800 11H6.200zM12 15v5"/>'],['vatten','Vatten','<path d="M2.600 9.500q2.350-3.200 4.700 0t4.700 0 4.700 0 4.700 0M2.600 15.700q2.350-3.200 4.700 0t4.700 0 4.700 0 4.700 0"/>'],['asfalt','Asfalt','<path d="M3.200 6.800h17.600M3.200 17.200h17.600M5 12h4M15 12h4"/>'],['backigt','Backigt','<path d="M4.200 19.500H19.800V9z"/><path d="M4.200 13.600L15.200 6.200"/>'],['upplyst','Upplyst','<path d="M9.300 16.500v-1.700a6 6 0 1 1 5.400 0v1.700zM10 20.300h4"/>']];
const ikon=(k,w=18,sw=2)=>`<svg class="ik" viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TYPER.find(t=>t[0]===k)[2]}</svg>`;
const DROPPE='<svg viewBox="0 0 24 24"><path d="M12 3.400c2.600 3.700 5 6.500 5 9.700a5 5 0 0 1-10 0c0-3.200 2.400-6 5-9.700z" fill="#fff"/></svg>';
const word=(k,v)=>(W[k].find(x=>x[0]==v)||W[k][0])[1],num=k=>k.toFixed(1).replace('.',',')+' km';
let sel={pass:'lugnt',km:10,feel:'grus',streets:'nya'},keys=[],saved=[],logg=[];
let start=null,manual=false,me=null,routes=[],cur=0,editing=false,running=0,job=0,marks=[],eds=[],ready=false,busy=false,touched=0,lock=null,guess=false,fixAt=0,denied=false,fresh=true,angra=0;
// Appen på hemskärmen: ligger kartan under statusraden ska den fylla hela skärmen, annars exakt den yta som finns
const hemma=()=>navigator.standalone===true||matchMedia('(display-mode:standalone)').matches;
// iPhone uppger ibland en för kort höjd här, och marginalen upptill kan dyka upp först en stund efter start. Därför mäts det om.
const hojden=()=>{const b=document.body,h=document.documentElement,full=hemma()&&$('matt').offsetHeight>20&&window.innerWidth<window.innerHeight,v=full?Math.max(window.innerHeight,screen.height)+'px':'',nytt=b.style.height!==v;b.style.height=h.style.height=v;b.style.bottom=full?'auto':'';b.style.position=full?'absolute':'';if(full)scrollTo(0,0);return nytt};
const HH=()=>document.body.offsetHeight||window.innerHeight;hojden();
// Panelen: 0 = bara en rad, 1 = halva, 2 = hela. Dra, eller tryck på handtaget.
const S=$('sheet');let step=1,vis=0;
const seg=x=>{const d=HH()*.16;return(1-1/(x*.55/d+1))*d};
const luft=()=>parseFloat(getComputedStyle($('body')).paddingBottom)-24>4?20:14;
const topp_=()=>$('matt').offsetHeight;
let gatl=false;const b0=$('body');let safe0=0,regnar=false,menH=0;const stops=()=>{const H=HH();if(gatl){const q=$('peek'),h=q.offsetTop+q.offsetHeight+$('gtopp').offsetHeight+safe0*.6;return[64+luft(),h,H*.9,H*.9]}if(regnar){const q=$('peek'),h=q.offsetTop+q.offsetHeight+$('rv').offsetHeight+(parseFloat(getComputedStyle($('body')).paddingBottom)-24)*.6;return[64+luft(),h,H*.9,H*.9]}const b=$('body'),safe=B.contains('full')?safe0:safe0=parseFloat(getComputedStyle(b).paddingBottom)-24;
 if(running||valjer){const m=Math.min(H*.72,(running?70+74:81)+8+$(running?'ask':'ny').offsetHeight+safe*.6);return[(running?72:64)+luft(),m,H*.9,H*.9]}
 const led=B.contains('led'),m=Math.min(H*.72,20+($('cards').hidden?0:128)+(led?44:28)+(led?0:menH)+28+($('go').hidden?12:66)+safe*.6);const st=$('kurv').hidden||!$('fakta').firstChild?H*.9:Math.min(H*.9,m+126+(parseFloat($('kg').style.getPropertyValue('--kg'))||72)+$('fakta').offsetHeight);return[64+luft(),m,st,st]};
const put=(v,snap)=>{vis=v;S.classList.toggle('snap',!!snap);B.toggle('snapv',!!snap);{const p=Math.max(0,Math.min(1,(v-stops()[0])/90)),g=14*(1-p);{const a=stops(),w=Math.max(0,Math.min(1,(v-a[0])/Math.max(1,a[1]-a[0]))).toFixed(3);for(const n of ['val','men','kn'])$(n).style.setProperty('--w',w)}S.style.setProperty('--rad','0px');S.style.setProperty('--p',running?1:p);{const a=stops(),k=(x,y)=>Math.max(0,Math.min(1,(v-x)/Math.max(1,y-x)));S.style.setProperty('--q',k(a[0],a[1]).toFixed(3));document.documentElement.style.setProperty('--k',Math.max(0,(k(a[0],a[1])-.35)/.65).toFixed(3));S.style.setProperty('--r',(running?k(a[0],a[1]):k(a[1],a[2])).toFixed(3));S.style.setProperty('--s',(running?1:a[3]-a[2]<8?k(a[1],a[3]):k(a[2],a[3])).toFixed(3))}S.classList.toggle('vid',p>.35||running);S.style.left=S.style.right=g+'px';S.style.height=(p<1?v-luft()*(1-p):HH()*.9+2)+'px';S.style.borderRadius=p<1?(running?'36px':'32px'):'32px 32px 0 0'}S.style.transform=`translateY(${HH()-v}px)`;$('body').style.opacity=step===0||snap===undefined?Math.max(0,Math.min(1,(v-stops()[0])/110)):1;$('rest').style.opacity=Math.max(0,Math.min(1,(v-stops()[1])/70));document.documentElement.style.setProperty('--v',Math.min(v,HH()*.68)+'px')};
// Allt i panelen fylls i förväg, så att inget dyker upp medan man drar
$('body').addEventListener('scroll',()=>$('body').classList.toggle('rullad',$('body').scrollTop>2),{passive:true});
let fyT=0;const fyll=()=>{clearTimeout(fyT);fyT=setTimeout(()=>{if(running)return;fakta()},60)};
const to=(n,refit)=>{if(gatl)refit=false;if(running||regnar)n=Math.min(n,1);{const a=stops();if(n===2&&a[3]-a[2]<8)n=3}step=n;B.toggle('litet',n===0);B.toggle('stor',n===2);B.toggle('full',n===3);B.toggle('half',n===1);if(n<3)$('body').scrollTop=0,$('body').classList.remove('rullad');put(stops()[n],true);if(refit&&routes[cur]&&n<3&&!running)fit(routes[cur]);if(running&&ready)follow()};
{let d=null;const down=(y,t,x=0)=>{const inBody=$('body').contains(t);if(step===3&&inBody&&$('body').scrollTop>0)return;d={x,cards:$('cards').contains(t)||$('linjal').contains(t)||$('rlin').contains(t)||!!t.closest?.('.flikar'),y,v:vis,t0:performance.now(),t:performance.now(),ly:y,s:0,on:false,inBody}},
 move=(y,e,x=0)=>{if(!d)return;if(d.cards&&!d.on&&Math.abs(x-d.x)>6&&Math.abs(x-d.x)>Math.abs(y-d.y)){d=null;return}const k=d.y-y;if(!d.on){if(Math.abs(k)<8)return;if(step===3&&d.inBody&&k>0){d=null;return}d.on=true}if(e.cancelable)e.preventDefault();const n=performance.now();d.s=.6*d.s+.4*(d.ly-y)/Math.max(1,n-d.t);d.t=n;d.ly=y;const a=stops(),hi=running||valjer||regnar?a[1]:a[3],v=d.v+k,ov=v<a[0]?v-a[0]:v>hi?v-hi:0;put(Math.max(a[0],Math.min(hi,v)));if(ov){const t=Math.sign(ov)*seg(Math.abs(ov));S.style.transform=`translateY(${HH()-vis-t}px)`;if(t>0)S.style.height=HH()*.9+2+t+'px';document.documentElement.style.setProperty('--v',Math.min(vis+t,HH()*.68)+'px')}},
 up=()=>{if(!d)return;const g=d;d=null;if(!g.on)return;const a=stops(),T=performance.now()-g.t0;if(T<300)g.s=(g.y-g.ly)/T;let n=a.reduce((b,x,i)=>Math.abs(x-vis)<Math.abs(a[b]-vis)?i:b,0);if(Math.abs(g.s)>.35){const over=a.filter(x=>x>Math.max(g.v+4,vis-70)).length,under=a.filter(x=>x<Math.min(g.v-4,vis+70)).length;n=g.s>0?(over?4-over:3):(under?under-1:0)}S.dataset.drag=Date.now();if(running||valjer||regnar)n=Math.min(n,1);if(regnar&&n!==1)visaRegn(false,n);else if(valjer&&n!==1)nyRunda(false,n);else to(n,n!==step)};
 for(const S of [$('sheet'),$('kn')]){S.addEventListener('touchstart',e=>e.touches.length===1&&down(e.touches[0].clientY,e.target,e.touches[0].clientX),{passive:true});S.addEventListener('touchmove',e=>move(e.touches[0].clientY,e,e.touches[0].clientX),{passive:false});S.addEventListener('touchend',up);S.addEventListener('touchcancel',up);}
 S.addEventListener('mousedown',e=>down(e.clientY,e.target));addEventListener('mousemove',e=>move(e.clientY,e));addEventListener('mouseup',up);
 S.addEventListener('click',e=>{if(Date.now()-(S.dataset.drag||0)<80){e.stopPropagation();e.preventDefault()}},true);
 $('grip').onclick=()=>gatl?to(step===3?0:step+1):regnar?vaxla():running?to(step?0:1):valjer?nyRunda(false):to(step===3?0:step+1,true);const matom=()=>{if(hojden()){map.resize();to(step);if(routes[cur]&&!running&&step<3)fit(routes[cur])}};addEventListener('resize',()=>{hojden();map.resize();to(step)});for(const t of [0,60,250,700,1500,3000])setTimeout(matom,t);for(const n of ['pageshow','focus','orientationchange'])addEventListener(n,()=>{matom();setTimeout(matom,400)});document.addEventListener('visibilitychange',()=>setTimeout(matom,200))}
// Dra i linjalen eller tryck på en ruta. Rundorna räknas om direkt.
const KMIN=3,KMAX=20,STEG=24;let sokT=0,drarL=false;
// Strecket tonas bort bara när det ligger under nålen
const under=()=>{const x=$('linjal').scrollLeft,n=Math.round(x/STEG),K=$('skala').children;for(let i=0;i<K.length;i++)K[i].classList.toggle('und',i===n&&Math.abs(x-n*STEG)<5)};
const showSel=()=>{for(const b of $('typer').children)b.setAttribute('aria-pressed',b.dataset.k===sel.feel);{const K=$('skala').children;for(let i=0;i<K.length;i++)K[i].classList.toggle('nu',i===sel.km-KMIN)}$('linjal').setAttribute('aria-valuenow',sel.km);$('linjal').setAttribute('aria-valuetext',sel.km+' km')},
 rulla=mjuk=>$('linjal').scrollTo({left:(sel.km-KMIN)*STEG,behavior:mjuk?'smooth':'auto'}),sok=ms=>{clearTimeout(sokT);sokT=setTimeout(()=>{if(me&&!manual)start=me;ask()},ms)};
{const K=$('skala');for(let k=KMIN;k<=KMAX;k++){const t=document.createElement('i');t.className=k%5?'':'fem';if(k%5===0||k===KMIN)t.dataset.t=k;K.append(t)}
 for(const [k,n,p] of TYPER){const b=document.createElement('button');b.dataset.k=k;b.style.setProperty('--i',$('typer').children.length);b.innerHTML=`<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg><span>${n}</span>`;b.onclick=()=>{if(sel.feel===k)return;sel={...sel,feel:k};showSel();sok(0)};$('typer').append(b)}
 const L=$('linjal');let sokt=0;L.addEventListener('scroll',()=>{under();if(!valjer)return;const k=Math.max(KMIN,Math.min(KMAX,Math.round(L.scrollLeft/STEG)+KMIN));if(k!==sel.km){sel={...sel,km:k};showSel();visaKm();sokt=1}if(sokt){clearTimeout(sokT);sokT=setTimeout(()=>{sokt=0;sok(0)},320)}},{passive:true});
 L.onkeydown=e=>{const d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];if(d){e.preventDefault();L.scrollBy({left:d*STEG})}}}
const visaKm=()=>say(sel.km+' km','',true);
// Tryck på sträckan för att välja längd och typ, bocken när du är klar
let valjer=false;
const textRuta=()=>{const g=document.createRange();g.selectNodeContents($('len'));return g.getBoundingClientRect()};
function nyRunda(pa,steg=1){const f0=textRuta();valjer=pa;B.toggle('valjer',pa);$('ny').hidden=!pa;$('plan').hidden=$('rest').hidden=pa;near();if(pa){visaKm();showSel();rulla();under()}else if(busy)letar();else if(routes[cur])draw();to(steg);const f1=textRuta(),dx=f0.left+f0.width/2-f1.left-f1.width/2;if(f0.width&&f1.width&&Math.abs(dx)>2)rors($('len'),[{transform:`translateX(${dx}px)`},{transform:'none'}],{duration:500})}
document.querySelector('#peek .t').onclick=()=>{if(regnar||gatl||running||busy||valjer||editing||vald>=0||!routes.length||!$('len').className)return;legend(false);nyRunda(true)};
$('klarv').onclick=()=>nyRunda(false);
const keep=()=>kv.set('state',{v:V,stoppad,sel,start,manual,routes,cur,running,at:Date.now()});
// Kartdata sparas på telefonen. DV ändras bara när kartdatan byggs om.
const DV = '1';
async function dfil(p) {
  const u = new URL('d/' + p + '?d=' + DV, location.href.split('?')[0]).href, c = self.caches ? await caches.open('data').catch(() => null) : null; let r = c && await c.match(u); if (r) return r;
  try { r = await fetch(u); if (!r.ok) throw r.status } catch (e) { r = c && await c.match(u, { ignoreSearch: true }); if (r) return r; throw e }
  if (c) { const k = r.clone(); c.keys(u, { ignoreSearch: true }).then(L => Promise.all(L.map(x => c.delete(x)))).then(() => c.put(u, k)).catch(() => {}) }
  return r
}
const worker=new Worker('worker.js?v='+V);
// Kartans rutor och bokstäver: först ur telefonens minne, annars från nätet
const KLADD=self.caches?caches.open('karta').catch(()=>null):Promise.resolve(null);let KVER=null;
const kver=()=>KVER||(KVER=(async()=>{const c=await KLADD,sp=c&&await c.match('/_ver'),ny=fetch('https://tiles.openfreemap.org/planet').then(r=>{if(!r.ok)throw r.status;return r.json()}).then(q=>{const v=q.tiles[0];if(c)c.put('/_ver',new Response(v)).catch(()=>{});return v});if(sp){ny.then(v=>{KVER=Promise.resolve(v)}).catch(()=>{});return sp.text()}return ny.catch(e=>{KVER=null;throw e})})());
async function kruta(p,signal){const c=await KLADD,k='/_t/'+p,[z,x,y]=p.split('/'),sp=c&&await c.match(k);let v;try{v=await kver()}catch(e){if(sp)return sp.arrayBuffer();throw e}if(sp&&sp.headers.get('x-v')===v)return sp.arrayBuffer();
 try{const r=await fetch(v.replace('{z}',z).replace('{x}',x).replace('{y}',y),{signal});if(!r.ok)throw r.status;const b=await r.arrayBuffer();if(c)c.put(k,new Response(b.slice(0),{headers:{'x-v':v}})).catch(()=>{});return b}catch(e){if(sp)return sp.arrayBuffer();throw e}}
async function minns(u,signal){const c=await KLADD,sp=c&&await c.match(u);if(sp)return sp;const r=await fetch(u,{signal});if(!r.ok)throw r.status;if(c)c.put(u,r.clone()).catch(()=>{});return r}
maplibregl.addProtocol('run',async(q,a)=>{const p=q.url.slice(6);return{data:p[0]==='t'?await kruta(p.slice(2),a.signal):await(await minns('https://tiles.openfreemap.org/fonts/'+p.slice(2),a.signal)).arrayBuffer()}});
// Trakten kring rundorna hämtas i förväg, så att kartan finns där även utan täckning
let forL=null;async function forhamta(){const R=routes[cur];if(!R||!R.line||forL===R.line||document.hidden||busy||navigator.onLine===false)return;forL=R.line;let a=180,b=90,c=-180,d=-90;for(const r of routes)for(const p of r.line){a=Math.min(a,p[0]);c=Math.max(c,p[0]);b=Math.min(b,p[1]);d=Math.max(d,p[1])}const L=[],Y=(q,n)=>{const r=q*Math.PI/180;return Math.floor((1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*n)};
 for(let z=9;z<15;z++){const n=2**z;for(let x=Math.floor((a-.01+180)/360*n);x<=Math.floor((c+.01+180)/360*n);x++)for(let y=Y(d+.006,n);y<=Y(b-.006,n);y++)L.push(z+'/'+x+'/'+y)}if(L.length>260)return;let i=0;await Promise.all([0,1,2].map(async()=>{while(i<L.length)try{await kruta(L[i++])}catch{}}))}
setInterval(forhamta,9e3);setTimeout(async()=>{const c=await KLADD;if(!c)return;const k=await c.keys();if(k.length>3500)for(const x of k.slice(0,900))c.delete(x)},3e4);
const map=new maplibregl.Map({container:'map',style:KARTA,center:[16.3665,56.664],zoom:12.5,attributionControl:false,dragRotate:true,pitchWithRotate:false,maxPitch:0});
window._map=map;
const empty={type:'FeatureCollection',features:[]};
// Mörkt läge följer telefonen. Marken behåller sina färger, bara nedtonade.
const natten=matchMedia('(prefers-color-scheme:dark)'),mork=()=>natten.matches,MORK={bg:'#17191a',text:'#ece9e2',halo:'#17191a'};
for(const[k,v]of[['bebyggt','#26292b'],['industri','#2f3335'],['aker','#463c1f'],['gras','#3b4c2a'],['plan','#445a30'],['kyrkogard','#36452c'],['skog','#1c4530'],['sand','#665b36'],['berg','#2b2b2a'],['planK','#5b7344'],['vatten','#15435a'],['strandlinje','#3a728b'],['back','#2f6682'],['jarnvag','#55554f'],['litenK midK storK gangK','#17191a'],['liten gang','#4c5154'],['mid','#5b6063'],['stor','#736c5a'],['grusvag stig grus grus2','#b08050'],['hojd','#7a5d3f'],['hus','#34383b'],['gatunamn','#b1aea6'],['vattennamn','#6db1cd'],['platser','#9bbd86'],['rt0 ty0 vagval0 led0 gata0','#17191a'],['gata1','#f4f2ec'],['gamla','#55524d'],['rtg','#7d4434'],['slojan','#17191a']])for(const i of k.split(' '))MORK[i]=v;
const LEDM={'#17724a':'#4fae80','#2159d6':'#7ba3ff','#6b665e':'#9a958b'},LJUS_=[],kantF=()=>mork()?'#17191a':'#fff';
function temat(){if(!ready)return;const vader_=!!markVar;if(vader_)stilla(false);
 if(!LJUS_.length)for(const l of map.getStyle().layers){const S=(p,v)=>LJUS_.push([l.id,p,map.getPaintProperty(l.id,p),v]),v=MORK[l.id];if(l.type==='background')S('background-color',v);else if(l.type==='fill'){if(l.id==='vatmark')S('fill-opacity',.16);else if(v)S('fill-color',v)}else if(l.type==='line'){if(/^led[1V]/.test(l.id))S('line-color','led');else if(v)S('line-color',v)}else if(l.type==='symbol'&&l.layout&&l.layout['text-field']){S('text-color',/^led/.test(l.id)?'led':v||MORK.text);S('text-halo-color',MORK.halo)}}
 const byt=t=>JSON.parse(JSON.stringify(t).replace(/#[0-9a-f]{6}/g,x=>LEDM[x]||x));
 for(const[i,p,a,b]of LJUS_)map.setPaintProperty(i,p,mork()?b==='led'?byt(a):b:a);
 nycklar();if(vader_)stilla(true);if(gatl)gatFarg();if(regnar)ritaSnart()}
map.on('style.load',()=>{
 const under=map.getLayer('gatunamn')?'gatunamn':undefined,L={'line-join':'round','line-cap':'round'};
 map.addSource('grus',{type:'geojson',data:empty,tolerance:.6});map.addSource('leder',{type:'geojson',data:empty,tolerance:.5});
 map.addLayer({id:'grus',type:'line',source:'grus',minzoom:11,maxzoom:14,layout:L,paint:{'line-color':'#94602f','line-width':['interpolate',['linear'],['zoom'],11,.6,14,1.5]}},under);
 map.addLayer({id:'grus2',type:'line',source:'grus',minzoom:14,filter:['==',['get','bred'],1],layout:L,paint:{'line-color':'#c79a6b','line-width':['interpolate',['linear'],['zoom'],14,1.6,17,8]}},under);
 const lw=(a,b,c)=>['interpolate',['linear'],['zoom'],10,a,13,b,16,c],col=['match',['get','t'],...Object.entries(LEDER).flat(),'#17724a'];
 map.addLayer({id:'led0',type:'line',source:'leder',layout:L,paint:{'line-color':'#fff','line-opacity':.9,'line-width':lw(3,5,8.5)}},under);
 map.addLayer({id:'led1',type:'line',source:'leder',layout:L,paint:{'line-color':col,'line-width':lw(1.6,2.8,5)}},under);
 map.addLayer({id:'ledV',type:'line',source:'leder',filter:['==',['get','i'],-1],layout:L,paint:{'line-color':col,'line-width':lw(4,7,11)}},under);
 map.addSource('gamla',{type:'geojson',data:empty});map.addLayer({id:'gamla',type:'line',source:'gamla',layout:{...L,visibility:'none'},paint:{'line-color':'#cbc7c0','line-width':['interpolate',['linear'],['zoom'],11,2.5,15,6]}},'led0');
 map.addSource('vagval',{type:'geojson',data:empty});map.addLayer({id:'vagval0',type:'line',source:'vagval',layout:L,paint:{'line-color':'#fff','line-width':['interpolate',['linear'],['zoom'],11,3,15,8]}},under);map.addLayer({id:'vagval1',type:'line',source:'vagval',filter:['==',['get','v'],-1],layout:L,paint:{'line-color':'#8b8780','line-width':['interpolate',['linear'],['zoom'],11,2,15,4],'line-dasharray':[0,2.2]}},under);map.addLayer({id:'vagval2',type:'line',source:'vagval',filter:['==',['get','v'],1],layout:L,paint:{'line-color':'#8b8780','line-width':['interpolate',['linear'],['zoom'],11,1.6,15,3.5]}},under);
 map.addSource('rt',{type:'geojson',data:empty,lineMetrics:true});
 map.addLayer({id:'slojan',type:'background',paint:{'background-color':'#fdfdfc','background-opacity':0,'background-opacity-transition':{duration:450}}},under);
 map.addLayer({id:'rt0',type:'line',source:'rt',layout:L,paint:{'line-color':'#fff','line-width':['interpolate',['linear'],['zoom'],11,8.5,15,12]}},under);
 map.addLayer({id:'rt1',type:'line',source:'rt',layout:L,paint:{'line-color':ACC,'line-width':['interpolate',['linear'],['zoom'],11,5,15,8]}},under);
 const c=document.createElement('canvas');c.width=c.height=48;const x=c.getContext('2d');x.lineCap=x.lineJoin='round';x.lineWidth=6;x.strokeStyle='#fff';x.beginPath();x.moveTo(19,14.5);x.lineTo(28.5,24);x.lineTo(19,33.5);x.stroke();
 map.addImage('pil',x.getImageData(0,0,48,48),{pixelRatio:2});
 map.addSource('gata',{type:'geojson',data:empty});map.addLayer({id:'gata0',type:'line',source:'gata',layout:L,paint:{'line-color':'#fff','line-width':['interpolate',['linear'],['zoom'],11,8,15,14]}});map.addLayer({id:'gata1',type:'line',source:'gata',layout:L,paint:{'line-color':'#141413','line-width':['interpolate',['linear'],['zoom'],11,4,15,8]}});
 map.addSource('ledp',{type:'geojson',data:empty});map.addLayer({id:'ledp',type:'symbol',source:'ledp',minzoom:11,maxzoom:13.6,layout:{'text-field':['get','n'],'text-font':['Noto Sans Bold'],'text-size':13,'text-anchor':'center','text-justify':'center','text-max-width':9,'text-padding':8},paint:{'text-color':col,'text-halo-color':'#fff','text-halo-width':2}});
 map.addLayer({id:'lednamn',type:'symbol',source:'leder',minzoom:13.6,filter:['!=',['get','n'],''],layout:{'symbol-placement':'line','symbol-spacing':260,'text-field':['get','n'],'text-font':['Noto Sans Bold'],'text-size':13,'text-rotation-alignment':'viewport','text-pitch-alignment':'viewport','text-max-width':9},paint:{'text-color':col,'text-halo-color':'#fff','text-halo-width':2}});
 map.addSource('rtg',{type:'geojson',data:empty});map.addLayer({id:'rtg',type:'line',source:'rtg',layout:L,paint:{'line-color':'#ffc2b1','line-width':['interpolate',['linear'],['zoom'],11,5,15,8]}},under);
 map.addSource('ty',{type:'geojson',data:empty});map.addSource('typ',{type:'geojson',data:empty});
 const tona={duration:450,delay:0},B=(a,b)=>['interpolate',['linear'],['zoom'],11,a,15,b];
 map.addLayer({id:'ty0',type:'line',source:'ty',filter:['==',['get','s'],1],layout:{'line-cap':'butt','line-join':'round'},paint:{'line-color':'#fff','line-width':B(6,9.5),'line-opacity':0,'line-opacity-transition':tona}},'rtg');
 map.addLayer({id:'ty1',type:'line',source:'ty',filter:['==',['get','s'],0],layout:L,paint:{'line-color':ACC,'line-width':B(5,8),'line-opacity':0,'line-opacity-transition':tona}},'rtg');
 map.addLayer({id:'ty2',type:'circle',source:'typ',paint:{'circle-color':ACC,'circle-radius':B(2.5,4),'circle-pitch-alignment':'map','circle-opacity':0,'circle-opacity-transition':tona}},'rtg');
 map.on('zoom',()=>{if(Math.abs(map.getZoom()-tyZ)>.25)prickar()});map.on('zoomend',()=>{if(Math.abs(map.getZoom()-tyZ)>.04)prickar()});
 map.addLayer({id:'pil',type:'symbol',source:'ty',filter:['==',['get','s'],0],layout:{'symbol-placement':'line','symbol-spacing':['interpolate',['linear'],['zoom'],11,64,15,44],'icon-size':['interpolate',['linear'],['zoom'],11,.55,13,.7,15,1],'icon-image':'pil','icon-allow-overlap':true,'icon-ignore-placement':true,'icon-rotation-alignment':'map'}});
 map.once('idle',()=>{const a=document.querySelector('.maplibregl-ctrl-attrib');a&&(a.classList.remove('maplibregl-compact-show'),a.removeAttribute('open'))});
 map.addImage('vat',RANDER,{pixelRatio:2});try{hojdkurvor(map)}catch(e){console.log('höjd',''+e)}
 ready=true;if(mork())temat();gamla();ritaVal();ritaLeder();ritaPlatser();grus();draw(!running);if(running)follow(true)});map.on('styleimagemissing',()=>{});
const lugnt=matchMedia('(prefers-reduced-motion:reduce)');
const el=(c,t='')=>{const d=document.createElement('div');d.className=c;d.textContent=t;return d};
const startM=new maplibregl.Marker({subpixelPositioning:true,element:el('st','Start'),draggable:true,anchor:'bottom',offset:[0,-15]});
startM.on('dragend',()=>{const p=startM.getLngLat();start=[p.lng,p.lat];manual=true;ask()});
const meM=new maplibregl.Marker({subpixelPositioning:true,element:el('me')});meM.getElement().style.zIndex=4;
const MJUK='cubic-bezier(.32,.72,0,1)',rors=(e,k,o)=>{if(!lugnt.matches&&e.animate)e.animate(k,{easing:MJUK,...o})};
const satt=m=>{if(!m._map)m.addTo(map)};let letarNu=false;const letar=()=>{const v=valjer;if(!v)say(sel.km+' km');letarNu=true;B.add('letar');$('len').setAttribute('aria-label','Letar rundor')};
const say=(a,b='',val=false)=>{if(!val&&letarNu){letarNu=false;B.remove('letar');$('len').removeAttribute('aria-label')}if(valjer&&!val)return;const L=$('len'),fore_=L.textContent,m=/^(\d+(?:,\d+)?)( .*km)$/.exec(a);L.className=m?'tal':'';L.textContent='';if(m){const s=document.createElement('b');s.textContent=m[1];L.append(s,m[2])}else L.textContent=a;$('info').textContent=b;rad();if(!val&&!running&&fore_&&fore_!==a)rors(L,[{opacity:.2,filter:'blur(4px)'},{opacity:1,filter:'blur(0)'}],{duration:380})};
const rad=()=>{const R=routes[cur],r=$('rad'),vis_=!running&&!valjer&&vald<0&&!!R&&R.soft!==undefined&&!$('info').textContent;r.hidden=!vis_;$('namn').textContent=vis_?namnet(R):'';if(!vis_)return;const a=sel.feel==='asfalt',p=Math.round(R.soft*100),v=a?100-p:p,h=`<b>${ikon(a?'asfalt':'grus')}${v}<small>%</small></b>`+(R.h?`<b>${ikon('backigt')}${R.h.upp}<small>m</small></b>`:'');if(r.dataset.h!==h){r.dataset.h=h;r.innerHTML=h;r.setAttribute('aria-label',`${v} % ${a?'asfalt':'grus'}`+(R.h?`, ${R.h.upp} meter stigning`:''))}};
const radH=()=>$('info').textContent||!$('rad').hidden;
const skelett=()=>{const C=$('cards');C.hidden=false;if(C.querySelector('.sken')){if(step===1)put(stops()[1],true);return}kortN=null;C.innerHTML='<button class="sken" tabindex="-1" aria-hidden="true"></button>'.repeat(4);if(step===1)put(stops()[1],true)};
const pct=v=>Math.round(v*100)+' % ';
// Första sökningen väntar in listan med slingor, högst sex sekunder
let vantar=true,vill=false,reserv=null;const slingorKlara=()=>{if(!vantar)return;vantar=false;if(vill)ask()};setTimeout(slingorKlara,6000);
function ask(){if(!start)return;busy=true;skelett();letar();if(vantar){vill=true;return}setEdit(false);startM.setLngLat(start);satt(startM);vader(start);worker.postMessage({t:'find',job:++job,lon:start[0],lat:start[1],...sel,vikt:vikter(),...valda()})}
function restore(){busy=true;worker.postMessage({t:'restore',job:++job,lon:routes[0].line[0][0],lat:routes[0].line[0][1],...sel,km:Math.max(sel.km,...routes.map(r=>r.km)),vikt:vikter(),...valda(),routes:routes.map(r=>({line:r.line,wp:r.wp}))})}
function dist(a,b){const k=Math.cos(a[1]*Math.PI/180);return Math.hypot((a[0]-b[0])*111.585*k,(a[1]-b[1])*111.335)}
// Google Maps tar högst nio punkter mellan start och mål, så rundan delas i tio lika långa bitar
const same=(a,b)=>a.km.toFixed(3)===b.km.toFixed(3)&&a.line.length===b.line.length&&(''+a.line[0])===(''+b.line[0]);
const isSaved=R=>saved.findIndex(s=>same(s.route,R));
const fit=R=>{if(kompass&&!editing)return;const b=new maplibregl.LngLatBounds();R.line.forEach(p=>b.extend(p));map.fitBounds(b,{padding:{top:84+topp_(),left:52,right:84,bottom:Math.min(vis,HH()*.66)+30},duration:passat?650:0,easing:t=>1-(1-t)**3});passat=true};let passat=false;
let ritar=0,sistRitad=null;
const strack=p=>{for(const [l,c] of [['rt0',kantF()],['rt1',ACC]])map.setPaintProperty(l,'line-gradient',p>=1?undefined:p<=0?['step',['line-progress'],'rgba(0,0,0,0)',1,'rgba(0,0,0,0)']:['step',['line-progress'],c,p,'rgba(0,0,0,0)']);visa(p>=1)};
let tyD=[],tyZ=0;
const visa=v=>{for(const [l,k] of [['ty0','line'],['ty1','line'],['ty2','circle']])map.setPaintProperty(l,k+'-opacity',v?1:0);map.setPaintProperty('pil','icon-opacity',v?1:0)};
// Delar rundan i grus och asfalt. Stumpar under 25 m räknas till det som ligger runt om.
function underlag(R){tyD=[];const F=[],c=langs(R),T=c[c.length-1],Y=[];for(const [l,s] of R.ytor||[[1,0]]){const q=Y[Y.length-1];if(q&&q[1]===s)q[0]+=l;else Y.push([l,s])}
 for(;Y.length>2;){let i=1;for(let k=1;k<Y.length-1;k++)if(Y[k][0]<Y[i][0])i=k;if(Y[i][0]>=.025)break;Y.splice(i-1,3,[Y[i-1][0]+Y[i][0]+Y[i+1][0],Y[i-1][1]])}
 const S=Y.reduce((a,x)=>a+x[0],0)||1,vid=x=>{let i=c.findIndex(z=>z>=x);if(i<1)i=i<0?c.length-1:1;const f=Math.max(0,Math.min(1,(x-c[i-1])/((c[i]-c[i-1])||1))),a=R.line[i-1],b=R.line[i];return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]};
 let d=0;for(const [l,s] of Y){const a=d/S*T,b=(d+l)/S*T;d+=l;const L=[vid(a),...R.line.filter((_,i)=>c[i]>a+.001&&c[i]<b-.001),vid(b)];F.push({type:'Feature',properties:{s:s?1:0},geometry:{type:'LineString',coordinates:L}});if(s)tyD.push(L)}
 map.getSource('ty').setData({type:'FeatureCollection',features:F});prickar()}
// Jämnt avstånd på skärmen, runda oavsett zoom. Där rundan går samma väg två gånger ritas prickarna en gång.
function prickar(){const z=tyZ=map.getZoom(),S=map.getSource('typ');if(!S)return;const w=Math.max(5,Math.min(8,5+(z-11)*.75)),lat=map.getCenter().lat*Math.PI/180,st=w*TAT*78.2715*Math.cos(lat)/2**z,F=[],G=new Map(),kx=111.32*Math.cos(lat),ky=111.32,ru=(x,y)=>Math.floor(x/st)+','+Math.floor(y/st);
 for(const L of tyD){let N=0;const P=L.map(p=>[p[0]*kx,p[1]*ky]);for(let i=1;i<P.length;i++)N+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);const n=Math.max(1,Math.round(N/st)),e=N/n;let m=e/2,d=0,fore=null;
  for(let i=1;i<P.length;i++){const [ax,ay]=P[i-1],[bx,by]=P[i],l=Math.hypot(bx-ax,by-ay);while(m<=d+l+1e-9&&l>0){const f=(m-d)/l,x=ax+(bx-ax)*f,y=ay+(by-ay)*f,cx=Math.floor(x/st),cy=Math.floor(y/st);let nara=false;for(let u=-1;u<2&&!nara;u++)for(let v=-1;v<2&&!nara;v++)for(const q of G.get((cx+u)+','+(cy+v))||[])if(q!==fore&&Math.hypot(q[0]-x,q[1]-y)<st*.72){nara=true;break}
    if(!nara){const q=[x,y],k=ru(x,y);G.has(k)?G.get(k).push(q):G.set(k,[q]);fore=q;F.push([x/kx,y/ky])}m+=e}d+=l}}
 S.setData({type:'Feature',properties:{},geometry:{type:'MultiPoint',coordinates:F}})}
const TAT=1.5;
function rita(R,anim){const me_=++ritar,S=map.getSource('rt');if(!R){sistRitad=null;S.setData(empty);tyD=[];map.getSource('ty').setData(empty);prickar();return}
 const ny=anim&&!lugnt.matches&&sistRitad!==R.line&&!document.hidden;sistRitad=R.line;strack(ny?0:1);underlag(R);S.setData({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:R.line}});if(!ny)return;
 const D=1000;let t0=0;const steg=t=>{if(me_!==ritar)return;t0=t0||t+90;const x=Math.max(0,Math.min(1,(t-t0)/D)),e=x<.5?4*x**3:1-(2-2*x)**3/2;strack(x>=1?1:Math.max(.0001,Math.min(.9999,e)));if(x<1)requestAnimationFrame(steg)};requestAnimationFrame(steg)}
function draw(f){
 const R=routes[cur];$('go').disabled=!R;for(const i of ['save','gpx'])$(i).style.visibility=R?'':'hidden';for(const i of ['flip'])$(i).style.display=R?'':'none';
 if(!ready)return;marks.forEach(m=>m.remove());marks=[];rita(R,f&&!running);if(!R)return;
 let d=0,n=1;for(let i=1;i<R.line.length;i++){const a=R.line[i-1],b=R.line[i],l=dist(a,b);while(d+l>=n&&n<R.km-.3){const f=(n-d)/l;const E=el('km');{const s=el('kmi',n);E.className='';E.append(s);s.className='km';s.style.animationDelay=f&&!running?(60+1000*(e=>e<.5?Math.cbrt(e/4):1-Math.cbrt(2*(1-e))/2)(n/R.km)|0)+'ms':'0s'}marks.push(new maplibregl.Marker({subpixelPositioning:true,element:E}).setLngLat([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]).addTo(map));n++}d+=l}
 startM.setLngLat(R.line[0]);satt(startM);startM.getElement().style.zIndex=2;markera();krock();grepp();
  if(running)framme();else say(num(R.km),'');cards();rad();kurv();hall();hojder(R);visaHojd();if(step<3)put(stops()[step],true);
 const s=isSaved(R)>=0;$('save').className=s?'i on':'i';$('save').setAttribute('aria-label',s?'Ta bort från sparade':'Spara rundan');$('save').querySelector('path').setAttribute('fill',s?'currentColor':'none');
 near();fyll();if(f)fit(R)}
const info=R=>{if(R.soft===undefined)return'';const p=Math.round(R.soft*100);return p+' % grus, '+(100-p)+' % asfalt'},fakt=R=>{if(R.delar)return utanKm(R.slinga)+(R.varv>1?`, ${R.varv} varv på ${ett(R.delar[1])} km`:`, ${ett(R.delar[1])} km slinga`);const a={vatten:pct(R.water)+'vatten',tyst:pct(R.quiet)+'lugnt',upplyst:pct(R.lit)+'upplyst',land:pct(R.natur||0)+'natur',skog:pct(R.skog||0)+'skog',led:pct(R.led||0)+'led'}[sel.feel];return a||pct(R.soft)+'grus'};
const LG=new WeakMap(),langs=R=>{const o=LG.get(R.line);if(o)return o;const c=[0];for(let i=1;i<R.line.length;i++)c.push(c[i-1]+dist(R.line[i-1],R.line[i]));LG.set(R.line,c);return c};
// Förslagen som kort med rundans form
let kortN=null,nyT=0;
const kortText=R=>[num(R.km),namnet(R),info(R)].filter(Boolean).join(', ');
// Formen förenklas och hörnen rundas, så att den är lugn i liten storlek
const glesa=(P,e)=>{if(P.length<3)return P;const [x1,y1]=P[0],[x2,y2]=P[P.length-1],L=Math.hypot(x2-x1,y2-y1);let m=0,k=0;for(let i=1;i<P.length-1;i++){const [x,y]=P[i],d=L<1e-6?Math.hypot(x-x1,y-y1):Math.abs((y2-y1)*x-(x2-x1)*y+x2*y1-y2*x1)/L;if(d>m){m=d;k=i}}return m<=e?[P[0],P[P.length-1]]:glesa(P.slice(0,k+1),e).slice(0,-1).concat(glesa(P.slice(k),e))};
const mjukt=P=>{const p=glesa(P,.45),f=v=>v.toFixed(1);if(p.length<2)return'';let d='M'+f(p[0][0])+' '+f(p[0][1]);for(let i=1;i<p.length-1;i++)d+='L'+f(p[i][0])+' '+f(p[i][1]);const z=p[p.length-1];return d+'L'+f(z[0])+' '+f(z[1])};
const mittI=(C,b,mjuk)=>C.scrollTo({left:b.offsetLeft-(C.clientWidth-b.offsetWidth)/2,behavior:mjuk&&!lugnt.matches?'smooth':'auto'});
function cards(){const C=$('cards'),L=routes.map(R=>R.line);C.hidden=!routes.length;
 if(kortN&&kortN.length===L.length&&L.every((l,i)=>l===kortN[i])){routes.forEach((R,i)=>{const b=C.children[i];b.classList.toggle('c',i===cur);b.setAttribute('aria-pressed',i===cur);b.setAttribute('aria-label',kortText(R));if(b.lastChild.textContent!==namnet(R)){b.lastChild.textContent=namnet(R);rors(b.lastChild,[{opacity:0},{opacity:1}],{duration:300})}});return}
 const ny=!kortN,sl=C.scrollLeft;kortN=L;C.textContent='';C.classList.toggle('nya',ny);clearTimeout(nyT);if(ny)nyT=setTimeout(()=>C.classList.remove('nya'),1600);
 routes.forEach((R,i)=>{const k=Math.cos(R.line[0][1]*Math.PI/180),X=R.line.map(p=>p[0]*k),Y=R.line.map(p=>-p[1]),x0=Math.min(...X),y0=Math.min(...Y),w=Math.max(...X)-x0,h=Math.max(...Y)-y0,s=Math.min(52/w,42/h);
 const Q=X.map((x,j)=>[(x-x0)*s+(56-w*s)/2,(Y[j]-y0)*s+(46-h*s)/2]),bana=(a,z)=>mjukt(Q.slice(a,z+1));
 let v=bana(0,Q.length-1),u='';if(R.delar&&R.delar[0]+R.delar[2]>.15){const c=langs(R),a=c.findIndex(x=>x>=R.delar[0]),z=c.findIndex(x=>x>=R.km-R.delar[2]);u=bana(0,a)+bana(z<0?Q.length-1:z,Q.length-1);v=bana(a,z<0?Q.length-1:z)}
 const b=document.createElement('button');b.className=i===cur?'c':'';b.style.setProperty('--i',i);b.setAttribute('aria-pressed',i===cur);b.innerHTML=`<svg viewBox="0 0 56 46" aria-hidden="true"><path class="vag" pathLength="1" d="${u}"/><path pathLength="1" d="${v}"/><circle cx="${Q[0][0].toFixed(1)}" cy="${Q[0][1].toFixed(1)}" r="3.2"/></svg><span></span>`;b.lastChild.textContent=namnet(R);if(R.delar)b.classList.add('via');b.setAttribute('aria-label',kortText(R));
 b.onclick=()=>{if(busy||i===cur)return;setEdit(false);cur=i;draw(true);keep();mittI(C,b,true)};C.append(b)});if(ny&&cur&&C.children[cur])mittI(C,C.children[cur]);else C.scrollLeft=ny?0:sl}
// Redigera: håll på rundan för att gå in, bocken för att bli klar
let fore=1;
function setEdit(pa){if(pa&&regnar)visaRegn(false);if(pa&&gatl)visaGator(false);if(pa&&!editing){fore=step;editing=true;stallKompass(false);worker.postMessage({t:'klar'});B.add('editing');to(0);grepp()}else if(!pa&&editing){editing=false;B.remove('editing')}angra=0;near()}
// Dagens runda: vind, ljus, längd och det du valt avgör vilken som ligger först
let VD=null,VT=0,VP='';
let RD=null,RT=0,RP='';
async function radar(p){const f=x=>(Math.round(x*20)/20).toFixed(2),k=f(p[1])+','+f(p[0]);if(k===RP&&Date.now()-RT<3e5)return;const [la,lo]=k.split(',');if(k!==RP)RD=null;RP=k;RT=Date.now();try{const c=new AbortController();setTimeout(()=>c.abort(),8000);const r=await fetch(`https://api.met.no/weatherapi/nowcast/2.0/complete?lat=${la}&lon=${lo}`,{signal:c.signal});if(!r.ok)throw 0;const q=(await r.json()).properties,d=q.timeseries[0].data.instant.details;if(k!==RP)return;RD={temp:d.air_temperature,kanns:d.apparent_air_temperature,fukt:d.relative_humidity,r:q.meta.radar_coverage==='ok'?q.timeseries.map(x=>[Date.parse(x.time),x.data.instant.details.precipitation_rate||0]):null};fyll();symbolen()}catch{RT=Date.now()-24e4}}
setInterval(()=>{if(!document.hidden&&start&&!running)radar(start)},6e4);
// Regn de närmaste två timmarna: hur mycket, och när
// Solens upp- och nedgång för en dag, när prognosen saknar dem
function soltid(la,lo,t){const r=Math.PI/180,n=Math.floor(t/864e5)-10957.5+.5-lo/360,M=(357.5291+.98560028*n)%360,C=1.9148*Math.sin(M*r)+.02*Math.sin(2*M*r),L=(M+C+282.9372)%360,z=n+.0053*Math.sin(M*r)-.0069*Math.sin(2*L*r),d=Math.asin(Math.sin(L*r)*Math.sin(23.44*r)),c=(Math.sin(-.833*r)-Math.sin(la*r)*Math.sin(d))/(Math.cos(la*r)*Math.cos(d)),w=Math.acos(Math.max(-1,Math.min(1,c)))/r/360,T=x=>(x+10957.5)*864e5;return[T(z-w),T(z+w)]}
const hamta=(u,ms)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);return fetch(u,{signal:c.signal}).then(r=>{if(!r.ok)throw r.status;return r.json()}).finally(()=>clearTimeout(t))};
async function prognosA(la,lo){const j=await hamta(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&current=wind_speed_10m,wind_direction_10m,temperature_2m,apparent_temperature&minutely_15=precipitation&forecast_minutely_15=9&hourly=temperature_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m&forecast_hours=52&daily=sunrise,sunset&forecast_days=4&timezone=auto&timeformat=unixtime&wind_speed_unit=ms`,15e3);let VD;VD={v:j.current.wind_speed_10m,fran:j.current.wind_direction_10m,upp:j.daily.sunrise.map(x=>x*1e3),ner:j.daily.sunset.map(x=>x*1e3)};if(j.hourly)VD.tim=j.hourly.time.map((t,i)=>{const h=j.hourly;return{t:t*1e3,temp:h.temperature_2m[i],kanns:h.apparent_temperature[i],mm:h.precipitation[i]||0,kod:h.weather_code[i],v:h.wind_speed_10m[i],fran:h.wind_direction_10m[i]}});if(j.minutely_15)VD.prog={temp:j.current.temperature_2m,kanns:j.current.apparent_temperature,r:j.minutely_15.time.map((t,i)=>[t*1e3,(j.minutely_15.precipitation[i]||0)*4])};return VD}
async function prognosB(la,lo){const q=(await hamta(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${la}&lon=${lo}`,15e3)).properties.timeseries,tim=[];let mm=0;for(const x of q){const n=x.data.next_1_hours;if(!n)break;const d=x.data.instant.details,T=d.air_temperature,v=d.wind_speed,s=n.summary.symbol_code,k=v*3.6;tim.push({t:Date.parse(x.time),temp:T,kanns:T<10&&k>4.8?Math.min(T,13.12+.6215*T+(.3965*T-11.37)*k**.16):T,mm,kod:/fog/.test(s)?45:/rain|sleet|snow/.test(s)?61:/clearsky/.test(s)?0:/fair|partly/.test(s)?2:3,v,fran:d.wind_from_direction});mm=n.details.precipitation_amount||0}if(!tim.length)throw 0;const S=[-1,0,1,2,3].map(i=>soltid(+la,+lo,Date.now()+i*864e5));return{v:tim[0].v,fran:tim[0].fran,upp:S.map(x=>x[0]),ner:S.map(x=>x[1]),tim}}
const kyla=(T,v)=>{const k=v*3.6;return T<10&&k>4.8?Math.min(T,13.12+.6215*T+(.3965*T-11.37)*k**.16):T};
async function prognosS(la,lo){const pr=punktRegn(+lo,+la),q=(await hamta(`https://opendata-download-metfcst.smhi.se/api/category/snow1g/version/1/geotype/point/lon/${lo}/lat/${la}/data.json`,12e3)).timeSeries,tim=[];for(const x of q){const d=x.data,t=Date.parse(x.time),s=d.symbol_code,z=v=>v===undefined||v>=9999?0:v;if(tim.length&&t-tim[tim.length-1].t>36e5+1)break;tim.push({t,temp:d.air_temperature,kanns:kyla(d.air_temperature,d.wind_speed),mm:z(d.precipitation_amount_mean),sann:z(d.probability_of_precipitation),kod:s===1?0:s<5?2:s<7?3:s===7?45:3,v:d.wind_speed,fran:d.wind_from_direction})}if(tim.length<12)throw 0;const PR=await pr;if(PR)for(const x of tim){const m=PR.get(Math.round(x.t/36e5));if(m!==undefined)x.mm=(x.mm+m)/2}const S=[-1,0,1,2,3].map(i=>soltid(+la,+lo,Date.now()+i*864e5));return{v:tim[0].v,fran:tim[0].fran,upp:S.map(x=>x[0]),ner:S.map(x=>x[1]),tim}}
let VQ='',VN=0,VF=false;
async function vader(p){if(!p)return;radar(p).then(hamtaRegn);const k=p[1].toFixed(1)+','+p[0].toFixed(1);if(VD&&k===VP&&Date.now()-VT<18e5||VQ===k)return;VQ=k;const [la,lo]=k.split(','),satt=(V_,t)=>{if(VQ!==k&&VQ)return;VD=V_;VT=t;VP=k;VF=false;VN=0;fyll();if(regnar){const L=$('rlin'),still=L.scrollLeft<2;if(still||!L.classList.contains('dygn')){linjalen();if(still)L.scrollLeft=0}visaTid()}};let klar=false;
 const A=(snoHar([+lo,+la])?prognosS(la,lo).catch(()=>prognosA(la,lo)):prognosA(la,lo)).then(v=>{klar=true;satt(v,Date.now())}),B=new Promise(r=>setTimeout(r,2500)).then(()=>{if(klar)return;return prognosB(la,lo).then(v=>{if(!klar)satt(v,Date.now()-9e5)})});
 const r=await Promise.allSettled([A,B]);if(VQ===k)VQ='';if(r[0].status==='rejected'&&(r[1].status==='rejected')){if(k!==VP)VD=null;VF=true;if(regnar)linjalen();if(VN++<5)setTimeout(()=>vader(start||me||p),[2e3,5e3,12e3,3e4,6e4][VN-1])}}
const natt=t=>!!VD&&!VD.upp.some((u,i)=>t>=u&&t<=VD.ner[i]),morkt=R=>natt(Date.now())||natt(Date.now()+R.km*3e5);
// 1 = motvind ut och medvind hem, -1 = tvärtom
const medvind=(R,fran=VD.fran)=>{const c=langs(R),T=c[c.length-1];let a=0;for(let i=1;i<c.length;i++){const p=R.line[i-1],q=R.line[i],h=Math.atan2((q[0]-p[0])*Math.cos(p[1]*Math.PI/180),q[1]-p[1]);a+=(c[i]-c[i-1])*Math.cos(h-fran*Math.PI/180)*(c[i]<T/2?1:-1)}return a/T};
const VAL={vatten:['water','mest vatten'],tyst:['quiet','lugnast'],upplyst:['lit','mest upplyst'],land:['natur','mest natur'],skog:['skog','mest skog'],led:['led','mest led'],grus:['soft','mest grus'],asfalt:['hart','mest asfalt'],backigt:['kup','mest backar']};
function basta(L){const [f,ord]=VAL[sel.feel]||VAL.land,blast=VD&&VD.v>=3.4,topp=k=>Math.max(...L.map(R=>R[k]||0));for(const R of L){R.hart=1-R.soft;R.kup=R.h?Math.min(1.5,R.h.upp/R.km/8):0}
 L.forEach((R,i)=>{let a=0;if(blast){a=medvind(R);if(a<-.05){vand(R);worker.postMessage({t:'flip',r:i});a=-a}}const m=morkt(R),S=[];if(R.delar)S.push(utanKm(R.slinga));if(R[f]>.25&&R[f]===topp(f))S.push(ord);if(m&&R.lit>.4&&R.lit===topp('lit')&&!S.includes('mest upplyst'))S.push('mest upplyst');if(a>.2)S.push('medvind hem');if(keys.length&&sel.streets==='nya'&&R.fresh>.7)0;R.skal=S.slice(0,2);
  R.po=(R[f]||0)+(blast?a*.4*Math.min(1,VD.v/8):0)+(m?(R.lit||0)*.5:0)+(keys.length?(R.fresh||0)*.3:0)-Math.abs(R.km-sel.km)/sel.km*1.2+(R.delar?.1:0)-(R.varv>1?1:0)-(1-(R.quiet??1))*.6});
 const o=L.map((_,i)=>i).sort((a,b)=>L[b].po-L[a].po).slice(0,8);worker.postMessage({t:'ordna',o});return o.map(i=>L[i])}
// Prickar längs rundan visar var man kan ta tag
function grepp(){const R=routes[cur];if(!R||!editing)return;const c=langs(R),T=c[c.length-1],n=Math.max(5,Math.min(9,Math.round(T/1.2)));for(let i=1;i<n;i++){const j=c.findIndex(x=>x>=T*i/n),f=(T*i/n-c[j-1])/((c[j]-c[j-1])||1),a=R.line[j-1],b=R.line[j];marks.push(new maplibregl.Marker({subpixelPositioning:true,element:el('grepp')}).setLngLat([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]).addTo(map))}}
$('klar').onclick=()=>{if(busy)return;setEdit(false);to(fore);draw(true);keep()};
worker.onmessage=({data:m})=>{if(m.t==='gata'){gataSvar(m);return}if(m.t==='stigar'){gatorKlara(m);return}if(m.job!==job)return;
 if(m.t==='fel'){busy=false;console.log(m.detail);if(reserv){routes=reserv;reserv=null;cur=0;draw(true);return}if(!routes.length||letarNu){routes=[];draw();say(m.text)}return}
 if(m.t==='nej'){busy=false;sistRitad=null;draw();return}
 if(m.t==='restored'){busy=false;m.routes.forEach((r,i)=>{if(r&&routes[i])Object.assign(routes[i],{...r,line:routes[i].line,wp:routes[i].wp,delar:routes[i].delar,varv:routes[i].varv,slinga:routes[i].slinga,h:routes[i].h})});draw();keep();arrive();return}
 if(m.t==='routes'){const J=job;Promise.race([Promise.all([vader(start),...(sel.feel==='backigt'?m.routes.map(hojder):[])]),new Promise(o=>setTimeout(o,sel.feel==='backigt'?5000:1500))]).then(()=>{if(J!==job)return;busy=false;reserv=null;routes=basta(m.routes);cur=0;draw(true);keep()});return}
 if(m.t==='edit'){routes[m.r]=m.route;m.route.ed=true;namnge();if(m.r===cur){angra=m.left;busy=false;sistRitad=m.route.line;draw()}keep()}};
const vand=R=>{R.line.reverse();R.wp.reverse();if(R.delar)R.delar.reverse();if(R.ytor)R.ytor=R.ytor.slice().reverse();if(R.h)R.h={...R.h,p:R.h.p.slice().reverse()};if(R.skal)R.skal=R.skal.filter(x=>x!=='medvind hem');LG.delete(R.line)};
$('flip').onclick=()=>{const R=routes[cur];if(busy||!R)return;const i=isSaved(R);vand(R);if(i>=0&&saved[i].route!==R){saved[i].route=JSON.parse(JSON.stringify(R));kv.set('saved',saved)}worker.postMessage({t:'flip',r:cur});draw();keep()};
$('loc').onclick=()=>{touched=0;locate();if(me)map.easeTo({center:me,zoom:Math.max(map.getZoom(),15),offset:[0,-vis/2],duration:600});};
// Leder och slingor
let leder=[],vald=-1;
const L0=l=>l.g.reduce((a,p)=>a.concat(p),[]);
function ritaLeder(){if(!ready||!leder.length)return;map.getSource('leder').setData({type:'FeatureCollection',features:leder.map((l,i)=>({type:'Feature',properties:{i,n:l.n,t:l.t},geometry:{type:'MultiLineString',coordinates:l.g}}))});
 const F=[];leder.forEach((l,i)=>{if(!l.n||l.t==='mtb')return;let d=0,n=l.km?l.km/3:1;for(const g of l.g)for(let j=1;j<g.length;j++){d+=dist(g[j-1],g[j]);if(d>=n){F.push({type:'Feature',properties:{n:l.n,t:l.t,i},geometry:{type:'Point',coordinates:g[j]}});n=l.km?1e9:d+2.5}}});map.getSource('ledp').setData({type:'FeatureCollection',features:F})}
// meter till närmaste punkt på linjen, och var den ligger
function narmast(l,p){let m=1e9,at=null;const k=111.585*Math.cos(p[1]*Math.PI/180);for(const g of l.g)for(let i=1;i<g.length;i++){const ax=(g[i-1][0]-p[0])*k,ay=(g[i-1][1]-p[1])*111.335,bx=(g[i][0]-p[0])*k,by=(g[i][1]-p[1])*111.335,L=(bx-ax)**2+(by-ay)**2,t=L?Math.max(0,Math.min(1,-(ax*(bx-ax)+ay*(by-ay))/L)):0,x=ax+t*(bx-ax),y=ay+t*(by-ay),d=Math.hypot(x,y);if(d<m){m=d;at=[p[0]+x/k,p[1]+y/111.335]}}return[m,at]}
const snygg=n=>n.replace(/,?\s*(\d+(?:[.,]\d+)?)\s*km\b/i,' $1 km').replace(/(\d)\.(\d)/,'$1,$2').trim(),utanKm=n=>n.replace(/[,\s(]*\d+(?:[.,]\d+)?\s*km\b\)?/i,'').trim()||n;
const ledText=l=>l.n?snygg(l.n):{vandring:'Vandringsled',motion:'Motionsspår',mtb:'Mtb-spår'}[l.t];
function valj(i,visa){vald=i;if(ready)map.setFilter('ledV',['==',['get','i'],i]);if(i<0){near();return}const l=leder[i];if(visa){const b=new maplibregl.LngLatBounds();L0(l).forEach(p=>b.extend(p));const p=me||start;if(!l.km&&p){const a=narmast(l,p)[1];map.easeTo({center:a,zoom:12.5,offset:[0,-vis/2]})}else map.fitBounds(b,{padding:{top:60,left:40,right:78,bottom:vis+70},duration:500})}touched=Date.now();near()}
// Slingan blir en runda från där du är: dit, runt och hem
function springSlinga(){const i=vald;if(!leder[i])return;if(me)start=me;manual=guess=false;busy=true;setEdit(false);skelett();letar();valj(-1);to(1);worker.postMessage({t:'slinga',job:++job,i,lon:start[0],lat:start[1],...sel,vikt:vikter(),...valda()})}
// Grusvägar och stigar syns även när man är utzoomad. Kartrutorna är samma som rundorna räknas på.
const gr=new Map();let gi=null;
async function grus(){if(!ready||map.getZoom()<11||map.getZoom()>16)return;try{gi=gi||new Set(await(await dfil('index.json')).json());const b=map.getBounds(),new_=[];for(let y=Math.floor(b.getSouth()/.05);y<=Math.floor(b.getNorth()/.05);y++)for(let x=Math.floor(b.getWest()/.1);x<=Math.floor(b.getEast()/.1);x++){const k=y+'_'+x;if(gi.has(k)&&!gr.has(k)){gr.set(k,null);new_.push(k)}}
 if(!new_.length||new_.length>40){if(new_.length>40)new_.forEach(k=>gr.delete(k));return}
 await Promise.all(new_.map(async k=>{try{const a=await(await dfil(k+'.json')).json(),G=[],H=[];for(const w of a){if(!(w[1]&1)||w[0]>12)continue;let x=w[2],y=w[3];const l=[[x/1e6,y/1e6]];for(let i=4;i<w.length;i+=2){x+=w[i];y+=w[i+1];l.push([x/1e6,y/1e6])}(w[0]>5?H:G).push(l)}gr.set(k,[G,H])}catch{gr.delete(k)}}));
 map.getSource('grus').setData({type:'FeatureCollection',features:[...gr.values()].filter(Boolean).flatMap(x=>x.map((g,i)=>({type:'Feature',properties:{bred:i},geometry:{type:'MultiLineString',coordinates:g}})))})}catch(e){console.log('grus',''+e)}}
let gt=0;map.on('moveend',()=>{clearTimeout(gt);gt=setTimeout(grus,350)});
// Enkelt tryck väljer en led, men väntar så att dubbeltryck kan zooma
let tryck=0,tyst=0;map.on('click',e=>{clearTimeout(tryck);if(Date.now()-tyst<600)return;if(editing||!map.getLayer('led1'))return;const p=e.point;tryck=setTimeout(()=>{if(map.isZooming())return;if(gatl){if(gM)return;const a=map.queryRenderedFeatures([[p.x-14,p.y-14],[p.x+14,p.y+14]],{layers:['sprungit']});if(a.length)gataVid(p);return}if(regnar)return;const a=map.queryRenderedFeatures([[p.x-12,p.y-12],[p.x+12,p.y+12]],{layers:['led1']});if(a.length)valj(a[0].properties.i);else if(vald>=0&&ledNu<0)valj(-1)},320)});map.on('dblclick',()=>clearTimeout(tryck));map.on('zoomstart',()=>clearTimeout(tryck));
dfil('leder.json').then(r=>r.ok?r.json():[]).then(l=>{leder=l;worker.postMessage({t:'slingor',l:l.map((x,i)=>({...x,i})).filter(x=>x.rund&&x.t!=='mtb'&&x.km>=.6)});slingorKlara();ritaLeder();fyll();paLed()})
.catch(()=>slingorKlara());
// Står du på en led när du springer visas namnet, och leden lyser upp
let ledNu=-1;
function paLed(){let b=-1,bd=.035;if(me&&running)leder.forEach((l,i)=>{if(l.t==='mtb')return;const d=narmast(l,me)[0];if(d<bd){bd=d;b=i}});if(b===ledNu)return;const f=ledNu;ledNu=b;if(b>=0){if(ready)map.setFilter('ledV',['==',['get','i'],b]);vald=b;framme()}else if(routes[cur]){if(running)framme();if(vald===f)valj(-1)}}
// Sparade rundor
$('save').onclick=async()=>{const R=routes[cur];if(!R)return;const i=isSaved(R);if(i>=0)saved.splice(i,1);else saved.unshift({at:Date.now(),sel:{...sel},route:JSON.parse(JSON.stringify(R))});const ok=await kv.set('saved',saved);draw();if(!ok)say('Kunde inte spara på telefonen')};
// Historik är ett läge, som vädret: kartan visar gatorna du sprungit och panelen dras upp för staplar och lista. Filtret styr båda.
const stangHistorik=()=>{if(gatl)visaGator(false)};
const FI0={ar:0,man:-1,langd:'',plats:'',yta:'',ord:'nyast'},FI={...FI0};let fiOppen=false;
const ORTER={Kalmar:[15.9,56.35,16.9,57.05],Stockholm:[17.5,59,18.7,59.65]},ortAv=s=>{const p=s.l&&s.l[0];if(!p)return'';for(const o in ORTER){const b=ORTER[o];if(p[0]>b[0]&&p[0]<b[2]&&p[1]>b[1]&&p[1]<b[3])return o}return'Andra platser'};
const FGR={ord:[['nyast','Nyast'],['langst','Längst'],['snabbast','Snabbast']],langd:[['0','Under 5 km',s=>s.km<5],['5','5 till 10 km',s=>s.km>=5&&s.km<10],['10','10 till 15 km',s=>s.km>=10&&s.km<15],['15','Över 15 km',s=>s.km>=15]],plats:['Kalmar','Stockholm','Andra platser'].map(o=>[o,o,s=>ortAv(s)===o]),yta:[['grus','Grus',s=>s.y&&s.y[1]>s.y[0]*.5],['asfalt','Asfalt',s=>s.y&&s.y[1]<=s.y[0]*.5],['natur','Natur',s=>s.y&&s.y[2]>s.y[0]*.5],['vatten','Vatten',s=>s.y&&s.y[3]>s.y[0]*.35]]};
const filtrera=(utan='')=>logg.filter(s=>{const d=new Date(s.at);if(FI.ar&&d.getFullYear()!==FI.ar)return false;if(utan!=='man'&&FI.man>=0&&(FI.ar?d.getMonth():d.getFullYear())!==FI.man)return false;for(const g of['langd','plats','yta'])if(FI[g]&&!FGR[g].find(x=>x[0]===FI[g])[2](s))return false;return true});
const summa=L=>L.reduce((a,s)=>a+s.km,0),heltal=x=>Math.round(x).toLocaleString('sv-SE').replace(/\s/g,'\u202f'),stort=x=>x<100?num(x):heltal(x)+' km';
const flik=(t,pa,f)=>{const b=document.createElement('button');b.innerHTML=t;b.setAttribute('aria-pressed',!!pa);b.onclick=f;return b};
// Toppen: år, filter och det viktigaste. Syns med panelen halvvägs uppe.
function gatTopp(L,g){const T=$('gtopp'),sl=T.querySelector('.flikar')?.scrollLeft||0,ar=[...new Set(logg.map(s=>new Date(s.at).getFullYear()))].sort((a,b)=>b-a);T.textContent='';if(!logg.length)return;const F=el('flikar'),satt=(k,v)=>()=>{FI[k]=v;if(k==='ar')FI.man=-1;gatNy()};
 const fi=flik('<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M4 7.500h8.500M18.500 7.500H20M4 16.500h1.500M11.500 16.500H20"/><circle cx="15.500" cy="7.500" r="2.900"/><circle cx="8.500" cy="16.500" r="2.900"/></svg>',fiOppen,()=>{fiOppen=!fiOppen;gatTopp(L,g);if(step<3)to(1)});fi.className='fi'+(FI.langd||FI.plats||FI.yta||FI.ord!=='nyast'?' har_':'');fi.setAttribute('aria-label','Filter');F.append(fi);if(ar.length>1)F.append(flik('Alla år',!FI.ar,satt('ar',0)));for(const a of ar)F.append(flik(a,FI.ar===a,satt('ar',a)));T.append(F);F.scrollLeft=sl;
 if(fiOppen){const G=el('grupper');for(const k in FGR){const O=FGR[k].filter(x=>!x[2]||logg.some(x[2]));if(O.length<2&&!FI[k])continue;const R=el('flikar');for(const[v,t]of O)R.append(flik(t,FI[k]===v,satt(k,FI[k]===v?FI0[k]:v)));G.append(R)}T.append(G)}
 const C=el('rut'),cell=(a,b,u)=>{const c=el('cell'),x=document.createElement('span'),y=document.createElement('b');x.textContent=a;tal(y,b);if(u){const m=document.createElement('small');m.textContent=u;y.append(m)}c.append(x,y);C.append(c);return c};cell('Rundor',heltal(L.length));if(g&&g.max>1){const c=cell('Mest sprungna gatan',heltal(g.max),' gånger');c.style.cursor='pointer';c.onclick=()=>{let B_=null;for(const f of g.geo.features)if(f.properties.n>=g.max*.97)for(const p of f.geometry.coordinates.flat(f.geometry.type==='LineString'?0:1))B_?B_.extend(p):B_=new maplibregl.LngLatBounds(p,p);if(B_){to(1);map.fitBounds(B_,{padding:{top:120,left:60,right:90,bottom:vis+50},maxZoom:14.5,duration:900})}}}else if(L.length)cell('Tempo',klocka(L.reduce((a,s)=>a+s.s,0)/summa(L)),' per km');T.append(C);tal($('rkl'),stort(summa(L)))}
let gatG=null;function gatNy(){const L=filtrera();gataBort();gatG=Sprungit.karta(true,L);gatTopp(L,gatG);historik();if(step<3)to(1);else $('body').scrollTop=0}
let gFore=1;function visaGator(pa){if(pa===gatl||!ready)return;if(pa){if(regnar)visaRegn(false);if(valjer)nyRunda(false);if(editing)setEdit(false);if(vald>=0&&!running)$('stang').click();legend(false);gataBort();gFore=Math.min(step,2)}else{gataBort();ruttSyns(true);stilla(false)}
 helT=Date.now()+900;B.add('byter');gatl=pa;B.toggle('vader',pa);B.toggle('gatl',pa);$('peek').offsetHeight;requestAnimationFrame(()=>requestAnimationFrame(()=>B.remove('byter')));$('his').className=pa?'on':'';$('his').setAttribute('aria-pressed',pa);$('gv').hidden=!pa;for(const e of pa?[$('rkl'),$('gv')]:[$('val'),$('peek'),$('men'),$('plan'),$('rest'),$('kn')])if(e.animate)e.animate([{opacity:0},{}],{duration:380,easing:'ease-out'});near();
 if(pa){stilla(true);ruttSyns(false);Object.assign(FI,FI0);fiOppen=false;step=1;list();gatNy();to(logg.length?1:3);gatVy()}
 else{Sprungit.karta(false);map.setPadding({top:0,bottom:0,left:0,right:0});to(gFore,true)}}
// Rundan släcks helt när den tonat bort, även om den ritas om under tiden
let ruttT=0,ruttV=null;function ruttSyns(pa){clearTimeout(ruttT);const satt=()=>{if(pa){if(ruttV)for(const[l,v]of ruttV)map.setLayoutProperty(l,'visibility',v);ruttV=null}else if(!ruttV){ruttV=RUTT.filter(l=>map.getLayer(l)).map(l=>[l,map.getLayoutProperty(l,'visibility')||'visible']);for(const[l]of ruttV)map.setLayoutProperty(l,'visibility','none')}};pa?satt():ruttT=setTimeout(satt,430)}
function gatVy(){const p=start||me,c=p||map.getCenter().toArray();if(logg.length){const n=logg.some(s=>s.l&&s.l[0]&&dist(s.l[0],c)<12)?c:(logg.find(s=>s.l&&s.l[0])||{l:[c]}).l[0];map.easeTo({center:n,zoom:12.1,bearing:0,padding:{top:topp_()+20,bottom:Math.min(vis,HH()*.5),left:0,right:0},duration:800,easing:t=>1-(1-t)**3})}}
const N_2=a=>"'"+String(a).slice(2);let gatRull=()=>{};b0.addEventListener('scroll',()=>{if(gatl)gatRull()},{passive:true});
function historik(){const H=$('hin');H.textContent='';if(!logg.length){const p=document.createElement('p');p.textContent='Rundor du springer hamnar här.';H.append(p);tal($('rkl'),'0 km');return}
 const L=filtrera(),kort=t=>new Date(t).toLocaleDateString('sv-SE',{day:'numeric',month:'short'}).replace('.',''),langt=t=>new Date(t).toLocaleDateString('sv-SE',{day:'numeric',month:'short',year:'numeric'}).replace('.','');
 // Staplar: årets månader, eller alla år. Tryck på en för att bara se den.
 {const A=filtrera('man'),nu=new Date(),N=FI.ar?[...'JFMAMJJASOND'].map((t,i)=>[t,i]):[...new Set(logg.map(s=>new Date(s.at).getFullYear()))].sort((a,b)=>a-b).slice(-12).map(a=>[N_2(a),a]),K=new Map();for(const s of A){const d=new Date(s.at),k=FI.ar?d.getMonth():d.getFullYear();K.set(k,(K.get(k)||0)+s.km)}const mx=Math.max(1,...K.values());if(N.length>1){const S=el('stap');for(const[t,k]of N){const b=document.createElement('button'),q=document.createElement('span'),i=document.createElement('i'),v=K.get(k)||0;i.style.height=Math.max(5,v/mx*92)+'px';b.className=FI.man===k?'c':'';b.setAttribute('aria-label',(FI.ar?new Date(2020,k).toLocaleDateString('sv-SE',{month:'long'}):k)+', '+stort(v));q.append(i);b.append(q,t);b.onclick=()=>{FI.man=FI.man===k?-1:k;gatNy()};S.append(b)}H.append(S)}}
 const lista=FI.ord==='langst'?[...L].sort((a,b)=>b.km-a.km):FI.ord==='snabbast'?L.filter(s=>s.km>=1).sort((a,b)=>a.s/a.km-b.s/b.km):L,manader=FI.ord==='nyast',mn=s=>{const d=new Date(s.at);return d.getFullYear()*12+d.getMonth()},MS=new Map();if(manader)for(const s of L)MS.set(mn(s),(MS.get(mn(s))||0)+s.km);
 if(!lista.length){const p=document.createElement('p');p.textContent='Inga rundor';H.append(p)}
 let nar_=0,forr=-1;const fler=()=>{for(const s of lista.slice(nar_,nar_+=40)){if(manader&&mn(s)!==forr){forr=mn(s);const h=el('mh'),t=new Date(s.at).toLocaleDateString('sv-SE',FI.ar?{month:'long'}:{month:'long',year:'numeric'}),k=document.createElement('span');h.textContent=t[0].toUpperCase()+t.slice(1);k.textContent=stort(MS.get(forr));h.append(k);H.append(h)}
  const r=document.createElement('button');r.className='hrad';let d='';if(s.l&&s.l.length>1){const k=Math.cos(s.l[0][1]*Math.PI/180),X=s.l.map(p=>p[0]*k),Y=s.l.map(p=>-p[1]),x0=Math.min(...X),y0=Math.min(...Y),w=Math.max(...X)-x0,hh=Math.max(...Y)-y0,z=38/Math.max(w,hh,1e-6);d='M'+X.map((x,i)=>(4+(38-w*z)/2+(x-x0)*z).toFixed(1)+' '+(4+(38-hh*z)/2+(Y[i]-y0)*z).toFixed(1)).join('L')}
  r.innerHTML=`<svg viewBox="0 0 46 46" aria-hidden="true"><path d="${d}"/></svg><div><span></span><span class="g"></span></div><span class="g dat"></span>`;const q=r.querySelectorAll('span');const t=document.createElement('b');t.textContent=num(s.km);q[0].append(t,s.n?' '+s.n:'');q[1].textContent=klocka(s.s)+', '+tempo(s.s,s.km);const dag=(manader?kort:langt)(s.at);q[2].textContent=dag;
  r.onclick=()=>{if(r.dataset.o){delete r.dataset.o;q[2].textContent=dag;q[2].className='g dat';return}r.dataset.o=1;q[2].textContent='Ta bort';q[2].className='bort';q[2].style.cssText='display:flex;align-items:center';q[2].onclick=e=>{if(!r.dataset.o)return;e.stopPropagation();logg.splice(logg.indexOf(s),1);if(s.g){const kvar=new Set();for(const q of logg)for(const i of q.a||[])kvar.add(gatL[i]);const b=new Set(s.g.concat((s.a||[]).map(i=>gatL[i])));keys=keys.filter(k=>!b.has(k)||kvar.has(k));kv.set('keys',keys);gamla()}kv.set('logg',logg);const y=$('body').scrollTop;gatNy();$('body').scrollTop=y}};H.append(r)}};fler();gatRull=()=>{const q=H.lastElementChild;if(nar_<lista.length&&q&&q.getBoundingClientRect().top<innerHeight*2)fler()}}
$('his').onclick=()=>visaGator(!gatl);
// Vägar du valt bort eller gärna tar. Håll fingret på en väg för att välja.
let hallT=0,vagval=[],gId=0,gM=null,gP=null;
const valda=()=>({undvik:vagval.filter(x=>x.v<0).flatMap(x=>x.keys),garna:vagval.filter(x=>x.v>0).flatMap(x=>x.keys)});
function ritaVal(){if(!ready)return;map.getSource('vagval').setData({type:'FeatureCollection',features:vagval.map(x=>({type:'Feature',properties:{v:x.v},geometry:{type:'LineString',coordinates:x.line}}))})}
function gataBort(){if(gM){gM.remove();gM=null}if(ready)map.getSource('gata').setData(empty)}
function gataVid(p){if(running||editing||regnar||valjer||busy||!ready)return;const q=map.unproject(p);gP=[q.lng,q.lat];tyst=Date.now();if(!gatl)hallT=tyst;worker.postMessage({t:'gata',id:++gId,lon:gP[0],lat:gP[1],r:Math.max(30,Math.min(400,24*78271*Math.cos(gP[1]*Math.PI/180)/2**map.getZoom()))})}
function gataNamn(L){const gP=L[L.length>>1];let b=.025,n='';const M=L[L.length>>1];for(const f of map.querySourceFeatures('openmaptiles',{sourceLayer:'transportation_name'})){const p=f.properties,m=p['name:sv']||p.name;if(!m)continue;const G=f.geometry.type==='LineString'?[f.geometry.coordinates]:f.geometry.type==='MultiLineString'?f.geometry.coordinates:[];if(!G.length)continue;const d=narmast({g:G},gP)[0]+narmast({g:G},M)[0]*.15;if(d<b){b=d;n=m}}return n}
async function gataSvar(m){if(m.id!==gId||running||editing||regnar)return;gataBort();tyst=Date.now();const E=el('vval'),P_=gP,knapp=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.onclick=e=>{e.stopPropagation();f()};E.append(b)};
 try{gi=gi||new Set(await(await dfil('index.json')).json())}catch{}if(m.id!==gId)return;
 if(gatl){const t=document.createElement('p');t.textContent=gatText(m.g&&m.g.keys);E.append(t)}else if(gi&&!gi.has(Math.floor(P_[1]/.05)+'_'+Math.floor(P_[0]/.1))){const t=document.createElement('p');t.textContent='Inga rundor här än';E.append(t)}else knapp('Starta här',()=>{gataBort();start=P_;manual=true;touched=0;stangKort();ask()});
 if(m.g)vagen(m.g,E);
 for(const t of ['touchstart','mousedown','pointerdown'])E.addEventListener(t,e=>e.stopPropagation(),{passive:true});gM=new maplibregl.Marker({element:E,anchor:'bottom',offset:[0,-22],subpixelPositioning:true}).setLngLat(P_).addTo(map);E.style.zIndex=8;const r=E.getBoundingClientRect(),W=innerWidth;if(r.left<12)gM.setOffset([12-r.left,-22]);else if(r.right>W-12)gM.setOffset([W-12-r.right,-22])}
function vagen(G_,E){const{line,keys:k}=G_,S_=new Set(k),fore=vagval.find(x=>x.keys.filter(q=>S_.has(q)).length>Math.min(x.keys.length,k.length)*.5),L=fore?fore.line:line;map.getSource('gata').setData({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:L}});
 const val=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.onclick=e=>{e.stopPropagation();f();kv.set('vagval',vagval);gataBort();ritaVal();stangKort();if(start&&!busy)ask()};E.append(b)},ny=v=>()=>{if(fore)fore.v=v;else vagval.unshift({at:Date.now(),v,n:gataNamn(line),line,keys:k})};
 if(!fore||fore.v>0)val('Undvik',ny(-1));if(!fore||fore.v<0)val('Gärna',ny(1));if(fore)val('Ta bort',()=>{vagval.splice(vagval.indexOf(fore),1)});}
const stangKort=()=>{if(step>1)to(1)};
{const kvar=()=>{if(Date.now()-hallT<3e3){tyst=Date.now();hallT=0}};addEventListener('touchend',kvar,{capture:true,passive:true});addEventListener('mouseup',kvar,true)}map.on('click',()=>{if(gM&&Date.now()-tyst>700)gataBort()});map.on('movestart',e=>{if(e.originalEvent)gataBort()});
function vagar(){const L=$('vagar');L.textContent='';$('vagarh').hidden=!vagval.length;for(const x of vagval){const r=el('r'),o=document.createElement('button'),b=document.createElement('button');o.textContent=(x.n||'Namnlös väg')+', '+(x.v<0?'undvik':'gärna');b.textContent='Ta bort';b.className='g';o.onclick=()=>{stangHistorik();to(0);const B_=new maplibregl.LngLatBounds();x.line.forEach(p=>B_.extend(p));map.fitBounds(B_,{padding:{top:140,left:60,right:90,bottom:vis+60},maxZoom:15.5,duration:600})};b.onclick=()=>{vagval.splice(vagval.indexOf(x),1);kv.set('vagval',vagval);ritaVal();vagar();if(start&&!busy&&!running)ask()};r.append(o,b);L.append(r)}}
function list(){vagar();const L=$('list');L.textContent='';if(!saved.length){const p=document.createElement('p');p.textContent='Tryck på bokmärket så hamnar rundan här.';L.append(p);return}
 for(const s of saved){const r=el('r'),o=document.createElement('button'),x=document.createElement('button');o.textContent=`${num(s.route.km)} ${namnet(s.route)||word('feel',s.sel.feel)}, ${new Date(s.at).toLocaleDateString('sv-SE',{day:'numeric',month:'short'})}`;x.textContent='Ta bort';x.className='g';
  o.onclick=()=>{stangHistorik();sel={...sel,km:Math.max(KMIN,Math.min(KMAX,Math.round(s.sel.km))),feel:TYPER.some(t=>t[0]===s.sel.feel)?s.sel.feel:'land'};showSel();routes=[JSON.parse(JSON.stringify(s.route))];cur=0;start=routes[0].line[0];manual=true;setEdit(false);to(1);draw(true);keep();restore()};
  x.onclick=()=>{if(x.textContent==='Ta bort'){x.textContent='Säkert?';x.className='on';setTimeout(()=>{x.textContent='Ta bort';x.className='g'},3000);return}saved.splice(saved.indexOf(s),1);kv.set('saved',saved);list();draw()};r.append(o,x);L.append(r)}}
// Rundor ur Apple Hälsa. Bara GPS-filerna i exporten läses, aldrig resten, och allt sker på telefonen.
async function zipfiler(f){const L=async(a,b)=>new DataView(await f.slice(a,b).arrayBuffer()),n=f.size,s=Math.max(0,n-66e3),e=await L(s,n);let i=e.byteLength-22;while(i>=0&&e.getUint32(i,true)!==0x06054b50)i--;if(i<0)throw 0;let st=e.getUint32(i+12,true),off=e.getUint32(i+16,true);const G=(d,p)=>d.getUint32(p,true)+d.getUint32(p+4,true)*4294967296;
 if(off===0xffffffff||st===0xffffffff||e.getUint16(i+10,true)===0xffff){const l=i-20;if(l<0||e.getUint32(l,true)!==0x07064b50)throw 0;const q=G(e,l+8),z=await L(q,q+56);st=G(z,40);off=G(z,48)}
 const c=await L(off,off+st),td=new TextDecoder(),ut=[];for(let p=0;p+46<=c.byteLength&&c.getUint32(p,true)===0x02014b50;){const m=c.getUint16(p+10,true),nl=c.getUint16(p+28,true),xl=c.getUint16(p+30,true),kl=c.getUint16(p+32,true),namn=td.decode(new Uint8Array(c.buffer,p+46,nl));let k=c.getUint32(p+20,true),u=c.getUint32(p+24,true),h=c.getUint32(p+42,true);if(k===0xffffffff||h===0xffffffff||u===0xffffffff){let x=p+46+nl;const sl=x+xl;while(x+4<=sl){const id=c.getUint16(x,true),l=c.getUint16(x+2,true);if(id===1){let y=x+4;if(u===0xffffffff)y+=8;if(k===0xffffffff){k=G(c,y);y+=8}if(h===0xffffffff)h=G(c,y)}x+=4+l}}
  if((/workout-routes\/[^/]*\.gpx$/i.test(namn)||/\.xml$/i.test(namn)&&!/cda/i.test(namn))&&!/__MACOSX/.test(namn))ut.push({namn,k,h,m,start:async()=>{const d=await L(h,h+30);return h+30+d.getUint16(26,true)+d.getUint16(28,true)},text:async()=>{const d=await L(h,h+30),a=h+30+d.getUint16(26,true)+d.getUint16(28,true),b=f.slice(a,a+k);return m?new Response(b.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text():b.text()}});p+=46+nl+xl+kl}return ut}
// Vilka pass som är löpning står i exportens stora fil. Den strömmas igenom bit för bit, och bara raderna om träningspass läses.
async function lasPass(f,z,visa){const a=await z.start(),b=f.slice(a,a+z.k);let last=0,buf='';const ut=[],td=new TextDecoder('latin1'),tid=v=>v?Date.parse(v.replace(' ','T').replace(' ','').replace(/([+-]\d\d)(\d\d)$/,'$1:$2')):NaN,at=(t,n)=>(new RegExp(n+'="([^"]*)"').exec(t)||[])[1];
 const enh=(v,e)=>e==='mi'?v*1.609344:e==='m'?v/1e3:v;
 const pass=t=>{const h=t.slice(0,t.indexOf('>')),typ=(at(h,'workoutActivityType')||'').replace('HKWorkoutActivityType',''),d=t.match(/<WorkoutStatistics[^>]*DistanceWalkingRunning"[^>]*>/),du=+at(h,'duration')||0,de=at(h,'durationUnit')||'min';let km=+at(h,'totalDistance')||0;km=km?enh(km,at(h,'totalDistanceUnit')):0;if(!km&&d)km=enh(+at(d[0],'sum')||0,at(d[0],'unit'));
  ut.push({lop:typ==='Running',borj:tid(at(h,'startDate')),at:tid(at(h,'endDate')),s:Math.round(de==='s'?du:de==='hr'?du*3600:du*60),km:+km.toFixed(2),fil:((/<FileReference[^>]*path="([^"]+)"/.exec(t)||[])[1]||'').split('/').pop()})};
 const las=b.stream().pipeThrough(new TransformStream({transform(c,k){last+=c.length;k.enqueue(c)}})),R=(z.m?las.pipeThrough(new DecompressionStream('deflate-raw')):las).getReader();let n=0;
 for(;;){const{done,value}=await R.read();if(done)break;buf+=td.decode(value,{stream:true});for(;;){const i=buf.indexOf('<Workout ');if(i<0){buf=buf.slice(-9);break}const g=buf.indexOf('>',i);if(g<0){buf=buf.slice(i);break}if(buf[g-1]==='/'){pass(buf.slice(i,g+1));buf=buf.slice(g+1);continue}const e=buf.indexOf('</Workout>',g);if(e<0){buf=buf.slice(i);break}pass(buf.slice(i,e));buf=buf.slice(e+10)}if(!(n++%60)){visa(Math.min(99,Math.round(last/z.k*100))+' %');await 0}}
 return ut.filter(x=>x.at>0&&x.borj>0)}
// Utan uppgift om passet får farten avgöra

function lasGpx(t,sakert){const S=[];let km=0,s=0,q=[],a=null,slut=0,borj=0;const fart=[];for(const m of t.matchAll(/<trkpt\b([^>]*)>([\s\S]*?)<\/trkpt>/g)){const la=+(/lat="([^"]+)"/.exec(m[1])||[])[1],lo=+(/lon="([^"]+)"/.exec(m[1])||[])[1],T=Date.parse((/<time>([^<]+)/.exec(m[2])||[])[1]);if(!Number.isFinite(la)||!Number.isFinite(lo)||!T)continue;if(!borj)borj=T;slut=T;if(!a){a=[lo,la,T];q.push([lo,la]);continue}const dt=(T-a[2])/1e3,d=dist(a,[lo,la]);if(dt>30&&d/dt<.0015||dt>120){if(q.length>1)S.push(q);q=[[lo,la]];a=[lo,la,T];continue}if(d<.01||dt<=0)continue;if(d/dt>.03)continue;km+=d;s+=dt;fart.push(d/dt*3600);a=[lo,la,T];q.push([lo,la])}
 if(q.length>1)S.push(q);fart.sort((x,y)=>x-y);const v=s?km/s*3600:0,topp=fart[fart.length*.95|0]||0;return sakert||km>=1&&v>=8.2&&v<=16&&topp<23?{at:slut,borj,km:+km.toFixed(2),s:Math.round(s),S:S.map(q=>q.map(p=>[+p[0].toFixed(5),+p[1].toFixed(5)]))}:null}
const hamtad=x=>x.h||x.at%1000===0;
async function halsa(filer,visa){let L=[],P_=null;for(const f of filer){if(/\.gpx$/i.test(f.name)){L.push({namn:f.name,text:()=>f.text()});continue}const Z=await zipfiler(f),x=Z.filter(z=>/\.xml$/i.test(z.namn)).sort((a,b)=>b.k-a.k)[0];L=L.concat(Z.filter(z=>!/\.xml$/i.test(z.namn)));if(x){const p=await lasPass(f,x,visa);if(p.length)P_=(P_||[]).concat(p)}}
 if(!L.length&&!P_)throw 'Inga rundor i filen';let nya=0,bort=0;const krock=(a,b)=>logg.find(x=>x.at>a+3e4&&x.at-x.s*1e3<b-3e4);
 if(P_){const lop=P_.filter(p=>p.lop);if(lop.length){// Det som hämtats förut men inte är löpning tas bort, och resten får Apples egen sträcka och tid
   const ut=[];logg=logg.filter(x=>{if(!hamtad(x))return true;const p=lop.find(p=>x.at>p.borj&&x.at-x.s*1e3<p.at);if(p){if(p.km)x.km=p.km;if(p.s)x.s=p.s;x.h=1;return true}ut.push(x);return false});bort=ut.length;
   if(bort){const kvar=new Set(),slut=new Set();for(const q of logg)for(const i of q.a||[])kvar.add(i);for(const q of ut)for(const i of q.a||[])if(!kvar.has(i))slut.add(gatL[i]);keys=keys.filter(k=>!slut.has(k))}}
  const F=new Map(L.map(l=>[l.namn.split('/').pop(),l]));L=lop.sort((a,b)=>(b.fil?1:0)-(a.fil?1:0)||b.at-a.at).filter(p=>p.fil||p.km>=.5).map(p=>({pass:p,text:F.has(p.fil)?F.get(p.fil).text:null}))}
 for(let i=0;i<L.length;){const P=[],T=[];for(;i<L.length&&P.length<20;i++){const p=L[i].pass;if(!(i%5))visa(`${i+1} av ${L.length}`);if(p&&krock(p.borj,p.at))continue;let r=null;if(L[i].text)try{r=lasGpx(await L[i].text(),!!p)}catch{}if(!p&&(!r||krock(r.borj,r.at)))continue;const har=r&&r.S.length;
   const post={at:p?p.at:r.at,km:p&&p.km||r&&r.km||0,s:p&&p.s||r&&r.s||0,g:[],n:'',h:1,l:har?glesna(r.S.flat(),60):[],...(har&&{p:packa(r.S)})};if(!post.km||!post.s)continue;logg.push(post);nya++;if(har){P.push(post);T.push(r.S)}}
  if(P.length)await gator(T,P,true)}
 logg.sort((a,b)=>b.at-a.at);await Promise.all([kv.set('logg',logg),kv.set('keys',keys),kv.set('gatL',gatL)]);gamla();return{nya,bort}}
// Kopia av allt, låst med ett lösenord som bara du har
const lasnyckel=async(l,salt)=>crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:4e5,hash:'SHA-256'},await crypto.subtle.importKey('raw',new TextEncoder().encode(l),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
const MAGI=[82,85,78,49];
async function gorKopia(l){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),c=await crypto.subtle.encrypt({name:'AES-GCM',iv},await lasnyckel(l,salt),new TextEncoder().encode(JSON.stringify({logg,saved,keys,vagval,gatL})));return new File([new Uint8Array(MAGI),salt,iv,c],`Run kopia ${new Date().toLocaleDateString('sv-SE')}.run`,{type:'application/octet-stream'})}
async function lasKopia(b,l){const u=new Uint8Array(b),d=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(20,32)},await lasnyckel(l,u.slice(4,20)),u.slice(32)))),ihop=(A,B,f)=>{const s=new Set(A.map(f));return A.concat((B||[]).filter(x=>!s.has(f(x))))};
 const fore=logg.length;for(const x of d.logg||[])if(x.a)x.a=x.a.map(i=>gatNr(d.gatL[i]));logg=ihop(logg,d.logg,x=>x.at).sort((a,b)=>b.at-a.at);saved=ihop(saved,d.saved,x=>x.at).sort((a,b)=>b.at-a.at);vagval=ihop(vagval,d.vagval,x=>JSON.stringify(x.keys));keys=[...new Set(keys.concat(d.keys||[]))];await Promise.all([kv.set('logg',logg),kv.set('saved',saved),kv.set('vagval',vagval),kv.set('keys',keys),kv.set('gatL',gatL)]);gamla();ritaVal();return logg.length-fore}
const dela=async f=>{if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f]});return true}catch(e){if(e.name==='AbortError')return false}}const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);return true};
{const D=$('data'),rad_=(t,f)=>{const r=el('r'),b=document.createElement('button'),g=document.createElement('span');b.textContent=t;g.className='g';b.onclick=()=>f(g,r);r.append(b,g);D.append(r);return g},valj_=(flera,f)=>{const i=document.createElement('input');i.type='file';i.multiple=flera;i.onchange=()=>i.files.length&&f([...i.files]);i.click()},om=()=>{list();gatNy();gatVy()},antal=n=>n?n+(n===1?' ny runda':' nya rundor'):'Inget nytt';
 // Lösenordsfältet fälls ut under raden
 const losen=(r,knapp,f)=>{const g=D.querySelector('form');if(g){const samma=g.previousSibling===r;g.remove();if(samma)return}const F=document.createElement('form'),i=document.createElement('input'),b=document.createElement('button');i.type='password';i.placeholder='Lösenord';i.autocomplete=knapp==='Spara'?'new-password':'current-password';b.textContent=knapp;F.append(i,b);r.after(F);i.focus();F.onsubmit=e=>{e.preventDefault();if(i.value.length<6){i.value='';i.placeholder='Minst 6 tecken';return}f(i.value,F)}};
 let laser=false;rad_('Hämta från Apple Hälsa',g=>{if(laser)return;valj_(true,async L=>{laser=true;g.textContent='Läser';try{const{nya,bort}=await halsa(L,t=>g.textContent=t);om();g.textContent=[nya&&nya+(nya===1?' ny':' nya'),bort&&bort+' borttagna'].filter(Boolean).join(', ')||'Inget nytt'}catch(e){g.textContent=typeof e==='string'?e:'Kunde inte läsa filen'}laser=false})});
 const sg=rad_('Spara kopia',(g,r)=>losen(r,'Spara',async(l,F)=>{g.textContent='Sparar';try{const f=await gorKopia(l);if(await dela(f)){F.remove();const n=Date.now();kv.set('kopia',n);nar(n)}else nar(await kv.get('kopia'))}catch{g.textContent='Gick inte att spara'}})),nar=t=>sg.textContent=t?'Senast '+new Date(t).toLocaleDateString('sv-SE',{day:'numeric',month:'short'}).replace('.',''):'';kv.get('kopia').then(nar);
 rad_('Läs in kopia',(g,r)=>valj_(false,async([f])=>{const b=await f.arrayBuffer();if(!MAGI.every((x,i)=>new Uint8Array(b,0,4)[i]===x)){g.textContent='Inte en kopia från Run';return}g.textContent='';losen(r,'Öppna',async(l,F)=>{g.textContent='Läser';try{const n=await lasKopia(b,l);F.remove();om();g.textContent=antal(n)}catch{g.textContent='Fel lösenord'}})}))}
const fromMe=()=>{if(!me)return;setEdit(false);start=me;manual=guess=false;stallKompass(false);to(1);ask()};
$('near').onclick=()=>larm?(touched=0,follow(true)):vald>=0?springSlinga():angra?busy||(busy=true,worker.postMessage({t:'angra',job})):denied&&!me?locate():fromMe();
const legend=pa=>{if(pa)$('tips').hidden=true;{const l=$('legend');if(pa){l.hidden=false;delete l.dataset.ut}else if(!l.hidden&&!l.dataset.ut){l.dataset.ut=1;rors(l,[{opacity:1,transform:'none'},{opacity:0,transform:'scale(.9)'}],{duration:180,fill:'forwards'});setTimeout(()=>{if(l.dataset.ut){l.hidden=true;delete l.dataset.ut}l.getAnimations&&l.getAnimations().forEach(a=>a.cancel())},lugnt.matches?0:170)}}$('om').className=pa?'on':'';$('om').setAttribute('aria-expanded',pa)};$('om').onclick=()=>{const pa=$('legend').hidden||!!$('legend').dataset.ut;if(pa&&step)to(0);legend(pa)};map.on('movestart',e=>{if(e.originalEvent)legend(false)});map.getCanvasContainer().addEventListener('pointerdown',()=>legend(false));
const NMORK={'#cbdfbd':'skog','#f6e7b4':'aker','#e4edcf':'gras','#f7eed3':'sand','#b4d9ea':'vatten','#efebe4':'bebyggt'};
function nycklar(){const m=mork(),b=m?'#17191a':'#f8f6f0',f=m?'#b08050':'#94602f',h=m?'#7a5d3f':'#b98a5e',r=m?'#3a7c9c':'#8cc3da';$('keys').textContent='';
for(const [t,c0,smal] of [...MILJO.slice(0,3),['Dricksvatten','v'],['Toalett','t'],...MILJO.slice(3)]){const c=m?LEDM[c0]||MORK[NMORK[c0]]||c0:c0,k=el('key'),i=document.createElement('i');i.style.background={vat:`repeating-linear-gradient(${b} 0 4px,${r} 4px 5.5px)`,stig:`repeating-linear-gradient(90deg,${f} 0 6px,transparent 6px 9px) 0 50%/100% 2.5px no-repeat ${b}`,hojd:`linear-gradient(${h},${h}) 0 50%/100% 1.5px no-repeat ${b}`}[c]||c;if(smal)i.style.cssText=`background:linear-gradient(${c},${c}) 0 50%/100% 5px no-repeat ${b}`;k.append(i,t);if(c==='v'||c==='t'){i.style.cssText='border-radius:50%;box-shadow:none;color:#fff;display:grid;place-items:center;font:600 13px -apple-system,Inter,sans-serif;background:'+(c==='v'?'#2b7fa3':m?'#3a3d40':'#141413');i.innerHTML=c==='t'?'WC':DROPPE.replace('<svg','<svg width="20" height="20"')}$('keys').append(k)}}
nycklar();natten.addEventListener('change',temat);
// GPX är hela linjen, punkt för punkt, så löparappar följer exakt samma väg
const gpx=R=>`<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Run" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>Run ${R.km.toFixed(1)} km</name><trkseg>${R.line.map(p=>`<trkpt lat="${p[1]}" lon="${p[0]}"></trkpt>`).join('')}</trkseg></trk></gpx>`;
$('gpx').onclick=async()=>{const R=routes[cur];if(!R)return;const f=new File([gpx(R)],`Run ${R.km.toFixed(1).replace('.','-')} km.gpx`,{type:'application/gpx+xml'});
 if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f]});return}catch(e){if(e.name==='AbortError')return}}
 const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)};
// Hela spåret, rätat till fyra meters noggrannhet och packat till korta tecken
const packa=S=>S.map(q=>{if(q.length<2)return'';const k=111.585*Math.cos(q[0][1]*Math.PI/180),m=glesa(q.map(p=>[p[0]*k,p[1]*111.335]),.004);let x=0,y=0,o='';const n=v=>{v=v<0?~(v<<1):v<<1;while(v>=32){o+=String.fromCharCode((32|v&31)+63);v>>=5}o+=String.fromCharCode(v+63)};for(const p of m){const a=Math.round(p[1]/111.335*1e5),b=Math.round(p[0]/k*1e5);n(a-y);n(b-x);y=a;x=b}return o}).filter(Boolean);
const packaUpp=P=>(P||[]).map(s=>{const L=[];let i=0,x=0,y=0;const n=()=>{let r=0,h=0,b;do{b=s.charCodeAt(i++)-63;r|=(b&31)<<h;h+=5}while(b>=32);return r&1?~(r>>1):r>>1};while(i<s.length){y+=n();x+=n();L.push([x/1e5,y/1e5])}return L});
// Allt som behövs för att visa var du sprungit. Räknas på telefonen, bara när det efterfrågas.
const Sprungit={
 // Hur många gånger varje gata sprungits. Ett pass räknas en gång per gata.
 antal(L=logg){const n=new Map();for(const s of L)for(const i of s.a||[])n.set(i,(n.get(i)||0)+1);return n},
 // Gatorna som linjer, med antal gånger. Bitar med samma antal sys ihop så att de blir mjuka att rita.
 gator(L=logg){const N=this.antal(L),kant=new Map(),bitar=[];let max=0,km=0;for(const[i,n]of N){const[a,b]=gatL[i].split(' '),e={a,b,n,tagen:false};bitar.push(e);max=Math.max(max,n);for(const p of[a,b]){const q=p+'|'+n;(kant.get(q)||kant.set(q,[]).get(q)).push(e)}}
  const P=s=>s.split(',').map(v=>v/1e5),F=[];for(const e of bitar){if(e.tagen)continue;e.tagen=true;const V=[e.a,e.b];for(const fram of[true,false])for(;;){const s=fram?V[V.length-1]:V[0],g=kant.get(s+'|'+e.n);if(g.length!==2)break;const u=g.find(x=>!x.tagen);if(!u)break;u.tagen=true;const t=u.a===s?u.b:u.a;fram?V.push(t):V.unshift(t)}const C=V.map(P);let l=0;for(let i=1;i<C.length;i++)l+=dist(C[i-1],C[i]);km+=l;F.push({type:'Feature',properties:{n:e.n,km:+l.toFixed(3)},geometry:{type:'LineString',coordinates:C}})}
  return{geo:{type:'FeatureCollection',features:F},max,km:+km.toFixed(1)}},
 // Spåren som de sprangs. Fungerar överallt, även där kartan saknar gator.
 spar(L=logg){return{type:'FeatureCollection',features:L.filter(s=>s.p||s.l).map(s=>({type:'Feature',properties:{at:s.at,km:s.km},geometry:{type:'MultiLineString',coordinates:s.p?packaUpp(s.p):[s.l]}}))}},
 // Andel grus, natur, vatten och så vidare, vägd efter hur långt du sprungit
 ytor(L=logg){const T=[0,0,0,0,0,0,0];for(const s of L)if(s.y)s.y.forEach((v,i)=>T[i]+=v);const p=i=>T[0]?T[i]/T[0]:0;return{km:T[0]/1e3,grus:p(1),asfalt:T[0]?1-p(1):0,natur:p(2),vatten:p(3),skog:p(4),led:p(5),stad:p(6)}},
 // Rundor du sprungit flera gånger. Två pass är samma runda om minst sju tiondelar av vägen är gemensam.
 rundor(L=logg){const rut=s=>{const R=new Set();for(const q of s.p?packaUpp(s.p):[s.l||[]])for(let i=0;i<q.length;i++){const a=q[Math.max(0,i-1)],b=q[i],n=Math.max(1,Math.ceil(dist(a,b)/.05));for(let t=1;t<=n;t++)R.add(Math.round((a[1]+(b[1]-a[1])*t/n)*900)+','+Math.round((a[0]+(b[0]-a[0])*t/n)*500))}return R},G=[];
  for(const s of L){const R=rut(s);if(!R.size)continue;let bast=null,m=.7;for(const g of G){if(Math.abs(g.R.size-R.size)>Math.max(g.R.size,R.size)*.3)continue;let l=0;for(const x of R)if(g.R.has(x))l++;const d=l/(g.R.size+R.size-l);if(d>=m){m=d;bast=g}}if(bast)bast.pass.push(s);else G.push({R,pass:[s]})}
  return G.map(({pass:P})=>({pass:P,antal:P.length,km:P.reduce((a,s)=>a+s.km,0)/P.length,senast:Math.max(...P.map(s=>s.at)),snabbast:Math.min(...P.map(s=>s.s/s.km)),visa:P[0]})).sort((a,b)=>b.antal-a.antal||b.senast-a.senast)},
 // Gatorna på kartan. Där kartan saknar gator ritas spåret som det sprangs.
 karta(pa,L=logg){if(!ready)return;if(!map.getSource('sprungit')){map.addSource('sprungit',{type:'geojson',data:empty,tolerance:.3});map.addLayer({id:'sprungit',type:'line',source:'sprungit',layout:{'line-join':'round','line-cap':'round','line-sort-key':['get','n']},paint:{'line-opacity':0,'line-opacity-transition':{duration:420}}},map.getLayer('vattennamn')?'vattennamn':undefined)}
  if(pa){const g=this.gator(L);g.geo.features.push(...L.filter(s=>!(s.a&&s.a.length)&&(s.p||s.l&&s.l.length>1)).map(s=>({type:'Feature',properties:{n:1},geometry:{type:'MultiLineString',coordinates:s.p?packaUpp(s.p):[s.l]}})));map.getSource('sprungit').setData(g.geo);{const F=g.geo.features.filter(f=>f.properties.km).sort((a,b)=>a.properties.n-b.properties.n),T=F.reduce((a,f)=>a+f.properties.km,0),kv_=q=>{let s=0;for(const f of F){s+=f.properties.km;if(s>=T*q)return f.properties.n}return 1};this.steg=[1,kv_(.45),kv_(.82),g.max]}gatFarg();map.setPaintProperty('sprungit','line-opacity',1);return g}
  map.setPaintProperty('sprungit','line-opacity',0);setTimeout(()=>{if(!gatl)map.getSource('sprungit').setData(empty)},450)}};
// Mörkare och tjockare ju oftare. Skalan följer hur dina gator fördelar sig, så att skillnaden alltid syns.
function gatFarg(){if(!map.getLayer('sprungit'))return;const st=[];for(const v of Sprungit.steg||[1,3,8,20])st.push(Math.max(v,st.length?st[st.length-1]+1:1));const C=mork()?['#5e2c1e','#a8421f','#ff5a2b','#ffc2a6']:['#ffc9ba','#ff9271','#ff4a1c','#b92603'],B_=[1.8,2.8,4.2,6],bredd=k=>['interpolate',['linear'],['get','n'],...st.flatMap((v,i)=>[v,B_[i]*k])];map.setPaintProperty('sprungit','line-color',['interpolate',['linear'],['get','n'],...st.flatMap((v,i)=>[v,C[i]])]);map.setPaintProperty('sprungit','line-width',['interpolate',['linear'],['zoom'],10,bredd(.55),12.5,bredd(1),16,bredd(2.2)])}
function gatText(K){const n=new Set((K||[]).map(k=>gatI.get(k)).filter(i=>i!==undefined));let a=0;if(n.size)for(const s of filtrera())if(s.a){let t=0;for(const i of s.a)if(n.has(i)&&++t>n.size*.3){a++;break}}return a?`${heltal(a)} ${a===1?'gång':'gånger'}`:'Inte sprungen'}
// Hur slitna gatorna är: nyligen och ofta sprungna väger tyngst, så att förslagen leder dit du inte varit på ett tag
let vikN='',vikV=null;function vikter(){const k=sel.streets+logg.length+'|'+(logg[0]?logg[0].at:0)+'|'+keys.length+'|'+gatL.length;if(vikN===k&&vikV)return vikV;const W=new Float64Array(gatL.length),T=new Float64Array(gatL.length),S=new Float64Array(gatL.length),nu=Date.now();for(const s of logg){const v=.5**((nu-s.at)/864e5/120);for(const i of s.a||[]){W[i]+=v;T[i]++;S[i]=Math.max(S[i],s.at)}}
 let topp=1;if(sel.streets==='favoriter'){const q=[...T].filter(Boolean).sort((a,b)=>a-b);topp=Math.max(2,q[Math.floor(q.length*.9)]||2)}
 const f=i=>sel.streets==='favoriter'?1-Math.min(1,T[i]/topp):sel.streets==='glomda'?(T[i]>=3&&nu-S[i]>180*864e5?0:1):.3+.7*Math.min(1,Math.log1p(W[i])/Math.log(9));
 vikN=k;return vikV={k:keys,v:keys.map(q=>{const i=gatI.get(q);return i===undefined?sel.streets==='nya'?.6:1:+f(i).toFixed(3)}),ovr:sel.streets==='nya'?0:1}}
// Springa: bara kartan. Den följer dig, och väntar åtta sekunder om du själv flyttar den.
// Hur långt du kommit längs rundan. Söker bara framåt, så varv och vägen hem räknas rätt.
// Har telefonen varit låst letar den runt där du borde vara nu, så sträckan kommer ikapp.
let gjort=0,fixT=0,stoppad=0;
// Sträckan mäts där du faktiskt springer. På rundan används rundans egen längd, utanför den GPS-spåret.
let spar=[],sprunget=0,ank=null,sparT=0;
const sparSpar=()=>{sparT=Date.now();kv.set('spar',running?{s:sprunget,p:spar,a:ank}:null)};
function sprang(q){const R=routes[cur];if(!running||stoppad||!me||!R)return;const nog=q.coords.accuracy||0;if(nog>35)return;const nu=Date.now(),pt=()=>[+me[0].toFixed(5),+me[1].toFixed(5)];
 if(!ank){ank={p:me,g:gjort,t:nu};spar.push([pt()]);return}
 const d=dist(ank.p,me),s=(nu-ank.t)/1000;if(d<Math.max(.01,nog*.0004)||d/s>.0085)return;
 const g=gjort-ank.g,lucka=s>20,med=lucka?g>=d*.9&&g/s<.0065:g>d*.6&&g<d*1.6;
 if(med&&lucka){const c=langs(R);R.line.forEach((p,i)=>{if(c[i]>ank.g&&c[i]<gjort)spar[spar.length-1].push([+p[0].toFixed(5),+p[1].toFixed(5)])})}
 sprunget+=med?g:d;spar[spar.length-1].push(pt());ank={p:me,g:gjort,t:nu};if(nu-sparT>1e4)sparSpar()}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)sparSpar()});
const klocka=x=>{x=Math.max(0,Math.round(x));const h=x/3600|0,m=(x%3600)/60|0,q=String(x%60).padStart(2,'0');return h?h+':'+String(m).padStart(2,'0')+':'+q:m+':'+q},tempo=(x,k)=>klocka(x/k)+' per km';
const sek=()=>((stoppad||Date.now())-running)/1000,tidrad=()=>klocka(sek())+(sprunget>.2?', '+tempo(sek(),sprunget):'');
function framme(){const R=routes[cur];if(!R||!running)return;if(me&&!stoppad){const nu=Date.now(),gap=fixT?(nu-fixT)/1000:0,lucka=gap>20,v=gjort>.3?Math.min(.006,gjort/Math.max(60,(fixT-running)/1000)):.003,mal=gjort+v*gap,max=gjort+(lucka?.8+gap*.006:gjort?.8:.4);fixT=nu;
  const c=langs(R),k=111.585*Math.cos(me[1]*Math.PI/180);let b=lucka?1e9:.045,x=-1;for(let i=1;i<c.length;i++){if(c[i]<gjort-.05)continue;if(c[i-1]>max)break;const a=R.line[i-1],z=R.line[i],ax=(a[0]-me[0])*k,ay=(a[1]-me[1])*111.335,bx=(z[0]-me[0])*k,by=(z[1]-me[1])*111.335,L=(bx-ax)**2+(by-ay)**2,t=L?Math.max(0,Math.min(1,-(ax*(bx-ax)+ay*(by-ay))/L)):0,d=Math.hypot(ax+t*(bx-ax),ay+t*(by-ay)),p=c[i-1]+(c[i]-c[i-1])*t;
   if(lucka){if(d<.03&&Math.abs(p-mal)<b){b=Math.abs(p-mal);x=p}}else if(d<b-.004){b=d;x=p}}if(x>gjort){gjort=x;kv.set('gjort',gjort);kv.set('fixT',nu)}
  if(ready&&gjort>.02){const j=c.findIndex(v=>v>=gjort),l=R.line.slice(0,j<0?c.length:j);if(l.length>1)map.getSource('rtg').setData({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:l}})}}
 say(gjort.toFixed(1).replace('.',',')+' av '+num(R.km),tidrad());lopa();if(R.h)visaHojd()}
// Uppdraget läge när du springer: var du är på rundan och vad som är kvar
let statK='';
function statistik(){const R=routes[cur],A=$('ask');if(!R||!running)return;const K=[gjort.toFixed(2),sprunget.toFixed(2),Date.now()/15000|0,!!R.h,!!R.ytor,platser.length,stoppad].join();if(K===statK&&A.firstChild)return;statK=K;A.textContent='';
 const T=R.km,f=Math.min(1,gjort/T),kvar=Math.max(0,T-gjort),fart=takt(),framfor=k=>langsMed(R,k).find(x=>x>gjort+.03);
 const V=el('lvy');let h='';
 if(R.h){const L_=linje(R),{p,n}=L_,H=64,y=z=>L_.y(z)*H/100,i=f*n,a=Math.floor(i),z=p[a]+((p[a+1]??p[a])-p[a])*(i-a);
  h+=L_.sta(f)+`<i class="har" style="left:${f*100}%;top:${y(z)+14}px"></i>`;
  let fri=-1;h+=['v','t'].flatMap(t=>langsMed(R,t).map(k=>[k,t])).filter(q=>q[0]>gjort).sort((a,b)=>a[0]-b[0]).filter(([k])=>k/T-fri>.08&&(fri=k/T,true)).map(([k,t])=>`<div class="mrk ${t}" style="left:${Math.min(100,k/T*100)}%;top:${L_.vid(k)*H/100+14}px">${t==='t'?'WC':DROPPE}</div>`).join('')}
 V.innerHTML=h;A.append(V);
 const g=el('rut'),cell=(t,v,c)=>{const e=el('cell'),s=document.createElement('span'),b=document.createElement('b');if(c){s.innerHTML=ikon(c);s.classList.add('mi')}s.append(t);tal(b,v);e.append(s,b);e.style.setProperty('--i',1+(g.childNodes.length>>1));g.append(e)};
 cell('Sprunget',num(sprunget));if(fart)cell('Klar runt',new Date(Date.now()+kvar*fart*1e3).toLocaleTimeString('sv-SE',{hour:'2-digit',minute:'2-digit'}));
 if(R.ytor){let d=0,m=0;for(const [l,s] of R.ytor){const e=d+l;if(s)m+=Math.max(0,e-Math.max(d,gjort));d=e}cell('Grus kvar',num(m),'grus');cell('Asfalt kvar',num(Math.max(0,kvar-m)),'asfalt')}
 if(R.h){const q=R.h.p.slice(Math.floor(f*(R.h.p.length-1)));cell('Stigning kvar',(q.length>4?backar(q).upp:0)+' m')}
 const v=framfor('v'),t=framfor('t');if(v)cell('Vatten om',num(v-gjort));if(t)cell('Toalett om',num(t-gjort));A.append(g)}
function lopa(){const R=routes[cur],D=$('lopa').children;if(!R||!running)return;D[0].firstChild.textContent=Math.max(0,R.km-gjort).toFixed(1).replace('.',',');D[0].lastChild.textContent=' km kvar';D[1].textContent=klocka(sek());D[2].innerHTML=(sprunget>.2?klocka(sek()/sprunget):'–:––')+'<small> /km</small>';statistik();B.toggle('paus',!!stoppad);$('ran').hidden=!stoppad;const q=stoppad?'Fortsätt':'Pausa';if($('stop').textContent!==q)$('stop').textContent=q}
setInterval(()=>{if(running&&!document.hidden){$('info').textContent=tidrad();lopa()}},1000);
// Håll fingret på rundan och dra. Biten närmast fingret följer med, och räknas om när du släpper.
{const box=map.getCanvasContainer();let g=null;
const punkt=e=>{const t=e.touches?e.touches[0]||e.changedTouches[0]:e,b=box.getBoundingClientRect();return[t.clientX-b.left,t.clientY-b.top]};
const fria=()=>{map.dragPan.enable();map.touchZoomRotate.enable()};
const slapp=()=>{if(!g)return;clearTimeout(g.t);if(g.m){g.m.remove();fria()}g=null};
const ner=e=>{const h=g&&g.q;slapp();if(h){sistRitad=null;draw()}if(e.touches&&e.touches.length>1||e.button||busy||running||vald>=0)return;g={p:punkt(e)};if(editing)tag();else g.t=setTimeout(tag,360)};
function tag(){const R=routes[cur];if(!g)return;if(!R){const p=g.p;g=null;gataVid(p);return}const c=langs(R);let b=26,k=-1,at=null;for(let i=1;i<R.line.length;i++){const a=map.project(R.line[i-1]),z=map.project(R.line[i]),vx=z.x-a.x,vy=z.y-a.y,L=vx*vx+vy*vy,t=L?Math.max(0,Math.min(1,((g.p[0]-a.x)*vx+(g.p[1]-a.y)*vy)/L)):0,d=Math.hypot(a.x+t*vx-g.p[0],a.y+t*vy-g.p[1]);if(d<b){b=d;k=c[i-1]+(c[i]-c[i-1])*t;at=[a.x+t*vx,a.y+t*vy]}}
 if(k<0){const p=g.p;g=null;if(!editing)gataVid(p);return}clearTimeout(tryck);if(!editing)setEdit(true);map.stop();map.dragPan.disable();map.touchZoomRotate.disable();touched=Date.now();$('tips').hidden=true;kv.set('tips',9);g.k=k;g.R=R;g.at=map.unproject(at);g.m=new maplibregl.Marker({subpixelPositioning:true,element:el('tag')}).setLngLat(g.at).addTo(map);g.m.getElement().style.zIndex=5}
const bredd=()=>Math.min(Math.max(.25,dist([g.at.lng,g.at.lat],g.q)*1.3),2,g.R.km*.2);
const dra=e=>{if(!g)return;const p=punkt(e);if(!g.m){if(e.touches&&e.touches.length>1||Math.hypot(p[0]-g.p[0],p[1]-g.p[1])>9)slapp();return}if(e.cancelable)e.preventDefault();e.stopPropagation();touched=Date.now();const x=map.unproject(p);g.q=[x.lng,x.lat];g.m.setLngLat(x);const c=langs(g.R),w=bredd(),L=g.R.line;let i=c.findIndex(x=>x>=g.k-w),j=c.findIndex(x=>x>=g.k+w);if(j<0)j=L.length-1;ritar++;strack(1);visa(0);map.getSource('rt').setData({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:L.slice(0,i+1).concat([g.q],L.slice(j))}})};
const upp=e=>{if(!g)return;clearTimeout(g.t);if(!g.m){g=null;return}e.stopPropagation();if(!g.q||dist([g.at.lng,g.at.lat],g.q)<.02){slapp();sistRitad=null;draw();return}const w=bredd(),x=g;g=null;x.m.remove();fria();busy=true;clearTimeout(tryck);worker.postMessage({t:'dra',job,r:cur,k:x.k,w,lon:x.q[0],lat:x.q[1]})};
box.addEventListener('touchstart',ner,{passive:true});box.addEventListener('touchmove',dra,{passive:false,capture:true});box.addEventListener('touchend',upp,{capture:true});box.addEventListener('touchcancel',()=>{const m=g&&g.m;slapp();if(m){sistRitad=null;draw()}});
box.addEventListener('mousedown',ner);addEventListener('mousemove',dra,{capture:true});addEventListener('mouseup',upp,{capture:true});box.addEventListener('contextmenu',e=>e.preventDefault());
// tipset visas högst två gånger
kv.get('tips').then(n=>{n=n||0;if(n<2)setTimeout(()=>{if(running||!routes[cur]||!$('near').hidden)return;kv.set('tips',n+1);$('tips').hidden=false;setTimeout(()=>{$('tips').hidden=true},6000)},3500)})}
// Höjder längs rundan, ur samma höjddata som höjdkurvorna. Utjämnas så att brus inte räknas som backar.
const HT=new Map();
async function hruta(x,y){const k=x+'/'+y;if(!HT.has(k))HT.set(k,(async()=>{const r=await minns(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/${k}.png`);const b=await createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'}),c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(b,0,0);const d=g.getImageData(0,0,256,256).data,f=new Float32Array(65536);for(let i=0;i<65536;i++)f[i]=d[i*4]*256+d[i*4+1]+d[i*4+2]/256-32768;return f})().catch(e=>{HT.delete(k);throw e}));return HT.get(k)}
async function hojd(lon,lat){const n=4096,X=(lon+180)/360*n*256-.5,r=lat*Math.PI/180,Y=(1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*n*256-.5,x=Math.floor(X),y=Math.floor(Y),P=async(a,b)=>(await hruta(a>>8,b>>8))[(b&255)*256+(a&255)],[a,b,c,d]=await Promise.all([P(x,y),P(x+1,y),P(x,y+1),P(x+1,y+1)]),u=X-x,v=Y-y;return Math.max(0,(a*(1-u)+b*u)*(1-v)+(c*(1-u)+d*u)*v)}
function backar(p){const m=p.map((_,i)=>{const w=p.slice(Math.max(0,i-1),i+2).sort((a,b)=>a-b);return w[w.length>>1]}),j=m.map((_,i)=>{const w=m.slice(Math.max(0,i-2),i+3);return w.reduce((a,b)=>a+b)/w.length});let upp=0,ref=j[0],topp=j[0];for(const z of j){if(z>topp)topp=z;if(topp-z>3||z===j[j.length-1]){if(topp-ref>3)upp+=topp-ref;ref=topp=z}else if(z<ref){ref=topp=z}}return{p:j.map(z=>Math.round(z*10)/10),upp:Math.round(upp),max:Math.round(Math.max(...j)),min:Math.round(Math.min(...j))}}
const HV=new WeakMap();async function hojder(R){if(R.h||HV.get(R)<0)return;const ggr=HV.get(R)||0;HV.set(R,-1);try{const c=langs(R),T=c[c.length-1],n=Math.max(20,Math.round(T/.05)),pts=[];let j=1;for(let i=0;i<=n;i++){const t=T*i/n;while(j<c.length-1&&c[j]<t)j++;const f=(t-c[j-1])/((c[j]-c[j-1])||1),a=R.line[j-1],b=R.line[j];pts.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f])}R.h=backar(await Promise.all(pts.map(p=>hojd(p[0],p[1]))));if(routes[cur]===R){visaHojd();keep()}}catch(e){console.log('höjd',''+e);HV.set(R,ggr+1);if(ggr<4)setTimeout(()=>{if(routes[cur]===R)hojder(R)},2e3*(ggr+1));return}HV.delete(R)}
// Kurvan. Skalan är minst 25 meter hög, så att platt ser platt ut.
function kurva(R,W,H,till){const p=R.h.p,lo=R.h.min,sp=Math.max(25,R.h.max-lo),P=p.map((z,i)=>[i/(p.length-1)*W,H-2-(z-lo)/sp*(H-4)]),d=a=>'M'+a.map(q=>q[0].toFixed(1)+' '+q[1].toFixed(1)).join('L');let s=`<path class="yta" d="${d(P)}L${W} ${H}L0 ${H}Z"/><path class="kant" d="${d(P)}"/>`;if(till>0){const k=Math.max(2,Math.round(till/R.km*(P.length-1))+1);s+=`<path class="gjord" d="${d(P.slice(0,k))}"/>`}return s}
function visaHojd(){const R=routes[cur],b=$('hp');b.hidden=!(R&&R.h);if(b.hidden)return;if(!running&&vald<0)b.firstElementChild.innerHTML=kurva(R,92,24,running?gjort:0);b.lastElementChild.textContent=R.h.upp+' m upp';if(!running){rad();kurv()}fyll()}
// Höjdkurvan ligger kvar hela tiden. Dras panelen upp växer den och får skala, dras den ner blir den en rad.
let kurvN='';
// Axeln börjar vid havet när det går och är minst 40 meter hög, så att platt ser platt ut
function linje(R,tatt){const p=R.h.p,n=p.length-1,mn=Math.min(...p),mx=Math.max(...p),lo=mn<25?0:Math.floor(mn/20)*20,st=mx-lo<=50?20:mx-lo<=110?40:100,hi=lo+(tatt?mx-lo+1:Math.max(28,mx-lo+2)),y=z=>100-(z-lo)/(hi-lo)*100,N=[];for(let z=lo;z<=hi;z+=st)N.push(z);const P=p.map((z,i)=>[i/n*300,y(z)]),s=a=>a.map(q=>q[0].toFixed(1)+' '+q[1].toFixed(1)).join('L'),d='M'+s(P);
 const at=x=>{const i=Math.max(0,Math.min(n,x*n)),a=Math.floor(i),b=Math.min(n,a+1);return[i/n*300,P[a][1]+(P[b][1]-P[a][1])*(i-a)]},drag=`<path class="as" d="${d}"/>`;
 const M=72,sta=(av=-1)=>'<div class="sta">'+Array.from({length:M},(_,i)=>{let v=-1e9;for(const t of[.1,.5,.9])v=Math.max(v,p[Math.min(n,Math.round((i+t)/M*n))]);return`<i${(i+.5)/M<av?' class="av"':''} style="height:${(100-y(v)).toFixed(1)}%"></i>`}).join('')+'</div>';
 return{p,n,y,sta,vid:k=>at(Math.min(1,k/R.km))[1]}}
function kurv(){const R=routes[cur],K=$('kurv');K.hidden=!R||!R.ytor&&!R.h;if(K.hidden){kurvN='';return}const nyk=[R.km.toFixed(3),R.line[1],R.line.length,!!R.h,R.h&&R.h.upp,platser.length,R.ytor&&R.ytor[0]].join();if(nyk===kurvN||$('kg').dataset.pa)return;const forst=!kurvN;kurvN=nyk;
 if(R.h){const m=Math.max(...R.h.p),n=Math.min(...R.h.p),l=n<25?0:Math.floor(n/20)*20,x=m-l+1;$('kg').style.setProperty('--kg',Math.max(14,Math.round(72*x/Math.max(28,x)))+'px')}const G=$('kg'),kmst=R.km<=6?1:R.km<=14?2:4;let h='';
 const L_=R.h&&linje(R,true),X=[];for(let k=0;k<=R.km-kmst*.35;k+=kmst)X.push(k);
 if(R.h){const {p,n,y}=L_;let fri=-1;$('kh').lastChild.textContent=`${Math.round(Math.max(0,R.h.min))} till ${Math.round(R.h.max)} m`;
  const mark=['v','t'].flatMap(t=>langsMed(R,t).map(k=>[k,t])).sort((a,b)=>a[0]-b[0]).filter(([k])=>k/R.km-fri>.075&&(fri=k/R.km,true)).map(([k,t])=>`<div class="mrk ${t}" style="left:${Math.min(100,k/R.km*100)}%;top:${L_.vid(k)}%">${t==='t'?'WC':DROPPE}</div>`).join('');
  h=L_.sta()+`<div class="nal" hidden><i></i><b></b></div><div class="mm">${mark}</div>`;
  G.onpointerdown=e=>{if(step<2)return;G.dataset.pa=1;try{G.setPointerCapture(e.pointerId)}catch{}las(e)};
  const las=e=>{const b=G.getBoundingClientRect(),f=Math.max(0,Math.min(1,(e.clientX-b.left)/b.width)),i=f*n,a=Math.floor(i),z=p[a]+((p[a+1]??p[a])-p[a])*(i-a),N=G.querySelector('.nal'),t=N.lastChild;N.hidden=false;N.style.left=f*100+'%';N.firstChild.style.top=y(z)+'%';t.textContent=Math.round(z)+' m, '+num(f*R.km);const w=t.offsetWidth/2;t.style.left=Math.max(w-f*b.width,Math.min(b.width-w-f*b.width,0))+'px';G.classList.add('las')};
  G.onpointermove=e=>{if(G.dataset.pa)las(e)};G.onpointerup=G.onpointercancel=()=>{delete G.dataset.pa;G.classList.remove('las');const N=G.querySelector('.nal');if(N)N.hidden=true};G.oncontextmenu=e=>e.preventDefault()}
 G.innerHTML=h;
 $('ks').innerHTML=X.map((k,i)=>`<span style="left:${k/R.km*100}%">${k}${i?'':' km'}</span>`).join('');
 if(!forst)rors(G,[{opacity:.15},{opacity:1}],{duration:380})}
// Rundan får namn av slingan den går runt, annars av platsen den når längst bort. Två rundor får aldrig samma namn.
const OD=new Map(),namnet=R=>R.delar?utanKm(R.slinga):R.namn||R.nod||'';
function namnge(){if(!ready||!routes.length)return;for(const f of map.querySourceFeatures('openmaptiles',{sourceLayer:'place'})){const p=f.properties,n=p['name:sv']||p.name;if(!n||f.geometry.type!=='Point'||!/^(suburb|neighbourhood|quarter|hamlet|village|island|isolated_dwelling|town|city)$/.test(p.class))continue;OD.set(n,[f.geometry.coordinates,/town|city/.test(p.class)?.5:1])}
 if(!OD.size)return;const tagna=new Set(routes.filter(R=>R.delar||R.namn).map(namnet));let nytt=false;
 for(const R of routes){if(R.delar||R.namn)continue;const s=R.line[0],K=[],Q=[];for(const [n,[p,vikt]] of OD){let b=9,at=null;for(let i=0;i<R.line.length;i+=3){const d=dist(R.line[i],p);if(d<b){b=d;at=R.line[i]}}if(b<.75)K.push([n,dist(at,s)*vikt-b*1.2-Math.max(0,n.length-13)*.4]);else if(b<2.5)Q.push([n,b])}
  K.sort((a,b)=>b[1]-a[1]);let n=K.map(x=>x[0]).find(x=>!tagna.has(x));if(!n&&K.length>1){for(let a=0;a<K.length&&!n;a++)for(let b=a+1;b<K.length&&!n;b++){const x=K[a][0]+' och '+K[b][0];if(!tagna.has(x)&&x.length<15)n=x}}if(n){R.namn=n;R.nod='';tagna.add(n);nytt=true}else if(!R.nod){
   // Inget eget namn i närheten: närmaste ledig plats, annars väderstrecket rundan går åt
   const F=R.line.reduce((m,p)=>dist(p,s)>dist(m,s)?p:m,s),v=(Math.atan2((F[0]-s[0])*Math.cos(s[1]*Math.PI/180),F[1]-s[1])*180/Math.PI+382.5)%360/45|0,D=['Norrut','Mot nordost','Österut','Mot sydost','Söderut','Mot sydväst','Västerut','Mot nordväst'][v],upp=routes.map(x=>x.nod);
   R.nod=Q.sort((a,b)=>a[1]-b[1]).map(x=>x[0]).find(x=>!tagna.has(x)&&!upp.includes(x)&&x.length<15)||(upp.includes(D)?'Längre '+D.replace('Mot','mot').toLowerCase():D);nytt=true}}
 if(nytt){if(kortN)cards();rad();keep()}fyll()}
map.on('idle',()=>{if(OD.size<3||routes.some(R=>!R.delar&&!R.namn))namnge()});
let faktaN='';
function fakta(){const R=routes[cur],M=$('fakta');kurv();if(!R){M.textContent=faktaN='';visaMening(null);return}const F=document.createElement('div');let g=null;const rut=()=>{g=el('rut')},slut=()=>{if(g.childNodes.length)F.append(g)},cell=(t,v,a)=>{const c=el('cell'),s=document.createElement('span'),b=document.createElement('b');s.textContent=t;tal(b,v);c.append(s,b);if(a!==undefined){const u=document.createElement('u'),i=document.createElement('i');i.style.width=Math.round(a*100)+'%';u.append(i);c.append(u)}g.append(c)},P=(t,v)=>v===undefined||cell(t,Math.round(v*100)+' %',v);
 rut();g.classList.add('tre');P('Natur',R.natur);P('Vid vatten',R.water);P(R.quiet===undefined?'Bebyggelse':'Större väg',R.quiet===undefined?R.stad:1-R.quiet);slut();symbolen();
 rut();if(R.delar&&R.delar[0]+R.delar[2]>=.15){cell(utanKm(R.slinga),(R.varv>1?R.varv+' × ':'')+num(R.delar[1]));cell('Dit och hem',ett(R.delar[0])+' + '+ett(R.delar[2])+' km')}
 slut();
 visaMening(R);
 [...F.children].forEach((x,i)=>x.style.setProperty('--i',i));if(F.innerHTML===faktaN)return;const forst=!faktaN;faktaN=F.innerHTML;M.replaceChildren(...F.childNodes);if(!forst&&step>1)rors(M,[{opacity:.35},{opacity:1}],{duration:320})}
// Siffran stor, enheten mindre
function tal(b,v){const m=/^(.*\d)\s?(km|m\/s|mm|m|%|°C)$/.exec(v);b.textContent=m?m[1]:v;if(m){const u=document.createElement('small');u.textContent=' '+m[2];b.append(u)}}
let platser=[];
function langsMed(R,k){const c=langs(R),U=[];for(const [x,y,t] of platser){if(t!==k)continue;let b=.12,at=-1;for(let i=0;i<c.length;i++){if(Math.abs(R.line[i][1]-y)>.0012)continue;const d=dist(R.line[i],[x,y]);if(d<b){b=d;at=c[i]}}if(at>=0)U.push(at)}return U.sort((a,b)=>a-b).filter((x,i,A)=>!i||x-A[i-1]>.4)}
// Märkena längs rundan syns alltid, övriga först när du zoomar in
let langsP=[];
function markera(){const R=routes[cur];if(!map.getSource('vatwc'))return;const L=R?R.line:[],nara=(x,y)=>L.some(p=>Math.abs(p[1]-y)<.0012&&Math.abs(p[0]-x)<.0025&&dist(p,[x,y])<.12);langsP=[];map.getSource('vatwc').setData({type:'FeatureCollection',features:platser.map(([x,y,t])=>{const n=nara(x,y);if(n)langsP.push([x,y]);return{type:'Feature',properties:{k:'m'+t,n:n?1:0},geometry:{type:'Point',coordinates:[x,y]}}})})}
// Droppe och WC som små märken på kartan
function ritaPlatser(){if(!ready||!platser.length||map.getSource('vatwc'))return;for(const k of ['v','t']){const c=document.createElement('canvas');c.width=c.height=66;const x=c.getContext('2d');x.scale(3,3);x.beginPath();x.arc(11,11,10.200,0,7);x.fillStyle=k==='v'?'#2b7fa3':'#141413';x.fill();x.lineWidth=1.600;x.strokeStyle='#fff';x.stroke();if(k==='v'){x.beginPath();x.moveTo(11,4.8);x.bezierCurveTo(13.2,8,15,10.2,15,12.7);x.arc(11,12.7,4,0,Math.PI);x.bezierCurveTo(7,10.2,8.8,8,11,4.8);x.fillStyle='#fff';x.fill()}else{x.fillStyle='#fff';x.font='600 8.5px -apple-system,Inter,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('WC',11,11.4)}map.addImage('m'+k,x.getImageData(0,0,66,66),{pixelRatio:3})}
 map.addSource('vatwc',{type:'geojson',attribution:'Väder: <a href="https://www.smhi.se/data">SMHI</a>, MET Norway, <a href="https://open-meteo.com/">Open-Meteo</a>',data:{type:'FeatureCollection',features:platser.map(([x,y,t])=>({type:'Feature',properties:{k:'m'+t},geometry:{type:'Point',coordinates:[x,y]}}))}});map.addLayer({id:'vatwc2',type:'symbol',source:'vatwc',minzoom:14.5,filter:['==',['get','n'],0],layout:{'icon-image':['get','k'],'icon-padding':6},paint:{'icon-opacity':.75}});map.addLayer({id:'vatwc',type:'symbol',source:'vatwc',minzoom:11,filter:['==',['get','n'],1],layout:{'icon-image':['get','k'],'icon-padding':3,'icon-size':1.05}});markera();krock()}
dfil('platser.json').then(r=>r.ok?r.json():[]).then(l=>{platser=l;ritaPlatser();fyll()}).catch(()=>{});
// Säger till när du lämnat rundan, först när du faktiskt varit på den
let ute=0,larm=0,larmText='';
const tala=(t,v=1)=>{try{const u=new SpeechSynthesisUtterance(t);u.lang='sv-SE';u.volume=v;speechSynthesis.speak(u)}catch{}};
function vilse(){if(!running||stoppad||!me||gjort<.05||!routes[cur]){if(larm){larm=ute=0;near()}return}const L=routes[cur].line,k=111.585*Math.cos(me[1]*Math.PI/180);let b=1e9,P=null;for(let i=1;i<L.length;i++){const ax=(L[i-1][0]-me[0])*k,ay=(L[i-1][1]-me[1])*111.335,bx=(L[i][0]-me[0])*k,by=(L[i][1]-me[1])*111.335,l=(bx-ax)**2+(by-ay)**2,t=l?Math.max(0,Math.min(1,-(ax*(bx-ax)+ay*(by-ay))/l)):0,x=ax+t*(bx-ax),y=ay+t*(by-ay),d=Math.hypot(x,y);if(d<b){b=d;P=[x,y]}}
 if(b<.035){ute=0;if(larm){larm=0;near();tala('Tillbaka på rundan')}return}if(b<.06&&!larm)return;ute++;if(ute<3)return;const h=kurs!==null&&Date.now()-kursTid<8000?kurs:riktning;let at='';if(h!==null){const d=vinkel(h,Math.atan2(P[0],P[1])*180/Math.PI);at=Math.abs(d)<40?' rakt fram':Math.abs(d)>140?' bakom dig':d>0?' till höger':' till vänster'}
 const m=Math.round(b*100)*10;larmText=`Rundan ligger${at||' åt sidan'}, ${m} m`;if(!larm||Date.now()-larm>6e4){larm=Date.now();tala(`Du har lämnat rundan. Den ligger${at||' åt sidan'}, ${m} meter bort.`)}near()}
// Gator du sprungit, från rundor du markerat med Jag sprang den
function gamla(){for(const e of document.querySelectorAll('.hist'))e.hidden=true;if(!ready)return;map.getSource('gamla').setData({type:'Feature',properties:{},geometry:{type:'MultiLineString',coordinates:keys.map(k=>k.split(' ').map(p=>p.split(',').map(x=>x/1e5)))}})}
// Kompass. Tryck: kartan vrids åt mitt håll. Tryck igen: norr uppåt. Vrider man själv med två fingrar släpper den.
let kompass=false,riktning=null,fingrar=0,lyssnar=false,senast=0;
const kil=(()=>{const d=el('dir');d.hidden=true;meM.getElement().append(d);return d})(),vinkel=(a,b)=>((b-a+540)%360)-180;
const nal=()=>{$('nal').style.transform=`rotate(${-map.getBearing()}deg)`;kil.hidden=riktning===null;if(riktning!==null)kil.style.transform=`rotate(${riktning-map.getBearing()}deg)`};
map.on('rotate',nal);
function krock(){if(!marks.length)return;const S=map.project(startM.getLngLat()),K=[[S.x,S.y],[S.x,S.y-38]];for(const q of langsP){const p=map.project(q);K.push([p.x,p.y])}for(const m of marks){const p=map.project(m.getLngLat()),fri=K.every(q=>Math.hypot(p.x-q[0],p.y-q[1])>27);m.getElement().style.visibility=fri?'':'hidden';if(fri)K.push([p.x,p.y])}}map.on('zoom',krock);map.on('moveend',()=>{if(!kompass)krock()});
const langt=()=>$('map').classList.toggle('langt',map.getZoom()<11.2);map.on('zoom',langt);
// Dubbeltryck zoomar in. Dubbeltryck, håll kvar och dra: ner zoomar in, upp zoomar ut. Trycken får vara lite långsamma och lite isär.
{const box=map.getCanvasContainer(),ett_=e=>e.touches[0]||e.changedTouches[0];let tr=null,forst=null,z=null,raf=0;
const slut=()=>{cancelAnimationFrame(raf);z=null};
document.addEventListener('touchstart',e=>{if(!box.contains(e.target)){tr=forst=null;return}const t=ett_(e);if(e.touches.length>1){tr=forst=null;if(z){slut();e.stopPropagation()}return}
 if(tr&&Date.now()-tr.t<480&&Math.hypot(t.clientX-tr.x,t.clientY-tr.y)<70){e.preventDefault();e.stopPropagation();clearTimeout(tryck);map.stop();const b=box.getBoundingClientRect();z={y:t.clientY,z0:map.getZoom(),mal:map.getZoom(),at:map.unproject([t.clientX-b.left,t.clientY-b.top]),drar:false,x:t.clientX};tr=forst=null;touched=Date.now();return}
 tr=null;forst={t:Date.now(),x:t.clientX,y:t.clientY}},{capture:true,passive:false});
const steg_=()=>{if(!z)return;const nu=map.getZoom(),d=z.mal-nu;if(Math.abs(d)>.002)map.easeTo({zoom:nu+d*.38,around:z.at,duration:0});raf=requestAnimationFrame(steg_)};
document.addEventListener('touchmove',e=>{if(!z){if(forst){const t=ett_(e);if(Math.hypot(t.clientX-forst.x,t.clientY-forst.y)>14)forst=null}return}e.preventDefault();e.stopPropagation();const d=ett_(e).clientY-z.y;if(!z.drar){if(Math.abs(d)<5)return;z.drar=true;z.y+=Math.sign(d)*5;raf=requestAnimationFrame(steg_)}z.mal=Math.max(8,Math.min(19,z.z0+(ett_(e).clientY-z.y)/105));touched=Date.now()},{capture:true,passive:false});
document.addEventListener('touchend',e=>{if(z){e.preventDefault();e.stopPropagation();const o=z;slut();if(o.drar)map.easeTo({zoom:o.mal,around:o.at,duration:120});else{map.easeTo({zoom:Math.min(19,o.z0+1),around:o.at,duration:300});tr={t:Date.now(),x:o.x,y:o.y}}return}
 if(forst&&!e.touches.length&&Date.now()-forst.t<320)tr={t:Date.now(),x:forst.x,y:forst.y};forst=null},{capture:true,passive:false});
document.addEventListener('touchcancel',()=>{slut();tr=forst=null},true)}
// Safari ska inte zooma själva sidan, bara kartan
for(const n of ['gesturestart','gesturechange'])document.addEventListener(n,e=>e.preventDefault(),{passive:false});
for(const n of ['dragend','zoomend'])map.on(n,e=>{if(e.originalEvent)touched=Date.now()});
let kVy=null;const stallKompass=v=>{kompass=v;$('komp').className=v?'on':'';$('komp').setAttribute('aria-label',v?'Norr uppåt':'Vrid kartan åt mitt håll')};
// Gyrot ger snabba, jämna rörelser. Kompassen är ryckig men vet var norr är, så den får bara rätta långsamt.
let gyro=null,kurs=null,kursTid=0;
function vrid(e){let k=null;if(typeof e.webkitCompassHeading==='number'&&e.webkitCompassHeading>=0)k=e.webkitCompassHeading;else if(e.absolute&&e.alpha!==null)k=360-e.alpha;if(k===null||Number.isNaN(k))return;k=(k+(screen.orientation&&screen.orientation.angle||0))%360;
 const a=typeof e.alpha==='number'?e.alpha:null,d=a===null||gyro===null?null:vinkel(a,gyro);gyro=a;
 if(riktning===null)riktning=k;else{const p=d!==null&&Math.abs(d)<25?riktning+d:riktning,f=vinkel(p,k);riktning=(p+f*(Math.abs(f)>35?.25:d===null?.12:.05)+720)%360}senast=Date.now();kil.hidden||nal()}
async function lyssna(){if(lyssnar)return true;const D=self.DeviceOrientationEvent;if(!D)return false;if(D.requestPermission){try{if(await D.requestPermission()!=='granted')return false}catch{return false}}addEventListener('deviceorientation',vrid);addEventListener('deviceorientationabsolute',vrid);return lyssnar=true}
$('komp').onclick=async()=>{if(kompass||Math.abs(map.getBearing())>1){const v=kVy;kVy=null;stallKompass(false);if(v&&touched<=v.t)map.easeTo({center:v.c,zoom:v.z,bearing:0,duration:600});else map.easeTo({center:map.unproject([innerWidth/2,(HH()-vis)/2]),offset:[0,-vis/2],bearing:0,duration:600});return}kVy={c:map.getCenter(),z:map.getZoom(),t:Date.now()};
 const ok=await lyssna();if(kVy)kVy.t=Date.now();stallKompass(true);touched=0;requestAnimationFrame(steg);setTimeout(()=>{if(kompass&&riktning===null){stallKompass(false);$('info').textContent=ok?'Hittar ingen kompass':'Kompassen är inte tillåten';setTimeout(()=>{if(!busy)draw()},3000)}},ok?2500:300)};
map.getCanvasContainer().addEventListener('touchstart',e=>{fingrar=e.touches.length},{passive:true});for(const n of ['touchend','touchcancel'])addEventListener(n,e=>{fingrar=e.touches.length},{passive:true});
map.on('rotatestart',e=>{if(e.originalEvent)stallKompass(false)});
// Kartan följer mjukt efter, som en dämpad fjäder, och ligger still tills du verkligen vänt dig.
let ram=0,fart=0,vaken=false;
function steg(t){if(!kompass)return;requestAnimationFrame(steg);const dt=Math.min(.05,(t-ram)/1000);ram=t;if(dt<=0||fingrar||riktning===null||document.hidden||map.isZooming()||Date.now()-touched<600){fart=0;return}
 const mal=kurs!==null&&Date.now()-kursTid<4000?kurs:riktning,b=map.getBearing(),d=vinkel(b,mal),o={};
 if(!vaken&&Math.abs(d)>5)vaken=true;if(vaken){const w=2/.42,x=w*dt,e=1/(1+x+.48*x*x+.235*x*x*x),tmp=(fart-w*d)*dt;fart=(fart-w*tmp)*e;o.bearing=b+d+(-d+tmp)*e;if(Math.abs(d)<.4&&Math.abs(fart)<1.5){vaken=false;fart=0}}
 const f=me&&Date.now()-touched>8000,y=running?50:0;if(f){const c=map.unproject([innerWidth/2,(HH()-vis)/2+y]),m=dist([c.lng,c.lat],me);if(m>.0008||o.bearing!==undefined){const s=1-Math.exp(-dt/.55);o.center=[c.lng+(me[0]-c.lng)*s,c.lat+(me[1]-c.lat)*s];o.offset=[0,-vis/2+y]}}
 if(o.bearing!==undefined||o.center)map.easeTo({...o,duration:0})}
const awake=async()=>{try{if(running&&!document.hidden&&navigator.wakeLock)lock=await navigator.wakeLock.request('screen')}catch{}};
document.addEventListener('visibilitychange',awake);
function follow(first){const R=routes[cur];if(kompass&&!first)return;if(!running||!R||editing||Date.now()-touched<8000&&!first)return;if(me&&(!first||R.line.some(p=>dist(p,me)<1.5)))map.easeTo({center:me,offset:[0,-vis/2],...(first&&{zoom:15.6}),duration:first?700:900});else if(first)fit(R)}
for(const e of ['dragstart','zoomstart','rotatestart'])map.on(e,x=>{if(x.originalEvent)touched=Date.now()});
function mode(t){running=t;B.toggle('running',!!t);if(!t)B.remove('paus');$('ask').hidden=!t;$('plan').hidden=$('rest').hidden=!!t;$('go').hidden=!!t;$('stop').hidden=!t;$('ran').hidden=true;$('flip').hidden=!!t}
function setRun(t){if(regnar)visaRegn(false);if(gatl)visaGator(false);gjort=0;spar=[];sprunget=0;ank=null;kv.set('spar',null);fixT=stoppad=ute=larm=0;document.querySelector('#peek .t').setAttribute('aria-live',t?'off':'polite');kv.set('gjort',0);if(ready)map.getSource('rtg').setData(empty);{const b=$('body');b.style.transition='none';b.style.opacity=0;b.offsetHeight;b.style.transition=''}mode(t);setEdit(false);keep();touched=0;to(0);draw(!t);paLed();if(t){awake();follow(true)}else{lock&&lock.release().catch(()=>{});lock=null;stallKompass(false)}}
$('go').onclick=()=>{tala(' ',0);if(routes.length)setRun(Date.now())};
// Stopp pausar klockan. Fortsätt, spara eller släng.
let kort=false,slang=0;
const matt=()=>sprunget>.3,pausa=t=>{stoppad=t||Date.now();const R=routes[cur];kort=!matt()&&sek()<R.km*150;$('info').textContent=tidrad();lopa();keep();sparSpar();to(1)},vidare=()=>{if(stoppad){ank=null;running+=Date.now()-stoppad;stoppad=0;fixT=Date.now();keep()}lopa();to(0)};
$('stop').onclick=()=>stoppad?vidare():pausa(0);
$('ran').onclick=()=>{if(kort){setRun(0);return}const R=routes[cur],egen=matt()&&spar.some(q=>q.length>1),x=sek(),km=egen?sprunget:R.km,S=egen?spar.filter(q=>q.length>1):[R.line],P=S.flat(),post={at:Date.now(),km:+km.toFixed(2),s:Math.round(x),g:[],n:R.slinga?utanKm(R.slinga):'',upp:R.h&&gjort>R.km-.3&&Math.abs(km-R.km)<.5?R.h.upp:undefined,l:glesna(P),p:packa(S)};
 logg.unshift(post);kv.set('logg',logg);gator([S],[post]);setRun(0);say(num(km),klocka(x)+', '+tempo(x,km));setTimeout(()=>{if(!busy&&!running)draw()},6000)};
const glesna=(P,n=80)=>P.filter((_,i,a)=>i%Math.max(1,Math.ceil(a.length/n))===0||i===a.length-1).map(p=>[+p[0].toFixed(4),+p[1].toFixed(4)]);
// Vilka gator spåren gick längs. Räknas ut i bakgrunden och används för att föreslå nya vägar.
let gatV=[];const gator=(T,poster,vanta)=>new Promise(ok=>{gatV.push({poster,ok,vanta});worker.postMessage({t:'stigar',T})});
// Varje runda minns alla sina gator, som nummer i en gemensam lista, så att det går att räkna hur ofta en gata sprungits.
let gatL=[],gatI=new Map();const gatNr=k=>{let i=gatI.get(k);if(i===undefined){i=gatL.length;gatL.push(k);gatI.set(k,i)}return i};
function gatorKlara(m){const v=gatV.shift();if(!v)return;const g=new Set(keys);m.K.forEach((k,i)=>{const nya=k.filter(x=>!g.has(x));for(const x of nya)g.add(x);if(v.poster[i]){v.poster[i].g=nya;v.poster[i].a=k.map(gatNr);if(m.Y[i]&&m.Y[i][0])v.poster[i].y=m.Y[i]}});keys=[...g];if(!v.vanta){kv.set('keys',keys);kv.set('gatL',gatL);kv.set('logg',logg);gamla()}v.ok()}
// Platsen. iPhone kan sluta skicka den när skärmen släckts eller appen legat i bakgrunden, så den startas om.
const NEAR=.15;let watch=null;
function place(p){const n=!me;me=[p.coords.longitude,p.coords.latitude];{const v=p.coords.heading,s=p.coords.speed;if(typeof v==='number'&&!Number.isNaN(v)&&s>1.8){kurs=kurs===null||Date.now()-kursTid>6000?v:(kurs+vinkel(kurs,v)*.5+360)%360;kursTid=Date.now();if(Date.now()-senast>5000){riktning=v;nal()}}}fixAt=Date.now();denied=false;meM.setLngLat(me);satt(meM);
 if(!start||guess){guess=fresh=false;from(me)}else{arrive();follow(n)}
 near();paLed();if((p.coords.accuracy||0)<=60){framme();sprang(p);vilse()}}
// Öppnas appen på en ny plats räknas nya rundor därifrån. Sparade rundor och en start du själv satt ligger kvar.
function arrive(){if(!fresh||busy||!me||!start)return;fresh=false;if(!running&&!manual&&!editing&&dist(me,start)>NEAR&&routes[cur]&&isSaved(routes[cur])<0)from(me)}
const ett=k=>k.toFixed(1).replace('.',',').replace(/,0$/,'');
// Pilen på ringen visar åt vilket håll rundan går, med- eller moturs
function hall(){const R=routes[cur];if(!R)return;let a=0;for(let i=1;i<R.line.length;i++)a+=(R.line[i][0]-R.line[0][0])*(R.line[i-1][1]-R.line[0][1])-(R.line[i-1][0]-R.line[0][0])*(R.line[i][1]-R.line[0][1]);$('hall').style.transform=a>0?'none':'scaleX(-1)'}
const ledKm=l=>l.km||(l.L??=l.g.reduce((s,g)=>{for(let i=1;i<g.length;i++)s+=dist(g[i-1],g[i]);return s},0));
let visarLed=false;
function ledPanel(){const l=vald>=0&&!running&&!editing?leder[vald]:null;$('stang').hidden=!l;$('klarv').hidden=!valjer;$('go').hidden=!!l||!!running||valjer;if(valjer)return;B.toggle('led',!!l);if(l){const k=ledKm(l);visarLed=true;$('hp').hidden=true;say(k>20?Math.round(k)+' km':num(k),l.km?utanKm(ledText(l)):ledText(l)+', delen på kartan')}else if(visarLed){visarLed=false;if(!busy)draw()}}
$('stang').onclick=()=>valj(-1);
function near(){ledPanel();if(regnar||gatl){$('near').hidden=true;return}const b=$('near'),v=vald>=0&&!editing&&!running?leder[vald]:null,l=v&&v.rund&&v.t!=='mtb'?v:null,far=me&&start&&!running&&!editing&&dist(me,start)>NEAR;if(larm){b.hidden=false;b.textContent=larmText;return}b.hidden=!(l||angra||far||denied&&!me);b.textContent=l?'Spring dit':angra?'Ångra':far?'Starta där jag är':'Tillåt din plats';if(v&&!l)b.hidden=true}
function locate(){const g=navigator.geolocation;if(!g)return;if(watch!==null)g.clearWatch(watch);const o={enableHighAccuracy:true,maximumAge:0,timeout:20000},bad=e=>{denied=e.code===1;near()};watch=g.watchPosition(place,bad,o);g.getCurrentPosition(place,bad,{...o,maximumAge:5000})}
const back=()=>{if(!document.hidden&&Date.now()-fixAt>4000)locate()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;if(Date.now()-fixAt>6e5)fresh=true;back()});addEventListener('pageshow',back);addEventListener('focus',back);
setInterval(()=>{if(!document.hidden&&!denied&&Date.now()-fixAt>(running?12000:30000))locate()},6000);
const from=p=>{start=p;map.jumpTo({center:p});ask();near()};
const visaKarta=()=>B.remove('start');map.once('load',visaKarta);setTimeout(visaKarta,1800);
(async()=>{
 const st=await kv.get('state');saved=await kv.get('saved')||[];logg=await kv.get('logg')||[];gatL=await kv.get('gatL')||[];gatI=new Map(gatL.map((k,i)=>[k,i]));vagval=await kv.get('vagval')||[];ritaVal();keys=await kv.get('keys');
 if(!keys){try{keys=JSON.parse(localStorage.getItem('run.keys'))||[];sel=Object.assign(sel,JSON.parse(localStorage.getItem('run.sel')))}catch{keys=keys||[]}if(keys.length)kv.set('keys',keys)}try{localStorage.removeItem('run.keys');localStorage.removeItem('run.sel')}catch{}
 if(st&&st.sel)sel=Object.assign(sel,st.sel,{streets:'nya',pass:'lugnt'});if(!TYPER.some(t=>t[0]===sel.feel)||st&&+st.v<45)sel.feel='grus';sel.km=Math.max(KMIN,Math.min(KMAX,Math.round(+sel.km||10)));showSel();step=st&&st.running&&Date.now()-st.running<6*36e5?0:1;
 keys=keys||[];gamla();if(st&&st.routes&&st.routes.length){routes=st.routes;cur=Math.min(st.cur||0,routes.length-1);start=st.start;manual=st.manual;if(st.running&&Date.now()-st.running<6*36e5){mode(st.running);gjort=await kv.get('gjort')||0;{const q=await kv.get('spar');if(q){spar=q.p||[];sprunget=q.s||0;ank=spar.length?q.a:null}}fixT=Math.max(running,await kv.get('fixT')||0);stoppad=st.stoppad||0;awake()}if(stoppad)pausa(stoppad);if((st.v!==V||Date.now()-(st.at||0)>72e5)&&!running&&start&&routes[cur]&&!routes[cur].ed&&isSaved(routes[cur])<0){reserv=routes;routes=[];ask();to(1)}else{to(running&&!stoppad?0:1);draw(!running);if(running)follow(true);restore()}}else{draw();skelett();letar();to(1);setTimeout(()=>{if(!start&&!busy)say('Hämtar din plats')},4000)}
 nyast();
 locate();setTimeout(()=>{if(!start){guess=true;from([16.3665,56.664])}},12000);
 try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch{}
})();
// Regnet över kartan. Bilderna är SMHI:s radar för hela Sverige, var femte minut. Hur skurarna rör sig räknas ut ur de senaste bilderna.
const RG={bild:null,t:0,v:[0,0],nar:true,last:0,fel:false,W:471,H:887};
let RSTEG=24;const FEM=3e5;
// Koordinater till SMHI:s bild, som ligger i SWEREF 99 TM
function radarPx(lng,lat){const a=6378137,f=1/298.257222101,k0=.9996,n=f/(2-f),A=a/(1+n)*(1+n*n/4+n**4/64),e2=f*(2-f),p=lat*Math.PI/180,l=(lng-15)*Math.PI/180,s=Math.sin(p),e=Math.sqrt(e2),t=Math.sinh(Math.atanh(s)-e*Math.atanh(e*s)),x=Math.atan2(t,Math.cos(l)),y=Math.atanh(Math.sin(l)/Math.sqrt(1+t*t)),b=[n/2-2*n*n/3+5*n**3/16,13*n*n/48-3*n**3/5,61*n**3/240];let N=x,E=y;b.forEach((c,i)=>{const m=2*(i+1);N+=c*Math.sin(m*x)*Math.cosh(m*y);E+=c*Math.cos(m*x)*Math.sinh(m*y)});N*=k0*A;E=E*k0*A+5e5;return[(E-126648)/(1075693-126648)*RG.W-.5,(7771252-N)/(7771252-5983984)*RG.H-.5]}
// Färg till styrka i dBZ, efter SMHI:s tabell. NaN är kustlinjer och annat som ritats ovanpå.
function dbz(r,g,b,a){if(a<128)return-20;if(r===0&&g===0&&b===0)return NaN;if(Math.abs(r-g)<4&&Math.abs(g-b)<4)return(g-150)/10.5;
 if(r<30&&b>230&&g<200)return 5+(g-50)/20;if(b<30&&g>120&&r<30)return g<=158?12+(g-128)/10:g<=178?15+(g-158)/5:20+(g-208)/10;
 if(b<30&&r>240&&g>=110)return g>=215?25+(255-g)/8.75:30+(200-g)/20;if(r>100&&Math.abs(g-b)<6&&g<60&&b<60)return g>5?35+(35-g)/20:37+(255-r)/20;
 if(g<30&&r>150&&b>150)return 45+(r-175)/9;if(g>240&&b>240)return 55+r/12.8;return NaN}
// Nordisk radar med en kilometer mellan punkterna, i en ruta runt dig. Utanför den tar SMHI:s bild vid.
const RF={a:null,t:0,x0:0,y0:0,W:300,tar:false,last:0};
const finPx=(()=>{const d=Math.PI/180,l=63*d,n=Math.sin(l),F=Math.cos(l)*Math.tan(Math.PI/4+l/2)**n/n,r0=6371e3*F/Math.tan(Math.PI/4+l/2)**n;return(lng,lat)=>{const r=6371e3*F/Math.tan(Math.PI/4+lat*d/2)**n,t=n*(lng-15)*d;return[(r*Math.sin(t)+796e3)/1e3,(1125e3-r0+r*Math.cos(t))/1e3]}})();
async function hamtaFin(){const p=start||me;if(!p||RF.tar||Date.now()-RF.last<12e4)return;const[x,y]=finPx(p[0],p[1]),W=RF.W;if(!(x>10&&y>10&&x<1684&&y<2124))return;RF.tar=true;const x0=Math.max(0,Math.min(1694-W,Math.round((x-W/2)/20)*20)),y0=Math.max(0,Math.min(2134-W,Math.round((y-W/2)/20)*20)),t0=Math.floor((Date.now()-24e4)/FEM)*FEM;
 try{for(let i=0;i<4;i++){const t=t0-i*FEM;if(RF.a&&t<=RF.t&&x0===RF.x0&&y0===RF.y0)break;const c=new AbortController(),k=setTimeout(()=>c.abort(),1e4);try{const n=new Date(t).toISOString().slice(0,19).replace(/[-:]/g,'')+'Z',r=await fetch(`https://thredds.met.no/thredds/dodsC/remotesensing/reflectivity-nordic/latest/yrwms-nordic.mos.pcappi-0-dbz.noclass-clfilter-novpr-clcorr-block.nordiclcc-1000.${n}.nc.dods?equivalent_reflectivity_factor.equivalent_reflectivity_factor[0:1:0][${y0}:1:${y0+W-1}][${x0}:1:${x0+W-1}]`.replace(/\[/g,'%5B').replace(/\]/g,'%5D'),{signal:c.signal});if(!r.ok)continue;const b=await r.arrayBuffer(),q=new TextDecoder('latin1').decode(b.slice(0,4e3)).indexOf('\nData:\n');if(q<0||b.byteLength<q+15+W*W*4)continue;const D=new DataView(b,q+15),a=new Float32Array(W*W);for(let u=0;u<a.length;u++){const v=D.getFloat32(u*4);a[u]=v>3&&v<90?v:-4}
  // Ensamma prickar är brus
  for(let v=1;v<W-1;v++)for(let u=1;u<W-1;u++){const o=v*W+u;if(a[o]>3){let m=0;for(const e of[-W-1,-W,-W+1,-1,1,W-1,W,W+1])if(a[o+e]>3)m++;if(m<2)a[o]=-4}}
  Object.assign(RF,{a,t,x0,y0});break}catch{}finally{clearTimeout(k)}}}finally{RF.tar=false;RF.last=Date.now();if(regnar){linjalenOm();ritaSnart()}}}
const linjalenOm=()=>{if($('rlin').scrollLeft<2)linjalen();visaTid()};
const finVikt=(x,y,t)=>{if(!RF.a||Date.now()-RF.t>18e5)return 0;const n=(t-RF.t)/FEM*2.015;x-=RG.v[0]*n;y-=RG.v[1]*n;const m=Math.min(x-RF.x0,y-RF.y0,RF.x0+RF.W-1-x,RF.y0+RF.W-1-y);return m<=2?0:Math.min(1,(m-2)/24)};
function finEko(x,y,t){const n=(t-RF.t)/FEM*2.015,W=RF.W,v=mjukPunkt((a,b)=>RF.a[b*W+a],W,W,x-RF.x0-RG.v[0]*n,y-RF.y0-RG.v[1]*n);return v===null?0:v}
// Radarns styrka på en plats, ur den finaste bild som finns
function eko(p,t){const[x,y]=finPx(p[0],p[1]);if(finVikt(x,y,t)>.5)return Math.max(0,finEko(x,y,t));const q=radarPx(p[0],p[1]);return styrka(q[0],q[1],(t-RG.t)/FEM)}
async function radarbild(t){const d=new Date(t),p=x=>String(x).padStart(2,'0'),y=d.getUTCFullYear(),m=p(d.getUTCMonth()+1),k=p(d.getUTCDate()),c=new AbortController();setTimeout(()=>c.abort(),9000);
 const r=await fetch(`https://opendata-download-radar.smhi.se/api/version/latest/area/sweden/product/comp/${y}/${m}/${k}/radar_${String(y).slice(2)}${m}${k}${p(d.getUTCHours())}${p(d.getUTCMinutes())}.png`,{signal:c.signal});if(!r.ok)throw 0;
 const im=await createImageBitmap(await r.blob()),W=RG.W=im.width,H=RG.H=im.height,cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const q=x.getImageData(0,0,W,H).data,o=new Float32Array(W*H);
 for(let i=0,j=0;i<o.length;i++,j+=4)o[i]=dbz(q[j],q[j+1],q[j+2],q[j+3]);
 for(let i=W+1;i<o.length-W-1;i++)if(o[i]!==o[i]){let s=0,n=0;for(const u of[-W-1,-W,-W+1,-1,1,W-1,W,W+1]){const v=o[i+u];if(v===v){s+=v;n++}}o[i]=n?s/n:-20}
 return o}
// Duggregn syns bara som svaga, spridda ekon. Ligger de tätt och luften är fuktig räknas det som dugg, annars är det fåglar och brus.
function dugg(o,b){const W=RG.W,H=RG.H,D=new Float32Array(o.length),r=3;if(RD&&RD.fukt<85)return b;for(let y=r;y<H-r;y++){let s=0;for(let u=-r;u<=r;u++)for(let v=-r;v<=r;v++)if(o[(y+v)*W+r+u]>-6)s++;for(let x=r;x<W-r-1;x++){D[y*W+x]=s/49;for(let v=-r;v<=r;v++){if(o[(y+v)*W+x-r]>-6)s--;if(o[(y+v)*W+x+r+1]>-6)s++}}}for(let i=0;i<b.length;i++)if(D[i]>.12)b[i]=Math.max(b[i],Math.min(9.5,7.6+(D[i]-.12)*6));return b}
const mjukna=o_=>{const W=RG.W,o=o_.map(v=>v>0?v:0),b=new Float32Array(o.length);for(let i=W+1;i<o.length-W-1;i++)b[i]=(4*o[i]+2*(o[i-1]+o[i+1]+o[i-W]+o[i+W])+o[i-W-1]+o[i-W+1]+o[i+W-1]+o[i+W+1])/16;return b};
// Vart är skurarna på väg? Den förskjutning som får den äldre bilden att likna den nya bäst.
function rorelse(a,b,cx,cy,fem){const W=RG.W,H=RG.H;for(const r of[70,130]){const x0=Math.max(18,cx-r|0),x1=Math.min(W-19,cx+r|0),y0=Math.max(18,cy-r|0),y1=Math.min(H-19,cy+r|0);let n=0;for(let y=y0;y<y1;y+=2)for(let x=x0;x<x1;x+=2)if(b[y*W+x]>6)n++;if(n<30)continue;
  const P=(dx,dy)=>{let s=0,q=0,w=0;for(let y=y0;y<y1;y+=2)for(let x=x0;x<x1;x+=2){const u=a[(y-dy)*W+x-dx],v=b[y*W+x];s+=u*v;q+=u*u;w+=v*v}return q&&w?s/Math.sqrt(q*w):0};let m=[-1,0,0];const K=new Map(),G=(x,y)=>{const k=x+','+y;if(!K.has(k))K.set(k,Math.abs(x)>17||Math.abs(y)>17?0:P(x,y));return K.get(k)};
  for(let y=-16;y<=16;y+=2)for(let x=-16;x<=16;x+=2){const p=G(x,y)-.0004*Math.hypot(x,y);if(p>m[0])m=[p,x,y]}
  let[,mx,my]=m;for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){const p=G(m[1]+u,m[2]+v);if(p>G(mx,my)){mx=m[1]+u;my=m[2]+v}}
  if(G(mx,my)<.35)continue;const fin=(l,c,h)=>{const d=l-2*c+h;return d<0?Math.max(-.5,Math.min(.5,(l-h)/(2*d))):0};return[(mx+fin(G(mx-1,my),G(mx,my),G(mx+1,my)))/fem,(my+fin(G(mx,my-1),G(mx,my),G(mx,my+1)))/fem]}
 return[0,0]}
async function hamtaRegn(){hamtaFin();if(RG.tar||Date.now()-RG.last<12e4&&RG.bild)return;RG.tar=true;try{const t0=Math.floor((Date.now()-15e4)/FEM)*FEM;let b=null,t=0;for(let i=0;i<5&&!b;i++)try{t=t0-i*FEM;if(t===RG.t&&RG.bild){RG.last=Date.now();return}b=await radarbild(t)}catch{}if(!b)throw 0;
  let g=null,fem=4;for(const n of[4,3,2])if(!g)try{g=await radarbild(t-n*FEM);fem=n}catch{}
  const p=start||me||map.getCenter().toArray(),[x,y]=radarPx(p[0],p[1]);const ra=b;b=mjukna(b);RG.v=g?rorelse(mjukna(g),b,x,y,fem):[0,0];RG.bild=dugg(ra,b);RG.skarp=RG.bild.map((v,i)=>v<11?v:.7*Math.max(ra[i],0)+.3*v);RG.t=t;RG.last=Date.now();RG.fel=false;
  RG.nar=false;for(let v=-45;v<=45&&!RG.nar;v++)for(let u=-45;u<=45;u++)if(styrka(x+u,y+v,0)>7){RG.nar=true;break}}catch{RG.fel=!RG.bild}finally{RG.tar=false;if(regnar){if($('rlin').scrollLeft<2)linjalen();visaTid()}else if(RG.bild){fyll();symbolen()}}}
// Styrkan i en punkt, så många femminuterssteg efter senaste bilden
function styrka(x,y,n){const W=RG.W,o=RG.bild;x-=RG.v[0]*n;y-=RG.v[1]*n;const a=Math.floor(x),b=Math.floor(y);if(a<0||b<0||a>=W-1||b>=RG.H-1)return 0;const f=x-a,g=y-b,i=b*W+a;return(o[i]*(1-f)+o[i+1]*f)*(1-g)+(o[i+W]*(1-f)+o[i+W+1]*f)*g}
const regnCv=document.createElement('canvas');regnCv.id='regn';regnCv.hidden=true;map.getCanvas().after(regnCv);const rx=regnCv.getContext('2d'),rLag=document.createElement('canvas');
let rTid=Date.now(),rLinje=null,rMerc=null,rRaf=0;
// Prognosen i ett rutnät runt start, för tiden efter radarn och för platser utan radar
// Två rutnät: ett tätt nära dig och ett glesare som räcker till grannlänen
const RN={k:'',t:0,tar:false,T:null,G:[]};
async function nat(la,lo,n,dy,dx){const A=[],O=[],m=(n-1)/2;for(let y=0;y<n;y++)for(let x=0;x<n;x++){A.push((la+(y-m)*dy).toFixed(2));O.push((lo+(x-m)*dx).toFixed(2))}const q=await hamta(`https://api.open-meteo.com/v1/forecast?latitude=${A}&longitude=${O}&hourly=precipitation&forecast_hours=50&timeformat=unixtime`,2e4);
 // Torrt räknas som klart under noll, så att kanten hamnar där regnet faktiskt börjar
 return{la:la-m*dy,lo:lo-m*dx,n,dy,dx,T:q[0].hourly.time.map(t=>t*1e3),D:q.map(o=>o.hourly.precipitation.map(m=>m>=.05?Math.max(8,10*Math.log10(200*m**1.6)):-5))}}
async function hamtaNat(){const p=start||me;if(!p||RN.tar)return;if(snoStart())return;const la=Math.round(p[1]*5)/5,lo=Math.round(p[0]*5)/5,k=la+','+lo;if(RN.k===k&&Date.now()-RN.t<36e5)return;RN.tar=true;const r=await Promise.allSettled([nat(la,lo,17,.05,.09),nat(la,lo,9,.45,.85)]),G=r.filter(x=>x.status==='fulfilled').map(x=>x.value);if(G.length){RN.G=G;RN.T=G[0].T;RN.k=k;RN.t=G.length>1?Date.now():Date.now()-33e5}RN.tar=false;if(regnar)ritaSnart()}
function natet(lng,lat,h){let v=0,kvar=1;for(const g of RN.G){const x=(lng-g.lo)/g.dx,y=(lat-g.la)/g.dy,n=g.n,T=g.T.length-1,i=Math.max(0,Math.min(T,Math.floor(h))),e=Math.min(T,i+1),w0=Math.max(0,Math.min(1,h-i)),w=w0*w0*(3-2*w0),s=mjukPunkt((a,b)=>{const q=g.D[b*n+a];return q[i]*(1-w)+q[e]*w},n,n,x,y);if(s===null)continue;const k_=Math.min(1,Math.min(x,y,n-1-x,n-1-y)/6),kant=g===RN.G[RN.G.length-1]?1:k_*k_*(3-2*k_);v+=s*kvar*kant;kvar*=1-kant;if(kvar<=0)break}return v}
// SMHI:s prognosfält. Hela fältet hämtas, så ingen får veta var du är.
const SNO={n:0,w:320,h:320,x0:0,y0:0,F:new Map(),V:new Map(),pa:new Set(),t:0,fel:0,arb:null,ko:0};
const snoKor=(()=>{const d=Math.PI/180,l=63.3*d,n=Math.sin(l),F=Math.cos(l)*Math.tan(Math.PI/4+l/2)**n/n,r0=6371e3*F/Math.tan(Math.PI/4+l/2)**n;return(lng,lat)=>{const r=6371e3*F/Math.tan(Math.PI/4+lat*d/2)**n,t=n*(lng-15)*d;return[(r*Math.sin(t)+1060084)/2500,(r0-r*Math.cos(t)+1332518)/2500]}})();
const snoHar=p=>{if(!p||SNO.fel>3)return false;const[x,y]=snoKor(p[0],p[1]);return x>25&&y>25&&x<924&&y<1044};
// Senaste råprognosen från norska MET: samma rutnät, men molnen har kvar sin form
let KOR=null,korT=0,korP=null;const korning=()=>KOR&&Date.now()-korT<18e5?Promise.resolve(KOR):korP||(korP=(async()=>{const c=new AbortController(),k=setTimeout(()=>c.abort(),8e3);try{const r=await fetch('https://thredds.met.no/thredds/catalog/mepslatest/catalog.xml',{signal:c.signal}),L=[...new Set((await r.text()).match(/meps_det_2_5km_\d{8}T\d\dZ\.ncml/g)||[])].sort(),n=L[L.length-1];if(!n)throw 0;const m=n.match(/(\d{4})(\d\d)(\d\d)T(\d\d)/);KOR={namn:n,h:Date.UTC(+m[1],m[2]-1,+m[3],+m[4])/36e5};korT=Date.now();return KOR}catch(e){return null}finally{clearTimeout(k);korP=null}})());
// Regnet timme för timme på en plats, ur samma prognos som kartan
async function punktRegn(lng,lat){const K=await korning();if(!K)return null;const[x,y]=snoKor(lng,lat).map(Math.round),c=new AbortController(),k=setTimeout(()=>c.abort(),12e3);try{const r=await fetch(`https://thredds.met.no/thredds/dodsC/mepslatest/${K.namn}.dods?precipitation_amount_acc.precipitation_amount_acc[0:1:60][0:1:0][${y-1}:1:${y+1}][${x-1}:1:${x+1}]`.replace(/\[/g,'%5B').replace(/\]/g,'%5D'),{signal:c.signal});if(!r.ok)return null;const b=await r.arrayBuffer(),t=new TextDecoder('latin1').decode(b.slice(0,4e3)),p=t.indexOf('\nData:\n');if(p<0)return null;const D=new DataView(b,p+15),S=i=>{let s=0;for(let q=0;q<9;q++)s+=D.getFloat32((i*9+q)*4)*[1,2,1,2,4,2,1,2,1][q]/16;return s},o=new Map();for(let i=1;i<=60;i++){const m=S(i)-S(i-1);if(!(m>-1&&m<300))return null;o.set(K.h+i,m<.05?0:m)}return o}catch(e){return null}finally{clearTimeout(k)}}
async function snoHamta(m){const K=await korning();SNO.arb.postMessage({...m,K})}
function snoStart(){const p=start||me;if(!snoHar(p))return false;const[x,y]=snoKor(p[0],p[1]),x0=Math.max(0,Math.min(949-SNO.w,Math.round((x-SNO.w/2)/40)*40)),y0=Math.max(0,Math.min(1069-SNO.h,Math.round((y-SNO.h/2)/40)*40));
 if(!SNO.arb){SNO.arb=new Worker('vader.js?v='+V);SNO.arb.onerror=()=>{SNO.fel=9;hamtaNat()};SNO.arb.onmessage=({data:m})=>{if(m.n!==SNO.n)return;SNO.pa.delete(m.h_);if(m.fel){if(++SNO.fel>3)hamtaNat();return}SNO.fel=0;SNO.F.set(m.h_,m.d);for(const[k,v]of m.V)SNO.V.set(k,v);if(regnar){ritaSnart();snoFram()}}}
 if(Math.hypot(x0-SNO.x0,y0-SNO.y0)>90||Date.now()-SNO.t>36e5){SNO.n++;SNO.x0=x0;SNO.y0=y0;SNO.F.clear();SNO.V.clear();SNO.pa.clear();SNO.t=Date.now();SNO.arb.postMessage({t:'glom'})}snoFram();return true}
function snoVill(h){if(SNO.F.has(h)||SNO.pa.has(h)||h*36e5<Date.now()-6e4||h*36e5>Date.now()+1836e5)return false;SNO.pa.add(h);snoHamta({n:SNO.n,h_:h,tid:new Date(h*36e5).toISOString().slice(0,19).replace(/[-:]/g,'')+'Z',x0:SNO.x0,y0:SNO.y0,w:SNO.w,h:SNO.h});return true}
// Först timmarna man tittar på, sedan resten av dygnet i lugn takt
function snoFram(){if(!SNO.arb||!regnar)return;const i=Math.floor(rTid/36e5+.5);snoVill(i);snoVill(i+1);if(SNO.pa.size<2)for(let h=Math.ceil(Date.now()/36e5);h<Date.now()/36e5+10;h++)if(snoVill(h)&&SNO.pa.size>1)break}
// Molnen glider mellan timmarna i stället för att blandas
function snoPunkt(){const u=rTid/36e5+.5;let i=Math.floor(u),w=u-i,A=SNO.F.get(i),B=SNO.F.get(i+1);const W=SNO.w,H=SNO.h,v=SNO.V.get(i)||[0,0],q=f=>(a,b)=>{const z=f[b*W+a];return z/4-10};
 if(!A&&!B)for(const d of[-1,2,-2,3])if(SNO.F.has(i+d)){A=SNO.F.get(i+d);w=0;break}if(!A&&!B)return null;const a=A&&q(A),b=B&&q(B);
 return(x,y)=>{x-=SNO.x0;y-=SNO.y0;let s=0,k=0;if(a&&(w<1||!b)){const z=b?1-w:1,r=mjukPunkt(a,W,H,x-(b?v[0]*w:0),y-(b?v[1]*w:0));if(r!==null){s+=r*z;k+=z}}if(b&&(w>0||!a)){const z=a?w:1,r=mjukPunkt(b,W,H,x+(a?v[0]*(1-w):0),y+(a?v[1]*(1-w):0));if(r!==null){s+=r*z;k+=z}}if(!k)return 0;const e=Math.min(x,y,W-1-x,H-1-y)/24;return Math.max(0,s/k)*(e<1?Math.max(0,e):1)}}
// Mjuka moln: ju mörkare, desto mer regn
const rampen=K=>{const o=new Uint8ClampedArray(961*4);for(let m=0;m<=960;m++){const d=m/16;let i=1;while(i<K.length-1&&d>K[i][0])i++;const a=K[i-1],b=K[i],t=Math.max(0,Math.min(1,(d-a[0])/(b[0]-a[0])));o.set([1,2,3].map(c=>a[c]+(b[c]-a[c])*t).concat(255),m*4)}return new Uint32Array(o.buffer)},FARG32=rampen([[0,255,255,255],[4,249,252,254],[8,234,244,252],[11.5,214,234,249],[14.5,186,221,245],[17.5,146,196,244],[20,122,178,244],[22.5,87,148,245],[26,96,141,241],[29,114,135,236],[32,137,130,231],[36,165,123,224],[40,178,126,216],[46,206,112,186],[53,232,104,130],[60,246,190,90]]),FARG32M=rampen([[0,0,0,0],[4,5,9,13],[8,18,34,47],[11.5,28,56,80],[14.5,36,78,120],[17.5,44,100,160],[20,52,116,194],[22.5,62,128,224],[26,84,140,244],[29,108,142,248],[32,136,136,244],[36,168,130,236],[40,188,136,228],[46,216,120,196],[53,240,112,140],[60,252,200,96]]);
// Nära blir skalan tydliga ytor. Den yttersta gränsen är 0,1 mm i timmen, samma som siffrorna räknar som regn.
const GR=[7,11.5,15.5,20,25,30,35,40,46],YT=[[255,255,255],[208,231,248],[172,212,246],[134,188,245],[98,157,245],[84,134,242],[108,122,238],[142,122,229],[184,120,210],[230,104,132]],YTM=[[0,0,0],[26,52,72],[34,72,108],[44,98,154],[56,120,200],[78,136,238],[112,142,248],[150,134,242],[194,130,220],[240,112,140]],NIV=(()=>{const o=new Uint8Array(961);for(let m=0;m<=960;m++){const d=m/16;let k=0;for(let i=1;i<GR.length;i++)if(Math.abs(d-GR[i])<Math.abs(d-GR[k]))k=i;o[m]=k}return o})();
// Mjuk kurva genom fyra grannpunkter åt varje håll, så att rutnätet aldrig syns
const SPL=t=>{const n=x=>(7*x*x*x-12*x*x+16/3)/6,y=x=>(-7/3*x*x*x+12*x*x-20*x+32/3)/6;return[y(1+t),n(t),n(1-t),y(2-t)]};
function mjukPunkt(hamta,w,h,x,y){const a=Math.floor(x),b=Math.floor(y);if(a<0||b<0||a>=w-1||b>=h-1)return null;const X=SPL(x-a),Y=SPL(y-b);let s=0;for(let v=0;v<4;v++){const q=Math.max(0,Math.min(h-1,b+v-1));let r=0;for(let u=0;u<4;u++)r+=X[u]*hamta(Math.max(0,Math.min(w-1,a+u-1)),q);s+=Y[v]*r}return s}
const radarMjuk=(x,y,n)=>{const v=mjukPunkt((a,b)=>{const q=RG.skarp[b*RG.W+a];return q>4?q:-4},RG.W,RG.H,x-RG.v[0]*n,y-RG.v[1]*n);return v===null?0:v};
let rFin=0,helT=0;
function ritaRegn(fin){rRaf=0;if(!regnar&&!rUt)return;const W=regnCv.offsetWidth,H=regnCv.offsetHeight;if(!W)return;const Z=fin===true?2:1;if(regnCv.width!==W*Z||regnCv.height!==H*Z){regnCv.width=W*Z;regnCv.height=H*Z}rx.setTransform(Z,0,0,Z,0,0);rx.clearRect(0,0,W,H);clearTimeout(rFin);if(Z===1&&regnar)rFin=setTimeout(()=>ritaRegn(true),Math.max(140,helT-Date.now()+20));
 const Q=4,w=Math.ceil(W/Q)+1,h=Math.ceil(H/Q)+1,nu=Date.now(),radar=RG.bild&&nu-RG.t<18e5&&natRadar(),fram=(rTid-nu)/6e4,sno=snoHar(start||me)?snoPunkt():null,sn_=!!sno,av=!radar?1:sno||RN.T?Math.max(0,Math.min(1,(fram-60)/60)):0,n=(rTid-RG.t)/FEM,hh=RN.T?(rTid-RN.T[0])/36e5+.5:0;const PW=W*Z,PH=Math.ceil(Date.now()<helT||rUt?H:Math.min(H,H-vis+40))*Z;if(rLag.width!==PW||rLag.height!==PH){rLag.width=PW;rLag.height=PH}
 // Projektionen räknas ut i glesa punkter och fylls i däremellan
 const N=32/Q,gw=Math.ceil(w/N)+1,gh=Math.ceil(h/N)+1,g=new Float64Array(gw*gh*6);for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){const c=map.unproject([x*32,y*32]),k=(y*gw+x)*6,p=av<1?radarPx(c.lng,c.lat):[0,0];g[k]=p[0];g[k+1]=p[1];if(av<1&&RF.a){const e=finPx(c.lng,c.lat);g[k+4]=e[0];g[k+5]=e[1]}const e=sn_?snoKor(c.lng,c.lat):[c.lng,c.lat];g[k+2]=e[0];g[k+3]=e[1]}
 const lx=rLag.getContext('2d'),im=lx.createImageData(PW,PH),D=new Uint32Array(im.data.buffer);let F=new Float32Array(w*h);for(let y=0;y<h;y++){const b=Math.min(gh-2,y/N|0),v=y/N-b;for(let x=0;x<w;x++){const a=Math.min(gw-2,x/N|0),u=x/N-a,k=(b*gw+a)*6,f=c=>(g[k+c]*(1-u)+g[k+6+c]*u)*(1-v)+(g[k+gw*6+c]*(1-u)+g[k+gw*6+6+c]*u)*v;let d=0;if(av<1){const X=RF.a?f(4):0,Y=RF.a?f(5):0,q=RF.a?finVikt(X,Y,rTid):0;d+=(1-av)*((q<1?(1-q)*radarMjuk(f(0),f(1),n):0)+(q>0?q*Math.max(0,finEko(X,Y,rTid)):0))}if(av>0)d+=av*(sn_?sno(f(2),f(3)):natet(f(2),f(3),hh));F[y*w+x]=d}}
 // Styrkan fylls i mellan punkterna och färgas först därefter, bildpunkt för bildpunkt
 const nara=Math.max(0,Math.min(1,(map.getZoom()-6.3)/1.5)),kant=7/Q,FA_=mork()?FARG32M:FARG32,YT_=mork()?YTM:YT;const st=1/(Q*Z);for(let y=0,o=0;y<PH;y++){const fy=Math.min(h-1.001,y*st),b=fy|0,v=fy-b,r0=b*w,r1=r0+w;for(let x=0;x<PW;x++,o++){const fx=x*st,a=fx|0,u=fx-a,A=F[r0+a],B=F[r0+a+1],C=F[r1+a],E=F[r1+a+1],p=A+(B-A)*u,q=C+(E-C)*u,d=p+(q-p)*v;if(d<.1)continue;const mi=d>=60?960:d*16|0,ko=FA_[mi];if(!nara){D[o]=ko;continue}const nk=NIV[mi],gx=B-A+(E-C-B+A)*v,gy=q-p,hw=Math.max(.04,Math.sqrt(gx*gx+gy*gy)*kant);let e=(d-GR[nk])/hw+.5;e=e<=0?0:e>=1?1:e*e*(3-2*e);const c0=YT_[nk],c1=YT_[nk+1],n0=1-nara,r_=(c0[0]+(c1[0]-c0[0])*e)*nara+(ko&255)*n0,g_=(c0[1]+(c1[1]-c0[1])*e)*nara+(ko>>8&255)*n0,b_=(c0[2]+(c1[2]-c0[2])*e)*nara+(ko>>16&255)*n0;D[o]=(255<<24|(b_+.5|0)<<16|(g_+.5|0)<<8|(r_+.5|0))>>>0}}
 lx.putImageData(im,0,0);rx.drawImage(rLag,0,0,PW/Z,PH/Z);
 // Rundan ligger fri från regnet när man är nära
 const z=map.getZoom(),R_=routes[cur];if(R_&&z>8){if(rLinje!==R_.line){rLinje=R_.line;rMerc=R_.line}rx.globalCompositeOperation='destination-out';rx.lineJoin='round';rx.beginPath();rMerc.forEach((q,i)=>{const p=map.project(q);i?rx.lineTo(p.x,p.y):rx.moveTo(p.x,p.y)});rx.lineWidth=z>11?13:9;rx.stroke();rx.globalCompositeOperation='source-over'}}
const natRadar=()=>{const p=start||me||map.getCenter().toArray(),[x,y]=radarPx(p[0],p[1]);return x>0&&y>0&&x<RG.W&&y<RG.H};
const ritaSnart=()=>{if(!rRaf)rRaf=requestAnimationFrame(ritaRegn)};
map.on('render',()=>{if(regnar||rUt)ritaRegn()});
// Tiden ställs in med samma linjal som sträckan
const duM=new maplibregl.Marker({subpixelPositioning:true,element:el('me')});duM.getElement().style.zIndex=4;let duPa=false,rT0=0,rTempo=330,rSteg=0;
const kls=t=>new Date(t).toLocaleTimeString('sv-SE',{hour:'2-digit',minute:'2-digit'});
let rBit=FEM,rBast=null,rSlut=0,rMal=0;const dagen=t=>{const x=new Date(t).toLocaleDateString('sv-SE',{weekday:'short'}).replace('.','');return x[0].toUpperCase()+x.slice(1)};
// En symbol som följer vädret. Samma storlek och linje som alla andra ikoner.
const MOLN='<path d="M7.4 14.6a3.9 3.9 0 0 1-.3-7.8 5.2 5.2 0 0 1 10 1.2 3.3 3.3 0 0 1-.4 6.6z"/>',VI={klart:'<circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.500 5.500l1.400 1.400M17.100 17.100l1.400 1.400M18.500 5.500l-1.400 1.400M6.900 17.100l-1.400 1.400"/>',natt:'<path d="M19.500 14.300A8 8 0 1 1 9.700 4.500a6.300 6.300 0 0 0 9.800 9.800z"/>',mulet:'<g transform="translate(0 2)">'+MOLN+'</g>',
 dugg:MOLN+'<path d="M8.300 18.200v.1M12.200 18.200v.1M16.100 18.200v.1M10.200 21v.1M14.200 21v.1" stroke-width="2.100"/>',regn:MOLN+'<path d="M8.600 18l-.9 2.200M12.500 18l-.9 2.200M16.400 18l-.9 2.200"/>',sno:MOLN+'<path d="M8.300 17.400v3.200M6.900 18.200l2.800 1.600M9.700 18.200l-2.800 1.600M15.900 17.400v3.200M14.500 18.200l2.800 1.600M17.300 18.200l-2.800 1.600" stroke-width="1.400"/>',dimma:'<path d="M4 8h16M6.500 12h11M4 16h16"/>'},
 vik=(k,s=24)=>`<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${VI[k]}</svg>`;
const komma=x=>x.toFixed(1).replace('.',','),grader=x=>String(Math.round(x)||0).replace('-','−')+'°';
// Vädret där du springer vid en viss tid: radarn först, sedan prognosen
function vid(t){const T=VD&&VD.tim,nu=Date.now(),i=T?Math.max(0,Math.min(T.length-1,Math.floor((t-T[0].t)/36e5))):0,a=T&&T[i],b=T&&T[Math.min(T.length-1,i+1)],f=T?Math.max(0,Math.min(1,(t-a.t)/36e5)):0,l=k=>a[k]+(b[k]-a[k])*f,P=VD&&VD.prog;
 // Timmens regn gäller timmen före klockslaget
 const o=T?{temp:l('temp'),kanns:l('kanns'),v:l('v'),fran:a.fran,kod:(f<.5?a:b).kod,mm:b.mm,sann:b.sann}:{temp:P?P.temp:undefined,kanns:P?P.kanns:undefined,v:VD?VD.v:undefined,fran:VD?VD.fran:0,kod:3,mm:0};
 const n=RD&&RD.r;if(n&&t<n[n.length-1][0]+15e4){let m=n[0];for(const x of n)if(Math.abs(x[0]-t)<Math.abs(m[0]-t))m=x;o.mm=m[1]}else if(P&&P.r&&P.r.length&&t<P.r[P.r.length-1][0]){for(const x of P.r)if(t<=x[0]){o.mm=x[1];break}}
 const p=start||me;if(p&&RG.bild&&nu-RG.t<18e5&&t-nu<36e5){const d=eko(p,t);if(d>7)o.mm=Math.max(o.mm,.1,(10**(d/10)/200)**(1/1.6));o.svag=d>7&&d<11}
 if(o.mm<.1)o.mm=0;if(RD&&(Math.abs(t-nu)<9e5||!T&&t-nu<72e5)){o.temp=RD.temp;o.kanns=RD.kanns}
 const sn=o.temp<=.5;o.k=o.mm?sn?'sno':o.mm<.2||o.svag&&o.mm<.4?'dugg':'regn':o.kod===45||o.kod===48?'dimma':o.kod>=3||o.kod===undefined?'mulet':natt(t)?'natt':'klart';
 o.namn=o.mm?sn?(o.mm<.5?'Lätt snöfall':'Snöfall'):o.k==='dugg'?'Duggregn':o.mm<.5?'Lätt regn':o.mm<4?'Regn':'Kraftigt regn':o.k==='dimma'?'Dimma':o.k==='mulet'?'Mulet':o.kod>0?'Halvklart':'Klart';if(o.sann!==undefined&&t-nu>72e5&&(o.mm?o.sann<50:o.sann>=40)){o.kanske=true;if(o.mm)o.namn=sn?'Kanske snö':'Kanske regn'}return o}
// Bästa tiden att ge sig ut det närmaste dygnet: torrt, ljust och lite vind
function bastTid(R){const T=VD&&VD.tim;if(!T||!R||running)return null;const nu=Date.now(),L=R.km*3e5,q=t=>{let s=0;const n=Math.max(1,Math.ceil(L/9e5));for(let i=0;i<=n;i++){const x=t+L*i/n,w=vid(x);s+=((w.mm?1.5+Math.min(3,w.mm*2):0)+(t-nu>72e5&&!w.mm?(w.sann||0)/100:0)+Math.max(0,w.v-4)*.3+(natt(x)?R.lit>=.7?.35:.9:0)+Math.max(0,-4-w.kanns)*.15+Math.max(0,w.kanns-22)*.2)/(n+1)}return s+(t-nu)/36e5*.04};
 // Tiden man kan ge sig ut är så länge det är ungefär lika bra som när det är som bäst
 const N=t=>{const h=new Date(t).getHours();return h>=6&&h<22},t0=Math.ceil(nu/9e5)*9e5,A=[];for(let i=0;i<96;i++){const t=t0+i*9e5;A.push(N(t)&&N(t+L)?q(t)-(t-nu)/36e5*.04:99)}
 let m=-1;A.forEach((x,i)=>{if(x<99&&(m<0||x+i*.01<A[m]+m*.01))m=i});if(m<0)return null;let a=m,b=m;const ok=i=>A[i]<A[m]+.2;while(a>0&&ok(a-1))a--;while(b<95&&ok(b+1))b++;return{t:t0+a*9e5,slut:Math.round((t0+b*9e5+L)/9e5)*9e5}}
function symbolen(k){const b=$('mo');if(!k){if(regnar||!VD&&!RD)return;k=vid(Date.now()).k}if(b.dataset.k!==k){b.dataset.k=k;b.innerHTML=vik(k)}}
function linjalen(){const R=routes[cur],K=$('rskala'),nu=Date.now(),dygn=!running&&VD&&VD.tim;rTempo=takt();rBit=dygn?9e5:FEM;RSTEG=dygn?12:24;$('rlin').classList.toggle('dygn',!!dygn);rT0=Math.floor(nu/rBit)*rBit;const kvar=R?Math.max(0,R.km-(running?gjort:0))*rTempo*1e3:36e5;rSteg=dygn?192:Math.max(6,Math.min(24,Math.ceil((nu-rT0+kvar)/FEM)));rBast=bastTid(R);rSlut=R?R.km*rTempo*1e3:0;const mal=dygn&&R?rSlut/rBit*RSTEG:-1e3,mm=[];K.textContent='';
 for(let i=0;i<=rSteg;i++){const t=rT0+i*rBit,e=document.createElement('i'),d=new Date(t),k=dygn?d.getMinutes()===0:d.getMinutes()%15===0;e.className=k&&i||!i?'fem':dygn&&d.getMinutes()%30?'tyst':'';if(!i)e.dataset.t='Nu';else if(k&&i>(dygn?3:1))e.dataset.t=dygn&&!d.getHours()?dagen(t):kls(t);mm[i]=vid(Math.max(nu,t)).mm;if(mm[i]){const s=document.createElement('s');s.style.height=Math.round(Math.min(30,5+Math.sqrt(mm[i])*13))+'px';e.append(s)}K.append(e)}
 // Rundan börjar vid nålen och följer med när man drar
 rMal=dygn&&R?mal:0;const rb=$('rband');rb.hidden=!rMal;rb.textContent='';if(rMal)for(const[t,x]of[['Start',0],['Mål',Math.max(mal,38)]]){const m=document.createElement('span');m.textContent=t;m.style.left=x+'px';rb.append(m)}
 $('rlin').classList.toggle('blot',mm.some(x=>x));$('rlin').setAttribute('aria-valuemax',rSteg);}
let rCell='';
function visaTid(){const L=$('rlin'),x=L.scrollLeft,nu=Date.now(),R=routes[cur],K=$('rskala').children,i=Math.round(x/RSTEG);rTid=Math.max(nu,rT0+x/RSTEG*rBit);if(x<2)rTid=nu;for(let k=0;k<=rSteg;k++){const e=K[k];e.classList.toggle('und',k===i&&Math.abs(x-i*RSTEG)<5);e.classList.toggle('nu',k===i);if(!rMal)continue;const d=k*RSTEG-x;if(d<-260||d>260)continue;
  // Klockslagen tonar undan där rundan ligger
  if(e.dataset.t)e.style.setProperty('--lo',Math.max(0,Math.min(1,(Math.min(Math.abs(d),Math.abs(d-Math.max(rMal,38)))-31)/10)));if(e.firstChild)e.firstChild.className=d>=-6&&d<=rMal+3?'':'ute'}
 const visa=i&&Math.abs(x-i*RSTEG)<5?rT0+i*rBit:rTid;$('rkl').textContent=(new Date(visa).getDate()!==new Date(nu).getDate()?dagen(visa)+' ':'')+kls(visa);L.setAttribute('aria-valuenow',i);L.setAttribute('aria-valuetext',kls(visa));
 // Under rundan visar pricken var du är vid den valda tiden
 if(R&&running){const c=langs(R),T=c[c.length-1],k=Math.min(T,gjort+(rTid-nu)/1e3/rTempo);let j=c.findIndex(v=>v>=k);if(j<0)j=c.length-1;const f=j?(k-c[j-1])/((c[j]-c[j-1])||1):0,a=R.line[Math.max(0,j-1)],b=R.line[j];duM.setLngLat([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]);if(!duPa){duM.addTo(map);duPa=true}duM.getElement().style.opacity=rTid-nu<6e4||map.getZoom()<11?0:''}
 const w=vid(rTid),bort=R?Math.max(0,R.km-(running?gjort:0))*rTempo*1e3:36e5;let mm=0,topp=0,byt=0;for(let t=0;t<bort;t+=FEM){const q=vid(rTid+t).mm;mm+=q*Math.min(FEM,bort-t)/36e5;topp=Math.max(topp,q)}
 for(let t=FEM;t<6*36e5&&!byt;t+=FEM)if(!vid(rTid+t).mm===!!w.mm&&!vid(rTid+t+FEM).mm===!!w.mm)byt=rTid+t;
 symbolen(w.k);clearTimeout(SNO.ko);SNO.ko=setTimeout(snoFram,70);const nar=byt?kls(Math.round(byt/FEM)*FEM):'',sn=w.temp<=.5,hel=nar?(w.mm?'Till ':'Från ')+nar:'Under rundan';
 const tal_=(t,v,s)=>`<div class="cell"><span>${t}</span><b>${v}</b><em>${s}</em></div>`,m=R?medvind(R,w.fran):0,bw=rBast&&vid(rBast.t),bast=running||!R?'':`<div class="cell" id="rbast"><span>Bäst att springa</span><b>${rBast?kls(rBast.t)+'–'+kls(rBast.slut):'–'}</b><em>${rBast?(new Date(rBast.t).getDate()!==new Date(nu).getDate()?'I morgon':[bw.mm||bw.sann>=30?'Minst regn':'Torrt',natt(rBast.t)||natt(rBast.slut-18e5)?'':'ljust'].filter(Boolean).join(' och ')):VF?'Når inte prognosen':'Hämtar prognosen'}</em></div>`;
 const h=`<div class="rut tre">${tal_(w.mm?w.namn:w.kanske?sn?'Kanske snö':'Kanske regn':'Regn',(mm<.05?topp?'0,1':'0':komma(mm))+'<small> mm</small>',hel)}${w.temp===undefined?'':tal_('Temperatur',grader(w.temp),'Känns som '+grader(w.kanns))}${w.v===undefined?'':tal_('Vind',Math.round(w.v)+'<small> m/s</small>',Math.round(w.v)<3?'Lugnt':m>.2?'Medvind hem':m<-.2?'Motvind hem':'Växlande')}${bast}</div>`;
 if(h!==rCell){rCell=h;$('rinfo').innerHTML=h}ritaSnart()}
$('rlin').addEventListener('scroll',()=>{if(regnar)visaTid()},{passive:true});
$('rlin').onkeydown=e=>{const d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];if(d){e.preventDefault();$('rlin').scrollBy({left:d*RSTEG})}};
let rFore=1,rVy=null;
// I väderläget försvinner markens färger, så att bara regnet syns
const MARK=['bebyggt','industri','aker','gras','skog','sand','berg','plan','planK','kyrkogard','vatmark','hojd','hus','back','grusvag','stig','grus','grus2','gang','gangK','lednamn','ledp','gamla','led0','led1','ledV'];let markVar=null,rUt=0,byterT=0;
const RUTT=['rt0','rt1','rtg','ty0','ty1','ty2','pil','vatwc','vatwc2'];
function stilla(pa){if(!ready||!map.getLayer('slojan')||pa===!!markVar)return;const D={duration:480,delay:0},satt=(l,p,v)=>{map.setPaintProperty(l,p+'-transition',D);map.setPaintProperty(l,p,v)};
 if(pa){markVar=[];for(const l of gatl?MARK.concat(RUTT):MARK){const L_=map.getLayer(l);if(!L_)continue;for(const p of L_.type==='symbol'?['text-opacity','icon-opacity']:[L_.type+'-opacity']){markVar.push([l,p,map.getPaintProperty(l,p)]);satt(l,p,0)}}
  for(const[l,p,v]of[['vatten','fill-color',mork()?'#0e2836':'#ecf5ff'],['bg','background-color',mork()?'#17191a':'#ffffff'],['strandlinje','line-color',mork()?'#2f4a57':'#cfd9df'],['slojan','background-opacity',.45]]){markVar.push([l,p,map.getPaintProperty(l,p)]);satt(l,p,v)}}
 else{for(const[l,p,v]of markVar)satt(l,p,v);markVar=null}}
function visaRegn(pa,steg){if(pa===regnar)return;if(pa){if(gatl)visaGator(false);if(valjer)nyRunda(false);if(editing)setEdit(false);if(vald>=0&&!running)$('stang').click();legend(false);rFore=Math.min(step,running?1:2)}helT=Date.now()+900;B.add('byter');regnar=pa;B.toggle('vader',pa);$('peek').offsetHeight;requestAnimationFrame(()=>requestAnimationFrame(()=>B.remove('byter')));$('mo').className=pa?'on':'';$('mo').setAttribute('aria-pressed',pa);$('rv').hidden=!pa;clearTimeout(rUt);rUt=0;regnCv.getAnimations().forEach(a=>a.cancel());if(pa)regnCv.hidden=false;else{rUt=setTimeout(()=>{rUt=0;regnCv.hidden=true},380);regnCv.animate([{opacity:byterT===0?.6:1},{opacity:0}],{duration:380,easing:'ease-out',fill:'forwards'})} for(const e of pa?[$('rkl'),$('rv')]:[$('val'),$('peek'),$('men'),$('plan'),$('rest'),$('kn')])if(e.animate)e.animate([{opacity:0},{}],{duration:380,easing:'ease-out'});
 stilla(pa);near();
 if(pa){VN=0;vader(start||me);linjalen();$('rlin').scrollLeft=0;visaTid();hamtaRegn();hamtaNat();to(1);const p=start||me;rVy=null;if(p&&!running){rVy=1;const o=topp_();const pad={top:o+30,bottom:Math.min(vis,HH()*.66)+30,left:40,right:84},b=new maplibregl.LngLatBounds();(routes[cur]?routes[cur].line:[p]).forEach(q=>b.extend(q));const c=map.cameraForBounds(b,{padding:pad,bearing:0,maxZoom:13});if(c)map.easeTo({center:c.center,zoom:c.zoom-.85,bearing:0,duration:700,easing:t=>1-(1-t)**3})}rors(regnCv,[{opacity:0},{opacity:1}],{duration:450})}else{symbolen(vid(Date.now()).k);if(duPa){duM.remove();duPa=false}if(rVy){map.setPadding({top:0,bottom:0,left:0,right:0});rVy=null}to(steg===undefined?rFore:steg,true)}}
// Det gamla tonar bort först, sedan byts innehållet och det nya tonar fram. Kartan börjar direkt.
function vaxla(){if(byterT)return;const pa=!regnar;if(running||matchMedia('(prefers-reduced-motion:reduce)').matches){visaRegn(pa);return}$('mo').className=pa?'on':'';stilla(pa);const G_=(pa?[$('val'),$('peek'),$('men'),$('plan'),$('rest'),$('kn')]:[$('peek'),$('rv')]).map(e=>e.animate([{},{opacity:0}],{duration:140,easing:'ease-in',fill:'forwards'}));if(!pa)regnCv.animate([{opacity:1},{opacity:.6}],{duration:140,fill:'forwards'});byterT=setTimeout(()=>{byterT=0;G_.forEach(a=>a.cancel());visaRegn(pa)},140)}
$('mo').onclick=vaxla;
setInterval(()=>{symbolen();if(regnar&&!document.hidden){hamtaRegn();if($('rlin').scrollLeft<2&&Date.now()-rT0>=rBit){linjalen()}visaTid()}},3e4);
window._run=Sprungit;window._regn={RG,RF,eko,rita:n=>{const t=performance.now();for(let i=0;i<n;i++){rTid+=6e4;ritaRegn()}return(performance.now()-t)/n},vid,basta:()=>bastTid(routes[cur]),RN};
// Ny version hämtas både vid start och när man kommer tillbaka till appen, men aldrig mitt i en runda
// Den nya versionen laddas ner hel innan appen byter
const SW=navigator.serviceWorker,hel=async v=>{if(!SW||!SW.controller)return true;return new Promise(ok=>{const k=new MessageChannel(),t=setTimeout(()=>ok(false),4e4);k.port1.onmessage=e=>{clearTimeout(t);ok(e.data)};SW.controller.postMessage({hamta:v},[k.port2])})};
if(SW)setTimeout(()=>SW.register('sw.js').then(()=>SW.ready).then(r=>r.active.postMessage({hamta:+V})).catch(()=>{}),2500);
let versT=0;function nyast(){if(running||editing||Date.now()-versT<2e4)return;versT=Date.now();fetch('v.txt?'+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.text():V).then(v=>{v=v.trim();if(+v>+V&&!running&&!editing&&!document.hidden&&!new URLSearchParams(location.search).get('v')?.startsWith(v+'.')){hel(+v).then(ok=>{if(ok&&!running&&!editing&&!document.hidden&&Date.now()-rordT>1500)location.replace('?v='+v+'.'+Date.now())})}}).catch(()=>{})}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)nyast()});addEventListener('pageshow',nyast);
// Även när appen ligger öppen: en gång i minuten, men bara när ingen har rört skärmen på en stund
let rordT=0;for(const n of ['pointerdown','touchmove','wheel','keydown'])addEventListener(n,()=>rordT=Date.now(),{passive:true,capture:true});
setInterval(()=>{if(!document.hidden&&Date.now()-rordT>12e3)nyast()},6e4);
// En mening om rundan: vart den går och det enda som är värt att veta innan. Aldrig det som redan står på skärmen.
// Jonathan springer 5 minuter per kilometer. Under rundan gäller den verkliga farten.
const takt=()=>{const t=running&&sprunget>.3?sek()/sprunget:300;return t>150&&t<1200?t:300};
function vatt(R){const nu=Date.now(),n=Math.max(1,Math.ceil(R.km*takt()/300)),c=langs(R),T=c[c.length-1],met=RD&&RD.r||VD&&VD.prog&&VD.prog.r,o=[];for(let i=0;i<=n;i++){const t=nu+i*FEM,k=c.findIndex(v=>v>=T*i/n-1e-6),p=R.line[k<0?c.length-1:k];let mm=0;if(RG.bild&&nu-RG.t<18e5){const v=eko(p,t);if(v>7)mm=Math.max(.06,(10**(v/10)/200)**(1/1.5))}if(met)for(const x of met)if(Math.abs(x[0]-t)<=(met===(RD&&RD.r)?15e4:45e4)&&x[1]>=.1)mm=Math.max(mm,x[1]);o.push(mm)}return o}
// Platserna man passerar, i ordning, med hur långt bort de ligger från start
function passerar(R){const c=langs(R),s=R.line[0],o=[];for(const [n,[p]] of OD){if(/^(Kalmar|Stockholm)$/.test(n))continue;let b=9,k=0,at=s;for(let i=0;i<R.line.length;i+=2){const d=dist(R.line[i],p);if(d<b){b=d;k=c[i];at=R.line[i]}}if(b<.4)o.push({n,b,k,bort:dist(at,s)})}return o.sort((a,b)=>a.k-b.k)}
// Brantaste kilometern: hur mycket den stiger och var den börjar
function backe(R){const p=R.h&&R.h.p;if(!p)return null;const n=p.length-1,w=Math.max(2,Math.round(n/R.km));let m=[0,0];for(let i=0;i<n;i++){let lo=p[i];for(let q=i+1;q<=Math.min(n,i+w);q++)if(p[q]-lo>m[0])m=[p[q]-lo,i]}return{upp:m[0],km:m[1]/n*R.km}}
// Rundan i ord
function mening(R){const S=x=>x?x[0].toUpperCase()+x.slice(1)+'.':'',km_=x=>Math.max(1,Math.round(x))+'\u00a0km';
 let a='';
 // Vändpunkten är den plats, ö eller slinga som ligger närmast rundans bortersta punkt
 const st=R.line[0],F=R.line.reduce((m,p)=>dist(p,st)>dist(m,st)?p:m,st),FD=dist(F,st),kand=[];for(const [n,[p]] of OD)if(!/^(Kalmar|Stockholm)$/.test(n)&&dist(p,F)<.9)kand.push([dist(p,F),n]);for(const l of leder)if(l.n&&l.km&&l.km<15){let m=9;for(const g of l.g)for(const p of g)m=Math.min(m,dist(p,F));if(m<.3)kand.push([m,utanKm(snygg(l.n))])}
 kand.sort((x,y)=>x[0]-y[0]);const bort=R.slinga&&R.delar?utanKm(R.slinga):kand.length&&FD>.8?kand[0][1]:'',fk=langs(R)[R.line.indexOf(F)],namn=namnet(R),P=passerar(R).filter(x=>x.n!==bort&&x.n!==namn&&x.bort>.35),hem=P.filter(x=>x.k>fk+.3&&x.k<R.km-.4).sort((x,y)=>x.b-y.b)[0];
 // Namnet står redan på kortet, så det upprepas inte här
 const forbi=()=>P.length?'förbi '+P.sort((x,y)=>x.b-y.b).slice(0,2).sort((x,y)=>x.k-y.k).map(x=>x.n).join(' och '):'',hemat=hem&&(hem.b<.22?'genom ':'förbi ')+hem.n;
 if(bort&&bort!==namn)a='ut mot '+bort+(hem?' och hem '+hemat:' och tillbaka');else if(bort&&hem)a='hem '+hemat;else a=forbi();
 // En sak, den som påverkar rundan mest
 const nu=Date.now(),d1=natt(nu+R.km*takt()*1e3),B=backe(R),vag=R.quiet===undefined?0:(1-R.quiet)*R.km;let b='';
 // Vädret är detsamma för alla rundor och hör till molnknappen. Belysning nämns bara när rundorna skiljer sig åt.
 if(d1&&R.lit>=.7&&routes.some(x=>x.lit<.5))b='upplyst i mörkret';
 else if(B&&B.upp>=25)b='längsta backen kommer '+(B.km<.6?'direkt':'efter '+km_(B.km));
 else if(vag>=1.5)b=Math.round(vag)+'\u00a0km nära större väg';
 return[S(a),S(b)].filter(Boolean).join(' ')}
let menT='';function visaMening(R){let t='';if(R)try{t=mening(R)}catch(e){console.log('mening',''+e)}if(t===menT&&(menH||!t))return;const forst=!menT;menT=t;const p=$('men').firstChild;p.textContent=t;menH=t?p.offsetHeight:0;S.style.setProperty('--mh',menH+'px');if(!forst&&t)rors(p,[{opacity:.2},{opacity:1}],{duration:380});if(!running&&!valjer&&!regnar&&!S.dataset.haller&&step&&step<3)put(stops()[step],true)}
Object.assign(window._regn,{alla:()=>routes.map(R=>namnet(R)+': '+mening(R)),mening:o=>mening({...routes[cur],...o})});
}
