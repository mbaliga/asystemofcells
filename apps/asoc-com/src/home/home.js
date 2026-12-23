{
const LOGO={"alloy":"/home/34ad2b6cde1d.webp","animalcules":"/home/bddd8269af1c.webp","argonautica":"/home/a76bfb3fa1f6.webp","asom":"/home/5f270be1c08d.webp","assay":"/home/a18109d6bc5e.webp","bocal":"/home/b057ec73bc4f.webp","brwzr":"/home/8d41731bc50e.webp","clackpad":"/home/c8c5f3bbed31.webp","clavis":"/home/9705d3c8c4c2.webp","crocodyl":"/home/cab992af3262.webp","ebbflow":"/home/54b7d197bd85.webp","fonebrew":"/home/2f36aef73c09.webp","fotoz":"/home/c1bea57e0635.webp","fylz":"/home/de6626e5f7e9.webp","hafx":"/home/fb1a5fe42f78.webp","liftoff":"/home/729929d1c2f8.webp","nooz":"/home/1e08a88b403c.webp","odyssey":"/home/864217caf33d.webp","orrery":"/home/d6c52316f724.webp","picture-this":"/home/9aee8b743046.webp","ping":"/home/ffd7a8d10fa7.webp","runout":"/home/004f32a90b92.webp","typewright":"/home/97eda1806f4a.webp","youve-got-mail":"/home/6dfeef666c6b.webp"};
const SITE='https://www.asystemofcells.com';
const RM=matchMedia('(prefers-reduced-motion: reduce)');
const PH=matchMedia('(max-width:760px)');

/* ---------- house line drawings for work and tools ---------- */
const S=(b)=>`<svg viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">${b}</svg>`;
const ART={
 sun:()=>S(`<path d="M10 74H90" stroke="var(--nuc2)" stroke-width="2"/><path d="M14 74Q50 6 86 74" stroke="var(--sil)" stroke-width="2"/><path d="M22 74Q50 26 78 74" stroke="var(--vio)" stroke-width="2.6"/><path d="M32 74Q50 48 68 74" stroke="var(--sil)" stroke-width="2"/><path d="M43 74V62H55V74" stroke="var(--cink)" stroke-width="2"/><path d="M55 74H74L67 67H55Z" fill="var(--sil)" opacity=".35"/><circle cx="50" cy="50" r="5.5" fill="var(--rad)" stroke="var(--cink)" stroke-width="1.6"/>`),
 wind:()=>{const L=[34,20,26,14,22,12,18,10,30,16,38,22,28,12,24,14];let p='';L.forEach((l,i)=>{const a=i/16*Math.PI*2-Math.PI/2,f=(r,d)=>`${(50+Math.cos(a+d)*r).toFixed(1)} ${(52+Math.sin(a+d)*r).toFixed(1)}`;p+=`M50 52L${f(l*.42,-.17)}L${f(l,0)}L${f(l*.42,.17)}Z`});
  return S(`<circle cx="50" cy="52" r="14" stroke="var(--sil)" stroke-width="1.2"/><circle cx="50" cy="52" r="28" stroke="var(--sil)" stroke-width="1.2"/><circle cx="50" cy="52" r="40" stroke="var(--sline)" stroke-width="1.2"/><path d="${p}" fill="var(--vio)" fill-opacity=".16" stroke="var(--vio)" stroke-width="1.8"/>`)},
 vaastu:()=>{let g='';for(let i=1;i<9;i++){const v=14+i*8;g+=`M${v} 14V86M14 ${v}H86`}
  return S(`<rect x="38" y="38" width="24" height="24" fill="var(--rad)" opacity=".55"/><path d="${g}" stroke="var(--sil)" stroke-width="1"/><rect x="38" y="38" width="24" height="24" stroke="var(--vio)" stroke-width="2.4"/><rect x="14" y="14" width="72" height="72" stroke="var(--cink)" stroke-width="2.4"/>`)},
 mahoney:()=>{let g='',d='';for(let c=0;c<=6;c++)g+=`M${14+c*12} 20V82`;for(let r=0;r<=5;r++)g+=`M14 ${20+r*12.4}H86`;
  [[0,1],[1,1],[2,2],[3,1],[4,3],[5,2],[1,3],[3,4],[5,4],[0,4],[2,1]].forEach(([c,r])=>d+=`<circle cx="${20+c*12}" cy="${26.2+r*12.4}" r="3.2" fill="var(--vio)"/>`);
  return S(`<rect x="14" y="20" width="72" height="12.4" fill="var(--sil)" opacity=".28"/><path d="${g}" stroke="var(--nuc2)" stroke-width="1.3"/>${d}`)},
 built:()=>S(`<path d="M24 50L50 26L76 50" stroke="var(--cink)" stroke-width="2.4"/><path d="M28 47V80H72V47" stroke="var(--cink)" stroke-width="2.4"/><path d="M45 80V62H55V80" stroke="var(--vio)" stroke-width="2.2"/><rect x="58" y="54" width="9" height="9" stroke="var(--nuc2)" stroke-width="1.8"/><path d="M14 80H86" stroke="var(--sil)" stroke-width="1.6"/>`),
 commission:()=>S(`<path d="M18 22H82V78H44M30 78H18V22" stroke="var(--cink)" stroke-width="2.8"/><path d="M54 22V54" stroke="var(--cink)" stroke-width="2.8"/><path d="M30 78V64" stroke="var(--vio)" stroke-width="2"/><path d="M30 64A14 14 0 0 1 44 78" stroke="var(--vio)" stroke-width="1.4"/><path d="M62 70L84 48L88 52L66 74L60 76Z" fill="var(--rad)" stroke="var(--cink)" stroke-width="1.6"/>`),
 viewer:()=>S(`<path d="M30 16H60L72 28V76H30Z" stroke="var(--sil)" stroke-width="1.6" transform="translate(10 6)"/><path d="M30 16H60L72 28V76H30Z" stroke="var(--nuc2)" stroke-width="1.6" transform="translate(5 3)"/><path d="M30 16H60L72 28V76H30Z" fill="var(--card)" stroke="var(--cink)" stroke-width="2.2"/><path d="M60 16V28H72" stroke="var(--cink)" stroke-width="2"/><rect x="37" y="34" width="27" height="17" rx="3" fill="var(--vio)" fill-opacity=".18" stroke="var(--vio)" stroke-width="1.6"/><path d="M37 58H64M37 65H58" stroke="var(--nuc2)" stroke-width="1.6"/>`),
 texture:()=>S(`<defs><linearGradient id="tg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7867E6"/><stop offset=".55" stop-color="#B6A9FF"/><stop offset="1" stop-color="#CCEC75"/></linearGradient></defs><rect x="14" y="14" width="72" height="72" rx="16" fill="url(#tg)"/>`),
 cells:()=>{const v=vor({seed:23,n:6,W:72,H:72,gap:5});let p='';v.forEach((c,i)=>{p+=`<path d="${c.d}" transform="translate(14 14)" stroke="${i==2?'var(--cink)':'var(--vio)'}" stroke-width="2.2"/>`;p+=`<circle cx="${(c.x+14).toFixed(1)}" cy="${(c.y+14).toFixed(1)}" r="${(Math.sqrt(c.a/Math.PI)*.17).toFixed(1)}" fill="${i==2?'var(--rad)':'var(--vio)'}"/>`});return S(p)},
 font:()=>S(`<path d="M12 72H88M12 42H88" stroke="var(--sil)" stroke-width="1"/><text x="50" y="72" text-anchor="middle" font-family="Poppins" font-weight="200" font-size="52" fill="var(--cink)">Aa</text><circle cx="31" cy="34" r="2.6" fill="var(--vio)"/><circle cx="65" cy="50" r="2.6" fill="var(--vio)"/>`),
 forge:()=>S(`<path d="M50 22L82 38L50 54L18 38Z" fill="var(--card)" stroke="var(--cink)" stroke-width="2"/><path d="M18 38V64L50 80V54Z" fill="var(--sil)" fill-opacity=".14" stroke="var(--cink)" stroke-width="2"/><path d="M82 38V64L50 80V54Z" fill="var(--sil)" fill-opacity=".38" stroke="var(--cink)" stroke-width="2"/><path d="M18 44L50 60L82 44" stroke="var(--vio)" stroke-width="1.6"/><ellipse cx="68" cy="62" rx="4" ry="5" transform="rotate(-26 68 62)" stroke="var(--cink)" stroke-width="1.6"/>`)
};
/* SVG presentation attributes don't take var(); move them into style */
const fixVars=(root)=>root.querySelectorAll('[stroke^="var"],[fill^="var"]').forEach(e=>{for(const a of['stroke','fill']){const v=e.getAttribute(a);if(v&&v.startsWith('var')){e.style[a]=v;e.removeAttribute(a)}}});

/* ---------- content ---------- */
/* apps with a page of their own (public/<slug>/): cards, search and old #/slug links go straight there */
const OWN='/',PAGE='/',OWNED=new Set('runout clackpad liftoff fylz fotoz brwzr youve-got-mail nooz typewright alloy orrery assay ping asom hafx crocodyl bocal clavis ebbflow picture-this odyssey argonautica'.split(' '));
const A=(slug,name,status,line,extra={})=>Object.assign({slug,name,status,line,href:OWNED.has(slug)?OWN+slug+PAGE:`#/${slug}`,img:LOGO[slug]},extra);
const ROWS=[
 {key:'apps',label:'Apps',k:'#7867E6',site:'asystemofcells.com',siteHref:SITE+'/',items:[
  A('animalcules','Animalcules','live','Real microscopic life, drawn live on your lock screen and never the same twice.',{href:'https://animalcules.app/'}),
  A('fonebrew','Fonebrew™','beta','A complete agentic IDE on your phone, with an agent you can check.',{href:'https://fonebrew.app/'}),
  A('clackpad','Clackpad','beta','A keyboard you can make entirely your own, with a trackpad under your thumbs.'),
  A('nooz','Nooz','beta','News from only the sources you chose, and an honest view of what you read.',{web:['Read on the web',`${SITE}/nooz/read`]}),
  A('odyssey','Odyssey','beta','Homer’s Odyssey crosses your home screen, rowed by your own footsteps.'),
  A('crocodyl','Crocodyl','beta','An archery coach that learns your form through your phone’s camera.',{install:{github:'https://github.com/mbaliga/Form-analyser/releases'}}),
  A('hafx','HAfx Studio','beta','Author haptics and sound effects on the device that plays them.'),
  A('ebbflow','Ebbflow','beta','Learn what your own normal looks like, from the EEG headphones you wear.'),
  A('alloy','Alloy','building','Design an enclosure, test it and send it to your printer from your phone.',{web:['Open Forge','https://forge.asystemofcells.com']}),
  A('fylz','Fylz','building','Open, inspect and often edit any file on your phone, and undo anything.'),
  A('fotoz','Fotoz','building','A gallery that opens every image and video you have, and keeps them on your phone.'),
  A('liftoff','Liftoff','building','A home screen that becomes a desktop when you plug in a monitor.'),
  A('youve-got-mail','You’ve got Mail','building','Email on Android that finally does what desktop mail does.'),
  A('brwzr','Brwzr','building','A browser that shows you the page and almost nothing else.'),
  A('typewright','Typewright','building','Professional font tools on a shoestring budget, right from your phone.'),
  A('clavis','Clavis','building','Learn several languages at once, with the history that connects them.'),
  A('assay','Assay','building','A security check for AI-written apps that proves every fix it suggests.'),
  A('orrery','Orrery','building','See every project you run at once, read from your own git repositories.'),
  A('ping','Ping','building','Reviews, issues and support mail for each of your apps, in one place.'),
  A('bocal','Bocal','soon','The right tools for woodwind learners, from what to buy to reaching your goal.'),
  A('runout','Runout','soon','Your albums become records you spin, and your playlists become cassettes.'),
  A('asom','ASOM','soon','One place on your phone to keep your AI keys and route every app through them.'),
  A('argonautica','Argonautica','soon','Jason and the Argonauts sail across your home screen for the Golden Fleece.'),
  A('picture-this','Picture This','soon','A camera and scene editor, with AI in the loop.')
 ]},
 {key:'work',label:'Work',k:'var(--nuc2)',site:'asoc.works',siteHref:'https://asoc.works/',items:[
  {name:'Sun path',status:'free',line:'Sun and shadow for any site, any hour.',art:'sun',href:`https://asoc.tools/sun/`},
  {name:'Wind rose',status:'free',line:'Prevailing winds, read for ventilation.',art:'wind',href:`https://asoc.tools/wind/`},
  {name:'Vaastu grid',status:'free',line:'The 9 by 9 grid, laid over your plan.',art:'vaastu',href:`https://asoc.tools/vaastu/`},
  {name:'Tropical design',status:'free',line:'Mahoney tables for warm, humid climates.',art:'mahoney',href:`https://asoc.tools/tropical/`},
  {name:'Built work',status:'soon',line:'Past projects, as explorables.',art:'built',href:`https://asoc.works/`},
  {name:'Commission',status:'open',line:'Bring a site, a plan or a question.',art:'commission',href:`https://asoc.works/commission/`}
 ]},
 {key:'tools',label:'Tools',k:'#9BB359',site:'asoc.tools',siteHref:'https://asoc.tools/',items:[
  {name:'File viewer',status:'free',line:'Open any file. Nothing is uploaded.',art:'viewer',href:`https://asoc.tools/viewer/`},
  {name:'Texture generator',status:'free',line:'Grainy gradient backdrops, at full size.',art:'texture',href:`https://asoc.tools/texture/`},
  {name:'Cell generator',status:'free',line:'A new cell mark, every time.',art:'cells',href:`https://asoc.tools/cells/`},
  {name:'Make a font',status:'free',line:'Draw your letters. Download a font.',art:'font',href:`https://asoc.tools/typewright/`},
  {name:'Alloy Forge',status:'free',line:'CAD for enclosures, in the browser.',art:'forge',href:'https://forge.asystemofcells.com'}
 ]}
];
const STW={live:'live',beta:'beta',building:'building',soon:'soon',free:'free',open:'open'};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const mod=(a,n)=>((a%n)+n)%n;

/* ---------- cells (house generator) ---------- */
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hash(s){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
function clip(poly,nx,ny,d){const o=[],m=poly.length;for(let i=0;i<m;i++){const p=poly[i],q=poly[(i+1)%m],a=nx*p[0]+ny*p[1]-d,b=nx*q[0]+ny*q[1]-d;if(a<=0)o.push(p);if((a<0&&b>0)||(a>0&&b<0)){const t=a/(a-b);o.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}return o}
function area(p){let a=0;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length];a+=p[i][0]*q[1]-q[0]*p[i][1]}return a/2}
function inset(poly,r){let q=poly;const n=poly.length;for(let i=0;i<n&&q.length>=3;i++){const a=poly[i],b=poly[(i+1)%n],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);if(L<1e-6)continue;const nx=dy/L,ny=-dx/L;q=clip(q,nx,ny,nx*a[0]+ny*a[1]-r)}return q.filter((p,i)=>!i||Math.hypot(p[0]-q[i-1][0],p[1]-q[i-1][1])>.01)}
function maxIn(poly){let lo=0,hi=200;for(let k=0;k<14;k++){const m=(lo+hi)/2,q=inset(poly,m);if(q.length>=3&&area(q)>.01)lo=m;else hi=m}return lo}
function blob(poly,R){if(poly.length<3)return'';const r=Math.min(R,maxIn(poly)*.92),f=p=>p[0].toFixed(1)+' '+p[1].toFixed(1);if(r<.4)return'M'+poly.map(f).join('L')+'Z';const q=inset(poly,r),n=q.length;if(n<3)return'M'+poly.map(f).join('L')+'Z';const N=[];for(let i=0;i<n;i++){const a=q[i],b=q[(i+1)%n],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1;N.push([dy/L,-dx/L])}const rr=r.toFixed(1);let d='M'+f([q[0][0]+r*N[0][0],q[0][1]+r*N[0][1]]);for(let i=0;i<n;i++){const b=q[(i+1)%n],a=N[i],c=N[(i+1)%n];d+='L'+f([b[0]+r*a[0],b[1]+r*a[1]])+'A'+rr+' '+rr+' 0 0 1 '+f([b[0]+r*c[0],b[1]+r*c[1]])}return d+'Z'}
function ngon(x,y,r,k=14){const p=[];for(let i=0;i<k;i++){const a=i/k*Math.PI*2;p.push([x+Math.cos(a)*r,y+Math.sin(a)*r])}return p}
function cellsOf(sites,box,gap,caps){return sites.map((s,i)=>{let poly=box;for(let j=0;j<sites.length&&poly.length>=3;j++){if(j===i)continue;const t=sites[j],dx=t[0]-s[0],dy=t[1]-s[1],L=Math.hypot(dx,dy)||1,nx=dx/L,ny=dy/L;poly=clip(poly,nx,ny,nx*(s[0]+t[0])/2+ny*(s[1]+t[1])/2-gap/2)}
  if(caps&&caps[i]){const g=ngon(s[0],s[1],caps[i]);for(let k=0;k<g.length&&poly.length>=3;k++){const a=g[k],b=g[(k+1)%g.length],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy),nx=dy/L,ny=-dx/L;poly=clip(poly,nx,ny,nx*a[0]+ny*a[1])}}
  return{poly,x:s[0],y:s[1],a:poly.length>=3?Math.abs(area(poly)):0}})}
