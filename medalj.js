// Medaljerna. Allt byggs av tal i telefonen: formen, texten, ljuset och baksidan.
import * as T from './lib/three.js?v=0.187.0';
import TYP from './lib/bokstav.js?v=1';
const {toCreasedNormals}=T;
export const UTG=1;const LYS=.42;
const H=.30,C=.014,PI=Math.PI,rad=g=>g*PI/180;
// Yta mellan kurvor med lika många punkter
function yta(K){const p=[];for(let i=0;i<K.length-1;i++){const a=K[i],b=K[i+1];for(let j=0;j<a.length-1;j++)p.push(...a[j],...b[j],...b[j+1],...a[j],...b[j+1],...a[j+1])}
 let n=0;for(let i=0;i<p.length;i+=9)n+=(p[i+3]-p[i])*(p[i+7]-p[i+1])-(p[i+4]-p[i+1])*(p[i+6]-p[i]);
 if(n<0)for(let i=0;i<p.length;i+=9)for(let k=0;k<3;k++){const t=p[i+3+k];p[i+3+k]=p[i+6+k];p[i+6+k]=t}return p}
// Vinkelprofil: [grader, höjd]. Lodräta snitt är två punkter på samma vinkel.
function vinkel(P,r0,R){const Q=[];P.forEach((p,i)=>{if(i){const q=P[i-1],n=Math.max(1,Math.ceil(Math.abs(p[0]-q[0])/1.6));for(let k=1;k<n;k++)Q.push([q[0]+(p[0]-q[0])*k/n,q[1]+(p[1]-q[1])*k/n])}Q.push(p)});
 return yta(Q.map(([g,z])=>{const s=Math.sin(rad(g)),c=Math.cos(rad(g));return Array.from({length:19},(_,k)=>{const r=r0+(R-r0)*Math.sin(k/18*PI/2);return[r*s,r*c,z]})}))}
// Ringar: [cx, cy, radie, höjd]
const ringar=(L,n=200)=>yta(L.map(([x,y,r,z])=>Array.from({length:n+1},(_,i)=>[x+r*Math.sin(i/n*2*PI),y+r*Math.cos(i/n*2*PI),z])));
// Ett och samma ämne för alla medaljer: slät kant, samma höjd och samma djup. Mönstret ligger alltid mellan botten B och topp H.
const D=.088,B=H-D,RK=.938,RI=RK+.002,TOPP=H,MA=.925;
const amne=()=>[ringar([[0,0,RK+.01,B-.028],[0,0,0,B-.028]],96),ringar([[0,0,.988,H],[0,0,RK,H]],240),kantyta([[1,C/.62,0],[1,H-.018,0],[.9985,H-.0105,24],[.9945,H-.0045,55],[.988,H,88]]),ringar([[0,0,RK,H],[0,0,RK,B-.03]],240)];
// Kanten får sina normaler direkt ur formen. Räknas de ur trianglarna blir den randig.
// Profil: [radie, höjd, lutning i grader], där 0 pekar rakt ut och 90 rakt upp.
function kantyta(L,n=360){const p=[],q=[];for(let i=0;i<L.length-1;i++)for(let k=0;k<n;k++){const u=k/n*2*PI,w=(k+1)/n*2*PI,v=(a,[r,z,g])=>{p.push(r*Math.sin(a),r*Math.cos(a),z);q.push(Math.sin(a)*Math.cos(rad(g)),Math.cos(a)*Math.cos(rad(g)),Math.sin(rad(g)))},a=L[i],b=L[i+1];v(u,a);v(u,b);v(w,b);v(u,a);v(w,b);v(w,a)}p.norm=q;return p}
// Mitten är lika stor på alla medaljer
const HUB=.54,mitt=()=>[ringar([[0,0,HUB,H],[0,0,0,H]],240),ringar([[0,0,HUB,B-.03],[0,0,HUB,H]],240)];
// En välvd räffla, 0 till 1 tvärs över
const kupa=u=>B+(TOPP-B)*Math.pow(Math.max(0,1-Math.pow(Math.abs(2*u-1),2.3)),.62);
// Punkterna tätnar mot dalarna så att kurvan blir jämn
const tat=q=>Array.from({length:q+1},(_,k)=>(1-Math.cos(k/q*PI))/2);
// Ett spår: en rundad fräs med skarp kant. q är avståndet från spårets mitt, 0 till 1.
const FR=1.1,FK=Math.sqrt(FR*FR-1),fras=q=>q>=1?0:(Math.sqrt(FR*FR-q*q)-FK)/(FR-FK),djupt=w=>Math.min(D*.92,w*.85);
const US=[-1,-.97,-.9,-.8,-.66,-.5,-.33,-.16,0,.16,.33,.5,.66,.8,.9,.97,1];
// Raka spår som kapas rent av en cirkel strax innanför kanten. C är spårens mitt, w halva bredden.
// nav: spåren kapas även runt mitten. Annars börjar de från mittlinjen, och med oppen=true går de rakt igenom.
const tvarsNog=w=>{const n=Math.max(16,2*Math.ceil(w/.012));return Array.from({length:n+1},(_,i)=>-Math.cos(i/n*PI)*.5+(i/n-.5))};
function spar(C,w,{lo=-1,nav=false,oppen=false,vrid=p=>p}){const E=.962,g=djupt(w),ut=[],kol=[],U=tvarsNog(w),mer=(a,b)=>{const n=Math.max(1,Math.ceil((b-a)/.02));for(let i=0;i<=n;i++)kol.push([a+(b-a)*i/n,1])};let x0=lo*E;for(const c of C){mer(x0,c-w);for(const u of U)kol.push([c+w*u,Math.abs(u)]);x0=c+w}mer(x0,E);
 for(const t of nav||oppen?[1,-1]:[1]){const K=kol.map(([x,q])=>{const Y=Math.sqrt(Math.max(0,E*E-x*x)),b=Math.sqrt(Math.max(0,MA*MA-x*x)),a=nav&&Math.abs(x)<HUB?Math.sqrt(HUB*HUB-x*x):0,z=H-g*fras(q),kant=a||!nav&&!oppen?H:z;return[[0,kant],[a,kant],[a,z],[(a+b)/2,z],[b,z],[b,H],[Math.max(Y,b),H]].map(([y,z])=>vrid([x,t*y,z]))});ut.push(yta(K))}return ut}
const jamna=(n,w)=>{const p=2*MA/n;return Array.from({length:n},(_,i)=>-MA+p*(i+.5))};
const radie=(n,b=2*MA/n)=>b*.455;
// Slät halva: t=-1 nedåt, 1 uppåt
const slat=t=>{const N=120,F=[];for(let i=0;i<=N;i++){const x=-.962*Math.cos(i/N*PI);F.push([[x,0,H],[x,t*.962*Math.sin(i/N*PI),H]])}return[yta(F)]};
// Dag och natt är varandras spegelbilder: ett steg per timme, som reser sig mot talet eller sjunker mot det
function himmel(n,t,cy=-t*.27){n=Math.max(3,Math.min(9,n));const N=240,K=[],ring=(u,z)=>{const q=RI+(HUB-RI)*u;return Array.from({length:N+1},(_,k)=>{const v=k/N*2*PI,s=Math.sin(v),c=Math.cos(v),w=(RI-HUB)/n-Math.abs(cy)/n*(c*(cy<0?-1:1)),g=Math.min(D*.92,Math.max(.004,w*.95));return[q*s,cy*u+q*c,H-g*(1-z)]})};for(let i=0;i<n;i++)for(let k=0;k<=16;k++){const v=k/16;K.push(ring((i+v)/n,t>0?1-Math.cos(v*PI/2):Math.cos(v*PI/2)))}return{y:[...amne(),yta(K),...mitt().map(p=>p.map((v,i)=>i%3===1?v+cy:v))],t:[0,cy,H]}}
const blad=(P)=>vinkel(P,HUB-.01,RI);
// Jordklotets längdgrader: ju längre bort, desto fler. Spåren löper ihop i polerna.
function glob(n){const Ys=Array.from({length:97},(_,i)=>-MA*Math.cos(i/96*PI)),E=.962,K=[],rad__=(f,z)=>K.push(Ys.map(y=>{const X=Math.sqrt(Math.max(0,MA*MA-y*y));return[X*f,y,z(X)]}));
 for(let i=0;i<n;i++){const a=-PI/2+PI*(i+.035)/n,b=-PI/2+PI*(i+.965)/n,A=Math.sin(a),C_=Math.sin(b);for(const u of US)rad__((A+C_)/2+(C_-A)/2*u,X=>H-djupt(X*(C_-A)/2)*fras(Math.abs(u)))}
 return[yta(K),ringar([[0,0,E,H],[0,0,MA,H]],192)]}