function vor(o){const r=rng(o.seed),pts=[];for(let i=0;i<o.n;i++)pts.push([o.W*(.12+r()*.76),o.H*(.12+r()*.76)]);
 for(let it=0;it<3;it++){const c=cellsOf(pts,[[0,0],[o.W,0],[o.W,o.H],[0,o.H]],0);c.forEach((cl,i)=>{let x=0,y=0;cl.poly.forEach(p=>{x+=p[0];y+=p[1]});if(cl.poly.length){pts[i][0]=pts[i][0]*.35+x/cl.poly.length*.65;pts[i][1]=pts[i][1]*.35+y/cl.poly.length*.65}})}
 const R=o.W*.1,box=ngon(o.W/2,o.H/2,o.W*.52,28);return cellsOf(pts,box,o.gap).map(c=>Object.assign(c,{d:blob(c.poly,R)}))}

/* each card's own crop of cells: same rule, a new view for every piece (guide 08 / 03) */
const cropCache={};
function crop(it,k){const key=it.name;if(cropCache[key])return cropCache[key];
 const sd=hash(key),r=rng(sd),v=vor({seed:sd,n:4+Math.floor(r()*3),W:120,H:120,gap:4.8});
 const tx=(14+r()*22).toFixed(1),ty=(46+r()*14).toFixed(1);let p='',best=-1,ba=0;
 v.forEach((c,i)=>{if(c.a>ba){ba=c.a;best=i}});
 v.forEach((c,i)=>{if(c.d)p+=`<path d="${c.d}"/>`;if(i===best)p+=`<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${(Math.sqrt(c.a/Math.PI)*.16).toFixed(1)}" style="fill:${k};stroke:none"/>`});
 return cropCache[key]=`<svg class="cx" viewBox="0 0 80 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g transform="translate(${tx} ${ty})">${p}</g></svg>`}
const artOf=(it)=>it.img?`<img src="${it.img}" alt="" draggable="false">`:ART[it.art]();

/* ---------- the trains ---------- */
const app=document.getElementById('app'),stage=document.getElementById('stage'),focusEl=document.getElementById('focus');
/* desktop: measured from the live site's reference clip (34.3 degrees above horizontal, 0.85 card heights a step) */
const DIR={x:-.8258,y:-.5639},NRM={x:.5639,y:-.8258},STEP=.85,TILT=10;
const streams=ROWS.map((R,j)=>({R,j,n:R.items.length,pos:0,tgt:0,vel:0,lean:0,leanV:0,els:[]}));
let cardW=400,SP=180,WR=900,WX=300,IS=60,IG=24,IR=700;
const CA=1.62; /* card aspect: wider strips */
const PHONE_WHEEL=true; /* phone: true = same turning wheel as desktop, false = the upright carousel */
const carousel=()=>phone&&!PHONE_WHEEL;
const NR=3,wrapd=x=>x-NR*Math.round(x/NR),curJ=()=>mod(Math.round(camT),NR);
let cam=0,camT=0,camV=0,cardH=300,phone=PH.matches,K=6,W=0,H=0,compact=false,gapD=3;

/* the marketing image on each card: a screenshot where one exists, otherwise a poster with the product's promise */
const CARDSHOT={odyssey:'odyssey',crocodyl:'crocodyl',hafx:'hafx',alloy:'forge2',bocal:'bocal',orrery:'orrery',nooz:'nooz','Texture generator':'texgen','Cell generator':'cellgen','Alloy Forge':'forge2'};
const TINTS=['#EFEBFF','#F1F7DF','#F4ECE4','#E6EBF0','#F6F2EC','#ECE8E4'];
/* each card is one featurette: a feature of the product in a line or two, with its screenshot where there is one */
function feat(it){const pg=it.slug&&PAGES[it.slug];
 if(pg&&pg.beats&&pg.beats.length){const b=pg.beats.find(x=>x.img&&SHOTS[x.img])||pg.beats[0];return{t:b.t,b:b.b,sk:b.img&&SHOTS[b.img]?b.img:CARDSHOT[it.slug]}}
 return{t:it.line,b:'',sk:CARDSHOT[it.slug||it.name]}}
function mk(it,R){const f=feat(it),sh=f.sk?SHOTS[f.sk]:null,
  ft=(solo)=>`<span class="ft${solo?' solo':''}"><b>${esc(f.t)}</b>${f.b?`<span>${esc(f.b)}</span>`:''}</span>`;
 if(sh&&sh.kind==='wide')return`<span class="mk wide"><img class="sh" src="${sh.src}" alt="">${ft(0)}</span>`;
 const t=TINTS[hash(it.name)%TINTS.length];
 return`<span class="mk poster" style="--t:${t}">${crop(it,R.k)}${ft(!sh)}${sh?`<span class="dvc"><img src="${sh.src}" alt=""></span>`:''}</span>`}
function cardEl(st,i){const it=st.R.items[mod(i,st.n)],a=document.createElement('a');
 a.className='cd';a.tabIndex=-1;a.draggable=false;a.href=it.href;a.dataset.s=st.j;
 a.innerHTML=mk(it,st.R);fixVars(a);return a}
function build(){stage.innerHTML='';
 for(const st of streams){st.els=[];st.ics=[];const m=2*K+1;for(let s=0;s<m;s++){const el=cardEl(st,s);el.dataset.i='';stage.append(el);st.els.push(el);const ic=document.createElement('a');ic.className='ri';ic.tabIndex=-1;ic.setAttribute('aria-hidden','true');ic.draggable=false;ic.dataset.i='';stage.append(ic);st.ics.push(ic)}}}
function measure(){W=stage.clientWidth;H=stage.clientHeight;phone=PH.matches;
 if(carousel()){cardH=Math.max(130,Math.min(innerWidth*.86/1.34,H*.48));cardW=cardH*1.34;K=3}
 else if(phone){cardW=Math.min(W*.8,H*.5*CA);cardH=cardW/CA;WR=H*1.7;IS=cardH*.2;IG=Math.max(14,cardH*.08);
  WX=W-14-cardW/2;SP=cardH*.95*WR/(WR-cardW*.5);IR=WR-cardW*.5-IG-IS*.5;K=Math.ceil((H/2+cardH)/SP)+2}
 else{cardH=Math.max(140,Math.min(H*.3,W*.19,340));cardW=cardH*CA;WR=H*1.85;IS=cardH*.2;IG=Math.max(22,cardH*.09);WX=Math.max(W*.27,cardW*.5+IG+IS+30);SP=cardH*.95*WR/(WR-cardW*.5);IR=WR-cardW*.5-IG-IS*.5;
  K=Math.ceil((H/2+cardH)/SP)+2;compact=false}
 build();layoutFocus();frame(true)}

function place(st,off,vis){
 const m=st.els.length,base=Math.round(st.pos);
 for(let s=-K;s<=K;s++){
  const i=base+s,el=st.els[mod(i,m)],u=i-st.pos;
  if(el.dataset.i!==String(i)){const it=st.R.items[mod(i,st.n)];el.dataset.i=i;el.dataset.ix=mod(i,st.n);el.href=it.href;
   el.innerHTML=mk(it,st.R);fixVars(el)}
  if(!vis){el.style.display='none';const ic=st.ics&&st.ics[mod(i,m)];if(ic)ic.style.display='none';continue}
  el.style.display='';el.style.setProperty('--h',cardH+'px');
  let tf,z=100-Math.round(Math.abs(u)*10);
  if(carousel()){const a=Math.abs(u),sg=Math.sign(u),y=sg*(Math.min(a,1)*.66+Math.max(a-1,0)*.3)*cardH,
    rx=-sg*Math.min(a,1)*38,tz=-Math.min(a,2.4)*cardH*.46,sc=off.s;
   tf=`translate3d(${(W/2+off.x).toFixed(1)}px,${(H/2+y*sc).toFixed(1)}px,0) scale(${sc.toFixed(3)}) translateZ(${tz.toFixed(1)}px) rotateX(${rx.toFixed(1)}deg)`;
   el.style.opacity=(a>2.4?Math.max(0,3-a)/0.6:1)*off.o}
  else{const L=st.lean,au=Math.min(Math.abs(u),4),th=u*SP/WR+off.a+L*.012*(SP/WR)*au,
    push=Math.min(cardW*.04,Math.abs(L)*cardW*.015*(1+au*.1)),R2=WR+push,x=WX-WR+R2*Math.cos(th),y=H/2+R2*Math.sin(th),
    tilt=Math.max(-3,Math.min(3,-L*.8*(1+au*.1))),sc=1-Math.min(Math.abs(u),5)*.015;
   tf=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${(th*180/Math.PI+tilt).toFixed(2)}deg) scale(${sc.toFixed(3)})`;
   el.style.opacity=off.o*(Math.abs(th)>1.25?Math.max(0,(1.45-Math.abs(th))/.2):1)}
  el.style.transform=tf;el.style.zIndex=carousel()?z+(off.front?200:0):(off.front?4000:2000)+Math.max(-999,Math.min(999,i-base));
  const ic=st.ics&&st.ics[mod(i,m)];if(!ic)continue;
  if(carousel()){ic.style.display='none';continue}
  if(ic.dataset.i!==String(i)){const it=st.R.items[mod(i,st.n)];ic.dataset.i=i;ic.href=it.href;ic.innerHTML=artOf(it);fixVars(ic)}
  const L=st.lean,au=Math.min(Math.abs(u),4),th=u*SP/WR+off.a+L*.012*(SP/WR)*au,ix=WX-WR+IR*Math.cos(th),iy=H/2+IR*Math.sin(th);
  ic.style.display='';ic.style.setProperty('--s',IS+'px');ic.style.transform=`translate3d(${ix.toFixed(1)}px,${iy.toFixed(1)}px,0) rotate(${(th*180/Math.PI).toFixed(2)}deg)`;
  ic.style.opacity=el.style.opacity;ic.style.zIndex=off.front?1500:500}}

function frame(force){
 for(const st of streams){const d=wrapd(st.j-cam);let off;
  if(carousel()){const a=Math.abs(d);off={x:d*W*.92,s:1-.12*Math.min(a,1),o:1-.5*Math.min(a,1),front:a<.5};place(st,off,a<1.3)}
  else{off={a:d*1.15,o:Math.max(0,1-Math.abs(d)*1.4),front:Math.abs(d)<.5};place(st,off,Math.abs(d)<.85)}}
const a=streams[mod(Math.round(cam),NR)],moving=Math.abs(a.tgt-a.pos)>.04||Math.abs(a.vel)>.25||Math.abs(camT-cam)>.03;
 if(phone)focusEl.classList.toggle('hide',Math.abs(camT-cam)>.25);else focusEl.classList.toggle('hide',moving&&!force);
 const fi=mod(Math.round(a.tgt),a.n);if(force||fi!==shown.i||a.j!==shown.j)showFocus(a.j,fi)}

/* ---------- the centre card's details ---------- */
const shown={j:-1,i:-1};
/* the facts strip under an app's line: age rating first, then price and licence. A missing age shows as a dash until it is filled in. */
const FACTS={clackpad:['Free','Pro $4.99'],nooz:['Free','tips welcome'],odyssey:['Free'],crocodyl:['Free','source public'],hafx:['Free','open source'],
 alloy:['One-time licence','free for students'],fylz:['Free','open source'],liftoff:['Free','open source'],brwzr:['Free','open source'],typewright:['Free','source public'],
 clavis:['Free','open source'],orrery:['Free to read','paid write-back'],bocal:['Mostly free'],runout:['Free'],asom:['Free','Apache 2.0']};
const AGE={};
function factStrip(it){const f=FACTS[it.slug]||[],a=AGE[it.slug];
 return `<div class="fx mono"><span class="${a?'':'na'}"><b>age</b> ${a?esc(a):'–'}</span>${f.map(x=>`<span>${esc(x)}</span>`).join('')}</div>`}
function showFocus(j,i){shown.j=j;shown.i=i;const R=ROWS[j],it=R.items[i];
 let acts='';
 if(j===0){acts+=`<button class="btn pri" type="button" data-get="${i}">Get it</button>`;if(it.web)acts+=`<a class="btn" href="${esc(it.web[1])}">${esc(it.web[0])}</a>`;acts+=`<a class="btn" href="${esc(it.href)}">Read the story</a>`}
 else acts+=`<a class="btn pri" href="${esc(it.href)}">${it.status==='soon'?'Take a look':it.art==='commission'?'Get in touch':'Open'}</a><a class="btn" href="${esc(R.siteHref)}">${esc(R.site)}</a>`;
 focusEl.style.setProperty('--k',R.k);
 focusEl.innerHTML=`<div class="b"><p class="kk mono"><i class="${it.status}"></i>${R.key} / ${STW[it.status]} / ${pad(i+1)} of ${pad(R.items.length)}</p><h2><span class="lg" aria-hidden="true">${artOf(it)}</span><span>${esc(it.name)}</span></h2><p>${esc(it.line)}</p>${j===0?factStrip(it):''}<div class="acts">${acts}</div><p class="hint mono">scroll, drag or use the arrow keys</p></div>`+
  `<nav id="mlinks" class="mono" aria-label="Studio"><a href="${SITE}/about/">about</a><i>/</i><a href="${SITE}/privacy/">privacy</a><i>/</i><a href="${SITE}/contact/">contact</a></nav>`;
 syncNav()}
function layoutFocus(){focusEl.classList.toggle('compact',!phone&&compact);
 if(phone){focusEl.style.cssText='';focusEl.style.setProperty('--k',ROWS[shown.j]?ROWS[shown.j].k:'');return}
 const st=focusEl.style;st.left=`${(WX+cardW/2+Math.max(32,W*.03)).toFixed(0)}px`;st.right='3.4%';st.top=`${(H/2-cardH/2).toFixed(0)}px`;st.minHeight=`${cardH.toFixed(0)}px`;st.transform='none';st.display='flex';st.bottom='auto';st.width='auto'}

/* ---------- section nav (desktop) and tabs (phone) ---------- */
const sec=document.getElementById('sec'),tabs=document.getElementById('tabs');
sec.innerHTML=ROWS.map((R,j)=>`<a href="${R.siteHref}" data-s="${j}" style="--k:${R.k}"><span class="dot"></span>${R.label}<sup>${R.items.length}</sup></a>`).join('')+
 `<button id="find" type="button" data-find aria-label="Search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg><kbd>/</kbd></button>`;
tabs.innerHTML=ROWS.map((R,j)=>`<button type="button" role="tab" data-s="${j}">${R.label}<sup>${R.items.length}</sup></button>`).join('');
function syncNav(){const j=curJ();
 sec.querySelectorAll('a').forEach(a=>{if(+a.dataset.s===j)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')});
 tabs.querySelectorAll('button').forEach(b=>{const on=+b.dataset.s===j;b.setAttribute('aria-selected',on);if(on)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')})}
const goSec=(j)=>{camT=Math.round(camT)+wrapd(j-curJ());wake();syncNav()};
const stepSec=(n)=>{camT=Math.round(camT)+n;wake();syncNav()};
sec.addEventListener('click',e=>{const a=e.target.closest('a[data-s]');if(!a||+a.dataset.s)return;e.preventDefault();goSec(0)}); /* Work and Tools have sites of their own, and open beside this one */
tabs.addEventListener('click',e=>{const b=e.target.closest('button[data-s]');if(!b)return;const j=+b.dataset.s;if(j)open(ROWS[j].siteHref,'_blank','noopener');else goSec(0)});
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]');if(a&&/^asoc\.(tools|works)$/.test(a.hostname)){a.target='_blank';a.rel='noopener'}},true);

/* wordmark on the phone sits in the header */
const wm=document.getElementById('wm'),brand=document.getElementById('brand'),wslot=document.querySelector('#top .wmslot'),lede=document.getElementById('lede');
function moveWordmark(){if(PH.matches){if(wm.parentNode!==wslot)wslot.append(wm)}else if(wm.parentNode!==brand)brand.append(wm)}

/* ---------- motion ---------- */
const KH=64,KA=11,KC=34;let auto=false,lastIn=performance.now(),lastStep=performance.now(),last=performance.now(),dragging=null,raf=0,lean=false;
function spring(p,t,v,k,dt,z=1.02){const c=2*z*Math.sqrt(k);const acc=k*(t-p)-c*v;v+=acc*dt;p+=v*dt;if(Math.abs(t-p)<.0005&&Math.abs(v)<.002){p=t;v=0}return[p,v]}
function tick(now){raf=requestAnimationFrame(tick);const dt=Math.min(.05,(now-last)/1000);last=now;
 const idle=now-lastIn,a=streams[curJ()],busy=ppOpen||pick.classList.contains('on')||srch.classList.contains('on')||dragging;
 if(!RM.matches&&!busy&&!document.hidden&&idle>5000&&now-lastStep>3600){a.tgt=Math.round(a.tgt)+1;a.vel-=.12;auto=true;lastStep=now}
 for(const st of streams){if(dragging&&dragging.st===st&&dragging.axis==='x'){const dv=dt>0?(st.pos-(st.pp??st.pos))/dt:0;st.pp=st.pos;
   if(!RM.matches)[st.lean,st.leanV]=spring(st.lean,Math.max(-2.5,Math.min(2.5,dv)),st.leanV,40,dt,.85);continue}
  st.pp=st.pos;
  if(RM.matches){st.pos=st.tgt;st.vel=0;st.lean=0}else{[st.pos,st.vel]=spring(st.pos,st.tgt,st.vel,auto?KA:KH,dt,.95);
   [st.lean,st.leanV]=spring(st.lean,Math.max(-2.5,Math.min(2.5,st.vel)),st.leanV,40,dt,.85)}}
 if(!(dragging&&dragging.axis==='y')){if(RM.matches)cam=camT;else[cam,camV]=spring(cam,camT,camV,KC,dt)}
 frame(false)}
function wake(){lastIn=performance.now();lastStep=lastIn;auto=false;if(lean){lean=false;document.documentElement.classList.remove('lean')}}
const cur=()=>streams[curJ()];
function stepBy(n){const st=cur();st.tgt=Math.round(st.tgt)+n;if(Math.abs(st.vel)<.5)st.vel-=Math.sign(n)*.2;wake()}

/* wheel and trackpad: about half a card a notch, then settle on the nearest */
let wheelT=0;
addEventListener('wheel',e=>{if(ppOpen||pick.classList.contains('on')||srch.classList.contains('on'))return;e.preventDefault();wake();
 const st=cur(),d=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode===1?33:1);
 if(phone&&Math.abs(e.deltaX)>Math.abs(e.deltaY)){if(Math.abs(d)>30&&!wheelLock){stepSec(Math.sign(d));wheelLock=true;setTimeout(()=>wheelLock=false,450)}return}
 st.tgt+=d*.0045;clearTimeout(wheelT);wheelT=setTimeout(()=>{st.tgt=Math.round(st.tgt)},140)},{passive:false});
let wheelLock=false,lastWasDrag=false;

/* drag: along the train on a laptop; sideways for items and up or down for rows on a phone */
stage.addEventListener('pointerdown',e=>{if(e.button>0)return;const st=cur();
 dragging={id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp,st,p0:st.pos,c0:cam,axis:null,moved:false,hist:[[e.timeStamp,e.clientX,e.clientY]],card:e.target.closest('.cd')};
 lastWasDrag=false;wake()});
stage.addEventListener('pointermove',e=>{const d=dragging;if(!d||e.pointerId!==d.id)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;
 if(!d.axis){if(Math.hypot(dx,dy)<8)return;d.moved=true;stage.classList.add('drag');d.axis=phone&&Math.abs(dx)>Math.abs(dy)*1.1?'y':'x';try{stage.setPointerCapture(e.pointerId)}catch(_){}}
 d.hist.push([e.timeStamp,e.clientX,e.clientY]);if(d.hist.length>6)d.hist.shift();
 if(d.axis==='x'){const along=carousel()?-dy/(cardH*.66):-dy/SP;d.st.pos=d.p0+along;d.st.tgt=d.st.pos;d.st.vel=0}
 else{cam=d.c0-dx/(W*.92);camV=0}});
function endDrag(e){const d=dragging;if(!d||e.pointerId!==d.id)return;dragging=null;stage.classList.remove('drag');lastWasDrag=d.moved;
 const h=d.hist,a=h[0],b=h[h.length-1],dt=Math.max(16,b[0]-a[0]),vx=(b[1]-a[1])/dt,vy=(b[2]-a[2])/dt;
 if(d.axis==='x'){const v=carousel()?-vy/(cardH*.66):-vy/SP;d.st.tgt=Math.round(d.st.pos+Math.max(-4,Math.min(4,v*260)));d.st.vel=v*1000*.6}
 else if(d.axis==='y'){const v=-vx*1000/(W*.92);camT=Math.round(cam+(Math.abs(v)>.6?Math.sign(v)*.5:0));syncNav()}
 wake()}
stage.addEventListener('pointerup',endDrag);stage.addEventListener('pointercancel',endDrag);
/* a click brings a card to the centre; a click on the centre card opens it */
stage.addEventListener('click',e=>{if(lastWasDrag){e.preventDefault();lastWasDrag=false;return}
 const c=e.target.closest('.cd');if(!c)return;const st=streams[+c.dataset.s],i=+c.dataset.i;
 if(st.j!==curJ()){e.preventDefault();goSec(st.j);return}
 if(phone)return;
 if(Math.round(st.tgt)!==i||Math.abs(st.pos-i)>.15){e.preventDefault();st.tgt=i;wake()}});

/* keys */
addEventListener('keydown',e=>{if(e.defaultPrevented)return;
 if(pick.classList.contains('on')){if(e.key==='Escape')closePick();return}
 if(srch.classList.contains('on'))return;
 if(ppOpen){if(e.key==='Escape'){e.preventDefault();closePage(false)}return}
 const tag=(e.target.tagName||'').toLowerCase();if(tag==='input'||tag==='textarea')return;
 wake();
 if(e.key==='/'){e.preventDefault();openSearch();return}
 const nx=phone?['ArrowDown']:['ArrowRight','ArrowDown'],pv=phone?['ArrowUp']:['ArrowLeft','ArrowUp'],sn=phone?['ArrowRight','PageDown']:['PageDown'],sp=phone?['ArrowLeft','PageUp']:['PageUp'];
 if(nx.includes(e.key)){e.preventDefault();stepBy(1)}
 else if(pv.includes(e.key)){e.preventDefault();stepBy(-1)}
 else if(sn.includes(e.key)){e.preventDefault();stepSec(1)}
 else if(sp.includes(e.key)){e.preventDefault();stepSec(-1)}});
['pointermove','touchstart','focusin'].forEach(t=>addEventListener(t,()=>wake(),{passive:true}));

/* ---------- page ground: the four-cell asoc mark (seed 70), enlarged and cropped by the page edge, as on the minimal square card ---------- */
const col=document.getElementById('col'),wmo=document.getElementById('wmo');let grown=false;
const MK=(()=>{
 const hp=(poly,nx,ny,d)=>{const o=[],m=poly.length;for(let i=0;i<m;i++){const p=poly[i],q=poly[(i+1)%m],a=nx*p[0]+ny*p[1]-d,b=nx*q[0]+ny*q[1]-d;if(a<=0)o.push(p);if((a<0&&b>0)||(a>0&&b<0)){const t=a/(a-b);o.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}return o};
 const dd=poly=>{const o=[];for(const p of poly){const q=o[o.length-1];if(!q||Math.hypot(p[0]-q[0],p[1]-q[1])>.01)o.push(p)}if(o.length>1&&Math.hypot(o[0][0]-o[o.length-1][0],o[0][1]-o[o.length-1][1])<=.01)o.pop();return o};
 const ar=poly=>{let a=0;for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length];a+=p[0]*q[1]-q[0]*p[1]}return a/2};
 const ins=(poly,r)=>{let q=poly;const n=poly.length;for(let i=0;i<n&&q.length>=3;i++){const a=poly[i],b=poly[(i+1)%n],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);if(L<1e-6)continue;const nx=dy/L,ny=-dx/L;q=hp(q,nx,ny,nx*a[0]+ny*a[1]-r)}return dd(q)};
 const mi=poly=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of poly){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}let lo=0,hi=Math.min(x1-x0,y1-y0)/2;for(let k=0;k<14;k++){const m=(lo+hi)/2,q=ins(poly,m);if(q.length>=3&&ar(q)>.01)lo=m;else hi=m}return lo};
 function seeds(seed,n){const r=rng(seed),pad=.08,pts=[];for(let i=0;i<n;i++)pts.push({x:pad+r()*(1-pad*2),y:pad+r()*(1-pad*2)});
  for(let it=0;it<3;it++){const s=pts.map(()=>({x:0,y:0,n:0}));for(let y=0;y<1;y+=.012)for(let x=0;x<1;x+=.012){let b=0,bd=1e9;for(let i=0;i<n;i++){const dx=pts[i].x-x,dy=pts[i].y-y,d=dx*dx+dy*dy;if(d<bd){bd=d;b=i}}s[b].x+=x;s[b].y+=y;s[b].n++}
   for(let i=0;i<n;i++)if(s[i].n>0){pts[i].x=pts[i].x*.35+s[i].x/s[i].n*.65;pts[i].y=pts[i].y*.35+s[i].y/s[i].n*.65}}
  const rows=Math.max(1,Math.round(Math.sqrt(n))),idx=pts.map((p,i)=>({i,row:Math.min(rows-1,Math.floor(p.y*rows)),x:p.x}));idx.sort((a,b)=>(a.row-b.row)||(a.x-b.x));const order=[];idx.forEach((e,k)=>{order[e.i]=k});return{pts,order}}
 function frameP(W,H,ep,fr){const x0=ep,y0=ep,x1=W-ep,y1=H-ep,r=Math.max(0,Math.min(fr,(x1-x0)/2,(y1-y0)/2)),pts=[],m=12,cs=[[x1-r,y0+r,-90],[x1-r,y1-r,0],[x0+r,y1-r,90],[x0+r,y0+r,180]];
  for(const c of cs)for(let k=0;k<=m;k++){const a=(c[2]+90*k/m)*Math.PI/180;pts.push([c[0]+r*Math.cos(a),c[1]+r*Math.sin(a)])}return pts}
 function blobT(poly,R,T){if(poly.length<3)return'';const f=p=>{const t=T(p);return t[0].toFixed(1)+' '+t[1].toFixed(1)};const plain=()=>'M'+poly.map(f).join('L')+'Z';
  const r=Math.min(R,mi(poly)*.96);if(r<.3)return plain();const q=ins(poly,r),n=q.length;if(n<3)return plain();const N=[];
  for(let i=0;i<n;i++){const a=q[i],b=q[(i+1)%n],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1;N.push([dy/L,-dx/L])}
  const rr=r.toFixed(1);let d='M'+f([q[0][0]+r*N[0][0],q[0][1]+r*N[0][1]]);
  for(let i=0;i<n;i++){const b=q[(i+1)%n],nm=N[i],nn=N[(i+1)%n];d+='L'+f([b[0]+r*nm[0],b[1]+r*nm[1]])+'A'+rr+' '+rr+' 0 0 1 '+f([b[0]+r*nn[0],b[1]+r*nn[1]])}return d+'Z'}
 return function(S,ow){const sd=seeds(70,4),gap=Math.max(.033*S,7*ow),ep=.3*S*.045,fr=Math.max(0,.4*S*.28-ep),F=frameP(S,S,ep,fr),sites=sd.pts.map(p=>[p.x*S,p.y*S]);
  return{R:.6*S*.12,blobT,cells:sites.map((s,i)=>{let poly=F;for(let j=0;j<sites.length&&poly.length>=3;j++){if(j===i)continue;const t=sites[j],dx=t[0]-s[0],dy=t[1]-s[1],L=Math.hypot(dx,dy)||1,nx=dx/L,ny=dy/L;poly=hp(poly,nx,ny,nx*(s[0]+t[0])/2+ny*(s[1]+t[1])/2-gap/2)}
   poly=dd(poly);return{poly,pos:sd.order[i],px:s[0],py:s[1],a:poly.length>=3?Math.abs(ar(poly)):0}})}}})();
const MKLINE=['#7867E6','var(--nuc2)','#AFAFAF','#9BB359'],MKNUC=['#7867E6','#AFAFAF','var(--nuc2)','#CCEC75'];
function colony(){const ab=app.getBoundingClientRect(),Wc=ab.width,Hc=ab.height;if(!Wc||!Hc)return;
 const unit=Math.min(Wc,Hc),S=Math.max(2.1*unit,1.15*Math.max(Wc,Hc)),ow=Math.max(1.4,unit*.0032),ox=Wc*.7,oy=Hc*.54,
  v=MK(S,ow),T=q=>[ox+q[0]-S/2,oy+q[1]-S/2];
 let out='';v.cells.forEach(c=>{const d=v.blobT(c.poly,v.R,T);if(!d)return;const m=T([c.px,c.py]),k=c.pos,nr=Math.sqrt(c.a/Math.PI)*.17,
  dist=Math.hypot(m[0]-Wc*.5,m[1]-Hc*.5),still=grown||RM.matches,delay=(still?0:.05+dist/Math.max(Wc,Hc)*.6).toFixed(2);
  out+=`<g class="g" style="transform-origin:${m[0].toFixed(1)}px ${m[1].toFixed(1)}px;animation-delay:${delay}s${still?';animation:none':''}"><path d="${d}" style="stroke:${MKLINE[k]}" stroke-width="${ow.toFixed(2)}"/><circle class="nu" cx="${m[0].toFixed(1)}" cy="${m[1].toFixed(1)}" r="${nr.toFixed(1)}" style="fill:${MKNUC[k]}"/></g>`});
 col.setAttribute('viewBox',`0 0 ${Wc} ${Hc}`);col.innerHTML=out;grown=true}

/* ---------- everything, as plain links, for screen readers ---------- */
document.getElementById('all').innerHTML=ROWS.map(R=>`<h2>${R.label}</h2><ul>${R.items.map(it=>`<li><a href="${esc(it.href)}">${esc(it.name)}: ${esc(it.line)}</a></li>`).join('')}</ul>`).join('');

/* ---------- search ---------- */
const srch=document.getElementById('srch'),q=document.getElementById('q'),res=document.getElementById('res');let hits=[],sel=0,srchFrom=null;
const ALL=ROWS.flatMap((R,j)=>R.items.map((it,i)=>({R,j,i,it})));
function renderHits(){const s=q.value.trim().toLowerCase();hits=ALL.filter(h=>!s||(h.it.name+' '+h.it.line+' '+h.R.label).toLowerCase().includes(s)).slice(0,30);sel=Math.min(sel,Math.max(0,hits.length-1));
 res.innerHTML=hits.length?hits.map((h,k)=>`<li><button type="button" role="option" data-k="${k}" aria-selected="${k===sel}"><span class="ic">${artOf(h.it)}</span><span><b>${esc(h.it.name)}</b><small>${h.R.key} / ${STW[h.it.status]}</small></span></button></li>`).join(''):`<li class="none">Nothing called “${esc(q.value)}”.</li>`;fixVars(res)}
function openSearch(){srchFrom=document.activeElement;srch.classList.add('on');q.value='';sel=0;renderHits();q.focus()}
function closeSearch(){srch.classList.remove('on');srchFrom&&srchFrom.focus&&srchFrom.focus()}
function goHit(h){closeSearch();camT=Math.round(camT)+wrapd(h.j-curJ());const st=streams[h.j],base=Math.round(st.tgt);st.tgt=base+((h.i-mod(base,st.n))+st.n)%st.n;if(st.tgt-base>st.n/2)st.tgt-=st.n;wake();syncNav()}
q.addEventListener('input',()=>{sel=0;renderHits()});
q.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();closeSearch()}else if(e.key==='ArrowDown'){e.preventDefault();sel=Math.min(hits.length-1,sel+1);renderHits()}else if(e.key==='ArrowUp'){e.preventDefault();sel=Math.max(0,sel-1);renderHits()}else if(e.key==='Enter'&&hits[sel]){e.preventDefault();goHit(hits[sel])}});
res.addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(b)goHit(hits[+b.dataset.k])});
srch.addEventListener('click',e=>{if(e.target===srch||e.target.closest('.esc'))closeSearch()});
document.addEventListener('click',e=>{if(e.target.closest('[data-find]'))openSearch()});