// En yta där höjden räknas ut i varje punkt, med normalen direkt ur formeln. d är hur djupt det är, 0 till 1.
function falt(d,g,nr=56,nt=720){const r0=HUB-.004,r1=RI,z=(x,y)=>H-g*d(x,y),e=.0012,V=[],p=[],q=[];for(let i=0;i<=nr;i++){const r=r0+(r1-r0)*i/nr,L=[];for(let k=0;k<nt;k++){const v=k/nt*2*PI,x=r*Math.sin(v),y=r*Math.cos(v),a=-(z(x+e,y)-z(x-e,y))/(2*e),b=-(z(x,y+e)-z(x,y-e))/(2*e),l=Math.hypot(a,b,1);L.push([x,y,z(x,y),a/l,b/l,1/l])}V.push(L)}
 const t=v=>{p.push(v[0],v[1],v[2]);q.push(v[3],v[4],v[5])};for(let i=0;i<nr;i++)for(let k=0;k<nt;k++){const w=(k+1)%nt,A=V[i][k],B_=V[i+1][k],C_=V[i+1][w],E=V[i][w];t(A);t(C_);t(B_);t(A);t(E);t(C_)}p.norm=q;p.skugga=true;return p}
// Stadsplan: två ringar kvarter med gator emellan. Tre delar i den inre för fyra i den yttre, och ringgatan ligger så att alla kvarter har exakt samma yta.
function kvarter(n){const w=.034,k=n+1,G=Math.sqrt((4*HUB*HUB+3*RI*RI)/7),s=q=>q<1?(1+Math.cos(q*PI))/2:0;return falt((x,y)=>{const r=Math.hypot(x,y),v=Math.atan2(x,y),a=s(Math.min(Math.abs(r-HUB),Math.abs(r-G),Math.abs(r-RI))/w),p=2*PI/((r>G?4:3)*k),u=((v/p%1)+1.5)%1-.5,b=s(Math.abs(u)*p*r/w);return a+b-a*b},.04,84,12*k*Math.ceil(1000/(12*k)))}
// Samma runda om och om igen: en räffla per gång, alla lika långa och alla ett stycke runt mitten
function varven(n){const b=2*PI/n,al=Math.min(b*.462,.17),K=[],M=30,rad__=(v,q)=>K.push(Array.from({length:M+1},(_,k)=>{const f=k/M,r=HUB-.004+(RI-HUB+.004)*f,s=v+1.05*f,lut=1.05*r/(RI-HUB),z=H-djupt(al*r/Math.hypot(1,lut)*1.5)*fras(q);return[r*Math.sin(s),r*Math.cos(s),z]}));
 for(let i=0;i<n;i++){const c=b*i;if(b/2-al>.03)for(let k=1;k<8;k++)rad__(c-b/2+(b/2-al)*k/8,1);for(const u of US)rad__(c+al*u,Math.abs(u));if(b/2-al>.03)for(let k=1;k<8;k++)rad__(c+al+(b/2-al)*k/8,1)}K.push(K[0]);return yta(K)}
// Uppför: raka räfflor i vinkel, spegelvända mot varandra, med spetsen uppåt
function uppfor(n){const k=1.7,q=Math.hypot(1,k),E=RI,topp=E*q,b=(topp+E)/n,w=b*.455,g=djupt(w*.85),S=[],ut=[];for(let i=0;i<n;i++)for(const u of US)S.push([-E+b*(i+.5)+w*u,Math.abs(u)]);
 for(const t of[1,-1])ut.push(yta(S.filter(([s])=>Math.abs(s)<topp*.9999).map(([s,f])=>{const d=Math.sqrt(Math.max(0,E*E*q*q-s*s)),a=Math.max(0,(s*k-d)/(q*q)),c=Math.max(a,(s*k+d)/(q*q));return Array.from({length:9},(_,i)=>{const x=a+(c-a)*i/8;return[t*x,s-k*x,H-g*fras(f)]})})));return ut}