/* ---------- install chooser: always the three stores, never a download from here ---------- */
const pick=document.getElementById('pick');let lastFocus=null;
function openPick(i){const it=ROWS[0].items[i],ins=it.install||{};lastFocus=document.activeElement;
 const ch=[['play','Google Play'],['fdroid','F-Droid'],['github','APK on GitHub']];
 pick.firstElementChild.innerHTML=`<h3 id="pickT">Get ${esc(it.name)}</h3><p class="q">Pick where you install from.</p>`+ch.map(([k,l])=>ins[k]?`<a href="${esc(ins[k])}">${l}<small>↗</small></a>`:`<span class="no">${l}<small>not listed yet</small></span>`).join('')+`<button class="x" type="button">Close</button>`;
 pick.classList.add('on');pick.querySelector('a,.x').focus()}
const closePick=()=>{pick.classList.remove('on');lastFocus&&lastFocus.focus()};
document.addEventListener('click',e=>{const g=e.target.closest('[data-get]');if(g)openPick(+g.dataset.get);if(e.target===pick||e.target.closest('#pick .x'))closePick()});

const PAGES={
animalcules:{
 promise:"A drop of pond water lives on your lock screen, and it is never the same twice.",
 intro:"Animalcules is a live wallpaper of real microscopic life. Every organism is drawn as it moves, frame by frame, from the way the real thing swims under a microscope. There is no video in it and nothing loops.",
 why:["I used to love a live wallpaper called Swampwater Live. When Android went 64-bit only, it stopped working and nothing took its place. I set out to bring it back with only an iPad, a phone and a Steam Deck, and it grew into something of its own.",
  "Three things kept me going. Nature is beautiful at every scale, and most of it is too small for us to ever see. Phones interrupt us all day, and I wanted one surface on mine that stayed calm. And I believe information becomes a pleasure when it is shown the right way."],
 beats:[
  {t:"Drawn live, every frame",b:"Each organism is animated in code as you watch, so the slide on your screen never repeats. Tilt the phone and the water tilts with it."},
  {t:"Modelled on real microscopy",b:"The scenes are studied from real specimens rather than invented. Newer ones follow entries from Nikon Small World in Motion, and the microscopists whose work they draw on are credited by name."},
  {t:"Quietly reactive, if you want it",b:"Switch on Reactive mode and one signal from your own phone, such as the battery level, the time of day or the light in the room, gently changes how busy the slide is. The reading is used in the moment and never kept."},
  {t:"Scenes worth living with",b:"Some scenes are free to keep forever. Six more, including the Abyss, Mitosis, Radiolaria and Diatoms, come with a single purchase that is yours for good. There is no subscription."}
 ],
 never:["It asks for no internet access of its own. The only connection is Google Play, and only if you choose to buy.","There are no ads, no analytics and no account.","Sensor readings are used live on the phone and are never stored or sent."],
 today:"Live on Google Play. You can watch a scene running in your browser at animalcules.app before you install it.",
 links:[["Visit animalcules.app","https://animalcules.app/"]],
 faq:[["Is it a video?","No. Every organism is animated in code on a 2D canvas. Two scenes use small textures for their background, and nothing in the app is a recording."],["Does it need the internet?","No. It runs entirely on your phone. Google Play is only involved if you buy the extra scenes."]]
},
fonebrew:{
 name:"Fonebrew™",
 promise:"Fonebrew is a complete agentic IDE on your phone, with an agent you can check. It shows what ran on the phone and what went to the cloud, and changes your code only after you approve it.",
 intro:"The phone in your pocket is both handy and powerful, and much of the heavy compute is remote anyway. Fonebrew brings an agent loop of the kind desktop developers now take for granted to Android, and keeps you in charge of it.",
 why:["Fonebrew began as a tool for the founder of my last company, who did nearly all of his work from a phone. Back then I couldn’t find an Android app with a proper agent loop, so the phone was only for reading and typing, never for making.",
  "Good coding tools are still rare on phones, and yet phones have quietly become serious computers. USB-C on a phone can do far more than charge it and move a few photos. When compute is remote and phones are handy as well as powerful, why not use your phone to the fullest of its ability?",
  "There are other agents on Android now. What I want from mine is that I can see, question and undo what the machine did."],
 beats:[
  {t:"You approve every change",b:"The agent reads your repository on GitHub or Gitea and proposes changes. You go through them part by part, and only what you approve is committed."},
  {t:"You can see where it ran",b:"Every answer shows whether it came from a model on the phone or one in the cloud. Nothing goes to a cloud model unless you choose it."},
  {t:"Agents you draw instead of describe",b:"Agent loops are laid out visually and edited like a diagram. You can see every step, what feeds it and what it hands on, instead of hoping a long paragraph of instructions gets followed."},
  {t:"Every conversation is a tree",b:"Rewind to any message and branch from it. Each branch is a version you can compare, keep or throw away. You can export the whole tree, or back it up to your own Git host as open files."},
  {t:"Decide what the model remembers",b:"Give a message more or less weight in the context, and re-compact the conversation from any point. With a downloaded model on the phone, you can also see where it was sure of itself and where it was guessing."},
  {t:"A council of models",b:"Put one question to several models and let them deliberate before you get an answer. You choose who sits on the council."},
  {t:"Limits you set",b:"Give a loop a limit on steps, time or spending before you run it. Bring your own keys for the providers you trust, or run a model on the phone itself from a catalogue sized like t-shirts."}
 ],
 never:["There is no Fonebrew server. Your projects live on your phone or on storage you choose.","Your API keys stay in the phone’s Keystore and go only to the provider they belong to.","Fonebrew has no analytics of its own. The build you install directly still includes Google’s ML Kit for reading text in screenshots, and Google says it sends usage data to Google. It’s being removed."],
 today:"The first public beta is being prepared for Google Play, and it costs nothing. The core’s source is open on GitHub. An F-Droid version needs a build with no Google libraries, which isn’t ready yet.",
 links:[["Visit fonebrew.app","https://fonebrew.app/"],["Read the source","https://github.com/mbaliga/Android-IDE-core"]],
 faq:[["Do I need my own API key?","You can bring keys for several providers, or download a model that runs on the phone with no key at all."],["Is a phone really fast enough?","For small steps, yes. Models that fit on a phone are still small, so bigger changes usually need a cloud model with your own key, while the phone stays in charge of the loop."],["Does it work offline?","Chat with a downloaded model does. The coding agent reads your repository from GitHub or Gitea, so today it needs the internet."]]
},
clackpad:{
 promise:"A keyboard you can make completely your own, from the layout and the key sounds to the way it feels under your thumbs.",
 intro:"Clackpad is an ortholinear keyboard for Android with a trackpad built in, thumb gestures and layers. It is meant to feel like a physical device you would be glad to own, and the keyboard, its themes and its extensions are free for as long as you use them.",
 why:["I built Clackpad while building my other apps, because I couldn’t find a phone keyboard that was good enough. I wanted natural gestures, symbols where my thumbs expect them, a clipboard that actually helps and undo anywhere.",
  "I also missed the years when phones had real industrial design, when Nokia and the console makers kept inventing new ways to hold and press things. Clackpad is my attempt to bring that feeling back, on glass."],
 beats:[
  {t:"Yours, in more ways than themes",b:"Build your own layouts, record your own key sounds and tune your own haptics. Themes, extensions and layouts are all there, and extensions come with clear documentation, so building one is easy and removing one is easier."},
  {t:"A trackpad under your thumbs",b:"Glide across the keys to place the cursor exactly where you want it. Layers work the way mechanical keyboard people use QMK, and Ctrl+A, C, X, Z and Y are always within reach."},
  {t:"Words, not only letters",b:"A dictionary and thesaurus are built in, internet slang is understood, and vernacular input is part of the keyboard. Fix typos as you go and jot a note without leaving the app you are in."},
  {t:"Made for people who write code",b:"Brackets close themselves, symbols sit on layers you can reach without hunting, and coding help is part of the keyboard rather than an afterthought."},
  {t:"One hand or two",b:"One-handed mode and thumb gestures work on any phone, including a two-thumb gesture for volume. Clackpad is being shaped with foldables in mind, from small outer screens to fully open displays."}
 ],
 never:["What you type stays on your phone.","If you choose to connect your own AI service, text goes to that service and nowhere else.","No ads and no tracking."],
 price:"The keyboard, its themes and its extensions are free forever. Clackpad Pro is a single payment of $4.99 that adds on-device AI and Chin customisation.",
 today:"Available as an early alpha. Layers and an Extension Studio are close, and an F-Droid build is planned."
},
nooz:{
 promise:"News from the sources you chose, and an honest picture of what you actually read.",
 img:"nooz",
 intro:"Nooz is a calm news reader. There is no feed tuned to keep you scrolling and no outlet you didn’t ask for. It shows you what arrived from your sources and, quietly, what you passed over.",
 why:["Most news apps are built to keep you reading for as long as possible. Nooz is built so you know what you read. It never pretends to show you all the news. It shows what came in from the sources you picked, and tells you how many those are."],
 beats:[
  {t:"Only the sources you chose",b:"Add the outlets you trust and nothing else gets in. There is no discovery tab and no algorithm deciding what deserves your attention."},
  {t:"Loom, a mirror for your reading",b:"Loom shows the shape of what you read and what you skipped, so you can see your own habits plainly instead of having them used against you."},
  {t:"Lens takes the heat out of a headline",b:"Nooz marks hedging words and intensifiers in a story. Tap one and a rewrite made on your phone gives you the plain version, with the drama taken out."},
  {t:"Reading that gets out of the way",b:"The reader is minimal and immersive, with an optional dictionary and an optional briefing. Share a story as a Nooz Paper front page or a clipping that looks cut from a real newspaper."}
 ],
 never:["No ads, no subscription and no account.","No server. Nooz runs on your phone, with an on-device model or a key of your own."],
 price:"Free. If Nooz earns a place in your day, you can leave a tip.",
 today:"You can read with it on the web today. The Android app is in beta, and the code is open."
},
odyssey:{
 promise:"Homer’s Odyssey sails across your home screen, and your own footsteps row the ship.",
 intro:"Odyssey is a live wallpaper that follows Odysseus home from Troy, one episode at a time. The voyage moves forward as you walk, each step an oar stroke, so the story unfolds at the pace of your own days.",
 why:["The Odyssey has been retold for nearly three thousand years. This version is told on the screen you look at most, slowly, so you live with it for weeks instead of reading it in an afternoon."],
 img:"odyssey",
 beats:[
  {t:"The day you install it, Troy falls",b:"Your install date is the fall of Troy. From there the trireme sets out for Ithaca, and the crew thins along the way just as it does in the poem."},
  {t:"You row with your steps",b:"Your step count drives the oars. A long walk carries the ship further toward home, and a quiet day leaves it drifting."},
  {t:"The episodes you remember",b:"The cave of Polyphemus, the bag of winds from Aeolus, Circe’s island, the strait between Scylla and Charybdis, Calypso, the journey to the dead and, at last, Ithaca."},
  {t:"Held to a cinematic standard",b:"Every scene is made to feel like a frame from a film. Nothing in it should look like clip art or a game engine."}
 ],
 never:["No ads and no account.","Your step count is read on the phone, only to move the ship."],
 price:"Free.",
 today:"In beta, with the Google Play listing being prepared."
},
crocodyl:{
 promise:"An archery coach in your phone’s camera that learns your own form and tells you when you drift from it.",
 intro:"Crocodyl films your shooting, reads your posture with a pose model that runs on the phone, and builds a baseline from your own shots. Every later shot is measured against you at your best, not against a textbook archer.",
 why:["Crocodyl began as a small experiment in reading an archer’s pose from video. Archery was the right first sport. The movement repeats, the result is a number, and small changes in form show up on the target.",
  "I have never trusted the neat correlations fitness trackers like to draw, such as a glass of water against tomorrow’s recovery. Crocodyl tries to find what actually moves your score."],
 img:"crocodyl",
 beats:[
  {t:"A baseline built from you",b:"Crocodyl learns how you shoot when it is going well. Each new shot is scored as a difference from that, so the feedback fits your body and your bow."},
  {t:"Form that holds through a long session",b:"It follows how your form wears down as a session goes on and lines that up against what you actually scored, so you can see when tiredness starts costing you points."},
  {t:"Score, plot and tune in one place",b:"Score rounds by hand or plot arrows on a target face. Record your rig, from poundage and brace height to arrow spec, and the calculator works out FOC and GPP and warns you when a value looks wrong."},
  {t:"Your body, looked after",b:"A body map with 52 regions keeps track of soreness and injuries, and short check-ins feed your training load and readiness. Fencing, Muay Thai and bouldering have journals of their own."},
  {t:"A coach when you want one",b:"An offline coach works with nothing connected. If you want more, add your own key for a cloud model, and only a short, redacted summary of facts is sent."}
 ],
 never:["Camera frames, video and photos never leave your phone.","Without a coach key, the app makes no network requests at all.","No analytics and no crash reporting."],
 price:"Free, and the source is public to read.",
 today:"Pre-release. A test build is on GitHub, and Crocodyl has not been tried at a range yet. Watch and bow sensor support are planned.",
 faq:[["Do I need a sensor on my bow?","No. Form analysis uses only the phone’s camera."],["Is it a medical tool?","No. The recovery and injury guidance has not had clinical review."]]
},
hafx:{
 name:"HAfx Studio",
 promise:"HAfx Studio brings back sound and audio effect customization, and lets you author haptics on the very device where they will be felt.",
 intro:"Haptics have always been designed somewhere else, on a desktop, in a manual, by guesswork, and only felt at the very end. HAfx Studio moves the whole process onto the target device itself, and makes haptics authoring easy and transparent.",
 why:["HAfx grew out of building Animalcules and Fonebrew, where I kept wanting small, precise moments of touch and sound and had no good way to make them.",
  "Phones used to let you shape how they sounded, and somewhere along the way that customization disappeared. I want to bring it back. And I want haptics, which are intimate and all about feel, to be authored where they are felt, so that making them is easy and nothing about them is hidden from you."],
 img:"hafx",
 beats:[
  {t:"Authored on the device that plays it",b:"Design a haptic on the phone or controller it is meant for and feel every change instantly. There is no export, install and test cycle between you and the result."},
  {t:"Say it, then feel it",b:"Type what you want, a soft confirm or a heavy settle, and get a starting effect you can feel right away. Then refine it by hand."},
  {t:"Controls you can feel",b:"Shape intensity, sharpness and envelope on a timeline, or start from motion presets with names like breath, stir, reach and settle. Every parameter is visible, so you always know why an effect feels the way it does.",img:"hafx2"},
  {t:"Sound effects are yours again",b:"Take any piece of audio and turn it into an effect you can use straight away, as a sound, as a haptic or as both."},
  {t:"One file, every motor",b:"Every effect is saved in one shared format. The same file plays as phone vibration, gamepad rumble, audio through a transducer or a visual stand-in, and exports as ready-to-use Kotlin."}
 ],
 price:"Free and open source, with no paid layer, ever.",
 today:"The web editor is open to try. The Android app is in beta."
},
ebbflow:{
 promise:"Learn what your own normal looks like, from the EEG headphones you already wear.",
 intro:"Ebbflow reads the brain signals from consumer EEG headphones and learns one thing well, your own baseline. It shows how a day, a session or a habit moved you away from it, without pretending to read your emotions.",
 why:["The idea came from the baseline test in Blade Runner 2049, turned the other way round. In the film, a test measures you so that someone else can control you. Ebbflow measures you so that you can understand yourself.",
  "I believe making these systems visible is the first form of resistance to them."],
 beats:[
  {t:"Your normal, not an average",b:"Ebbflow learns how your own signals usually look and describes change as a difference from that. There is no population chart to measure yourself against."},
  {t:"Looked at afterwards, not stared at",b:"There is no live readout to watch while you work. You look back at a session when it is over, which keeps your attention on whatever you were doing."},
  {t:"Everything can be exported",b:"Every number Ebbflow keeps can be exported and inspected. Nothing hides behind a score you can’t check."}
 ],
 never:["Ebbflow makes no diagnosis and does not claim to read emotions.","Your recordings stay with you."],
 today:"Early. Ebbflow is built for headphones like the Neurable MW75 Neuro. The app stays open, and the Baseline engine behind it will open once its research is ready to publish."
},
alloy:{
 promise:"Design an enclosure, check that it will hold up, and send it to your printer, from a phone or a browser.",
 intro:"Alloy brings three tools together. Forge designs enclosures and small products, Slicer prepares them for your 3D printer, and Draft is a light editor for drawings, posters and icons.",
 why:["I wanted something like Creo for my own projects: enclosures for circuits and small product designs. Professional CAD keeps those abilities behind steep prices and subscriptions.",
  "SketchUp once did this to AutoCAD, putting real design within reach of people who were never going to buy the expensive tool. I want Alloy to do the same for product design. Then I noticed nobody had built a proper slicer for phones, so that became part of it too."],
 img:"forge",
 beats:[
  {t:"Point, then prompt",b:"Pick a starting shape, a clamshell, a snap-fit box, a sliding lid or a rail mount, then describe what you need in words. Forge builds the enclosure around your board and shows you every dimension."},
  {t:"Know it will survive before you print",b:"Check heat, airflow and durability in the same place you design, so your first print is much closer to your last.",img:"forge2"},
  {t:"A slicer that fits in your hand",b:"See your model inside the build volume of your own printer, lit up where it fits, and get it ready to print without a computer.",img:"plates"},
  {t:"Draft, for everything flat",b:"Import a Figma file, draw with tools that feel like AutoCAD and keep your files to yourself. Draft gives you the editor and nothing else, so nothing of yours is stored anywhere."}
 ],
 never:["The AI features use your own key.","No subscription, ever."],
 price:"Forge will be a one-time licence, free for students.",
 today:"Forge is online at forge.asystemofcells.com for you to try. Slicer and Draft are being built."
},
fylz:{
 promise:"Open, inspect and often edit any kind of file on your phone, in one file manager, without hunting for another app to do the job.",
 intro:"Fylz is a file manager for people who want their phone to behave like a real computer. Every file can be inspected, every change Fylz makes is recorded, and every one of those changes can be undone.",
 why:["Being able to view, and often edit, any kind of file on your phone is the first and most important thing a file manager should do. Needing an app to do a specific job on top of an app that is meant to do that specific job is preposterous and unacceptable.",
  "Phones are capable computers, but the file apps they come with treat you like someone who shouldn’t look too closely. There was no good open-source file manager, so I am building the best one there is."],
 beats:[
  {t:"Every file is inspectable",b:"Open any file and Fylz tells you what it is and what is inside it. Where it can, it lets you edit it right there, without sending you off to install something else."},
  {t:"A history you can undo",b:"Fylz keeps a Safety History of every write it makes. Moved the wrong folder or renamed a hundred photos badly? Step back to where you were."},
  {t:"Rooms instead of endless folders",b:"Gather the places you visit most into rooms, and see a folder’s recent files on its icon before you open it."},
  {t:"Power when you ask for it",b:"Rename in bulk with rules, search from a file name all the way to a plain-language question, and automate the rest with simple settings, declarative rules or Rhai scripts."}
 ],
 never:["No Fylz account, no relay and no server."],
 price:"Free and fully open source.",
 today:"Being built. Archives, USB drives and a web viewer come next."
},
fotoz:{
 promise:"A gallery that opens every kind of image and video on your phone, and often lets you edit it, without a second app.",
 intro:"Fotoz is a local-first gallery for photos and videos. It catalogues everything on your device, sorts it for you in the background and never asks you to upload a single picture.",
 why:["Being able to view, and often edit, any kind of image or video on your phone matters more than anything else a gallery does. Needing an app to do a specific job on top of an app that is meant to do that specific job is preposterous and unacceptable.",
  "Phone galleries are built to move your photos into someone else’s cloud, and capable hardware ends up doing less than it could. I want the best gallery there is, and I want it to stay on the phone."],
 beats:[
  {t:"Every format, one gallery",b:"Fotoz is built to open whatever image and video files you have, and to let you edit them where it can, so you never go looking for a separate viewer."},
  {t:"Rooms instead of screens",b:"Move between your camera roll, albums and collections as rooms, and scrub through years at once with the timeline along the edge."},
  {t:"Albums that fill themselves",b:"Smart albums gather photos by what is in them. The sorting runs in the background, and by default only while your phone is charging."},
  {t:"A trash you can still search",b:"Deleted photos stay findable in the trash until you decide to shred them for good."},
  {t:"Your photos, unmarked",b:"Export a set as a zip and get your originals back, with no watermark and nothing added."}
 ],
 never:["Nothing is uploaded, and there is no account."],
 today:"Being built. RAW files, USB and camera sources, and syncing with Syncthing are planned."
},
liftoff:{
 promise:"A home screen that turns into a desktop the moment you plug in a monitor.",
 intro:"Liftoff is a launcher for people who use their phone hard. Search, notifications and settings each get a surface of their own, and when you connect a screen your phone becomes a windowed desktop.",
 why:["Phones have been powerful enough to be our only computer for years. What holds them back is the home screen they come with. Liftoff is built to close that gap on any phone, with no root needed."],
 beats:[
  {t:"Radar",b:"Radar is search for the whole phone, always one gesture away."},
  {t:"Comms",b:"Notifications gather in Comms, a calmer hub where the important ones aren’t buried under the noisy ones."},
  {t:"Ground Control",b:"Settings, themes and extensions all live in Ground Control, so changing Liftoff never means hunting through menus."},
  {t:"Plug in a monitor",b:"Connect a screen and Liftoff opens your apps in windows, like a computer, while the phone stays touch-friendly in your hand."},
  {t:"Built for both directions",b:"The home screen works sideways as well as upright, with shortcuts in all four corners and an arc drawer that falls under your thumb."}
 ],
 today:"A very early alpha. Names and details may still change."
},
"youve-got-mail":{
 promise:"Email on Android that can finally do what desktop mail does.",
 intro:"You’ve got Mail is a mail app for people who live in their inbox. It keeps the screen almost empty and puts its power into search and rules.",
 why:["Mail apps on Android have always lagged behind the mail you use in a browser on a computer. I wanted to stop reaching for a laptop every time I needed to find an old thread or tame a busy inbox."],
 beats:[
  {t:"Search at the centre",b:"Search is the heart of the app, built to find the thread you are thinking of, however vaguely you remember it."},
  {t:"Rules that keep up with you",b:"Build rules as detailed as you need to file, flag and sort mail the moment it arrives."},
  {t:"Every provider, iCloud included",b:"Your accounts sit side by side, whichever provider they are with."},
  {t:"Almost no interface",b:"A super-minimal screen that leaves room for your mail and nothing else."}
 ],
 price:"Free.",
 today:"Being built."
},
brwzr:{
 promise:"A browser that shows you the page and nothing else.",
 intro:"Brwzr strips the browser down to the page itself. One small orb in the corner holds everything you need, and your open pages wait for you as a living wall.",
 why:["No browser I tried was ever minimal enough, or simple enough. Brwzr is minimal to a slightly crazy extent, on purpose."],
 beats:[
  {t:"One orb",b:"The orb shows the site’s logo and a loading ring. Swipe left to go back, right to go forward, down to reload and up to share."},
  {t:"A wall of live pages",b:"Your open pages sit together on one wall, live. Pinch to see more of them at once, or fewer at a larger size."},
  {t:"Cookies refused, trackers blocked",b:"Cookie banners are answered with a no, and ads and trackers are blocked from the start."},
  {t:"Every site the way you like it",b:"Restyle any site, bring your own settings and skins as plain JSON files, and use a local model or a key of your own for AI help."}
 ],
 price:"Free and fully open source.",
 today:"Being built."
},
typewright:{
 promise:"Professional font tools on a shoestring budget. Build and ship foundry-grade fonts with ease, right from your phone.",
 intro:"Typewright takes letterforms from paper, a photo or your own drawing and turns them into a production-grade font, ready to install and ready to ship. It runs on your phone, it is also available on Linux, and it teaches you what makes a font good while it helps you make one.",
 why:["Typewright grew out of my own typeface, Hyle Deco, failing its Google Fonts submissions. Each failure taught me something about quality that no tool had told me, and the tools that could have told me cost more than most independent designers can spend.",
  "I believe foundry-grade type should not depend on a foundry-sized budget. Typewright is built so that anyone with a phone can make a font that holds up next to the best, including in the scripts most font software ignores: Devanagari and the other Indic scripts, the scripts of South East Asia, Arabic and kana."],
 beats:[
  {t:"From paper to clean curves",b:"Trace and fit turns a rough letter into clean outlines, using only as many points as the shape needs."},
  {t:"Measured against the best",b:"Your font is compared with leading fonts in the same style, so you know where it stands before you ship it or submit it anywhere."},
  {t:"Production-grade output",b:"Typewright checks your font the way a foundry would and exports files that are ready to install, sell or submit, not a rough draft you have to finish elsewhere."},
  {t:"Lessons inside the tool",b:"Short, cinematic lessons explain spacing, curves and consistency right where you need them."},
  {t:"Made for fingers, and for Linux",b:"A radial tool puck keeps every tool under your thumb on a touchscreen. The same tools are available on Linux when you want a bigger screen."}
 ],
 price:"Free and fully open source.",
 today:"Partly built. Typewright is a working name for now."
},
clavis:{
 promise:"Learn several languages at once, along with the history and culture that connect them.",
 intro:"Clavis is a language app for curious people who want more than a streak. You practise several languages in parallel, a few minutes at a time through the day, and see how words travelled from one to another.",
 why:["Clavis is about widening how much of the world you can understand through its languages, history and culture. I am its first test. I am using it to learn nine languages at the same time.",
  "It is built for people who share that curiosity, rather than for everyone."],
 beats:[
  {t:"A little, often",b:"Short spaced-repetition sessions come to you through the day, so practice fits around your life rather than the other way round."},
  {t:"Cosmos, a map of words",b:"Follow a word through its relatives and ancestors in Cosmos, an etymology graph that shows how languages borrowed from one another."},
  {t:"Culture alongside vocabulary",b:"Learn where a language lives, a little like GeoGuessr, and read open comics such as Pepper&Carrot and watch open films in the languages you are learning."},
  {t:"Name that language",b:"Hear or see a snippet and guess the language. It is harder than it sounds, and it gets your ear working."}
 ],
 price:"Free and fully open source. All of its content is Creative Commons.",
 today:"A working prototype in the browser."
},
assay:{
 promise:"A security check for apps written with AI, run on your own phone, that proves every fix it suggests.",
 intro:"Assay audits Android apps for security problems. It is built for the new wave of apps written quickly with AI, where nobody has read every line.",
 why:["I write a lot of my apps with AI. I wanted something that could go through every one of my repositories and catch the obvious security mistakes before anybody else found them."],
 beats:[
  {t:"Findings from proven scanners",b:"Assay runs MobSF, OSV-Scanner, Semgrep and Gitleaks. Every finding comes from one of them, never from a model’s guess."},
  {t:"AI proposes, it never decides",b:"The agent’s job is to suggest a fix and explain it. It never declares on its own that something is a vulnerability."},
  {t:"No fix without a test",b:"Every fix has to come with a test that proves the problem is gone."},
  {t:"On your phone first",b:"The audit runs on the device wherever it can, so your code doesn’t have to leave it."}
 ],
 today:"Being built, and not ready for production use yet."
},
orrery:{
 promise:"See every project you are running at once, read straight from the git repositories you already keep.",
 intro:"Orrery is a dashboard for people who run many projects, streams and teams at once. Your own git repository is the source of truth, tasks are plain files, and Orrery draws the whole picture.",
 why:["I needed a bridge between my ideas and getting them done, something to turn the chaos in my head into coherence. When I used up most of my AI allowance in a few hours, I also wanted to see where all that effort was actually going.",
  "Orrery is the instrument I built to see it. Nothing in it watches you. It only shows you."],
 img:"orrery",
 beats:[
  {t:"Your repository is the truth",b:"Tasks live as files in your own git repository. Orrery reads them there and never locks them away in a database of its own."},
  {t:"Everything in one picture",b:"A chord chart draws every project and stream in a single view, so you can see what connects to what and where the weight sits."},
  {t:"Lean back or lean in",b:"Take in the whole picture at a glance, then lean in and work on any part of it."},
  {t:"Your own keys",b:"Any AI help runs on a key you bring."}
 ],
 price:"Reading is free. Writing back to your repositories will be a paid upgrade, and nothing about the free version is held back to push you there.",
 today:"Open source and being built. Much of what is described here is still on the way."
},
ping:{
 promise:"Every review, issue and support email about your app, together in one place on your phone.",
 intro:"Ping is a support console for independent developers. Play Store reviews, GitHub issues and support mail for each project arrive side by side, so nothing slips through.",
 why:["I wanted a simple way to gather the feedback on my apps and turn it into issues I could track and close."],
 beats:[
  {t:"One inbox for each project",b:"Reviews, issues and email for an app sit together, wherever they came from."},
  {t:"Feedback becomes work",b:"Turn a review or an email into an issue in a tap, and keep track of it until it is resolved."},
  {t:"AI suggests, you send",b:"Ping can draft a reply or an issue for you, but a person confirms every single send."},
  {t:"On your phone first",b:"Ping runs on your phone, with on-device help wherever possible."}
 ],
 today:"Being built."
},
bocal:{
 promise:"Bocal puts the right tools in the hands of woodwind learners, from choosing what to buy to reaching the goal you set.",
 intro:"Learning an instrument raises the same questions for everyone. How do you choose what to buy? How do you progress towards the goal you actually want? How do you track your progress towards it? Bocal answers these questions, and gives you the tools to act on the answers, for flute, clarinet, oboe, bassoon and saxophone.",
 why:["I built Bocal while learning the saxophone myself, and kept running into those three questions with no good place to answer them. Bocal is that place."],
 img:"bocal",
 beats:[
  {t:"Choose what to buy",b:"Instruments, mouthpieces and reeds are a maze for a beginner. Bocal helps you work out what suits you before you spend anything.",img:"bocal2"},
  {t:"Set a goal that is yours",b:"Decide what you want to be able to play, and Bocal helps you lay out the path towards it."},
  {t:"Find the centre",b:"The tuner listens closely and shows how far you are from the note, so you can settle into the middle of it instead of hovering at the edges."},
  {t:"See how far you have come",b:"Track your practice and your progress towards that goal, so every session counts for something you can see."},
  {t:"Made for your instrument",b:"Flute, clarinet, oboe, bassoon and soprano, alto and tenor saxophone each have their own setup."}
 ],
 price:"Most things in Bocal are free, and everything paid is extremely affordable.",
 today:"Coming soon."
},
runout:{
 promise:"Your music on a turntable you can hold, with albums as records and playlists as mixtapes.",
 intro:"Runout turns your phone into the player. Albums spin as vinyl or CDs, playlists wind onto cassettes, and you play them with your hands.",
 why:["Music apps turned albums into rows in a list. Runout gives them back their objects, and the pleasure of handling them."],
 beats:[
  {t:"Spin to scrub",b:"Drag the record or the reel to move through a track, change its speed or play it backwards."},
  {t:"Details from real hardware",b:"A linear-tracking tonearm, a waveform spiral cut into the disc and a round dot-matrix display."},
  {t:"Your own library",b:"Play the files stored on your phone. Streaming from your own Subsonic or Navidrome server is planned."}
 ],
 price:"Free.",
 today:"Coming soon."
},
asom:{
 promise:"One place on your phone to hold your AI keys and route every app’s requests through them.",
 intro:"ASOM is a small service that runs on your phone. Apps that support it send their AI requests to ASOM, and ASOM decides which model answers, using the keys you gave it and nothing else.",
 why:["ASOM began as one piece of a larger design for coordinating many models. It turned out to be useful by itself, so it became an app of its own."],
 beats:[
  {t:"Speaks a familiar language",b:"Apps talk to ASOM through an OpenAI-compatible interface that lives on the phone itself."},
  {t:"Only the apps you pair",b:"Each app is paired and verified before it can use any of your keys."},
  {t:"No server in the middle",b:"There is no ASOM backend. Your keys and your requests stay between your phone and the providers you chose."}
 ],
 price:"Free and open source under Apache 2.0.",
 today:"Coming soon, as the shared foundation for the other apps."
},
argonautica:{
 promise:"Jason and the Argonauts set sail across your home screen in search of the Golden Fleece.",
 intro:"Argonautica is a live wallpaper and a companion to Odyssey. It follows the Argo from Greece to Colchis and home again, through the trials the old stories tell.",
 why:["As a child I was taken by the posters for the 1963 film of Jason and the Argonauts. Argonautica is my attempt to make something that gives that same pleasure, and teaches a little along the way."],
 beats:[
  {t:"The Argo, as it was",b:"The ship is drawn as faithfully as the ancient texts and what we know of real galleys allow."},
  {t:"The trials",b:"Lemnos, Phineus and the Harpies, the Clashing Rocks, the Sirens, the grove at Colchis with its serpent, and Talos glinting in bronze."}
 ],
 today:"Coming soon."
},
"picture-this":{
 promise:"A camera and scene editor, with AI in the loop.",
 intro:"Picture This is the next camera project from asystemofcells. More about it soon.",
 beats:[],
 today:"Coming soon."
}
};

const SHOTS={"odyssey":{"src":"/home/ad21b8ec3154.webp","kind":"phone","w":420,"h":933},"crocodyl":{"src":"/home/6c0597c0494c.webp","kind":"wide","w":720,"h":500},"hafx":{"src":"/home/e0ac4bf9c4d8.webp","kind":"wide","w":720,"h":500},"hafx2":{"src":"/home/bcce9ae6d1da.webp","kind":"wide","w":720,"h":500},"forge":{"src":"/home/2ba114093d34.webp","kind":"phone","w":420,"h":909},"forge2":{"src":"/home/4f160fa5b20c.webp","kind":"wide","w":720,"h":450},"plates":{"src":"/home/f89e0f49c66d.webp","kind":"phone","w":420,"h":653},"bocal":{"src":"/home/21ff72c4a990.webp","kind":"phone","w":420,"h":933},"bocal2":{"src":"/home/cc11ccfeef88.webp","kind":"wide","w":520,"h":293},"orrery":{"src":"/home/12fbb1e2533e.webp","kind":"wide","w":720,"h":450},"nooz":{"src":"/home/2ffdfb086972.webp","kind":"wide","w":720,"h":352},"texgen":{"src":"/home/d77e2d507d6d.webp","kind":"wide","w":720,"h":450},"cellgen":{"src":"/home/26e732f23545.webp","kind":"wide","w":720,"h":450}};