// Varje form räknar ut sig själv från talet. Svaret är ytor, textens plats och höjd.
const FORM={
 varv(n){const e=[25,50,100,200,250,500,1000].find(e=>n/e<=26)||2000,m=Math.max(4,Math.round(n/e)),L=[],a=RI,d=(a-HUB+.004)/m,g=Math.min(D*.92,d*1.2);for(let i=0;i<m;i++){if(!i)L.push([0,0,a,TOPP]);L.push([0,0,a-d*(i+.5),TOPP-g],[0,0,a-d*(i+1),TOPP])}return{y:[...amne(),ringar(L,240),...mitt()],t:[0,0,H]}},
 korn(n){const r0=.585,r1=.915,s=Math.min(.045,.62*Math.sqrt((r1*r1-r0*r0)/n)),h=Math.min(TOPP-B,s*1.5),z=TOPP-h,y=[...amne(),ringar([[0,0,RI,z],[0,0,.5,z]]),...mitt()],p=[];for(let i=0;i<n;i++){const r=Math.sqrt(r0*r0+(r1*r1-r0*r0)*(i+.5)/n),a=i*2.399963,x=r*Math.sin(a),yy=r*Math.cos(a);p.push(...ringar([[x,yy,s,z],[x,yy,s*.92,z+h*.42],[x,yy,s*.62,z+h*.82],[x,yy,0,z+h]],12))}y.push(p);return{y,t:[0,0,H]}},
 // Ett blad per kilometer, alla lika
 trappa(n){n=Math.max(3,Math.round(n));const d=360/n,P=[];for(let i=0;i<n;i++)for(let k=0;k<=12;k++){const v=k/12;P.push([(i+v)*d,B+(TOPP-B)*Math.sin(v*PI/2)])}return{y:[...amne(),blad(P),...mitt()],t:[0,0,H]}},
 // En pelare per kilometer
 timme(km){return{y:[...amne(),...spar(jamna(km),radie(km),{}),...slat(-1)],t:[0,-.42,H]}},
 rader(n){return{y:[...amne(),...spar(jamna(n),radie(n),{nav:true,vrid:([x,y,z])=>[y,-x,z]})],t:[0,0,H]}},
 veckor(n){return{y:[...amne(),...spar(jamna(n),radie(n),{nav:true})],t:[0,0,H]}},
 hojd(n){return{y:[...amne(),...uppfor(n),...mitt()],t:[0,0,H]}},
 bort(n){return{y:[...amne(),...glob(n),...mitt()],t:[0,0,H]}},
 gator(n){return{y:[...amne(),kvarter(n),...mitt()],t:[0,0,H]}},
 varje(n){return{y:[...amne(),varven(n),...mitt()],t:[0,0,H]}},
 vecka(U){const n=Math.max(2,Math.min(14,Math.round(U.reduce((a,b)=>a+b,0)/7))),b=360/7,p=(b-6)/n,al=rad(p*.455),K=[],rad__=(v,q)=>{const z=r=>H-djupt(al*r)*fras(q);K.push([[v,0,H],[v,HUB,H],...[0,.25,.5,.75,1].map(t=>[v,HUB+(MA-HUB)*t,z(HUB+(MA-HUB)*t)]),[v,MA,H],[v,.962,H]])};
  for(let i=0;i<7;i++){const v0=(i-.5)*b+3;for(let j=0;j<=5;j++)rad__(rad(v0-6+6*j/5+p*.045),1);for(let k=0;k<n;k++){const c=rad(v0+p*(k+.5));for(const u of tvarsNog(al*MA))rad__(c+al*u,Math.abs(u))}}
  K.push(K[0].map(([v,r,q])=>[v+2*PI,r,q]));return{y:[...amne(),yta(K.map(L=>L.map(([v,r,q])=>[r*Math.sin(v),r*Math.cos(v),q])))],t:[0,0,H]}},
 gryning(n){return himmel(n,1)},
 natt(n){return himmel(n,-1)},
 // Kallt räknas nedåt från nollan i mitten, varmt uppåt. Exakta spegelbilder.
 kallt(n){return halva(n,-1)},
 varmt(n){return halva(n>24?Math.round(n/2):n,1)},
 vagor(mm,d){const n=Math.max(2,Math.round(mm)),y=[...amne()],W=Array.from({length:n-1},(_,k)=>Math.pow(1.42,k)),S_=W.reduce((a,b)=>a+b,0),l=.875-HUB,L=[];let r=HUB;const G=[];for(let k=0;k<n;k++){G.push([r,.013+.007*k/(n-1)]);r+=(W[k]||0)/S_*l}
  const z=x=>B+(TOPP-B)*Math.min(1,G.reduce((s,[c,b])=>s+Math.exp(-Math.pow((x-c)/b,2)*.9),0)),m=520;for(let i=0;i<=m;i++){const x=RI+(HUB-.07-RI)*i/m;L.push([0,0,x,z(x)])}L.push([0,0,0,B]);return{y:[...amne(),ringar(L,240)],t:[0,0,B]}},
 vind(n){const a=HUB,Rb=RI,q=Rb-a*a/Rb,N=150,sida=t=>{const K=[],Fl=[[.0005,1]];for(let i=0;i<n;i++)for(const u of US)Fl.push([(i+.5+.41*u)/n,Math.abs(u)]);Fl.push([.99995,1]);const Z=[];for(let i=0;i<Fl.length;i++){Z.push(Fl[i]);const b=Fl[i+1];if(b&&b[1]===1&&Fl[i][1]===1)Z.push([(b[0]+Fl[i][0])/2,1])}
  for(const[f,s]of Z){const psi=q*f,u=Math.asin(f),k=[];for(let j=0;j<=N;j++){const e=j/N,g=e<.5?.5*Math.pow(2*e,2.4):1-.5*Math.pow(2-2*e,2.4),v=u+(PI-2*u)*g,w=psi/Math.sin(v),r=Math.min(Rb,(w+Math.sqrt(w*w+4*a*a))/2);k.push([r*Math.cos(v),t*r*Math.sin(v),H-djupt(.41*q/n*Math.min(1,.45+(r-HUB)*2))*fras(s)])}K.push(k)}return yta(K)};return{y:[...amne(),sida(1),sida(-1),...mitt()],t:[0,0,H]}},
 // Land är slätt där det är sprunget och räfflat där det är kvar. Vattnet runt om ligger på botten.
 stad(P,d){const Q=skar(P,.9757),c=snitt(Q,d.andel),y=[...amne()],n=26,h=2*RI/n,V=[];
  for(let i=0;i<n;i++)for(let j=0;j<=10;j++){const v=j/10*PI,yy=-RI+h*(i+.5)-h*.5*Math.cos(v),X=Math.sqrt(Math.max(0,RI*RI-yy*yy));V.push(Array.from({length:25},(_,k)=>{const x=-X*Math.cos(k/24*PI),f=Math.sin(Math.min(1,(RI-Math.hypot(x,yy))/.05)*PI/2);return[x,yy,B+.026*(1-(1-Math.sin(v))*f)]}))}const hav=geometri([yta(V)]),zl=B+.032;
  const x=(c<=-1?[Q]:halvplan(Q,c,1)).map(q=>skiva(q,B-.02,H,.012));if(c>-1){for(const q of halvplan(Q,c,-1))x.push(skiva(q,B-.02,zl,.003));y.push(...rafflor(Q,c-.010,zl-.006,TOPP))}
  return{y,hav,x,t:[0,c<=-1?0:d.andel>=.5?Math.max(0,c+.30):Math.min(0,c-.30),H]}}};
const halva=(n,t)=>({y:[...amne(),...halvspar(n,t),...slat(-t)],t:[0,-t*.42,H]});
// n räfflor tvärs över ena halvan, räknade från mitten
function halvspar(n,t){const p=MA/n;return spar(Array.from({length:n},(_,i)=>p*(i+.5)),radie(n,p),{lo:0,oppen:true,vrid:([x,y,z])=>[y,t*x,z]})}
const yta_=Q=>{let a=0;for(let i=0;i<Q.length;i++){const[x,y]=Q[i],[u,v]=Q[(i+1)%Q.length];a+=x*v-u*y}return Math.abs(a)/2};
// Klipper en form mot medaljens runda innerkant
const klipp=(Q,R=RI,n=96)=>{for(let k=0;k<n&&Q.length;k++){const a=(k+.5)/n*2*PI,c=Math.cos(a),s=Math.sin(a),d=R*Math.cos(PI/n),in_=p=>p[0]*c+p[1]*s-d,U=[];for(let i=0;i<Q.length;i++){const p=Q[i],q=Q[(i+1)%Q.length],u=in_(p),v=in_(q);if(u<=0)U.push(p);if(u<0&&v>0||u>0&&v<0){const t=u/(u-v);U.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}Q=U}return Q};
// Stadsdelen fyller tre fjärdedelar av medaljen, med tyngdpunkten i mitten
const punkter=P=>{const Q=[];for(let i=2;i<P.length;i+=2)Q.push([P[i]/1000,P[i+1]/1000]);return Q};
function skar(P,ut){const Q=punkter(P),cx=P[0]/1000,cy=P[1]/1000,m=g=>Q.map(([x,y])=>[(x-cx)*g,(y-cy)*g]);let a=1,b=9;for(let i=0;i<22;i++){const g=(a+b)/2;if(yta_(klipp(m(g)))<PI*RI*RI*.74)a=g;else b=g}const S=ut||RI;return klipp(m(b).map(([x,y])=>{const r=Math.hypot(x,y),q=r>.9&&r<S+.02?(S+.02)/r:1;return[x*q,y*q]}),S)}
// Delar formen längs en vågrät linje, i en eller flera bitar
function halvplan(Q,c,t){const U=[];let k=[];const n=Q.length,S=[];for(let i=0;i<n;i++){const p=Q[i],q=Q[(i+1)%n],u=(p[1]-c)*t,v=(q[1]-c)*t;if(u>=0)k.push(p);if(u>=0!==v>=0){const f=u/(u-v),x=[p[0]+(q[0]-p[0])*f,c];k.push(x);if(v<0){S.push(k);k=[]}}}
 if(!S.length)return k.length>2?[k]:[];if(k.length)S[0]=k.concat(S[0]);const E=[];S.forEach((s,i)=>E.push([s[0][0],i,0],[s.at(-1)[0],i,1]));E.sort((a,b)=>a[0]-b[0]);const par=new Map;for(let i=0;i+1<E.length;i+=2){const[a,b]=[E[i],E[i+1]];par.set(a[1]+'_'+a[2],b);par.set(b[1]+'_'+b[2],a)}
 const tagen=new Set;for(let i=0;i<S.length;i++){if(tagen.has(i))continue;let P=[],j=i,vand=0,steg=0;while(!tagen.has(j)&&steg++<99){tagen.add(j);P=P.concat(vand?S[j].slice().reverse():S[j]);const m=par.get(j+'_'+(vand?0:1));if(!m)break;j=m[1];vand=m[2]}if(P.length>2&&yta_(P)>2e-4)U.push(P)}return U}
const snitt=(Q,p)=>{if(p>=.995)return-2;const A=yta_(Q)*p;let a=-1,b=1;for(let i=0;i<26;i++){const c=(a+b)/2;halvplan(Q,c,1).reduce((s,q)=>s+yta_(q),0)>A?a=c:b=c}return(a+b)/2};
function skiva(Q,z0,z1,b){const h=new T.Shape();Q.forEach(([x,y],i)=>i?h.lineTo(x,y):h.moveTo(x,y));const e=new T.ExtrudeGeometry(h,{depth:z1-z0-b,bevelSize:b*.8,bevelOffset:-b*.8,bevelThickness:b,bevelSegments:3});e.translate(0,0,z0);const c=toCreasedNormals(e,.75),p=c.attributes.position.array,n=c.attributes.normal.array;for(let i=0;i<p.length;i+=9)if(Math.abs(p[i+2]-p[i+5])+Math.abs(p[i+2]-p[i+8])<1e-6)for(let k=0;k<9;k+=3){n[i+k]=n[i+k+1]=0;n[i+k+2]=p[i+2]>(z0+z1)/2?1:-1}return c}
// Lodräta räfflor med exakt samma delning, avslutade precis vid kustlinjen
function rafflor(Q,topp,z0,z1){const N=52,q=10,h=2*RI/N,ut=[];let K=[],forr=-1;const klar=()=>{for(const k of K)if(k.length>1)ut.push(yta(k));K=[]};for(let i=0;i<=N*q;i++){const x=-RI+h*i/q+(i%q?0:1e-6),Y=[];for(let j=0;j<Q.length;j++){const a=Q[j],b=Q[(j+1)%Q.length];if(a[0]<=x!==b[0]<=x)Y.push(a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]))}Y.sort((a,b)=>a-b);const S=[];for(let j=0;j+1<Y.length;j+=2){const lo=Y[j]+.006,hi=Math.min(topp,Y[j+1]-.006);if(hi-lo>.012)S.push([lo,hi])}
  if(S.length!==forr){klar();K=S.map(()=>[]);forr=S.length}const u=(i%q)/q,z=z0+(z1-z0)*Math.pow(Math.sin(u*PI),.55),e=.010;S.forEach(([lo,hi],j)=>{const m=K[j],f=m.at(-1);if(f&&(Math.abs(f[0][1]-lo)>.2||Math.abs(f.at(-1)[1]-hi)>.2)){ut.push(...(m.length>1?[yta(m)]:[]));K[j]=[]}const a=lo+e,b=Math.max(a,hi-e);K[j].push([[x,lo,z0-.05],[x,lo,Math.max(z0-.04,z-e)],...Array.from({length:17},(_,k)=>{const y=a+(b-a)*(1-Math.cos(k/16*PI))/2;return[x,y,z]}),[x,hi,Math.max(z0-.04,z-e)],[x,hi,z0-.05]])})}klar();return ut}