/* ---------- product pages: hash routed (#/slug), opened over the home page ---------- */
const pp=document.getElementById('pp');let ppOpen=false,ppIO=null,ppBack=null;
const STATUS_LINE={live:'Available now',beta:'In beta',building:'Being built',soon:'Coming soon'};
const ETHOS='No telemetry・local inference・bring your own key・immersive UX';
const CREED='One of the reasons I make these apps is to build a better class of free and open source software, and a better suite of apps for Ubuntu Touch and the other mobile distributions of Linux. Every tool here is meant to strengthen your cognitive sovereignty. All of my apps run on-device intelligence, sized like t-shirts to fit your phone, and reach for cloud models only when you ask. Licences are perpetual, never subscriptions, which a lean production setup with no cloud costs makes possible.';
function device(it,P,b,idx,total){const s=b&&b.img?SHOTS[b.img]:(P.img?SHOTS[P.img]:null);
 if(s)return`<div class="dvf ${s.kind}"><img src="${s.src}" alt="${esc(it.name)}, ${esc(b?b.t:'')}" width="${s.w}" height="${s.h}"></div>`;
 return`<div class="dvf mark">${crop({name:it.name+'/pp'},'#7867E6')}${it.img?`<img src="${it.img}" alt="">`:''}<p class="n"><b>${esc(b?b.t:it.name)}</b><span>${pad(idx+1)} / ${pad(total)}</span></p></div>`}