function geometri(ytor){const G=[];for(const p of ytor){const g=new T.BufferGeometry();if(p.norm){g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(p.norm,3));g.userData.kant=!p.skugga;G.push(g);continue}g.setAttribute('position',new T.Float32BufferAttribute(p,3));G.push(toCreasedNormals(g,.42))}return G}
const bak=()=>{const p=ringar([[0,0,1,C],[0,0,1-C,0],[0,0,.955,0],[0,0,.945,.007],[0,0,0,.007]]);for(let i=0;i<p.length;i+=9)for(let k=0;k<3;k++){const t=p[i+3+k];p[i+3+k]=p[i+6+k];p[i+6+k]=t}return p};

const TON0={guld:'#dcae5c',silver:'#c6cad0',brons:'#b06f48',svart:'#3b3d42',vit:'#dedbd4',orange:'#ff5a1e',gra:'#6b6b6c'};export const TON={...TON0};
let SILVER=TON.silver,SVART=TON.svart,VIT=TON.vit,GRA=TON.gra;
// I ett tema får metallerna temats färger
export function tema(P){const b=(a,c,t)=>{const h=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)),u=h(a),v=h(c);return'#'+u.map((x,k)=>Math.round(x+(v[k]-x)*t).toString(16).padStart(2,'0')).join('')};Object.assign(TON,TON0,P?{guld:P.sek,brons:b(P.acc,'#ffffff',.1),orange:P.acc,silver:P.mork?'#b9b6cf':b(P.p,P.i,.2),svart:P.mork?b(P.vat,'#000000',.1):b(P.i,'#808080',.12),vit:P.mork?'#dedbd4':b(P.p,P.i,.07),gra:b(P.vat,'#8a8a8a',.35)}:{});SILVER=TON.silver;SVART=TON.svart;VIT=TON.vit;GRA=TON.gra;if(R&&!oppen&&!spelar&&!iListan)slack()}
let KORN=null;const korn=()=>{if(KORN)return KORN;const n=512,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),I=g.createImageData(n,n);for(let i=0;i<I.data.length;i+=4){for(let k=0;k<3;k++)I.data[i+k]=127.5+(Math.random()+Math.random()+Math.random()-1.5)*85;I.data[i+3]=255}g.putImageData(I,0,0);KORN=new T.CanvasTexture(c);KORN.wrapS=KORN.wrapT=1000;KORN.anisotropy=4;return KORN};
const KM=.022,KR=.03;
const farg_=q=>{q.onBeforeCompile=s=>{s.uniforms.korn={value:korn()};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vK;varying float vKz;').replace('#include <begin_vertex>','#include <begin_vertex>\nvK=position.xy*.92;vKz=abs(normal.z);');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D korn;varying vec2 vK;varying float vKz;').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nvec3 kn=(texture2D(korn,vK).rgb-.5)*smoothstep(.75,.97,vKz);roughnessFactor=clamp(roughnessFactor+kn.z*'+KR.toFixed(3)+'*2.,.04,1.);').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+vec3(kn.xy*'+KM.toFixed(3)+'*2.,0.));').replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.specularF90=mix(1.,.4,metalnessFactor);')};return q};
const material=c=>farg_(new T.MeshPhysicalMaterial({color:new T.Color(c),...(c===GRA?{metalness:.8,roughness:.46,envMapIntensity:1.05}:c===VIT?{metalness:.62,roughness:.36,envMapIntensity:1.25}:{metalness:1,roughness:.3})}));
// Texten: en rad blir en lista med [bokstav, bredd]
const rad_=(t,k)=>{const{g,k:K}=TYP[k],L=[...String(t)].map(c=>g[c]?c:c===' '||c==='\u202f'||c==='\u00a0'?' ':'').filter(Boolean);return L.map((c,i)=>[k+c,(g[c][1]+(K[c+L[i+1]]||0))/1000])};
const bredd=(R,s,sp=0)=>R.reduce((a,g)=>a+g[1]*s+sp,0)-sp;
const kanter=R=>{let x=0,lo=9,hi=-9;for(const[k,b]of R){const g=TYP[k[0]].g[k.slice(1)];if(g[0]){lo=Math.min(lo,x+g[2]/1000);hi=Math.max(hi,x+g[3]/1000)}x+=b}return lo>hi?[0,0]:[lo,hi]};
const CAP=.7275,LS=.102;
function satt(d,[x,y]){const ut=[],luft=.082,rak=(R,x,y,s)=>{for(const[g,b]of R){ut.push([g,x,y,s,0]);x+=b*s}return x},grad=d.v.endsWith('°'),V=rad_(grad?d.v.slice(0,-1):d.v,'v'),N=rad_(d.u||'','l'),[lo,hi]=kanter(V),[l0,l1]=kanter(N),s=Math.min(.30,.96/(hi-lo)),hog=N.length?s*CAP+luft+LS*CAP:s*CAP,y0=y+hog/2-s*CAP;
 const x1=rak(V,x-(lo+hi)/2*s,y0,s);if(grad)rak(rad_('°','v'),x1,y0,s);rak(N,x-(l0+l1)/2*LS,y0-luft-LS*CAP,LS);return ut}
const P2={},stig=k=>P2[k]=P2[k]||new Path2D(TYP[k[0]].g[k.slice(1)][0]);
const duk=()=>{const c=document.createElement('canvas');c.width=c.height=1024;return c};
const mask=L=>{const c=duk(),g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';for(const[k,x,y,s,v]of L){g.save();g.translate((1+x)*512,(1-y)*512);g.rotate(v);g.scale(s*.512,-s*.512);g.fill(stig(k));g.restore()}return c};
// Blästrad text: egen botten och korn som ljuset får tag i. Sorten matt är baksidans botten.
function yttext(c,farg,z,sort){const W=1024,D=c.getContext('2d').getImageData(0,0,W,W).data;let a=W,b=W,e=0,f=0;for(let y=0;y<W;y+=2)for(let x=0;x<W;x+=2)if(D[(y*W+x)*4+3]>20){if(x<a)a=x;if(x>e)e=x;if(y<b)b=y;if(y>f)f=y}a=Math.max(0,a-12);b=Math.max(0,b-12);e=Math.min(W,e+14);f=Math.min(W,f+14);const w=e-a,h=f-b,m=new Float32Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)m[y*w+x]=D[((y+b)*W+x+a)*4+3]/255;
 const ny=()=>{const k=document.createElement('canvas');k.width=w;k.height=h;const g=k.getContext('2d');return[k,g,g.createImageData(w,h)]},[k1,g1,I1]=ny(),[k2,g2,I2]=ny();
 const bas=new T.Color(farg),ljus=farg!==GRA&&bas.getHSL({},T.SRGBColorSpace).l>.4,bot=ljus?bas.clone().multiplyScalar(sort==='matt'?(farg===VIT?.19:farg===SILVER?.24:.20):farg===VIT?.05:farg===SILVER?.09:.13):new T.Color(sort==='matt'?(farg===GRA?'#2b2b2d':'#6d7077'):'#b4b7bd'),t8=q=>{const o=q.clone().convertLinearToSRGB();return[o.r*255,o.g*255,o.b*255]},A=t8(bas),C_=t8(bot);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,j=i*4,q=m[i],br=q;let nx=0,nyy=0;const kn=q*(sort==='matt'?.16:.9);nx+=(Math.random()-.5)*kn;nyy+=(Math.random()-.5)*kn;const n=1/Math.hypot(nx,nyy,1);I2.data[j]=127.5+127.5*nx*n;I2.data[j+1]=127.5+127.5*nyy*n;I2.data[j+2]=127.5+127.5*n;I2.data[j+3]=255;for(let c=0;c<3;c++)I1.data[j+c]=A[c]+(C_[c]-A[c])*q;I1.data[j+3]=br*255}
 g1.putImageData(I1,0,0);g2.putImageData(I2,0,0);const t1=new T.CanvasTexture(k1),t2=new T.CanvasTexture(k2);t1.colorSpace=T.SRGBColorSpace;t1.anisotropy=t2.anisotropy=8;
 const vit=farg===VIT,o=new T.Mesh(new T.PlaneGeometry(w/512,h/512),new T.MeshPhysicalMaterial({map:t1,normalMap:t2,transparent:true,depthWrite:false,metalness:vit?.3:.85,roughness:.72,polygonOffset:true,polygonOffsetFactor:-2}));o.position.set((a+w/2)/512-1,1-(b+h/2)/512,z);o.receiveShadow=true;return o}
// Baksidan: en bild i mitten och två rader längs kanten, lite större än framsidans enhet
function bakrad([a,b]){const ut=[],sp=.0022,skriv=(x,ner)=>{let N=rad_(x||'','l');const R=ner?.868:.781,rm=.825;let s=.12;const max=2.5*rm;if(bredd(N,s,sp)>max)s*=max/bredd(N,s,sp);let v=-bredd(N,s,sp)/2;for(const[k,w]of N){const m=(v+w*s/2)/rm,A=ner?PI-m:m,ro=ner?-m:m,h=w*s/2;ut.push([k,R*Math.sin(A)-h*Math.cos(ro),R*Math.cos(A)+h*Math.sin(ro),s,ro]);v+=w*s+sp}};skriv(a,false);skriv(b,true);return ut}
function baktext(k){const R=k.filter(Boolean).map(t=>rad_(t,'l')),s=Math.min(.165,...R.map(N=>1.45/bredd(N,1))),h=s*1.32,ut=[];R.forEach((N,i)=>{const[a,b]=kanter(N);let x=-(a+b)/2*s;for(const[g,w]of N){ut.push([g,x,((R.length-1)/2-i)*h-s*CAP/2,s,0]);x+=w*s}});return ut}
// Passar in punkter i en cirkel med radien RR
const passa=(P,RR)=>{let a=9e9,b=9e9,c=-9e9,d=-9e9;for(const[x,y]of P){a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)}const mx=(a+c)/2,my=(b+d)/2;let h=1e-9;for(const[x,y]of P)h=Math.max(h,Math.hypot(x-mx,y-my));return([x,y])=>[(x-mx)*RR/h,(y-my)*RR/h]};
// Kartans plats. Höga rundor flyttas upp och krymps så mycket som tempot under behöver, så att det aldrig når datumet.
function kartplats(b){const f=passa(b.rutt.flat(),.56);if(!b.t)return f;const Y=b.rutt.flat().map(p=>f(p)[1]),lo=Math.min(...Y),h=Math.max(...Y)-lo,BOT=-.40;if(lo>=BOT)return f;const k=Math.min(1,.98/h);return p=>{const[x,y]=f(p);return[x*k,BOT+(y-lo)*k]}}
// Snittempot: en liten rad precis under kartan
function undertext(b){const f=kartplats(b),y=Math.min(...b.rutt.flat().map(p=>f(p)[1]))-.065-.12*CAP,N=rad_(b.t,'l'),[l,h]=kanter(N);let x=-(l+h)/2*.12;return N.map(([g,w])=>{const q=[g,x,y,.12,0];x+=w*.12;return q})}
function bakbild(b){const c=duk(),g=c.getContext('2d'),X=x=>(1+x)*512,Y=y=>(1-y)*512;g.fillStyle=g.strokeStyle='#fff';g.lineJoin=g.lineCap='round';const dra=P=>{g.beginPath();P.forEach(([x,y],i)=>i?g.lineTo(X(x),Y(y)):g.moveTo(X(x),Y(y)))};
 if(b.rutt){const f=b.rutt.length?kartplats(b):0;g.lineWidth=14;for(const L of b.rutt){dra(L.map(f));g.stroke()}}
 else if(b.alla){const f=passa(b.alla.flat(),.60);g.lineWidth=b.alla.length>150?2.2:b.alla.length>40?3:5;g.globalAlpha=b.alla.length>150?.62:b.alla.length>40?.8:1;for(const L of b.alla){dra(L.map(f));g.stroke()}g.globalAlpha=1}
 else if(b.form){const Q=punkter(b.form);dra(Q.map(passa(Q,.60)));g.closePath();g.fill()}

 return c}
const cache=new Map;
const nyckel=d=>[d.f,typeof d.a==='number'||!d.id?JSON.stringify(d.a):d.id,d.andel||0].join('|');
function delar(d){const k=nyckel(d);let F=cache.get(k);if(!F){const f=FORM[d.f](d.a,d);F={G:[...geometri(f.y),...(f.x||[])],hav:f.hav,t:f.t};if(cache.size>30){const[a,b]=cache.entries().next().value;[...b.G,...(b.hav||[])].forEach(g=>g.dispose());cache.delete(a)}cache.set(k,F)}return F}
let bakG=null;
// En baksida är {k:[överst, nederst], rutt|alla|form}. Finns ingen karta står bara texten där, i mitten.
function baksida(d,b){const c=TON[d.c],B=new T.Group(),karta=b.rutt||b.alla||b.form,tx=mask(karta?bakrad(b.k).concat(b.t&&b.rutt&&b.rutt.length?undertext(b):[]):baktext(b.k)),g=tx.getContext('2d');if(karta)g.drawImage(bakbild(b),0,0);if(c===SVART)B.add(yttext(tx,c,0,'blast'));else{const q=duk(),e=q.getContext('2d',{willReadFrequently:true});e.fillStyle='#fff';e.beginPath();e.arc(512,512,.944*512,0,7);e.fill();e.globalCompositeOperation='destination-out';e.drawImage(tx,0,0);B.add(yttext(q,c,0,'matt'))}B.position.z=.0035-.095;B.rotation.y=PI;return B}
function bygg(d){const F=delar(d),c=TON[d.c],mat=material(c),O=new T.Group(),X=new T.Group(),m=(g,q)=>{const o=new T.Mesh(g,q);o.castShadow=q===mat;o.receiveShadow=!g.userData.kant;return o};
 for(const g of F.G)X.add(m(g,mat));if(F.hav){const hm=new T.MeshPhysicalMaterial({color:new T.Color(c).multiplyScalar(.30),metalness:1,roughness:.5});for(const g of F.hav)X.add(m(g,hm))}
 {const o=yttext(mask(satt(d,F.t)),c,F.t[2]+.005,'blast');if(d.lj!==undefined){o.material.emissive=new T.Color(c);o.material.emissiveIntensity=LYS}X.add(o)}X.scale.z=.62;bakG=bakG||geometri([bak()])[0];O.add(X,m(bakG,mat));
 O.children.forEach(o=>o.position.z-=.095);const U=new T.Group();U.rotation.order='YXZ';U.add(O);return U}