function pageHTML(i){const it=ROWS[0].items[i],P=PAGES[it.slug]||{},name=P.name||it.name,n=ROWS[0].items.length;
 const prev=ROWS[0].items[mod(i-1,n)],next=ROWS[0].items[mod(i+1,n)];
 const beats=P.beats||[];
 let h=`<header class="bar"><button class="bk" type="button" data-close><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>all apps</button><button class="btn pri" type="button" data-get="${i}">Get ${esc(name)}</button></header><div class="w">`;
 h+=`<section class="hero"><div><span class="lbl">apps / ${STATUS_LINE[it.status]||it.status}</span><h1>${esc(name)}</h1><p class="pr">${esc(P.promise||it.line)}</p>${P.intro?`<p class="in">${esc(P.intro)}</p>`:''}<div class="acts"><button class="btn pri" type="button" data-get="${i}">Get it</button>${it.web?`<a class="btn" href="${esc(it.web[1])}">${esc(it.web[0])}</a>`:''}${(P.links||[]).map(l=>`<a class="btn" href="${esc(l[1])}">${esc(l[0])}</a>`).join('')}</div></div><div class="lg">${it.img?`<img src="${it.img}" alt="">`:''}</div></section>`;
 if(P.why)h+=`<section class="why"><div><span class="lbl">why it exists</span><h2>How ${esc(name)} started</h2></div><div class="tx">${P.why.map(p=>`<p>${esc(p)}</p>`).join('')}<p class="sig mono">Madhav / maker of asystemofcells</p></div></section>`;
 if(beats.length)h+=`<section class="story" data-story><div class="dv">${device(it,P,beats[0],0,beats.length)}</div><div class="beats">${beats.map((b,k)=>`<article class="beat${k?'':' on'}" data-b="${k}"><p class="k">${pad(k+1)} / ${pad(beats.length)}</p><h3>${esc(b.t)}</h3><p>${esc(b.b)}</p></article>`).join('')}</div></section>`;
 if(P.never)h+=`<section class="nv"><div><span class="lbl">your data</span><h2>What ${esc(name)} will never do</h2></div><ul>${P.never.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></section>`;
 h+=`<section class="st"><div><span class="lbl">where it stands</span><h2>Today, honestly</h2></div><div>${P.today?`<p>${esc(P.today)}</p>`:''}${P.price?`<p class="px">${esc(P.price)}</p>`:''}</div></section>`;
 if(P.faq)h+=`<section class="fq"><div><span class="lbl">questions</span><h2>Asked often</h2></div><div>${P.faq.map(q=>`<details><summary>${esc(q[0])}</summary><p>${esc(q[1])}</p></details>`).join('')}</div></section>`;
 h+=`<section class="end"><h2>${esc(P.promise||it.line)}</h2><div class="acts"><button class="btn pri" type="button" data-get="${i}">Get ${esc(name)}</button><button class="btn" type="button" data-close>See every app</button></div><p class="creed">${CREED}</p><p class="ethos">${ETHOS}</p></section>`;
 h+=`<nav class="pn" aria-label="More apps"><a href="#/${prev.slug}"><span>previous</span><b>${esc((PAGES[prev.slug]||{}).name||prev.name)}</b></a><a href="#/${next.slug}"><span>next</span><b>${esc((PAGES[next.slug]||{}).name||next.name)}</b></a></nav></div>`;
 return h}