// Ljuset: mörk studio med några stora lådor
function studio(r){const s=new T.Scene();s.background=new T.Color(0x050506);const l=(x,y,z,w,h,i,c='#fff')=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
 l(-6,5,5,5,6,9);l(6.5,2,2.4,1.4,9,11);l(1,-7,4,8,1.6,5);{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),q=g.createLinearGradient(100,0,28,128);q.addColorStop(0,'#fff');q.addColorStop(.42,'#b9b9b9');q.addColorStop(1,'#3a3a3a');g.fillStyle=q;g.fillRect(0,0,128,128);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(9,9),new T.MeshBasicMaterial({map:t,color:new T.Color(1.35,1.35,1.35),side:T.DoubleSide}));m.position.set(0,0,10);m.lookAt(0,0,0);s.add(m)}l(-2.5,3.5,9,5,3,1.6);l(-7,-2,-1,1.5,7,4);l(3,7,-3,8,2,5);l(-3,-4,-7,6,4,3);l(4,3,-7,3,4,4);l(6,0,-7.5,5,9,.75);l(-4.5,0,-8.5,5,9,.75);
 const p=new T.PMREMGenerator(r),t=p.fromScene(s,.015).texture;p.dispose();return t}
function scen(r){const s=new T.Scene();s.environment=studio(r);const k=new T.DirectionalLight('#fff',3.2);k.position.set(-3.2,3.4,3);k.castShadow=true;k.shadow.mapSize.set(2048,2048);Object.assign(k.shadow.camera,{left:-1.5,right:1.5,top:1.5,bottom:-1.5,near:1,far:9});k.shadow.bias=-.0006;k.shadow.normalBias=.022;k.shadow.radius=3;s.add(k);const a=new T.DirectionalLight('#fff',0),b=new T.DirectionalLight('#fff',0);s.add(a,b);s.userData={k,a,b};
 return s}
// Ljuset från 0 till 1. Vid 0 ligger medaljen i mörker och bara ett släpljus från sidan stryker över kanterna. Vid 1 är det studioljuset.
function ljus(x){const{k,a,b}=S.userData,m=(p,q)=>{const t=Math.max(0,Math.min(1,(x-p)/(q-p)));return t*t*(3-2*t)},full=m(.42,1);S.environmentIntensity=.018+.982*Math.pow(full,1.6);S.environmentRotation.set(0,0,(1-m(.3,1))*1.5);k.intensity=3.2*full;
 // Släpljuset vandrar runt medaljen medan det tänds och lämnar över till studion
 const v=2.5-2.9*m(0,.8),h=.10+.5*m(.1,.8),st=(.3+2.1*m(0,.45))*(1-m(.6,1));a.position.set(Math.cos(v)*3,Math.sin(v)*3,h*3);a.intensity=st*2.4;b.position.set(Math.cos(v+2.7)*3,Math.sin(v+2.7)*3,.16);b.intensity=st*.5}
// Medaljen du inte fått än: ljuset vandrar långsamt runt kanten i samma fart hela tiden, ungefär ett varv på en kvarts minut. p är tiden, f hur mycket som är kvar när den stängs.
function sken(lj,p,f){ljus(lj);const{a,b}=S.userData,q=Math.min(1,p/2),lugn=q*q*(3-2*q),sv=.35*lugn,v=f>.5?.42*(p-1+Math.exp(-p)):0,dov=f<1?Math.abs(2*f-1):1;const vrid=(l,g,h)=>{const x=l.position.x,y=l.position.y,c=Math.cos(g),s=Math.sin(g);l.position.set(x*c+y*s,y*c-x*s,l.position.z+h)};vrid(a,v,.35*sv*f);vrid(b,v,0);a.intensity=a.intensity*(1+f*(.5*lugn+.9*sv))+f*(.2*lugn+.4*sv);b.intensity=b.intensity*(1+f*(1.2*lugn+1.6*sv))+f*.15*lugn;a.intensity*=dov;b.intensity*=dov;S.environmentIntensity+=f*(.006*lugn+.014*sv)}
let R=null,S=null,K=null,vilar=0;
function vakna(){clearTimeout(vilar);if(R)return;R=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});R.setClearColor(0,0);R.toneMapping=T.ACESFilmicToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;S=scen(R);ljus(1);K=new T.PerspectiveCamera(20,1,.1,50);R.domElement.addEventListener('webglcontextlost',()=>{if(R)slack()})}
function slack(){const r=R;R=S=null;for(const F of cache.values())[...F.G,...(F.hav||[])].forEach(g=>g.dispose());cache.clear();bakG=null;if(r){r.dispose();try{r.forceContextLoss()}catch{}r.domElement.remove()}}
// Minnet lämnas tillbaka när medaljerna inte använts på en stund
const vila=()=>{clearTimeout(vilar);vilar=setTimeout(()=>{if(!oppen&&!spelar&&!iListan)slack()},15e3)};
const bort=U=>{if(S)S.remove(U);U.traverse(o=>{if(o.isMesh&&o.material.map){o.material.map.dispose();o.material.normalMap?.dispose();o.geometry.dispose()}})};
const vy=(z,a)=>{K.clearViewOffset();K.aspect=a;K.position.z=z;K.updateProjectionMatrix()};
// En stillbild med genomskinlig botten. Får vänta medan en medalj är öppen.
// d.lj: en medalj du inte fått än ligger kvar i mörkret
export async function bild(d,px=600,ry=0,lj=d.lj??1){while(oppen||spelar||iListan)await new Promise(r=>setTimeout(r,300));vakna();R.setPixelRatio(1);R.setSize(px*2,px*2,false);vy(6.0,1);const U=bygg(d);U.rotation.y=ry;S.add(U);ljus(lj);R.render(S,K);ljus(1);bort(U);const c=document.createElement('canvas');c.width=c.height=px;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(R.domElement,0,0,px,px);const b=await new Promise((ok,nej)=>c.toBlob(b=>b?ok(b):nej(new Error('bild')),'image/webp',.92));vila();return b}
// Stor medalj: dra för att snurra, tryck för att vända
let oppen=null,spelar=0;
const CSS=`#mstor{position:fixed;inset:0;z-index:40;background:#121213;color:#f3f2ee;touch-action:none;user-select:none;-webkit-user-select:none;animation:mstor .4s cubic-bezier(.16,1,.3,1)}@keyframes mstor{from{opacity:0}}#mstor.ut{opacity:0;transition:opacity .22s}#mstor canvas{position:absolute;inset:0;width:100%;height:100%;animation:mstorc .6s cubic-bezier(.16,1,.3,1)}@keyframes mstorc{from{transform:scale(.86)}}#mstor .mx{position:absolute;top:calc(env(safe-area-inset-top) + 14px);right:14px;width:44px;height:44px;min-height:0;padding:0;border-radius:22px;background:#2a2b2d;color:inherit;display:grid;place-items:center}#mstor .mn{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom) + 24px);display:flex;flex-direction:column;align-items:center;gap:16px}#mstor .mg{height:52px;min-height:0;padding:0 26px;border-radius:26px;background:#f3f2ee;color:#17191a;font-weight:600;justify-content:center}#mstor.vax{background:none}#mstor.vax,#mstor.vax canvas{animation:none}#mstor .mb{position:absolute;inset:0;background:#121213}#mstor.kort .mb{background:#0c0d0e}#mstor .mt{position:absolute;pointer-events:none;z-index:2}#mstor .mt p{margin:0;padding:0;font:400 17px/1.4 -apple-system,Inter,system-ui,sans-serif;color:inherit;text-wrap:balance}#mstor .mt p:not(:nth-child(2)){color:#8d8f92}#mstor.vax :is(.mx,.mn){animation:mstor .35s .28s both}@media(prefers-reduced-motion:reduce){#mstor,#mstor canvas{animation:none}}`;
// Rörelsen är densamma i listan och i stort: dra snurrar, släpp så lägger den sig på närmaste sida
function myntet(d,bak,ry=0,mal=0){const U=bygg(d),M={U,ry,mal,rx:0,v:0,drar:false};if(bak)U.children[0].add(baksida(d,bak()));
 // Ett svep är alltid precis ett halvt varv: till andra sidan, eller tillbaka om man ångrar sig
 M.fran=mal;M.auto=null;M.ta=()=>{M.drar=true;M.auto=null;M.v=0;M.fran=Math.round(M.ry/PI)*PI};
 M.steg=dt=>{if(M.auto){const a=M.auto;a.t+=dt;const p=Math.max(0,Math.min(1,a.t/a.T)),u=1-Math.pow(1-p,1.6);M.ry=a.a+(a.b-a.a)*u*u*(3-2*u);M.rx-=M.rx*Math.min(1,dt*7);if(p>=1){M.ry=M.mal=a.b;M.v=0;M.auto=null}return}if(!M.drar){M.v+=((M.mal-M.ry)*89-M.v*13.8)*dt;M.ry+=M.v*dt;M.rx-=M.rx*Math.min(1,dt*7)}};
 M.till=(b,T,vanta=0)=>{M.drar=false;M.mal=b;M.auto={a:M.ry,b,T,t:-vanta}};
 M.dra=(dx,dy,dt,k=.0105)=>{M.ry=Math.max(M.fran-PI,Math.min(M.fran+PI,M.ry+dx*k));M.rx=Math.max(-.7,Math.min(.7,M.rx+dy*.006));M.v=M.v*.6+dx*k/Math.max(.004,dt)*.4};M.slapp=()=>{M.drar=false;const o=M.ry-M.fran,s=Math.sign(o)||1,gar=Math.abs(o)>.5&&M.v*s>-1.5||M.v*s>1.5;M.v=Math.max(-13,Math.min(13,M.v));M.mal=M.fran+(gar?s*PI:0)};M.vand=()=>{M.drar=false;M.mal=Math.round(M.ry/PI)*PI+PI};M.still=()=>!M.drar&&!M.auto&&Math.abs(M.mal-M.ry)<.004&&Math.abs(M.v)<.02;return M}