function openPage(slug){const i=ROWS[0].items.findIndex(x=>x.slug===slug);if(i<0)return closePage(true);
 if(!ppOpen)ppBack=document.activeElement;
 const it=ROWS[0].items[i],P=PAGES[slug]||{};
 pp.innerHTML=pageHTML(i);fixVars(pp);pp.scrollTop=0;pp.classList.add('on');pp.setAttribute('aria-label',(P.name||it.name)+' page');ppOpen=true;wake();
 document.title=(P.name||it.name)+' / asystemofcells';
 const st=streams[0],base=Math.round(st.tgt);st.tgt=base+((i-mod(base,st.n))+st.n)%st.n;if(st.tgt-base>st.n/2)st.tgt-=st.n;camT=Math.round(camT)+wrapd(0-curJ());syncNav();
 if(ppIO)ppIO.disconnect();
 const story=pp.querySelector('[data-story]');
 if(story){const dv=story.querySelector('.dv'),beats=[...story.querySelectorAll('.beat')],B=P.beats;let curB=0;
  ppIO=new IntersectionObserver(es=>{es.forEach(e=>{if(!e.isIntersecting)return;const k=+e.target.dataset.b;if(k===curB)return;curB=k;
   beats.forEach(b=>b.classList.toggle('on',b===e.target));
   const want=B[k].img||P.img||null,have=dv.dataset.img||P.img||null;
   if(want!==have||!want){dv.innerHTML=device(it,P,B[k],k,B.length);fixVars(dv)}dv.dataset.img=want||''})},{root:pp,rootMargin:'-45% 0px -45% 0px'});
  dv.dataset.img=B[0].img||P.img||'';beats.forEach(b=>ppIO.observe(b))}
 requestAnimationFrame(()=>{const f=pp.querySelector('.bk');f&&f.focus({preventScroll:true})})}
function closePage(fromHash){if(!ppOpen)return;ppOpen=false;pp.classList.remove('on');if(ppIO){ppIO.disconnect();ppIO=null}
 document.title='asystemofcells';
 if(!fromHash&&location.hash.startsWith('#/')){try{history.pushState('',document.title,location.pathname+location.search)}catch(_){location.hash=''}}
 setTimeout(()=>{if(!ppOpen)pp.innerHTML=''},400);ppBack&&ppBack.focus&&ppBack.focus({preventScroll:true});wake()}
function route(){const m=location.hash.match(/^#\/([a-z0-9-]+)$/);if(m&&OWNED.has(m[1])){location.replace(OWN+m[1]+PAGE);return}if(m)openPage(m[1]);else closePage(true)}
addEventListener('hashchange',route);
pp.addEventListener('click',e=>{if(e.target.closest('[data-close]'))closePage(false)});
pp.addEventListener('scroll',()=>pp.classList.toggle('sc',pp.scrollTop>8),{passive:true});

/* ---------- start ---------- */
let rt=0;
function relayout(){moveWordmark();measure();colony()}
addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(relayout,120)});
PH.addEventListener('change',relayout);
relayout();syncNav();
document.fonts&&document.fonts.ready.then(()=>{grown=false;colony()});
raf=requestAnimationFrame(tick);
route();
}