// fram: medaljen är ny och kommer ur mörkret
export function oppna(d,bak,knapp,vand,fram,plats,kort){if(oppen)return;if(iListan)iListan.klart();vakna();spelar=0;const E=document.createElement('div');E.id='mstor';E.setAttribute('role','dialog');E.setAttribute('aria-label',d.namn||'Medalj');const st=document.createElement('style');st.textContent=CSS;E.append(st,R.domElement);R.domElement.style.cssText='transform-origin:0 0';
 const x=document.createElement('button');x.className='mx';x.setAttribute('aria-label','Stäng');x.innerHTML='<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15"/></svg>';const ned=document.createElement('div');ned.className='mn';E.append(x,ned);
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)fram=plats=false;const vax=!!plats&&plats.isConnected&&!fram,m=myntet(d,bak,(vand?PI:0)-(fram?.55:vax?0:1.5),(vand?PI:0)-(fram?.55:0));let gung=vax?0:1,stanger=false,nu=0,kvar=1;S.add(m.U);let lj=0;if(fram){ljus(0);ned.style.cssText='opacity:0;transition:opacity .6s'}let sist=performance.now(),x0=0,y0=0,ror=0,t0=0,gar=true;
 const D=vax?document.createElement('div'):null;if(vax){D.className='mb';E.classList.add('vax');E.prepend(D)}
 // Kortets kant blir skärmens kant
 const kant=()=>{const r=kort.getBoundingClientRect();const tk=kort.closest('#body,#lisl'),y=Math.max(r.top,tk?tk.getBoundingClientRect().top:0);return`inset(${y}px ${innerWidth-r.right}px ${innerHeight-r.bottom}px ${r.left}px round 28px)`},hel='inset(0px 0px 0px 0px round 0px)';let tx=null;if(vax&&kort){E.classList.add('kort');const q=kort.querySelector(':scope>div'),r=q&&q.getBoundingClientRect();if(q){tx=q.cloneNode(true);tx.className='mt';[...q.children].forEach((p,i)=>{const c=getComputedStyle(p),t=tx.children[i];if(t)for(const k of['fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','fontVariantNumeric','fontFeatureSettings','fontKerning','fontOpticalSizing','textRendering','textWrap','webkitFontSmoothing'])if(c[k])t.style[k]=c[k]});tx.style.cssText=`left:${r.left}px;top:${r.top}px;width:${r.width}px`;E.append(tx)}}
 // Var medaljen ligger i listan, uttryckt som läge och storlek på den stora
 const fran=()=>{const r=plats.getBoundingClientRect(),w=innerWidth,h=innerHeight,f=Math.tan(rad(10)),s=(r.width/2/(5.905*f))/(h/2/((K.position.z-.095)*f)),bx=w/2,by=h*.455;return`translate(${r.left+r.width/2-bx*s}px,${r.top+r.height/2-by*s}px) scale(${s})`};
 const stang=snabb=>{if(!gar||stanger)return;if(vax&&snabb!==true&&R&&plats.isConnected&&plats.getBoundingClientRect().width){stanger=true;const sida=vand?1:0,n=Math.round(m.ry/PI),b=(Math.abs(n%2)===sida?n:m.ry>n*PI?n+1:n-1)*PI;m.till(b,.36);R.domElement.animate([{transform:'none'},{transform:fran()}],{duration:380,easing:'cubic-bezier(.32,.72,0,1)',fill:'forwards'});if(kort&&kort.isConnected){E.animate([{clipPath:hel},{clipPath:kant()}],{duration:380,easing:'cubic-bezier(.32,.72,0,1)',fill:'forwards'});if(tx)tx.animate([{opacity:0},{opacity:0,offset:.5},{opacity:1}],{duration:380,fill:'forwards'})}else D.animate([{opacity:1},{opacity:0}],{duration:200,delay:125,easing:'ease-in-out',fill:'forwards'});x.style.cssText=ned.style.cssText='animation:none;opacity:0;transition:opacity .15s';removeEventListener('resize',matt);removeEventListener('keydown',tangent);setTimeout(()=>{gar=false;plats.style.visibility='';bort(m.U);if(R){ljus(1);R.domElement.getAnimations().forEach(a=>a.cancel());R.domElement.remove()}E.remove();oppen=null;vila()},390);return}
  gar=false;if(vax)plats.style.visibility='';E.classList.add('ut');removeEventListener('resize',matt);removeEventListener('keydown',tangent);setTimeout(()=>{bort(m.U);if(R){ljus(1);R.domElement.remove()}E.remove();oppen=null;vila()},220)};
 if(knapp){const b=document.createElement('button');b.className='mg';b.textContent=knapp.text;b.onclick=()=>{stang(true);knapp.gor()};ned.append(b)}
 const matt=()=>{if(!R)return;const w=innerWidth,h=innerHeight,f=Math.tan(rad(10));R.setPixelRatio(Math.min(devicePixelRatio,2.5));R.setSize(w,h,false);vy(Math.max(1.17/(f*w/h),1.17/(f*.62)),w/h);K.setViewOffset(w,h,0,h*.045,w,h)};
 const ruta=t=>{if(!gar)return;if(!R){stang();return}const dt=Math.min(.04,Math.max(0,(t-sist)/1000));sist=t;if(fram){lj+=dt;const x=Math.max(0,Math.min(1,(lj-.7)/4));ljus(x);if(!m.drar&&x>.12&&m.mal<0&&m.mal>-1){m.mal=-.55*(1-Math.min(1,(x-.12)/.7))}if(x>=1){fram=false;if(Math.abs(m.mal)<.3)m.mal=0;ned.style.opacity=1}}gung=stanger?Math.max(0,gung-dt*4):Math.min(1,gung+dt*(m.auto?0:.7));if(d.lj!==undefined){gung=0;nu+=dt;kvar=stanger?Math.max(0,kvar-dt*3.2):1;sken(d.lj,nu,kvar)}m.steg(dt);m.U.rotation.set((m.rx+gung*Math.sin(t/1700)*.05)*Math.cos(m.ry),m.ry+gung*Math.sin(t/2100)*.075,0);R.render(S,K);requestAnimationFrame(ruta)};
 const tangent=e=>{if(e.key==='Escape')stang();if(e.key==='ArrowRight')m.mal+=PI;if(e.key==='ArrowLeft')m.mal-=PI};
 E.addEventListener('pointerdown',e=>{if(e.target.closest('button')||stanger)return;m.ta();x0=e.clientX;y0=e.clientY;ror=0;t0=e.timeStamp;try{E.setPointerCapture(e.pointerId)}catch{}});
 E.addEventListener('pointermove',e=>{if(!m.drar)return;const dx=e.clientX-x0,dy=e.clientY-y0;m.dra(dx,dy,(e.timeStamp-t0)/1000);x0=e.clientX;y0=e.clientY;t0=e.timeStamp;ror+=Math.abs(dx)+Math.abs(dy)});
 const upp=()=>{if(m.drar)ror<7?m.vand():m.slapp()};E.addEventListener('pointerup',upp);E.addEventListener('pointercancel',upp);x.onclick=()=>stang();addEventListener('resize',matt);addEventListener('keydown',tangent);
 oppen={stang};document.body.append(E);matt();
 if(vax){if(d.lj!==undefined)ljus(d.lj);m.U.rotation.set(0,m.ry,0);R.render(S,K);plats.style.visibility='hidden';R.domElement.animate([{transform:fran()},{transform:'none'}],{duration:530,easing:'cubic-bezier(.32,.72,0,1)'});if(kort){E.animate([{clipPath:kant()},{clipPath:hel}],{duration:530,easing:'cubic-bezier(.32,.72,0,1)'});if(tx)tx.animate([{opacity:1},{opacity:0}],{duration:160,fill:'forwards'})}else D.animate([{opacity:0},{opacity:1}],{duration:140,easing:'ease-out'});if(bak&&!vand&&d.lj===undefined)m.till(PI,1.04,.16);sist=performance.now()}
 requestAnimationFrame(ruta);return oppen}
// I listan: medaljen snurrar på sin plats och ligger kvar på den sida den hamnar
let iListan=null;
export function snurra(el,d,bak,lage){if(oppen)return null;if(iListan)iListan.klart();vakna();spelar=0;const px=el.clientWidth,m=myntet(d,bak,lage.bak?PI:0,lage.bak?PI:0),c=R.domElement;S.add(m.U);R.setPixelRatio(Math.min(devicePixelRatio,3));R.setSize(px,px,false);vy(6.0,1);c.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
 const rita=()=>{m.U.rotation.set(m.rx*Math.cos(m.ry),m.ry,0);R.render(S,K)};if(d.lj!==undefined)ljus(d.lj);m.steg(0);rita();el.append(c);el.classList.add('snurrar');let sist=performance.now(),gar=true;
 const klart=()=>{if(!gar)return;gar=false;iListan=null;const pa=Math.cos(m.mal)<0;let k=el.querySelector('canvas.bak_');if(R){if(pa){m.ry=m.mal;m.rx=0;m.steg(0);rita();if(!k){k=document.createElement('canvas');k.className='bak_';el.append(k)}k.width=c.width;k.height=c.height;k.getContext('2d').drawImage(c,0,0)}else if(k)k.remove();c.remove()}lage.bak=pa;el.classList.toggle('bakat',pa);el.classList.remove('snurrar');bort(m.U);if(R)ljus(1);vila()};
 const ruta=t=>{if(!gar)return;if(!R||!el.isConnected){klart();return}m.steg(Math.min(.04,Math.max(0,(t-sist)/1000)));sist=t;rita();if(m.still())klart();else requestAnimationFrame(ruta)};requestAnimationFrame(ruta);iListan={klart};m.klart=klart;return m}
// Efter rundan: medaljerna snurrar in en efter en och ligger sedan kvar som bild
export function spela(c,L,fardig){if(iListan)iListan.klart();vakna();const id=spelar=performance.now(),w=c.clientWidth,h=c.clientHeight,q=Math.min(devicePixelRatio,2.5),n=L.length,g=c.getContext('2d');c.width=w*q;c.height=h*q;R.setPixelRatio(1);R.setSize(c.width,c.height,false);vy(1.13/Math.tan(rad(10)),w/h);const P=L.map((d,i)=>{const u=bygg(d);u.position.x=(i-(n-1)/2)*2.28;S.add(u);return u}),still=matchMedia('(prefers-reduced-motion:reduce)').matches,slut=()=>{P.forEach(bort);if(spelar===id)spelar=0;vila()};
 const steg=t=>{if(spelar!==id||!R||!c.isConnected){slut();return}const T0=still?9:(t-id)/1000-.15;let klart=true;P.forEach((u,i)=>{const x=Math.max(0,Math.min(1,(T0-i*.16)/1.5)),e=1-Math.pow(1-x,4);if(x<1)klart=false;u.visible=x>0;u.rotation.y=-(1-e)*2*PI;u.scale.setScalar(.6+.4*Math.min(1,e*1.15))});R.render(S,K);g.clearRect(0,0,c.width,c.height);g.drawImage(R.domElement,0,0);if(klart){slut();fardig&&fardig()}else requestAnimationFrame(steg)};requestAnimationFrame(steg)}
export const oppetNu=()=>oppen;
