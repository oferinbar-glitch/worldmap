(function(){
"use strict";
const D = window.DATA;
const $ = id => document.getElementById(id);
const DAY = 864e5;

/* =============================== DATA =============================== */
const CONT = {eu:"אירופה",as:"אסיה",af:"אפריקה",na:"צפון אמריקה",sa:"דרום אמריקה",oc:"אוקיאניה",an:"אנטארקטיקה"};
const CONT_COLOR = {eu:"#7aa6d8",as:"#f4a261",af:"#e9c46a",na:"#86c98a",sa:"#c38bd6",oc:"#4fc9d9",an:"#f2f5f7"};
const CONT_AL = {eu:["אירופה","אירופא"],as:["אסיה"],af:["אפריקה"],na:["צפון אמריקה","אמריקה הצפונית"],sa:["דרום אמריקה","אמריקה הדרומית"],oc:["אוקיאניה","אוקיאנה","אוסטרליה","אוסטרליה ואוקיאניה"],an:["אנטארקטיקה","אנטרקטיקה","אנטארקטידה","אנטארקטיקה"]};
const CONT_ORDER = ["eu","as","af","na","sa","oc"];
const OCEANS = {
  pac:{he:"האוקיינוס השקט",al:["האוקיינוס השקט","השקט","שקט","האוקיאנוס השקט","האוקינוס השקט","פסיפי"],c:[165,12],short:"השקט"},
  atl:{he:"האוקיינוס האטלנטי",al:["האוקיינוס האטלנטי","האטלנטי","אטלנטי","האוקיאנוס האטלנטי","האוקינוס האטלנטי"],c:[-38,22],short:"האטלנטי"},
  ind:{he:"האוקיינוס ההודי",al:["האוקיינוס ההודי","ההודי","האוקיאנוס ההודי","האוקינוס ההודי"],c:[78,-22],short:"ההודי"},
  arc:{he:"אוקיינוס הקרח הצפוני",al:["אוקיינוס הקרח הצפוני","הקרח הצפוני","קרח צפוני","ארקטי","האוקיינוס הארקטי","אוקיאנוס הקרח הצפוני","הצפוני"],c:[15,81],short:"הקרח הצפוני"},
  sou:{he:"האוקיינוס הדרומי",al:["האוקיינוס הדרומי","הדרומי","אנטארקטי","האוקיאנוס הדרומי","האוקיינוס האנטארקטי"],c:[40,-63.5],short:"הדרומי"}
};
// lon/lat frames for continents (corners)
const CFRAME = {eu:[[-25,34],[45,71]],as:[[25,-11],[150,56]],af:[[-26,-36],[58,38]],na:[[-168,6],[-52,72]],sa:[[-85,-57],[-33,13]],oc:[[110,-48],[-171,12]]};
// frame overrides for countries whose main polygon is unhelpful
const FOVR = {"Russia":[[28,46],[46,60]],"Kiribati":[[168,-5],[178,5]],"Tuvalu":[[176,-11],[182,-6]]};
const POINT_OVR = {"Kiribati":[173.0,1.4]};

const ITEMS = {};
function nrm(s){
  return (s||"").normalize("NFC").replace(/[֑-ׇ]/g,"").replace(/["'`״׳’‘“”]/g,"").replace(/[-־–_.,()]/g," ")
    .replace(/ך/g,"כ").replace(/ם/g,"מ").replace(/ן/g,"נ").replace(/ף/g,"פ").replace(/ץ/g,"צ").replace(/\s+/g,"").toLowerCase().trim();
}
function strip(s){ return s.replace(/[וי]/g,""); }
function addItem(id,he,al,kind,cont,chunk,tier){
  const keys=[...new Set([he,...al].map(nrm))];
  ITEMS[id]={id,he,kind,cont,chunk,tier,keys,skeys:keys.map(strip)};
}
for(const [id,cont,tier,title,mem] of D.chunks) for(const n of mem){
  const parts=D.he[n].split("|"); addItem(n,parts[0],parts.slice(1),"country",cont,id,tier);
}
for(const c in CONT) addItem("C:"+c,CONT[c],CONT_AL[c],"cont",c,"s0","0");
for(const o in OCEANS) addItem("O:"+o,OCEANS[o].he,OCEANS[o].al,"ocean",null,"s0","0");
const UKSUB=[["UK:England","אנגליה",[]],["UK:Scotland","סקוטלנד",["סקוטלנדיה"]],["UK:Wales","ויילס",["וילס","ווילס","ויילז"]],["UK:NIreland","צפון אירלנד",["אירלנד הצפונית"]]];
for(const [id,he,al] of UKSUB) addItem(id,he,al,"sub","eu","ukB","B");
const isGeo=it=>it.kind==="country"||it.kind==="sub";
for(const id in D.seaMeta){ const p=D.seaMeta[id][0].split("|"); addItem("S:"+id,p[0],p.slice(1),"sea",null,"seaB","B"); }

const CHUNKS=[{id:"s0",cont:null,tier:"0",title:"יבשות ואוקיינוסים",items:[...Object.keys(CONT).map(c=>"C:"+c),...Object.keys(OCEANS).map(o=>"O:"+o)]}];
for(const [id,cont,tier,title,mem] of D.chunks) CHUNKS.push({id,cont,tier,title,items:mem.slice()});
CHUNKS.push({id:"ukB",cont:"eu",tier:"B",title:"בונוס: ארבע הארצות של בריטניה",items:UKSUB.map(x=>x[0])});
CHUNKS.push({id:"seaB",cont:null,tier:"B",title:"בונוס: ימים מרכזיים",items:Object.keys(D.seaMeta).map(k=>"S:"+k)});
const CH={}; CHUNKS.forEach(c=>CH[c.id]=c);
const COUNTRIES=Object.values(ITEMS).filter(i=>i.kind==="country").map(i=>i.id);
const TOTAL=COUNTRIES.length;
const chunksOf=(cont,tier)=>CHUNKS.filter(c=>c.cont===cont&&c.tier===tier);
const hasExam=cont=>chunksOf(cont,"K").length>=2;

/* =============================== STORAGE =============================== */
const KEY="blindmap_v1";
let mem=null;
function load(){ try{ const s=localStorage.getItem(KEY); if(s) return JSON.parse(s);}catch(e){} return mem; }
function save(){ P.updated=Date.now(); mem=P; try{ localStorage.setItem(KEY,JSON.stringify(P)); }catch(e){} schedulePush(); if(typeof schedulePairPush==="function") schedulePairPush(); }
/* ---- cloud sync: each person's progress in their own private store, follows them across devices ---- */
let cloudRef=null, cloudState="local", pushT=null, pushing=false, pushAgain=false;
function schedulePush(){ if(!cloudRef||cloudState==="ro") return; clearTimeout(pushT); pushT=setTimeout(push,1500); }
async function push(){
  if(!cloudRef) return; if(pushing){ pushAgain=true; return; }
  pushing=true;
  try{ await cloudRef.set({p:JSON.parse(JSON.stringify(P))}); cloudState="cloud"; }
  catch(e){ if(e&&e.code==="invalid_argument"){ cloudState="ro"; } else if(e&&e.code==="unavailable"){ setTimeout(schedulePush,4000); } }
  pushing=false; updFoot();
  if(pushAgain){ pushAgain=false; schedulePush(); }
}
function updFoot(){ const f=$("foot"); if(!f) return;
  f.textContent = cloudState==="cloud" ? "☁ ההתקדמות נשמרת בחשבון שלך – אפשר להמשיך מכל מכשיר." :
    cloudState==="ro" ? "ההתקדמות נשמרת רק במכשיר הזה (אין לך הרשאת כתיבה לאפליקציה). כדאי לגבות מדי פעם דרך ⚙." :
    "ההתקדמות נשמרת בדפדפן במכשיר הזה. כדאי לגבות מדי פעם דרך ⚙.";
}
async function cloudInit(){
  try{
    for(let i=0;i<30&&!(window.claude&&window.claude.use);i++) await new Promise(r=>setTimeout(r,100));
    if(!(window.claude&&window.claude.use)) return;
    const [db,user]=await Promise.all([window.claude.use("db"),window.claude.use("user")]);
    if(!db||!user) return;
    const uid=await user.id(); if(!uid) return;
    const ref=db.doc("data/users/"+uid+"/progress");
    const snap=await Promise.race([ref.get(),new Promise(r=>setTimeout(()=>r("timeout"),10000))]);
    if(snap==="timeout") return;
    cloudRef=ref;
    const remote=snap&&snap.exists?snap.data():null;
    const rp=remote&&remote.p;
    if(rp&&typeof rp==="object"&&rp.chunks&&(rp.updated||0)>(P.updated||0)){
      P=JSON.parse(JSON.stringify(rp)); fixP(); mem=P; try{ localStorage.setItem(KEY,JSON.stringify(P)); }catch(e){}
      cloudState="cloud";
      if($("modal").dataset.sticky&&P.name){ delete $("modal").dataset.sticky; closeSheet(); }
      if(!$("home").classList.contains("hidden")) renderHome();
    } else if(P.updated && (!rp || (P.updated||0)>(rp.updated||0))){ await push(); }
    else cloudState="cloud";
    updFoot();
  }catch(e){}
}
let P=load()||{name:"",chunks:{},exams:{},srs:{},intro:{},days:[],created:Date.now()};
function fixP(){ P.chunks=P.chunks||{};P.exams=P.exams||{};P.srs=P.srs||{};P.intro=P.intro||{};P.days=P.days||[];
  // one-time fix: steps that were earned on the same day (old bug) go back to step 1, due tomorrow at the latest
  P.sessions=P.sessions||{}; if(P.session){ if(P.session.queue&&P.session.queue.length) P.sessions[sessKey(P.session)]=P.session; delete P.session; }
  if(!P.fixSrs1){ for(const id in P.srs){ const s=P.srs[id]; if(s.b>1){ s.b=1; s.d=Math.min(s.d,Date.now()+DAY); } } P.fixSrs1=1; } }
fixP();

const today=()=>{const d=new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();};
function markDay(){ const t=today(); if(!P.days.includes(t)) P.days.push(t); if(P.days.length>400) P.days=P.days.slice(-400); }
function streak(){
  let n=0; const d=new Date();
  const has=x=>P.days.includes(x.getFullYear()+"-"+(x.getMonth()+1)+"-"+x.getDate());
  if(!has(d)) d.setDate(d.getDate()-1);
  while(has(d)){ n++; d.setDate(d.getDate()-1); }
  return n;
}
const INT=[0,1,3,7,14,30,60,120];
// Spaced review: a country moves up a step ONLY when it was due (enough days passed).
// Correct answers on the same day (quick test, daily challenge…) don't move it forward.
function srsUpdate(id,ok){
  const now=Date.now(), slack=3*3600e3, s=P.srs[id];
  if(!s){ P.srs[id]={b:1,d:now+DAY-slack}; return; }
  if(!ok){ s.b=1; s.d=now+DAY-slack; return; }
  if(s.d>now) return;
  s.b=Math.min(s.b+1,7); s.d=now+INT[s.b]*DAY-slack;
}
// "problem countries": wrong first attempts across all rounds; 3 correct in a row clears one
function trackErr(id,ok){
  if(!P.err) P.err={};
  const e=P.err[id];
  if(!ok){ P.err[id]={w:(e?e.w:0)+1,s:0}; }
  else if(e){ e.s=(e.s||0)+1; if(e.s>=3) delete P.err[id]; }
}
const weakList=()=>Object.keys(P.err||{}).filter(id=>ITEMS[id]&&P.err[id].w>=2).sort((a,b)=>P.err[b].w-P.err[a].w);
const dueList=()=>Object.keys(P.srs).filter(id=>ITEMS[id]&&P.srs[id].d<=Date.now()).sort((a,b)=>P.srs[a].d-P.srs[b].d);
const chunkLevel=id=>P.chunks[id]||0;
const chunkDone=id=>chunkLevel(id)>=4;
const learnedCountries=()=>COUNTRIES.filter(id=>chunkDone(ITEMS[id].chunk)).length;
const longTerm=()=>COUNTRIES.filter(id=>P.srs[id]&&P.srs[id].b>=4).length;

/* =============================== UNLOCK LOGIC =============================== */
function examPassed(cont){ return !!(P.exams["ex_"+cont]&&P.exams["ex_"+cont].pass); }
function kDone(cont){ return chunksOf(cont,"K").every(c=>chunkDone(c.id)); }
function chunkAvail(id){
  const c=CH[id]; if(id==="s0") return true;
  if(!chunkDone("s0")) return false;
  if(c.tier==="B") return id==="seaB"?true:chunkDone("eu1");
  const list=chunksOf(c.cont,c.tier); const i=list.indexOf(c);
  if(c.tier==="H"){ if(!kDone(c.cont)) return false; if(hasExam(c.cont)&&!examPassed(c.cont)) return false; }
  return i===0 || chunkDone(list[i-1].id);
}
function lockReason(id){
  const c=CH[id]; if(!chunkDone("s0")) return "קודם מסיימים את שלב 1 – יבשות ואוקיינוסים.";
  if(id==="seaB") return "קודם מסיימים את שלב 1.";
  if(c.tier==="B") return "הבונוס נפתח אחרי שמסיימים את החבילה \"מערב אירופה\" – שם לומדים את בריטניה עצמה.";
  const list=chunksOf(c.cont,c.tier); const i=list.indexOf(c);
  if(c.tier==="H"){
    if(!kDone(c.cont)) return "המדינות הקשות של "+CONT[c.cont]+" נפתחות אחרי שמסיימים את כל המדינות המוכרות שלה.";
    if(hasExam(c.cont)&&!examPassed(c.cont)) return "נפתח אחרי שעוברים את מבחן היבשת של "+CONT[c.cont]+".";
  }
  return "נפתח אחרי שמסיימים את החבילה \""+list[i-1].title+"\".";
}
const examAvail=cont=>chunkDone("s0")&&kDone(cont);
const allDone=()=>CHUNKS.every(c=>c.tier==="B"||chunkDone(c.id));
const quickAvail=()=>CHUNKS.some(c=>c.id!=="s0"&&chunkDone(c.id));

const MODES=[null,
  {n:"חקירה",d:"מסתכלים ולומדים, בלי ציון"},
  {n:"זיהוי",d:"מדינה מסומנת – בוחרים שם מתוך 4"},
  {n:"איתור",d:"מקבלים שם – מוצאים במפה"},
  {n:"שליפה",d:"מדינה מסומנת – מקלידים את השם"}];
const MODES0=[null,"מסתכלים ולומדים, בלי ציון","יבשת או אוקיינוס מסומנים – בוחרים שם מתוך 4","מקבלים שם של יבשת או אוקיינוס – מוצאים במפה","יבשת או אוקיינוס מסומנים – מקלידים את השם"];
const mdesc=(m,id)=>id==="s0"?MODES0[m]:MODES[m].d;

function nextStep(){
  const due=dueList().length;
  if(chunkDone("s0") && due>=8) return {kind:"review",title:"חזרה יומית",why:due+" פריטים שכבר למדתם מחכים לחזרה. עושים אותה קודם – כך הם נשארים בזיכרון לטווח ארוך, ולא נשכחים בזמן שלומדים חדשים."};
  if(!chunkDone("s0")) return {kind:"chunk",id:"s0",mode:chunkLevel("s0")+1,title:"שלב 1: יבשות ואוקיינוסים",why:"מתחילים בעוגן: 7 יבשות ו-5 אוקיינוסים. כל השאר נתלה על זה. עכשיו: "+MODES[chunkLevel("s0")+1].n+" – "+mdesc(chunkLevel("s0")+1,"s0")+"."};
  const inprog=CHUNKS.find(c=>c.id!=="s0"&&c.tier!=="B"&&chunkLevel(c.id)>0&&!chunkDone(c.id)&&chunkAvail(c.id));
  if(inprog) return chunkStep(inprog);
  for(const cont of CONT_ORDER){
    const c=chunksOf(cont,"K").find(x=>!chunkDone(x.id));
    if(c) return chunkStep(c);
    if(hasExam(cont)&&!examPassed(cont)) return {kind:"exam",cont,title:"מבחן "+CONT[cont],why:"סיימתם את כל המדינות המוכרות של "+CONT[cont]+". עכשיו מבחן מסכם בלי רמזים – 90% כדי לעבור. אם יש טעויות, זה בדיוק המקום לגלות אותן."};
  }
  for(const cont of CONT_ORDER){
    const c=chunksOf(cont,"H").find(x=>!chunkDone(x.id));
    if(c) return chunkStep(c,true);
  }
  if(!(P.exams.world&&P.exams.world.pass)) return {kind:"world",title:"המפה העיוורת",why:"למדתם את כל 197 המדינות. המבחן הסופי: מפת עולם מלאה, בלי מסגור ובלי רמזים."};
  if(due>0) return {kind:"review",title:"חזרה יומית",why:due+" פריטים מחכים לחזרה."};
  return {kind:"quick",title:"מבחן עולמי מהיר",why:"הכול הושלם ואין חזרות פתוחות. 30 מדינות אקראיות כדי לשמור על הכושר."};
}
function chunkStep(c,hard){
  const m=chunkLevel(c.id)+1;
  const ph=hard?"שלב 3 · המדינות הקטנות והנידחות":"שלב 2 · המדינות המוכרות";
  return {kind:"chunk",id:c.id,mode:m,title:c.title,why:ph+" ("+CONT[c.cont]+", "+c.items.length+" מדינות). עכשיו שלב "+m+" מתוך 4: "+MODES[m].n+" – "+MODES[m].d+"."};
}

/* =============================== MAP =============================== */
const svg=d3.select("#map");
let W=0,H=0,proj,path,zoom,K=1,curT=d3.zoomIdentity;
const FEAT={};       // key -> {key,type,cont,feature,el,mk,frame:[[x0,y0],[x1,y1]],c:[x,y],size}
const marks={};      // key -> class
let G,gLand,gMk,gFx,gLbl,gOL,gOH,gSub,gStudy;
function showSubs(on){ if(!gSub) return; gSub.style("display",on?"":"none"); const u=FEAT["United Kingdom"]; if(u&&u.el) u.el.style.visibility=on?"hidden":""; }
function oceanMark(o,c){ const e=OCEANS[o]&&OCEANS[o].el; if(e) e.setAttribute("class","ohl"+(c?" "+c:"")); }
function clearOceans(){ for(const o in OCEANS) oceanMark(o,null); }
function showOceanLines(on){ if(gOL) gOL.style("display",on?"":"none"); }
const features=topojson.feature(D.topo,D.topo.objects.w).features;
features.forEach(f=>{
  const k=f.properties.k, isC=f.properties.t==="c";
  FEAT[k]={key:k,type:isC?"country":(k==="Antarctica"?"anta":"terr"),cont:isC?ITEMS[k].cont:D.terr[k][2],feature:f};
});
/* for the daily challenge's mistake cards: who it borders, or the closest country for islands */
function nearest(id){ const F=FEAT[id]; if(!F) return null; const c=d3.geoCentroid(F.feature); let best=null,bd=9;
  for(const k in FEAT){ if(k===id||!ITEMS[k]||ITEMS[k].kind!=="country") continue; const d=d3.geoDistance(c,d3.geoCentroid(FEAT[k].feature)); if(d<bd){ bd=d; best=k; } } return best; }
function nbText(id){ const n=[...(neighbours()[id]||[])].filter(k=>k!==id&&ITEMS[k]&&ITEMS[k].kind==="country").map(k=>ITEMS[k].he).sort((a,b)=>a.localeCompare(b,"he"));
  if(n.length) return "שכנות: "+(n.length>1?n.slice(0,-1).join(", ")+" ו"+n[n.length-1]:n[0]);
  const c=nearest(id); return "אין לה גבול יבשתי"+(c?" · הכי קרובה: "+ITEMS[c].he:""); }
const SEAF={}; topojson.feature(D.seas,D.seas.objects.s).features.forEach(f=>{ SEAF[f.properties.k]={f}; });
function seaAt(lon,lat){ for(const k in SEAF) if(d3.geoContains(SEAF[k].f,[lon,lat])) return k; return null; }
let gSeaShow=false;
function seaMark(k,c){ const e=SEAF[k]&&SEAF[k].el; if(e) e.setAttribute("class","sea"+(gSeaShow?" show":"")+(c?" "+c:"")); }
function showSeas(on){ gSeaShow=on; for(const k in SEAF){ const e=SEAF[k].el; if(e){ const m=(e.getAttribute("class").match(/\b(hl|ok|bad)\b/)||[])[1]; e.setAttribute("class","sea"+(on?" show":"")+(m?" "+m:"")); } } }
function clearSeas(){ for(const k in SEAF) seaMark(k,null); }
topojson.feature(D.uk,D.uk.objects.u).features.forEach(f=>{ const k=f.properties.k; FEAT[k]={key:k,type:"sub",cont:"eu",feature:f}; });

// Ocean rules. Every rule here matches a dashed line drawn by oceanLines().
function oceanAt(lon,lat){
  lon=((lon+540)%360)-180;
  if(lat>66) return "arc";
  if(lat<-60) return "sou";
  if(lon>=46&&lon<=55.5&&lat>=36&&lat<=47.5) return null; // Caspian – a closed sea
  if(lon>=20&&lon<=147&&lat<=30.6){
    if(lat>6&&lon>99) return "pac";
    if(lat>0&&lat<=6&&lon>103.5) return "pac";
    if(lat<=0&&lat>-9&&lon>105) return "pac";
    if(lon>142&&lat>-39) return "pac";
    return "ind";
  }
  if(lon>=100) return "pac";
  if(lon>20) return "atl";
  if(lat>=48) return lon>-110?"atl":"pac";
  if(lat>=31) return lon>-82?"atl":"pac";
  if(lat>=18) return lon>-98?"atl":"pac";
  if(lat>=14) return lon>-89?"atl":"pac";
  if(lat>=9.2) return lon>-84?"atl":"pac";
  if(lat>=7) return lon>-77?"atl":"pac";
  if(lat<-55.9) return lon>-67.3?"atl":"pac";
  return lon>-69?"atl":"pac";
}
function oceanPolys(){
  const dens=pts=>{const out=[];for(let i=0;i<pts.length-1;i++){const [a,b]=pts[i],[c,d]=pts[i+1];out.push([a,b]);
      if(b===d&&a!==c&&Math.abs(c-a)<=180){let span=c-a; const n=Math.ceil(Math.abs(span));for(let j=1;j<n;j++)out.push([a+span*j/n,b]);}}
    out.push(pts[pts.length-1]);return out;};
  const ring=pts=>{let r=dens(pts); if(r[0][0]!==r[r.length-1][0]||r[0][1]!==r[r.length-1][1]) r.push(r[0]);
    let g={type:"Polygon",coordinates:[r]}; if(d3.geoArea(g)>2*Math.PI) g={type:"Polygon",coordinates:[r.slice().reverse()]}; return g;};
  const amer=[[-67.3,-60],[-67.3,-55.9],[-69,-55.9],[-69,7],[-77,7],[-77,9.2],[-84,9.2],[-84,14],[-89,14],[-89,18],[-98,18],[-98,31],[-82,31],[-82,48],[-110,48],[-110,66]];
  const asia=[[100,30.6],[99,30.6],[99,6],[103.5,6],[103.5,0],[105,0],[105,-9],[142,-9],[142,-39],[147,-39],[147,-60]];
  return {
    arc: ring([[-180,66],[-90,66],[0,66],[90,66],[179.99,66],[179.99,89.9],[90,89.9],[0,89.9],[-90,89.9],[-180,89.9]]),
    sou: ring([[-180,-60],[-180,-89.9],[-90,-89.9],[0,-89.9],[90,-89.9],[179.99,-89.9],[179.99,-60],[90,-60],[0,-60],[-90,-60]]),
    ind: ring([[20,-60],[20,30.6],[99,30.6],...asia.slice(2),[20,-60]]),
    atl: (()=>{ const g=ring([[20,-60],[20,30.6],[100,30.6],[100,66],[0,66],[-110,66],...amer.slice().reverse(),[20,-60]]);
      const A=d3.geoArea(g); let h=dens([[46,36],[46,47.5],[55.5,47.5],[55.5,36],[46,36]]); // Caspian hole
      let g2={type:"Polygon",coordinates:[g.coordinates[0],h]}; if(d3.geoArea(g2)>A) g2={type:"Polygon",coordinates:[g.coordinates[0],h.slice().reverse()]}; return g2; })(),
    pac: ring([...amer,[-180,66],[179.99,66],[100,66],...asia,[179.99,-60],[-179.99,-60],[-67.3,-60]])
  };
}
function oceanLines(){
  const par=(lat,a,b)=>{const p=[];for(let x=a;x<=b+1e-9;x+=1)p.push([x,lat]);return p;};
  const mer=(lon,a,b)=>{const p=[];const st=a<b?1:-1;for(let y=a;st>0?y<=b:y>=b;y+=st)p.push([lon,y]);p.push([lon,b]);return p;};
  const ip=[...mer(147,-60,-39),...par(-39,142,147).reverse(),...mer(142,-39,-9),...par(-9,105,142).reverse(),...mer(105,-9,0),[103.5,0],...mer(103.5,0,6),...par(6,99,103.5).reverse(),[99,9]];
  return {type:"MultiLineString",coordinates:[
    par(66,-180,180), par(-60,-180,180),
    mer(20,-35,-60),
    ip,
    mer(-67.3,-55.9,-60)
  ]};
}
function polyMain(geom){
  if(!geom) return null;
  if(geom.type==="Polygon") return geom;
  let best=null,ba=-1;
  for(const c of geom.coordinates){ const g={type:"Polygon",coordinates:c}; const a=path.area(g); if(a>ba){ba=a;best=g;} }
  return best;
}
function lonlatBox(corners){
  const [[a,b],[c,d]]=corners; const pts=[];
  const n=8;
  for(let i=0;i<=n;i++){ const t=i/n;
    let lo=a+(c-a+(c<a?360:0))*t; if(lo>180) lo-=360;
    pts.push([lo,b],[lo,d]);
    pts.push([a,b+(d-b)*t],[c,b+(d-b)*t]);
  }
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(const p of pts){ const q=proj(p); if(!q) continue; x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1]); }
  return [[x0,y0],[x1,y1]];
}

function render(){
  const box=$("mapbox").getBoundingClientRect();
  W=Math.max(200,box.width); H=Math.max(120,box.height);
  svg.selectAll("*").remove();
  proj=d3.geoNaturalEarth1().rotate([-11,0]);
  proj.fitWidth(W,{type:"Sphere"});
  path=d3.geoPath(proj);
  const sb=path.bounds({type:"Sphere"});
  const t=proj.translate(); proj.translate([t[0],t[1]+(H-(sb[1][1]+sb[0][1]))/2]);
  path=d3.geoPath(proj);
  const S=path.bounds({type:"Sphere"});
  G=svg.append("g");
  G.append("path").attr("class","sphere").attr("d",path({type:"Sphere"})).on("click",onWater);
  gOH=G.append("g"); const OP=oceanPolys(); for(const o in OP){ OCEANS[o].el=gOH.append("path").attr("class","ohl").attr("d",path(OP[o])).node(); }
  const gSea=G.append("g"); for(const k in SEAF){ SEAF[k].el=gSea.append("path").attr("class","sea"+(gSeaShow?" show":"")).attr("d",path(SEAF[k].f)).node(); SEAF[k].c=path.centroid(SEAF[k].f); }
  const SEAC={med:[18,35.5],carib:[-75,15],scs:[114,13],baltic:[19.5,57.5],arab:[64,15],japan:[135,40],north:[3,56],gom:[-90,25],bengal:[88,15],red:[38,20.5],pers:[51.5,27],black:[34,43.3],casp:[51,42]};
  for(const k in SEAC) if(SEAF[k]) SEAF[k].c=proj(SEAC[k]);
  gOL=G.append("path").attr("class","oline").attr("d",path(oceanLines())).style("display","none");
  gLand=G.append("g"); gLbl=G.append("g"); gMk=G.append("g"); gFx=G.append("g");
  gSub=G.append("g").style("display","none");
  for(const k in FEAT){
    const F=FEAT[k];
    if(F.feature){
      F.el=(F.type==="sub"?gSub:gLand).append("path").attr("class","land"+((F.type==="terr"||F.type==="anta")?" terr":"")).attr("d",path(F.feature)).on("click",ev=>onFeat(k,ev)).node();
      F.full=path.bounds(F.feature);
      const mp=polyMain(F.feature.geometry);
      const b=path.bounds(mp); F.frame=b; F.c=path.centroid(mp);
      F.size=Math.max(b[1][0]-b[0][0],b[1][1]-b[0][1]);
    } else { F.size=0; }
    if(POINT_OVR[k]){ F.c=proj(POINT_OVR[k]); }
    if(FOVR[k]) F.frame=lonlatBox(FOVR[k]);
    if(!F.frame){ F.frame=[[F.c[0]-2,F.c[1]-2],[F.c[0]+2,F.c[1]+2]]; }
    if(F.size<20 && F.type!=="anta" && F.type!=="sub"){
      const g=gMk.append("g").attr("class","mk"+(F.type!=="country"?" t":"")).attr("transform","translate("+F.c[0]+","+F.c[1]+")").on("click",ev=>{ev.stopPropagation();onFeat(k,ev);});
      g.append("circle").attr("class","h");
      g.append("circle").attr("class","v");
      F.mk=g.node();
    }
  }
  for(const o in OCEANS){ const p=proj(OCEANS[o].c); OCEANS[o].p=p; }
  gStudy=G.append("g"); // study names & numbers: always on top of every map layer
  zoom=d3.zoom().scaleExtent([1,40000]).translateExtent([[S[0][0]-W*.3,S[0][1]-H*.5],[S[1][0]+W*.3,S[1][1]+H*.5]])
    .clickDistance(10).tapDistance(12).on("zoom",ev=>{curT=ev.transform;K=curT.k;G.attr("transform",curT);onZoom();});
  svg.call(zoom).on("dblclick.zoom",null);
  svg.call(zoom.transform,curT);
  for(const k in marks) applyMark(k);
  drawFx();
}
function onZoom(){
  for(const k in FEAT){ const F=FEAT[k]; if(!F.mk) continue;
    const m=marks[k]; const tgt=m==="hl"||m==="ok"||m==="bad"||m==="done"||m==="miss";
    const show = !(S&&S.chunk==="s0") && !(S&&S.labels&&S.items.includes(k)) && m!=="dim" && F.size*K<8 && (K>=2.5 || tgt);
    F.mk.style.display=show?"":"none";
    const v=F.mk.childNodes[1], h=F.mk.childNodes[0];
    v.setAttribute("r",(marks[k]==="hl"?6:4.5)/K); h.setAttribute("r",13/K);
  }
  gFx.selectAll("circle").attr("r",function(){return (+this.dataset.r)/K;});
  gLbl.selectAll("text").attr("font-size",12/K);
  if(gStudy){ gStudy.selectAll(".slb.stext").attr("font-size",12.5/K); gStudy.selectAll(".slb.sbadge,.slb.scall").attr("transform",function(){ const m=/translate\(([^)]+)\)/.exec(this.getAttribute("transform")); return m?`translate(${m[1]}) scale(${1/K})`:null; }); }
  if(S&&S.labels){ clearTimeout(window.__dcT); window.__dcT=setTimeout(()=>{ declutter(); layoutStudy(); },90); }
}
function applyMark(k){
  const F=FEAT[k]; if(!F) return; const c=marks[k]||"";
  if(F.el) F.el.setAttribute("class","land"+((F.type==="terr"||F.type==="anta")?" terr":"")+(c?" "+c:""));
  if(F.mk) F.mk.setAttribute("class","mk"+(F.type!=="country"?" t":"")+(c?" "+c:""));
}
function setMark(k,c){ const was=marks[k]; if(c) marks[k]=c; else delete marks[k]; applyMark(k);
  if(c==="ok"&&was!=="ok"){ const F=FEAT[k]; for(const el of [F&&F.el,F&&F.mk]){ if(!el) continue; if(el===F.el&&el.parentNode) el.parentNode.appendChild(el); el.classList.add("pop"); setTimeout(()=>el.classList.remove("pop"),600); } } }
function clearMarks(){ for(const k in marks){ delete marks[k]; applyMark(k);} for(const k in FEAT) if(FEAT[k].el) FEAT[k].el.style.fill=""; rings=[]; drawFx(); oceanLabels(false); if(gStudy) gStudy.selectAll("*").remove(); clearOceans(); clearSeas(); hideMag(); onZoom(); }
let rings=[];
function drawFx(){
  if(!gFx) return; gFx.selectAll("*").remove();
  for(const r of rings){ gFx.append("circle").attr("class","ring").attr("cx",r[0]).attr("cy",r[1]).attr("data-r",r[2]||16).attr("r",(r[2]||16)/K); }
}
function ringAt(p,r){ rings=[[p[0],p[1],r]]; drawFx(); }
function oceanLabels(on){
  if(!gLbl) return; gLbl.selectAll("*").remove();
  if(!on) return;
  for(const o in OCEANS){ const p=OCEANS[o].p; gLbl.append("text").attr("class","olabel").attr("x",p[0]).attr("y",p[1]).attr("font-size",12/K).text(OCEANS[o].short); }
}
function contColors(on){
  for(const k in FEAT){ const F=FEAT[k]; if(F.el) F.el.style.fill=on?CONT_COLOR[F.cont]||"":""; }
}
function unionBox(boxes){
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(const b of boxes){x0=Math.min(x0,b[0][0]);y0=Math.min(y0,b[0][1]);x1=Math.max(x1,b[1][0]);y1=Math.max(y1,b[1][1]);}
  return [[x0,y0],[x1,y1]];
}
function frameT(b,maxK){
  let [[x0,y0],[x1,y1]]=b; const minS=6; if(x1-x0<minS){const m=(x0+x1)/2;x0=m-minS/2;x1=m+minS/2;} if(y1-y0<minS){const m=(y0+y1)/2;y0=m-minS/2;y1=m+minS/2;}
  const k=Math.max(1,Math.min(maxK||40,0.86/Math.max((x1-x0)/W,(y1-y0)/H)));
  return d3.zoomIdentity.translate(W/2-k*(x0+x1)/2,H/2-k*(y0+y1)/2).scale(k);
}
let curFrame=null;
function frameTo(b,instant){ curFrame=b; const t=b?frameT(b):d3.zoomIdentity; if(instant) svg.call(zoom.transform,t); else svg.transition().duration(650).call(zoom.transform,t); }
function worldBox(){ return path.bounds({type:"Sphere"}); }
function boxForItems(ids){
  if(ids.some(id=>!isGeo(ITEMS[id]))) return worldBox();
  return unionBox(ids.map(id=>FEAT[id].frame));
}
function contBox(cont){ return cont&&CFRAME[cont]?lonlatBox(CFRAME[cont]):worldBox(); }
function inView(p,m){ const x=curT.applyX(p[0]), y=curT.applyY(p[1]); const mx=m?W*m:20, my=m?H*m:20; return x>mx&&x<W-mx&&y>my&&y<H-my; }
// Bring a feature into view by PANNING only – the zoom level the person chose is never changed.
function ensureVisible(key,instant,margin){
  const F=FEAT[key]; if(!F||!F.c||inView(F.c,margin)) return;
  const t=d3.zoomIdentity.translate(W/2-curT.k*F.c[0],H/2-curT.k*F.c[1]).scale(curT.k);
  if(instant) svg.call(zoom.transform,t); else svg.transition().duration(450).call(zoom.transform,t);
}
$("zin").onclick=()=>svg.transition().duration(250).call(zoom.scaleBy,1.8);
$("zout").onclick=()=>svg.transition().duration(250).call(zoom.scaleBy,1/1.8);
$("zfit").onclick=()=>frameTo(curFrame);

let tipTimer=null;
function tip(html,ms){ const t=$("tip"); t.innerHTML=html; t.style.opacity=1; clearTimeout(tipTimer); if(ms!==0) tipTimer=setTimeout(()=>t.style.opacity=0,ms||1800); }
function hideTip(){ $("tip").style.opacity=0; }
function featName(k){
  const F=FEAT[k];
  if(F.type==="country"||F.type==="sub") return ITEMS[k].he;
  const t=D.terr[k]; return t[0]+" <small>("+t[1]+")</small>";
}

/* =============================== SESSIONS =============================== */
let S=null;
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;};

/* ---------- phone "back" button & ✕: always ask, always save ----------
   Entering a round adds a #play history entry, so the phone's back button lands here
   instead of closing the app. */
let hashSkip=false;
function openPlay(){
  leavePaneForPlay();
  try{ if(location.hash!=="#play") location.hash="play"; }catch(e){}
  $("home").classList.add("hidden"); $("play").classList.remove("hidden");
  requestAnimationFrame(()=>{ const box=$("mapbox").getBoundingClientRect(); if(Math.abs(box.width-W)>2||Math.abs(box.height-H)>2||!G) render(); });
}
function closePlay(){
  try{ if(location.hash==="#play"){ hashSkip=true; history.back(); } }catch(e){}
  S=null; showOceanLines(false); showSubs(false); showSeas(false); clearMarks(); contColors(false); hideTip();
  for(const k in SEAF){ const e=SEAF[k].el; if(e){ e.style.fill=""; e.style.fillOpacity=""; } }
  $("play").classList.add("hidden"); $("home").classList.remove("hidden"); renderHome();
}
function askExit(){
  if(!S||S.finished||S.study){ closePlay(); return; }
  snap();
  if(!S.answered||S.type==="miss"){
    sheet(`<h2>לצאת מהתרגול?</h2><p>${S.type==="miss"?"תרגול הטעויות לא נשמר – אפשר תמיד לתרגל שוב מסוף הסבב או מ'המדינות הבעייתיות'.":"עוד לא עניתם על שאלות בסבב הזה, אז אין מה לשמור."}</p>
      <button class="btn" id="ex1">להמשיך לתרגל</button><div class="gap"></div><button class="btn sec" id="ex2">לצאת</button>`);
  } else if(curDoneBefore()){
    // a topic you already finished: you may keep it for later, or just drop it
    sheet(`<h2>לצאת מהתרגול?</h2><p><small class="tagdone">כבר עברת נושא זה</small><br>אפשר לשמור ולהמשיך אחר כך מ"חזרה ותרגול", או לסגור את הסבב בלי לשמור.</p>
      <button class="btn" id="ex1">להמשיך לתרגל</button><div class="gap"></div><button class="btn sec" id="ex2">לצאת ולשמור</button><div class="gap"></div><button class="btn sec" id="ex3">לצאת בלי לשמור</button>`);
  } else {
    sheet(`<h2>לצאת מהתרגול?</h2><p><small class="tagnew">טרם השלמת נושא זה</small><br>ההתקדמות נשמרת. בפעם הבאה ממשיכים מאיפה שעצרת או מתחילים מחדש – מהמסך הראשי או מ"חזרה ותרגול".</p>
      <button class="btn" id="ex1">להמשיך לתרגל</button><div class="gap"></div><button class="btn sec" id="ex2">לצאת (נשמר)</button>`);
  }
  $("ex1").onclick=closeSheet; $("ex2").onclick=()=>{ closeSheet(); snap(); closePlay(); };
  const x3=$("ex3"); if(x3) x3.onclick=()=>{ closeSheet(); delete P.sessions[sessKey(S)]; save(); S.finished=true; closePlay(); };
}
$("quit").onclick=askExit;
window.addEventListener("hashchange",()=>{
  if(hashSkip){ hashSkip=false; return; }
  if($("play").classList.contains("hidden")||location.hash==="#play") return;
  // back button pressed during a round: stay, and ask
  try{ location.hash="play"; }catch(e){}
  if(!$("modal").classList.contains("hidden")&&!$("modal").dataset.sticky){ const ex=$("ex1"); closeSheet(); if(ex) return; if(S&&S.finished){ closePlay(); return; } return; }
  askExit();
});
// app sent to background / closed: make sure the round is saved
document.addEventListener("visibilitychange",()=>{ if(document.visibilityState==="hidden"){ snap(); pairPush(); } else pairSync(); });
/* a new day (midnight) brings a new daily challenge: redraw the home screen when the date changes */
let lastDay=dayKey();
function dayWatch(){ const d=dayKey(); if(d!==lastDay){ lastDay=d; if(!$("home").classList.contains("hidden")&&$("modal").classList.contains("hidden")) renderHome(); else if(!$("pane").classList.contains("hidden")) renderPane(); } }
setInterval(dayWatch,30000); document.addEventListener("visibilitychange",()=>{ if(document.visibilityState==="visible") dayWatch(); });
window.addEventListener("pagehide",()=>snap());
$("phelp").onclick=()=>{ if(S&&S.introKey) showIntro(S.introKey,true); };

const INTRO={
  m1:["שלב 1 מתוך 4 · חקירה","אין כאן ציון. געו במדינות על המפה או בשמות שברשימה למטה, ותסתכלו: <b>איפה כל אחת, מה הצורה שלה, ומי השכנות שלה</b>. כשראיתם את כולן – ממשיכים לתרגול.<br><br>טיפ: שתי אצבעות להגדלה, גרירה להזזה, ⤢ חוזר למסגור."],
  m2:["שלב 2 מתוך 4 · זיהוי","מדינה אחת מסומנת <b style='color:#ff7a2f'>בכתום</b>, ובוחרים את השם שלה מבין 4 אפשרויות.<br><br>זה השלב הקל – הוא בונה היכרות ראשונית.<br><br><b>כללי הסבב:</b> טעות – לא ממשיכים עד שעונים נכון (בטעות השנייה על אותה שאלה התשובה מוצגת), והשאלה חוזרת גם בסוף הסבב. 3 טעויות – הסבב מתחיל מחדש."],
  m3:["שלב 3 מתוך 4 · איתור","מקבלים שם, ומוצאים את המדינה על המפה. כאן כבר אין אפשרויות לבחור מהן – רק אתם והמפה.<br><br>מדינות קטנות מסומנות בעיגול לבן כדי שיהיה אפשר ללחוץ עליהן. נגיעה בים לא נחשבת כטעות.<br><br><b>כללי הסבב:</b> טעות – לא ממשיכים עד שעונים נכון (בטעות השנייה על אותה שאלה התשובה מוצגת), והשאלה חוזרת גם בסוף הסבב. 3 טעויות – הסבב מתחיל מחדש."],
  m4:["שלב 4 מתוך 4 · שליפה","המדינה מסומנת, ואתם <b>מקלידים את שמה מהזיכרון</b>. זה בדיוק מה שמפה עיוורת דורשת.<br><br>שגיאות כתיב קטנות מתקבלות (סודן/סודאן, וגם בלי ה' הידיעה). 'רמז' מגלה את האות הראשונה, אבל אז זה נחשב כטעות.<br><br><b>כללי הסבב:</b> טעות – לא ממשיכים עד שעונים נכון (בטעות השנייה על אותה שאלה התשובה מוצגת), והשאלה חוזרת גם בסוף הסבב. 3 טעויות – הסבב מתחיל מחדש.<br><b>כשתעברו:</b> החבילה הושלמה והמדינות נכנסות לחזרה היומית."],
  s0m1:["שלב 1 מתוך 4 · חקירה","אין כאן ציון. כל יבשת צבועה בצבע משלה. <b>נגיעה ביבשה</b> מראה לאיזו יבשת היא שייכת, ו<b>נגיעה במים</b> מראה באיזה אוקיינוס אתם. אפשר לגעת גם בשמות שברשימה למטה.<br><br><b>הקווים המקווקווים</b> הם גבולות האוקיינוסים. במים פתוחים אין גבול טבעי, ולכן הגבולות מוסכמים, וכאן הם מוצגים בקירוב:<br>• <b>הדרומי</b> – כל מה שמדרום לקו הרוחב 60°.<br>• <b>הקרח הצפוני</b> – מצפון לחוג הקוטב (66°).<br>• <b>האטלנטי/ההודי</b> – קו האורך שיורד מהכף הדרומי של אפריקה.<br>• <b>ההודי/השקט</b> – קו האורך שיורד מטסמניה, ומצפון לאוסטרליה – דרך אינדונזיה.<br>• <b>האטלנטי/השקט</b> – בדרום, הקו שיורד מכף הורן.<br><br>כשראיתם את כולם – ממשיכים לתרגול."],
  s0m2:["שלב 2 מתוך 4 · זיהוי","יבשת או אוקיינוס ייצבעו <b style='color:#ff7a2f'>בכתום</b>. בוחרים את השם מבין 4 אפשרויות.<br><br>הקווים המקווקווים מראים איפה עובר הגבול בין האוקיינוסים.<br><br><b>כללי הסבב:</b> טעות – לא ממשיכים עד שעונים נכון (בטעות השנייה על אותה שאלה התשובה מוצגת), והשאלה חוזרת גם בסוף הסבב. 3 טעויות – הסבב מתחיל מחדש."],
  s0m3:["שלב 3 מתוך 4 · איתור","מקבלים שם, ונוגעים במקום הנכון במפה:<br>• <b>יבשת</b> – נגיעה בכל מקום ביבשה.<br>• <b>אוקיינוס</b> – נגיעה במים, בתוך הקווים המקווקווים של אותו אוקיינוס.<br><br>נגיעה ביבשה כשמחפשים אוקיינוס לא נחשבת כטעות.<br><br><b>כללי הסבב:</b> טעות – לא ממשיכים עד שעונים נכון (בטעות השנייה על אותה שאלה התשובה מוצגת), והשאלה חוזרת גם בסוף הסבב. 3 טעויות – הסבב מתחיל מחדש."],
  s0m4:["שלב 4 מתוך 4 · שליפה","יבשת או אוקיינוס מסומנים, ואתם <b>מקלידים את השם מהזיכרון</b>.<br><br>מספיק לכתוב 'השקט' או 'אטלנטי' – לא צריך את המילה 'אוקיינוס'. גם שגיאות כתיב קטנות מתקבלות. 'רמז' מגלה את האות הראשונה, אבל אז זה נחשב כטעות.<br><br><b>כללי הסבב:</b> טעות – לא ממשיכים עד שעונים נכון (בטעות השנייה על אותה שאלה התשובה מוצגת), והשאלה חוזרת גם בסוף הסבב. 3 טעויות – הסבב מתחיל מחדש.<br><b>כשתעברו:</b> שלב 1 הושלם, ונפתחות המדינות."],
  ukB:["בונוס · ארבע הארצות של בריטניה","<b>הממלכה המאוחדת</b> היא מדינה ריבונית אחת (מושב אחד באו\"ם), שמורכבת מארבע 'ארצות': <b>אנגליה, סקוטלנד, ויילס וצפון אירלנד</b>.<br><br><b>למה זה חשוב?</b><br>• <b>כדורגל ורוגבי:</b> לכל אחת נבחרת משלה. ההתאחדויות שלהן קדמו לפיפ\"א, ולכן הן שמרו על מעמד נפרד – ולכן במונדיאל וביורו רואים את אנגליה, סקוטלנד וויילס כנבחרות נפרדות.<br>• <b>פוליטיקה:</b> לסקוטלנד, לוויילס ולצפון אירלנד יש פרלמנט או אספה משלהן. בסקוטלנד נערך משאל עם על עצמאות ב-2014, והגבול בצפון אירלנד היה אחת הסוגיות הקשות בברקזיט.<br>• <b>מלכודת נפוצה:</b> 'בריטניה הגדולה' היא <i>האי</i> – אנגליה, סקוטלנד וויילס. הממלכה המאוחדת כוללת גם את צפון אירלנד.<br><br>הבונוס לא נספר בהתקדמות ולא במבחנים. עובר את אותם 4 שלבים כמו כל חבילה."],
  seaB:["בונוס · ימים מרכזיים","13 הימים והמפרצים שמופיעים כמעט בכל מפה עיוורת: <b>התיכון, האדום, השחור, הכספי, הקריבי, הבלטי, הצפוני, ים סין הדרומי, ים יפן, מפרץ מקסיקו, המפרץ הפרסי, הים הערבי ומפרץ בנגל</b>.<br><br>כל ים מסומן בקו מקווקו דק. כמו האוקיינוסים, גם הגבול של ים במים פתוחים הוא מוסכם – למשל הים הערבי ומפרץ בנגל הם חלקים מהאוקיינוס ההודי. <b>הים הכספי</b> הוא בעצם אגם סגור, אבל נקרא 'ים'.<br><br>בונוס – לא נספר בהתקדמות. אותם 4 שלבים כמו כל חבילה."],
  weak:["המדינות הבעייתיות","כאן נאספות המדינות שטעית בהן <b>לפחות פעמיים</b> – בכל סוגי התרגול והמבחנים. מדינה יוצאת מהרשימה אחרי <b>3 תשובות נכונות ברצף</b>.<br><br>איתור ושליפה בערבוב, עם אותם כללים כמו בתרגול: טעות – לא ממשיכים עד שעונים נכון, והשאלה חוזרת בסוף."],
  daily:["האתגר היומי","כל יום 12 מדינות – <b>אותן מדינות לך ול{PARTNER}</b> (נקבעות לפי התאריך). איתור על המפה, ניסיון אחד לכל מדינה.<br><br>אפשר לשחק פעם ביום. בסוף – תוצאה עם 🟩🟥 לשליחה בוואטסאפ, ותראו מי מנצח."],
  exam:["מבחן יבשת","כל המדינות המוכרות של היבשת, בערבוב: חלק איתור וחלק שליפה. <b>בלי רמזים ובלי הזדמנות שנייה.</b><br><br>90% כדי לעבור. מעבר פותח את המדינות הקטנות והנידחות של היבשת. נכשלתם? אין בעיה – הטעויות יוצגו בסוף ונכנסות לחזרה."],
  review:["חזרה יומית","מה שכבר למדתם חוזר במרווחים הולכים וגדלים: יום → 3 ימים → שבוע → שבועיים → חודש.<br><br>תשובה נכונה דוחה את הפריט לעוד יותר זמן. טעות – והוא חוזר מחר. זו השיטה שמונעת לשכוח את אפריקה בזמן שלומדים את אסיה. כמה דקות ביום מספיקות."],
  world:["המפה העיוורת","כל 197 המדינות על מפת עולם מלאה. <b>בלי מסגור, בלי רמזים.</b> מותר להגדיל ולהזיז.<br><br>כל מדינה שמצאתם נצבעת בירוק, ומה שפספסתם באדום – בסוף תראו את כל המפה. 90% כדי 'לסיים את המשחק'. אפשר לצאת באמצע ולהתחיל מחדש מתי שרוצים."],
  quick:["מבחן עולמי מהיר","30 פריטים אקראיים מכל מה שלמדתם עד עכשיו, על מפת העולם המלאה. איתור ושליפה בערבוב, בלי רמזים. טוב לבדיקה עצמית."]
};
function showIntro(key,force){
  if(!force&&P.intro[key]) return false;
  const [t,b0]=INTRO[key]; const b=b0.replace(/\{PARTNER\}/g,esc(partnerName()));
  sheet(`<h2>${t}</h2><p>${b}</p><button class="btn" id="m1">הבנתי, בואו נתחיל</button>`);
  $("m1").onclick=()=>{ P.intro[key]=1; if(key==="ukB"||key==="seaB") P.intro.m1=1; save(); closeSheet(); };
  return true;
}

/* ---------- stop in the middle, continue later ----------
   The running round is saved after every question (P.sessions, one per round). Starting the same round again
   asks whether to continue where you stopped or start over. */
function sessKey(o){ const k=o.kind||o.type; return k==="chunk"?"chunk:"+o.chunk+":"+o.mode:k==="exam"?"exam:"+o.cont:k; }
function snap(){
  if(!S||!S.started||S.finished||S.mode===1||!S.queue||S.type==="miss") return;
  const key=sessKey(S);
  const q=(S.curDone||!S.cur)?S.queue.slice():[S.cur,...S.queue];
  // nothing answered yet, or nothing left: there is nothing to come back to
  if(!q.length||!S.answered){ if(P.sessions[key]){ delete P.sessions[key]; save(); } return; }
  P.sessions[key]={kind:S.type,chunk:S.chunk||null,mode:S.type==="chunk"?S.mode:null,cont:S.cont||null,items:S.items.slice(),queue:q,
    first:{...S.first},misses:S.misses||0,redo:(S.redo||[]).slice(),phase:S.phase||"main",answered:S.answered||0,t:Date.now()};
  save();
}
function dropSession(ss){ const k=sessKey(ss); if(P.sessions[k]){ delete P.sessions[k]; save(); } }
/* every stopped round, newest first. A stopped daily challenge of another day is gone. */
function sessionList(){
  const dk=dayKey(); let ch=false;
  for(const k in P.sessions){ const ss=P.sessions[k];
    if(!ss||!ss.queue||!ss.queue.length||(ss.kind==="daily"&&ss.items.join()!==dailyItems(dk).join())){ delete P.sessions[k]; ch=true; } }
  if(ch) save();
  return Object.values(P.sessions).sort((a,b)=>(b.t||0)-(a.t||0));
}
/* "already done" = the topic was completed before (this round is a replay), or it is a review-type round */
function sessionDoneBefore(ss){
  if(ss.kind==="chunk") return chunkLevel(ss.chunk)>=ss.mode;
  if(ss.kind==="exam") return examPassed(ss.cont);
  if(ss.kind==="world") return !!(P.exams.world&&P.exams.world.pass);
  return ss.kind==="review"||ss.kind==="weak"||ss.kind==="quick";
}
function curDoneBefore(){ return !!S&&sessionDoneBefore({kind:S.type,chunk:S.chunk,mode:S.mode,cont:S.cont}); }
function sessionLabel(ss){
  if(ss.kind==="chunk"&&CH[ss.chunk]) return CH[ss.chunk].title+" · "+MODES[ss.mode].n;
  if(ss.kind==="exam") return "מבחן "+CONT[ss.cont];
  return {review:"חזרה יומית",world:"המפה העיוורת",quick:"מבחן עולמי מהיר",weak:"המדינות הבעייתיות",daily:"האתגר היומי"}[ss.kind]||"תרגול";
}
function maybeResume(kind,match,fresh,resume){
  const ss=sessionList().find(x=>x.kind===kind&&match(x));
  if(!ss) return false;
  const done=Object.keys(ss.first||{}).length, tot=ss.items.length;
  sheet(`<div class="big">🔖</div><h2 style="text-align:center">להמשיך מאיפה שעצרת?</h2><p style="text-align:center">${esc(sessionLabel(ss))}<br>עברת ${done} מתוך ${tot}${ss.misses?" · "+ss.misses+(ss.misses===1?" טעות":" טעויות"):""}</p>
    <button class="btn" id="rs1">להמשיך מאיפה שעצרתי</button><div class="gap"></div><button class="btn sec" id="rs2">להתחיל מההתחלה</button>`);
  $("rs1").onclick=()=>{ closeSheet(); resume(ss); };
  $("rs2").onclick=()=>{ closeSheet(); dropSession(ss); fresh(); };
  return true;
}
function startStudy(id){
  const c=CH[id];
  S={type:"study",study:true,chunk:id,mode:1,items:c.items.slice(),title:c.title,sub:"מפת לימוד",oneShot:false,introKey:null,frame:id==="s0"?null:id==="seaB"?()=>lonlatBox([[-100,2],[145,62]]):()=>boxForItems(c.items)};
  begin(null);
}
function startWeak(res){
  if(res===undefined&&maybeResume("weak",()=>true,()=>startWeak(null),ss=>startWeak(ss))) return;
  const items=res?res.items.filter(id=>ITEMS[id]):weakList().slice(0,15);
  if(!items.length){ toastHome("אין כרגע מדינות בעייתיות 🎉"); return; }
  S={type:"weak",items,title:"המדינות הבעייתיות",sub:items.length+" פריטים · עם תיקונים",oneShot:false,modes:[3,4],introKey:"weak",frame:null,perItemFrame:true};
  begin(res);
}
/* daily challenge: the same 10 countries for everyone on the same date (seeded, no server) */
/* Daily challenge. A new one every day at midnight (local date). About 12 countries, the country is
   coloured and you choose its name out of 4. Only countries from packs that BOTH of you finished
   (all 4 steps). The day's list of packs is fixed by whoever starts first and travels through the
   pair code, so both phones get the same 12. Days played before 5.12.2026 keep the old list. */
const DAILY_LEGACY=["eu1","eu2","eu3","eu4","as1","as2","as3"], DAILY_NEW_FROM="2026-12-05";
const DAILY_N=12, DAILY_MODE=2, DAILY_MIN=4;
// how the partner is called in the challenge: on the iPhone "שושי בן", elsewhere "שושי בת" (editable in ⚙)
function partnerName(){ if(P.partner) return P.partner; const iOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1); return iOS?"שושי בן":"שושי בת"; }
function dayKey(d){ d=d||new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
function bothDone(id){ if(!chunkDone(id)) return false; const m=pairOn()&&P.mate; return !m||((m.chunks||{})[id]||0)>=4; }
function dailyPoolNow(){ return CHUNKS.filter(c=>(c.tier==="K"||c.tier==="H")&&bothDone(c.id)).map(c=>c.id); }
function legacyDay(dk){
  if(dk>DAILY_NEW_FROM) return false; if(dk<DAILY_NEW_FROM) return true;
  const mine=P.daily&&P.daily[dk], th=P.mate&&P.mate.daily&&P.mate.daily[dk];
  return !!((mine&&!mine.v)||(th&&!th.v));
}
/* which packs today's challenge uses: fixed (mine or my partner's) or what both finished right now */
function dailyChunks(dk){
  dk=dk||dayKey();
  if(legacyDay(dk)) return DAILY_LEGACY;
  if(P.dpool&&P.dpool.day===dk) return P.dpool.chunks.split(",").filter(Boolean);
  const md=P.mate&&P.mate.dpool; if(pairOn()&&md&&md.day===dk) return md.chunks.split(",").filter(Boolean);
  return dailyPoolNow();
}
function fixDailyPool(dk){ if(legacyDay(dk)||(P.dpool&&P.dpool.day===dk)) return; P.dpool={day:dk,chunks:dailyChunks(dk).join(",")}; save(); }
function dailyItems(key,chunks){
  chunks=(chunks||dailyChunks(key)).filter(id=>CH[id]);
  let h=2166136261; for(const ch of "worldmap-eu-as:"+key+(legacyDay(key)?"":":"+chunks.join(","))){ h^=ch.charCodeAt(0); h=Math.imul(h,16777619); }
  let a=h>>>0; const rnd=()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
  const pool=chunks.flatMap(id=>CH[id].items).sort(), n=Math.min(DAILY_N,pool.length);
  if(pool.length<DAILY_MIN) return [];
  const out=[]; while(out.length<n){ const x=pool[Math.floor(rnd()*pool.length)]; if(!out.includes(x)) out.push(x); }
  return out;
}
/* short description of where today's countries come from */
function dailyDesc(chunks){
  const byC={}; for(const id of chunks){ const c=CH[id]; (byC[c.cont]=byC[c.cont]||[]).push(c); }
  return CONT_ORDER.filter(c=>byC[c]).map(c=>{ const all=chunksOf(c,"K").concat(chunksOf(c,"H")); return byC[c].length===all.length?CONT[c]+" כולה":byC[c].map(x=>x.title).join(", "); }).join(" · ");
}
function dailyText(key,r){
  const [y,m,d]=key.split("-"); const link=window.PWA?"\n"+location.origin+location.pathname:"";
  return "🗺️ אתגר המפה היומי · "+(+d)+"."+(+m)+"\n"+r.score+"/"+[...r.grid].filter(c=>c==="🟩"||c==="🟥").length+"\n"+r.grid+link;
}
function shareDaily(key){
  const r=P.daily&&P.daily[key]; if(!r) return; const text=dailyText(key,r);
  sheet(`<h2>שיתוף התוצאה</h2><p style="white-space:pre-line;background:#f4f5f7;border-radius:12px;padding:12px;direction:rtl">${esc(text)}</p>
    <a class="btn" id="wa" style="text-decoration:none;background:#25D366" href="https://wa.me/?text=${encodeURIComponent(text)}" target="_blank" rel="noopener">שליחה בוואטסאפ</a><div class="gap"></div>
    <button class="btn sec" id="cp">העתקה</button><div class="gap"></div><button class="btn sec" id="m0">סגירה</button>`);
  $("cp").onclick=()=>{ const done=()=>$("cp").textContent="✓ הועתק"; try{ navigator.clipboard.writeText(text).then(done,()=>$("cp").textContent="לא הצלחתי להעתיק – סמנו את הטקסט ידנית"); }catch(e){ $("cp").textContent="לא הצלחתי להעתיק – סמנו את הטקסט ידנית"; } };
  $("m0").onclick=closeSheet;
}
/* one-off locks of the daily challenge (by date). On her phone the message is shown with a lock;
   on his phone a button opens it for both (the opening travels through the pair code). */
const DAILY_LOCKS={"2026-12-01-opened":{her:"ייפתח כששושי בן יחזור מסידורים עם אמא",him:"נעול עד שתחזור מהסידורים עם אמא"}};
const isHim=()=>partnerName()==="שושי בת";
function dailyLock(dk){
  const L=DAILY_LOCKS[dk]; if(!L) return null;
  if((P.unlock&&P.unlock[dk])||(P.mate&&P.mate.unlock&&P.mate.unlock[dk])) return null;
  if(P.daily&&P.daily[dk]) return null;
  return L;
}
function openLock(dk){ P.unlock=P.unlock||{}; P.unlock[dk]=1; save(); pairPush(true); renderHome(); }
let dailyPulling=false;
async function startDaily(res){
  const key=dayKey(); P.daily=P.daily||{};
  const L=dailyLock(key); if(L&&!res){ toastHome("🔒 "+esc(isHim()?L.him:L.her)); return; }
  if(P.daily[key]&&!res){ shareDaily(key); return; }
  // before fixing today's list, get the partner's latest (maybe they already started today)
  if(!res&&pairOn()&&!(P.dpool&&P.dpool.day===key)&&!dailyPulling){ dailyPulling=true; await Promise.race([pairPull(),new Promise(r=>setTimeout(r,2500))]); dailyPulling=false; }
  const chunks=res&&res.dchunks?res.dchunks:dailyChunks(key);
  const items=res&&res.items?res.items:dailyItems(key,chunks);
  if(!items.length){ toastHome(`האתגר נפתח כשיש לפחות אזור אחד ש${pairOn()&&P.mate?"שניכם סיימתם":"סיימת"} בו את כל 4 השלבים.`); return; }
  if(res===undefined&&maybeResume("daily",ss=>ss.items.join()===items.join(),()=>startDaily(null),ss=>startDaily(ss))) return;
  fixDailyPool(key); pairPush(true);
  const note=legacyDay(key)?null:`${items.length} מדינות, רק מאזורים ש${pairOn()&&P.mate?"שניכם סיימתם":"סיימת"} בהם את כל 4 השלבים`;
  S={type:"daily",items,dayKey:key,fixedOrder:true,title:"האתגר היומי",sub:items.length+" מדינות · זהות לך ול"+partnerName(),oneShot:true,modes:[DAILY_MODE],introKey:null,note,noteSub:dailyDesc(chunks),
     distractPool:chunks.flatMap(id=>CH[id].items),frame:null,perItemFrame:true,persistMarks:true};
  begin(res);
}
function startChunk(id,mode,res){
  if(res===undefined&&mode>1&&maybeResume("chunk",ss=>ss.chunk===id&&ss.mode===mode,()=>startChunk(id,mode,null),ss=>startChunk(id,mode,ss))) return;
  const c=CH[id];
  S={type:"chunk",chunk:id,mode,items:c.items.slice(),title:c.title,sub:MODES[mode].n+" · שלב "+mode+" מתוך 4",oneShot:false,introKey:(id==="ukB"&&!P.intro.ukB)?"ukB":(id==="seaB"&&!P.intro.seaB)?"seaB":(id==="s0"?"s0m":"m")+mode,
     frame:id==="s0"?null:id==="seaB"?()=>lonlatBox([[-100,2],[145,62]]):()=>boxForItems(c.items)};
  begin(res);
}
function startExam(cont,res){
  if(res===undefined&&maybeResume("exam",ss=>ss.cont===cont,()=>startExam(cont,null),ss=>startExam(cont,ss))) return;
  const items=CHUNKS.filter(c=>c.cont===cont&&c.tier==="K").flatMap(c=>c.items);
  S={type:"exam",cont,items,title:"מבחן "+CONT[cont],sub:items.length+" מדינות · בלי רמזים",oneShot:true,modes:[3,4],introKey:"exam",frame:()=>contBox(cont)};
  begin(res);
}
function startReview(res){
  if(res===undefined&&maybeResume("review",()=>true,()=>startReview(null),ss=>startReview(ss))) return;
  const items=res?res.items.filter(id=>ITEMS[id]):dueList().slice(0,25);
  if(!items.length){ toastHome("אין כרגע פריטים לחזרה 🎉"); return; }
  S={type:"review",items,title:"חזרה יומית",sub:items.length+" פריטים",oneShot:true,modes:[3,4],introKey:"review",frame:null,perItemFrame:true};
  begin(res);
}
function startWorld(res){
  if(res===undefined&&maybeResume("world",()=>true,()=>startWorld(null),ss=>startWorld(ss))) return;
  S={type:"world",items:COUNTRIES.slice(),title:"המפה העיוורת",sub:"197 מדינות",oneShot:true,modes:[3],introKey:"world",frame:()=>lonlatBox([[-25,-36],[65,62]]),persistMarks:true};
  begin(res);
}
function startQuick(res){
  if(res===undefined&&maybeResume("quick",()=>true,()=>startQuick(null),ss=>startQuick(ss))) return;
  const pool=CHUNKS.filter(c=>c.tier!=="B"&&chunkDone(c.id)).flatMap(c=>c.items);
  const items=res?res.items.filter(id=>ITEMS[id]):shuffle(pool).slice(0,30);
  S={type:"quick",items,title:"מבחן עולמי מהיר",sub:items.length+" פריטים",oneShot:true,modes:[3,4],introKey:"quick",frame:()=>lonlatBox([[-25,-36],[65,62]])};
  begin(res);
}
const worldBoxLazy="WORLD";

function begin(res){
  openPlay();
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    clearMarks(); contColors(false);
    if(typeof S.frame==="function") S.frame=S.frame();
    if(S.frame===worldBoxLazy||S.frame===null) S.frame=worldBox();
    S.queue=S.fixedOrder?S.items.slice():shuffle(S.items); S.first={}; S.answered=0; S.misses=0; S.redo=[]; S.phase="main"; S.failNow=false; S.total=S.items.length; S.started=true; S.finished=false;
    if(res){ S.queue=res.queue.filter(id=>ITEMS[id]); S.first={...(res.first||{})}; S.answered=res.answered||Object.keys(S.first).length;
      S.misses=res.misses||0; S.redo=(res.redo||[]).slice(); S.phase=res.phase||"main"; S.resumed=true; }
    $("ptitle").textContent=S.title; $("psub").textContent=S.sub;
    if((S.type==="chunk"||S.type==="study")&&S.chunk!=="seaB"){
      const inF=new Set(S.items);
      if(S.chunk!=="s0") for(const k in FEAT){ if(!inF.has(k)) setMark(k,"dim"); }
    }
    if(res&&S.persistMarks) for(const k in S.first) setMark(k,S.first[k]?"done":"miss");
    frameTo(S.frame,true);
    showOceanLines(S.chunk==="s0"); showSubs(S.chunk==="ukB"); showSeas(S.chunk==="seaB");
    if(S.mode===1) exploreSetup(); else askNext();
    // the panel (keyboard, options) is in place now: frame again for the real map height
    requestAnimationFrame(()=>{ if(syncH()&&!S.perItemFrame){ frameTo(S.frame,true); if(S.cur&&ITEMS[S.cur]&&isGeo(ITEMS[S.cur])&&(S.qmode===2||S.qmode===4)) ensureVisible(S.cur,true); } });
    if(res) tip("ממשיכים מאיפה שעצרת",1800); else if(S.introKey) showIntro(S.introKey);
    else if(S.note){ sheet(`<div class="big">🗓️</div><h2 style="text-align:center">האתגר היומי</h2><p style="text-align:center;font-size:16px;font-weight:600;color:var(--navy);margin-bottom:4px">${esc(S.note)}</p><p style="text-align:center;font-size:13.5px;color:var(--muted)">${esc(S.noteSub||"")}</p><p style="text-align:center;font-size:14px">המדינה צבועה – בוחרים את השם מבין 4. ניסיון אחד לכל מדינה.</p><button class="btn" id="m1" style="background:var(--ok)">בואו נתחיל</button>`); $("m1").onclick=closeSheet; }
  }));
}
function progress(){ $("pbar").style.width=(S.mode===1? (Object.keys(S.seen||{}).length/S.total*100) : (Object.keys(S.first).length/S.total*100))+"%"; }

function resetPanel(keepInput){
  ["chips","opts","links","fb"].forEach(id=>$(id).classList.add("hidden"));
  if(!keepInput) recallUI(false);
  $("act").innerHTML=""; $("qsub").textContent=""; $("opts").innerHTML="";
}

/* ---------- explore ---------- */
const CONT_LBL={eu:[15,51],as:[88,47],af:[19,6],na:[-100,46],sa:[-60,-14],oc:[134,-24],an:[30,-80]};
// Study map: every name of the round written on the map at once
/* ---------- study map ("מפת לימוד") ----------
   Atlas style: each country of the round gets its own soft color (neighbours never share one),
   its name is written INSIDE it at the visual centre (pole of inaccessibility). When a name
   doesn't fit at the current zoom, the country gets a number and the name is in the legend below. */
// seas get shades of blue (they must still read as water); land keeps its normal colour
const SEA_PAL=["#4f8fc6","#7db6e2","#2f6f9f","#5fa3d6","#3c80b9","#94c6ea","#2a5f8c"];
const STUDY_PAL=["#f7c59f","#a8dab5","#b9c9f2","#f1df8e","#dcbdf0","#9fd9df","#f4b3c2"];
let NB=null;
function neighbours(){
  if(NB) return NB; NB={};
  const geoms=D.topo.objects.w.geometries, nb=topojson.neighbors(geoms);
  geoms.forEach((g,i)=>{ NB[g.properties.k]=new Set(nb[i].map(j=>geoms[j].properties.k)); });
  return NB;
}
function segD2(px,py,a,b){ let x=a[0],y=a[1],dx=b[0]-x,dy=b[1]-y; if(dx||dy){ const t=((px-x)*dx+(py-y)*dy)/(dx*dx+dy*dy); if(t>1){x=b[0];y=b[1];} else if(t>0){x+=dx*t;y+=dy*t;} } dx=px-x; dy=py-y; return dx*dx+dy*dy; }
function polyDist(x,y,rings){ let inside=false,m=Infinity;
  for(const r of rings) for(let i=0,n=r.length,j=n-1;i<n;j=i++){ const a=r[i],b=r[j];
    if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]) inside=!inside; m=Math.min(m,segD2(x,y,a,b)); }
  return (inside?1:-1)*Math.sqrt(m); }
function polylabel(rings){
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; for(const p of rings[0]){ if(p[0]<x0)x0=p[0]; if(p[1]<y0)y0=p[1]; if(p[0]>x1)x1=p[0]; if(p[1]>y1)y1=p[1]; }
  const cs=Math.min(x1-x0,y1-y0); if(!(cs>0)) return [x0,y0,0];
  const prec=cs/60, mk=(x,y,h)=>{ const d=polyDist(x,y,rings); return {x,y,h,d,max:d+h*Math.SQRT2}; };
  const cells=[]; for(let x=x0;x<x1;x+=cs) for(let y=y0;y<y1;y+=cs) cells.push(mk(x+cs/2,y+cs/2,cs/2));
  let best=mk((x0+x1)/2,(y0+y1)/2,0), it=0;
  while(cells.length&&it++<4000){ cells.sort((a,b)=>a.max-b.max); const c=cells.pop(); if(c.d>best.d) best=c; if(c.max-best.d<=prec) continue;
    const h=c.h/2; cells.push(mk(c.x-h,c.y-h,h),mk(c.x+h,c.y-h,h),mk(c.x-h,c.y+h,h),mk(c.x+h,c.y+h,h)); }
  return [best.x,best.y,Math.max(0,best.d)];
}
function labelSpot(id){
  const F=FEAT[id]; if(!F) return null;
  if(F.spotW===W&&F.spot) return F.spot;
  let sp;
  if(id==="Russia"){ const p=proj([45,58]); sp=[p[0],p[1],40]; }
  else if(!F.feature){ sp=[F.c[0],F.c[1],0]; }
  else { const mp=polyMain(F.feature.geometry); const rings=mp.coordinates.map(r=>r.map(c=>proj(c)).filter(Boolean)); sp=rings[0]&&rings[0].length>2?polylabel(rings):[F.c[0],F.c[1],0]; }
  F.spot=sp; F.spotW=W; return sp;
}
function studyColors(ids){
  const nb=neighbours(), col={};
  const order=ids.slice().sort((a,b)=>((nb[b]&&nb[b].size)||0)-((nb[a]&&nb[a].size)||0));
  let free=0;
  for(const id of order){ if(!nb[id]){ col[id]=(free++)%STUDY_PAL.length; continue; }
    const used=new Set(); nb[id].forEach(n=>{ if(col[n]!=null) used.add(col[n]); });
    let c=0; while(used.has(c)) c++; col[id]=c%STUDY_PAL.length; }
  return col;
}
function studyLabels(on){
  if(!gLbl) return; gLbl.selectAll(".clabel").remove(); if(gStudy) gStudy.selectAll("*").remove(); S.labels=on;
  if(S.chunk!=="s0") for(const id of S.items){ if(FEAT[id]&&FEAT[id].el) FEAT[id].el.style.fill=""; if(ITEMS[id].kind==="sea"){ const e=SEAF[id.slice(2)].el; if(e){ e.style.fill=""; e.style.fillOpacity=""; } } }
  if(!on){ if(S.chunk==="s0") oceanLabels(true); if(S.study===false) {} renderLegend(); return; }
  if(S.chunk==="s0"){ oceanLabels(true); for(const c in CONT_LBL){ const p=proj(CONT_LBL[c]); gLbl.append("text").attr("class","olabel clabel").attr("x",p[0]).attr("y",p[1]).attr("font-size",12/K).style("fill","#1d2a36").text(CONT[c]); } return; }
  const geo=S.items.filter(id=>isGeo(ITEMS[id])&&FEAT[id]);
  if(geo.length){ const col=studyColors(geo); S.studyCol=col; for(const id of geo) if(FEAT[id].el) FEAT[id].el.style.fill=STUDY_PAL[col[id]]; }
  const seas=S.items.filter(id=>ITEMS[id].kind==="sea");
  if(seas.length){ S.seaCol=S.seaCol||{}; seas.forEach((id,i)=>{ S.seaCol[id]=SEA_PAL[i%SEA_PAL.length]; const e=SEAF[id.slice(2)].el; if(e){ e.style.fill=S.seaCol[id]; e.style.fillOpacity=".55"; } }); }
  for(const id of S.items){ const it=ITEMS[id];
    if(it.kind==="sea"&&SEAF[id.slice(2)]&&false){ const p=SEAF[id.slice(2)].c; gLbl.append("text").attr("class","clabel sealbl").attr("x",p[0]).attr("y",p[1]).attr("font-size",12/K).attr("data-sz",50).text(it.he); } }
  layoutStudy();
}
// place names inside countries; numbered markers where the name doesn't fit (recomputed after zoom)
function layoutStudy(){
  if(!S||!S.labels||S.chunk==="s0"||!gStudy) return;
  gStudy.selectAll("*").remove();
  const geo=S.items.filter(id=>isGeo(ITEMS[id])&&FEAT[id]);
  const fs=12.5, small=[], placed=[];
  // keep names out from under the zoom buttons
  const mb=document.querySelector(".mapbtns"), mr=$("mapbox").getBoundingClientRect();
  if(mb&&getComputedStyle(mb).display!=="none"){ const r=mb.getBoundingClientRect(); placed.push([r.left-mr.left-4,r.top-mr.top-4,r.right-mr.left+4,r.bottom-mr.top+4]); }
  const spots=geo.map(id=>[id,labelSpot(id)]).filter(x=>x[1]);
  for(const id of S.items) if(ITEMS[id].kind==="sea"){ const c=SEAF[id.slice(2)].c; spots.push([id,[c[0],c[1],{med:20,carib:14,scs:12,arab:12,bengal:9,japan:8,gom:9,baltic:6,north:6,black:6,red:3,pers:2.5,casp:4}[id.slice(2)]||5]]); }
  spots.sort((a,b)=>b[1][2]-a[1][2]);
  for(const [id,sp] of spots){
    const name=ITEMS[id].he, w=name.length*fs*0.55+4, r=sp[2]*K;
    const x=curT.applyX(sp[0]), y=curT.applyY(sp[1]), box=[x-w/2,y-fs*0.7,x+w/2,y+fs*0.7];
    const clash=placed.some(q=>!(box[2]<q[0]||box[0]>q[2]||box[3]<q[1]||box[1]>q[3]));
    if(r*3.6>=w&&r*2>=fs*0.8&&!clash){ placed.push(box); gStudy.append("text").attr("class","slb stext").attr("x",sp[0]).attr("y",sp[1]).attr("font-size",fs/K).text(name); }
    else small.push([id,sp]);
  }
  // names that don't fit inside: written next to the country with a thin pointer line.
  // Candidate spots around the country are tried from near to far; the one that overlaps least wins.
  S.studyNum={};
  const fs2=11.5, dots=small.map(([,sp])=>[curT.applyX(sp[0]),curT.applyY(sp[1])]);
  const ANG=[0,180,-90,90,-45,-135,45,135,-22,-158,22,158];
  small.sort((a,b)=>a[1][1]-b[1][1]||a[1][0]-b[1][0]);
  for(const [id,sp] of small){
    const name=ITEMS[id].he, w=name.length*fs2*0.56+6, h=fs2+4;
    const x0=curT.applyX(sp[0]), y0=curT.applyY(sp[1]);
    let best=null;
    for(const d of [16,26,38,52,70]) for(const a of ANG){
      const rad=a*Math.PI/180, ex=x0+Math.cos(rad)*d, ey=y0+Math.sin(rad)*d;
      const side=Math.cos(rad)>.3?1:Math.cos(rad)<-.3?-1:0;   // label grows away from the country
      const cx=ex+side*w/2, box=[cx-w/2,ey-h/2,cx+w/2,ey+h/2];
      let pen=0;
      for(const q of placed) if(!(box[2]<q[0]||box[0]>q[2]||box[3]<q[1]||box[1]>q[3])) pen+=10;
      for(const p of dots) if(p[0]>box[0]-3&&p[0]<box[2]+3&&p[1]>box[1]-3&&p[1]<box[3]+3) pen+=4;
      if(box[0]<4||box[2]>W-4||box[1]<4||box[3]>H-4) pen+=6;
      pen+=d/40;
      if(!best||pen<best.pen) best={pen,ex,ey,cx,box,side};
      if(pen<1) break;
    }
    placed.push(best.box);
    const g=gStudy.append("g").attr("class","slb scall").attr("transform",`translate(${sp[0]},${sp[1]}) scale(${1/K})`);
    const dx=best.ex-x0, dy=best.ey-y0;
    g.append("line").attr("x1",0).attr("y1",0).attr("x2",dx).attr("y2",dy);
    g.append("circle").attr("r",2.6);
    g.append("text").attr("x",best.cx-x0).attr("y",dy).text(name);
  }
  renderLegend();
}
// sea labels: hide ones that would overlap a bigger one; zooming in reveals them
function declutter(){
  if(!gLbl) return; const placed=[];
  const nodes=gLbl.selectAll(".clabel").nodes().sort((a,b)=>(+b.dataset.sz||0)-(+a.dataset.sz||0));
  for(const n of nodes){
    const x=curT.applyX(+n.getAttribute("x")), y=curT.applyY(+n.getAttribute("y"));
    const w=n.textContent.length*6.6+6, h=15, r=[x-w/2,y-h/2,x+w/2,y+h/2];
    const hit=placed.some(q=>!(r[2]<q[0]||r[0]>q[2]||r[3]<q[1]||r[1]>q[3]));
    n.style.display=hit?"none":""; if(!hit) placed.push(r);
  }
}
function renderLegend(){
  const box=$("chips"); if(!S||!(S.study||S.mode===1)) return;
  if(!S.labels||S.chunk==="s0"){ if(S.study) box.classList.add("hidden"); return; }
  box.classList.remove("hidden"); box.classList.add("legend");
  const ord=S.items.slice().sort((a,b)=>ITEMS[a].he.localeCompare(ITEMS[b].he,"he"));
  box.innerHTML=ord.map(id=>{ const n=S.studyNum&&S.studyNum[id], c=S.seaCol&&S.seaCol[id]?S.seaCol[id]:S.studyCol&&S.studyCol[id]!=null?STUDY_PAL[S.studyCol[id]]:"#cfe3f2";
    return `<button data-id="${esc(id)}" class="lg${S.seen&&S.seen[id]?" seen":""}"><i style="background:${c}">${n||""}</i>${esc(ITEMS[id].he)}</button>`; }).join("");
  box.querySelectorAll("button").forEach(b=>b.onclick=()=>{ const id=b.dataset.id; if(S.study) studyFlash(id); else exploreShow(id,true); });
}
function studyFlash(id){
  const it=ITEMS[id];
  if(it.kind==="sea"){ seaMark(id.slice(2),"hl"); setTimeout(()=>seaMark(id.slice(2),null),1400); tip(it.he,1600); return; }
  const F=FEAT[id]; if(!F) return;
  setMark(id,"hl"); tip(it.he,1600); setTimeout(()=>{ if(marks[id]==="hl") setMark(id,null); },1400);
  if(F.size*K<14){ showMag(id); ringAt(F.c,16); setTimeout(()=>{ hideMag(); rings=[]; drawFx(); },2200); }
  ensureVisible(id);
}
function rebuildChips(){
  const ch=$("chips"); ch.classList.remove("hidden","legend"); ch.innerHTML="";
  for(const id of S.items){ const b=document.createElement("button"); b.textContent=ITEMS[id].he; b.dataset.id=id; if(S.seen&&S.seen[id]) b.classList.add("seen"); b.onclick=()=>exploreShow(id,true); ch.appendChild(b); }
}
function exploreSetup(){
  resetPanel(); S.seen={};
  const s0=S.chunk==="s0";
  if(s0){ contColors(true); oceanLabels(true); }
  if(S.study){
    $("q").textContent="מפת לימוד · "+CH[S.chunk].title; $("qsub").textContent="כל השמות על המפה. נגיעה בשם ברשימה (לפי א-ב) מסמנת אותו על המפה.";
    studyLabels(true); $("act").innerHTML=`<button class="btn navy" id="stdone">סגירה</button>`; $("stdone").onclick=()=>closePlay();
    $("pbar").style.width="100%"; return;
  }
  $("q").textContent=s0?"געו ביבשות ובאוקיינוסים":S.chunk==="ukB"?"געו בכל אחת מארבע הארצות":S.chunk==="seaB"?"געו בכל ים ותכירו אותו":"געו בכל מדינה ותכירו אותה";
  $("qsub").textContent=s0?"נגיעה ביבשה – לאיזו יבשת היא שייכת. נגיעה בים – איזה אוקיינוס. הקווים המקווקווים הם גבולות האוקיינוסים.":"אפשר לגעת במפה או בשמות. שימו לב לשכנות ולצורה.";
  rebuildChips();
  $("act").innerHTML=`<div class="links" style="margin:0 0 8px"><button id="lbltog">📖 להציג את כל השמות</button></div><button class="btn" id="exdone" disabled>ראיתי את כולן – לתרגול ←</button>`;
  $("exdone").onclick=()=>finish();
  $("lbltog").onclick=()=>{ studyLabels(!S.labels); if(!S.labels) rebuildChips(); $("lbltog").textContent=S.labels?"📖 להסתיר את השמות":"📖 להציג את כל השמות"; };
  progress();
}
function exploreSeen(id){
  if(!S.seen[id]){ S.seen[id]=1; const b=$("chips").querySelector(`[data-id="${CSS.escape(id)}"]`); if(b) b.classList.add("seen"); progress(); }
  if(Object.keys(S.seen).length>=S.total) $("exdone").disabled=false;
}
let exHL=[];
function exploreShow(id,fromChip){
  const it=ITEMS[id];
  exHL.forEach(k=>setMark(k,S.chunk==="s0"?null:(S.items.includes(k)?(S.labels?null:"seen"):"dim"))); exHL=[]; rings=[]; drawFx();
  if(isGeo(it)){
    setMark(id,"hl"); exHL=[id]; tip(it.he,2200);
    if(FEAT[id].size*K<14){ showMag(id); ringAt(FEAT[id].c,16); } else hideMag();
    if(fromChip) ensureVisible(id);
    setTimeout(()=>{ if(marks[id]==="hl"&&S&&S.mode===1) setMark(id,S.labels?null:"seen"); },1400);
  } else if(it.kind==="cont"){
    for(const k in FEAT) if(FEAT[k].cont===it.cont){ setMark(k,"hl"); exHL.push(k); }
    tip(it.he,2000); setTimeout(()=>{exHL.forEach(k=>setMark(k,null));exHL=[];},1300);
  } else if(it.kind==="sea"){ const k=id.slice(2); clearSeas(); seaMark(k,"hl"); tip(it.he,2000); clearTimeout(S.oT); S.oT=setTimeout(()=>seaMark(k,null),1600);
  } else { const o=id.slice(2); clearOceans(); oceanMark(o,"hl"); tip(it.he,2000); clearTimeout(S.oT); S.oT=setTimeout(()=>oceanMark(o,null),1600); }
  exploreSeen(id);
}

/* ---------- question flow ---------- */
const retryMode=()=>S&&!S.oneShot&&((S.type==="chunk"&&S.mode>1)||S.type==="weak");
function baseMark(k){ return (S&&S.type==="chunk"&&S.chunk!=="s0"&&!S.items.includes(k))?"dim":null; }
// the map area shrinks when the keyboard panel opens – keep H (used for framing) true to the screen
function syncH(){ const b=$("mapbox").getBoundingClientRect(); if(G&&b.height>0&&Math.abs(b.height-H)>4){ const old=H; H=b.height; svg.call(zoom.transform,d3.zoomIdentity.translate(curT.x,curT.y+(H-old)/2).scale(curT.k)); return true; } return false; }
function curMode(){ return S.modes? S.modes[Math.random()*S.modes.length|0] : S.mode; }
function askNext(){
  if(!S.queue.length && (S.type==="chunk"||S.type==="weak") && S.phase==="main" && S.redo.length){
    S.phase="redo"; S.queue=shuffle(S.redo);
    tip("סבב תיקון: עוד פעם על "+(S.redo.length===1?"הטעות":"2 הטעויות"),2600);
  }
  if(!S.queue.length) return finish();
  S.cur=S.queue.shift(); S.qmode=curMode(); S.locked=false; S.hinted=false; S.tries=0; S.curDone=false;
  resetPanel(S.qmode===4); if(S.phase!=="redo") hideTip();
  if(S.phase==="redo") $("qsub").textContent="סבב תיקון – מה שטעיתם בו";
  // clear transient marks
  for(const k in marks){ const c=marks[k]; if(c==="hl"||c==="ok"||c==="bad") setMark(k, S.type==="chunk"&&S.chunk!=="s0"&&!S.items.includes(k)?"dim":null); }
  rings=[]; drawFx(); clearOceans(); clearSeas();
  hideMag();
  const itemFrame=()=>{ const it=ITEMS[S.cur]; return it.kind==="sub"?boxForItems(CH.ukB.items):isGeo(it)?contBox(it.cont):worldBox(); };
  if(S.perItemFrame) frameTo(itemFrame());
  progress();
  const it=ITEMS[S.cur];
  showOceanLines(S.chunk==="s0"||it.kind==="ocean");
  showSubs(S.chunk==="ukB"||it.kind==="sub"); showSeas(S.chunk==="seaB"||it.kind==="sea");
  if(S.qmode===2||S.qmode===4) highlightTarget(S.cur);
  if(S.qmode===2) askIdentify(it);
  else if(S.qmode===3) askLocate(it);
  else askRecall(it);
  requestAnimationFrame(()=>{ if(!S) return; const ch=syncH();
    if(ch&&S.perItemFrame) frameTo(itemFrame());
    if(isGeo(it)&&(S.qmode===2||S.qmode===4)) setTimeout(()=>{ if(S&&S.cur===it.id) ensureVisible(it.id,false,.22); }, S.perItemFrame?700:0); });
  snap();
}
// Magnifier: tiny countries (Vatican, Monaco…) are shown with their real borders in a round
// inset, while the main map keeps its context. Paths are reused from the main map.
function showMag(id){
  const F=FEAT[id], box=$("magbox"), m=d3.select("#mag"); if(!F||!F.c||!F.el){ hideMag(); return; }
  const R=70, km=Math.min(40000,Math.max(K*2,22/Math.max(F.size,1e-6))), half=R/km;
  const cx=F.c[0], cy=F.c[1];
  m.selectAll("*").remove();
  const g=m.append("g").attr("transform",`translate(${R},${R}) scale(${km}) translate(${-cx},${-cy})`);
  for(const k in FEAT){ const E=FEAT[k]; if(!E.el||!E.full||E.type==="sub") continue;
    const b=E.full; if(b[1][0]<cx-half||b[0][0]>cx+half||b[1][1]<cy-half||b[0][1]>cy+half) continue;
    g.append("path").attr("d",E.el.getAttribute("d")).attr("class","land"+(k===id?" hl":"")); }
  box.classList.remove("hidden");
}
function hideMag(){ $("magbox").classList.add("hidden"); }
// Tiny countries (Vatican, Monaco…): zoom in until their real borders are clearly visible.
function focusSmall(id){
  const F=FEAT[id]; if(!F||!F.size||F.size*K>=18) return;
  const k=Math.min(40000,Math.max(K,80/F.size));
  S.zoomedIn=true;
  svg.transition().duration(550).call(zoom.transform,d3.zoomIdentity.translate(W/2-k*F.c[0],H/2-k*F.c[1]).scale(k));
}
function highlightTarget(id){
  const it=ITEMS[id];
  if(isGeo(it)){ setMark(id,"hl"); const F=FEAT[id];
    const kk=S.perItemFrame?frameT(contBox(it.cont)).k:K;
    if(F.size*kk<14){ ringAt(F.c,16); if(it.kind!=="sub") showMag(id); } else { rings=[]; drawFx(); }
    onZoom(); if(S.type!=="chunk"&&!S.perItemFrame) ensureVisible(id); }
  else if(it.kind==="cont"){ for(const k in FEAT) if(FEAT[k].cont===it.cont) setMark(k,"hl"); }
  else if(it.kind==="sea"){ seaMark(id.slice(2),"hl"); }
  else { oceanMark(id.slice(2),"hl"); }
}
const bH=x=>"ב"+(x.startsWith("ה")?x.slice(1):x);
function kindWord(it){ return it.kind==="cont"?"איזו יבשת":it.kind==="ocean"?"איזה אוקיינוס":it.kind==="sea"?"איזה ים":"איזו מדינה"; }
function markedQ(it){ return it.kind==="sub"?"איזה חלק של בריטניה מסומן?":kindWord(it)+((it.kind==="ocean"||it.kind==="sea")?" מסומן?":" מסומנת?"); }
function askIdentify(it){
  $("q").textContent=markedQ(it);
  let pool=S.distractPool?S.distractPool.filter(x=>x!==it.id&&ITEMS[x].cont===it.cont):S.items.filter(x=>x!==it.id&&ITEMS[x].kind===it.kind);
  if(pool.length<3) pool=pool.concat(Object.values(ITEMS).filter(x=>x.kind===it.kind&&x.id!==it.id&&x.cont===it.cont&&!pool.includes(x.id)).map(x=>x.id));
  if(pool.length<3) pool=pool.concat(Object.values(ITEMS).filter(x=>x.kind===it.kind&&x.id!==it.id&&!pool.includes(x.id)).map(x=>x.id));
  const opts=shuffle([it.id,...shuffle(pool).slice(0,3)]);
  const box=$("opts"); box.classList.remove("hidden");
  for(const o of opts){ const b=document.createElement("button"); b.textContent=ITEMS[o].he; b.onclick=()=>{
    if(S.locked||b.disabled) return; S.locked=true;
    const ok=o===it.id; b.classList.add(ok?"ok":"bad");
    const right=[...box.children].find(x=>x.textContent===it.he);
    if(!ok&&!retryMode()) right.classList.add("ok");
    if(!ok) b.disabled=true;
    answer(ok, ok?null:"התשובה: "+it.he+".", {revText:"התשובה מסומנת במסגרת ירוקה.", reveal:()=>right.classList.add("rev")});
  }; box.appendChild(b); }
}
function askLocate(it){
  $("q").textContent=isGeo(it)?"איפה "+it.he+"?":"געו "+bH(it.he);
  $("qsub").textContent=it.kind==="sea"?"נגיעה במים, בתוך הקווים של הים":it.kind==="ocean"?"נגיעה במים, בתוך הקווים של האוקיינוס":it.kind==="cont"?"נגיעה בכל מקום ביבשת":(S.type==="world"||S.type==="quick"?"אפשר להגדיל ולהזיז את המפה":"");
  if(S.type==="world"||S.type==="quick"||S.type==="review"||S.type==="exam"||S.type==="daily") $("act").innerHTML=`<div class="links"><button id="skip">לא יודע/ת – דלג</button></div>`, $("skip").onclick=()=>{ if(S.locked)return; S.locked=true; revealLocate(it,null); };
}
/* ---------- built-in keyboard (recall mode) ----------
   The system keyboard is never used here: it covered half the screen and jumped around.
   This one has a fixed height, sits inside the panel, and stays put between questions. */
const KROWS=[["ק","ר","א","ט","ו","ן","ם","פ"],["ש","ד","ג","כ","ע","י","ח","ל","ך","ף"],["ז","ס","ב","ה","נ","מ","צ","ת","ץ"]];
let typed="", replaceOnType=false;
(function buildKbd(){
  let h=KROWS.map(r=>`<div class="kr">${r.map(c=>`<button data-k="${c}">${c}</button>`).join("")}</div>`).join("");
  h+=`<div class="kr"><button class="mid" id="idk">לא יודע/ת</button><button class="mid" id="hint">רמז</button><button class="wide" data-k=" ">רווח</button><button class="mid" data-k="BS" aria-label="מחיקה">⌫</button></div>`;
  $("kbd").innerHTML=h;
  $("kbd").addEventListener("pointerdown",e=>{ const b=e.target.closest("button[data-k]"); if(!b) return; e.preventDefault(); b.classList.add("down"); setTimeout(()=>b.classList.remove("down"),120); keyIn(b.dataset.k); });
})();
function showTyped(){ const a=$("ans"); a.textContent=typed; a.classList.toggle("sel",replaceOnType&&!!typed); }
function keyIn(k){
  if(!S||S.qmode!==4) return;
  if(S.locked){ if(k==="ENTER"&&$("cont")) advance(); else nudgeCont(); return; }
  if(k==="ENTER") return submitRecall();
  if(k==="BS"){ typed=replaceOnType?"":typed.slice(0,-1); replaceOnType=false; }
  else { if(replaceOnType){ typed=""; replaceOnType=false; } if(typed.length<30&&!(k===" "&&(!typed||typed.endsWith(" ")))) typed+=k; }
  showTyped();
}
function recallUI(on){ $("irow").classList.toggle("hidden",!on); $("kbd").classList.toggle("hidden",!on); $("panel").classList.toggle("rc",on); }
// physical keyboard (computer) works too
document.addEventListener("keydown",e=>{
  if(!S||S.qmode!==4||$("play").classList.contains("hidden")||!$("modal").classList.contains("hidden")) return;
  if(e.key==="Enter"){ e.preventDefault(); keyIn("ENTER"); }
  else if(e.key==="Backspace"){ e.preventDefault(); keyIn("BS"); }
  else if(/^[\u05D0-\u05EA ]$/.test(e.key)){ e.preventDefault(); keyIn(e.key); }
});
function askRecall(it){
  $("q").textContent=markedQ(it);
  typed=""; replaceOnType=false; showTyped(); recallUI(true); $("check").textContent="בדיקה";
  $("hint").classList.toggle("hidden",!!S.oneShot);
}
// a tap while the round waits for "המשך" points at the button instead of silently doing nothing
function nudgeCont(){ const c=$("cont"); if(!c) return false; try{ c.scrollIntoView({block:"nearest",behavior:"smooth"}); }catch(e){} tip("לוחצים \"המשך\" כדי לעבור לשאלה הבאה",1600); c.animate&&c.animate([{transform:"scale(1)"},{transform:"scale(1.04)"},{transform:"scale(1)"}],{duration:350}); return true; }
function submitRecall(){
  if(S&&S.locked&&$("cont")){ advance(); return; }
  if(!S||S.locked||S.qmode!==4) return;
  const v=typed; if(!nrm(v)) return;
  const r=matchName(v,S.cur);
  S.locked=true;
  const it=ITEMS[S.cur];
  if(r.ok){ if(S.cur&&isGeo(ITEMS[S.cur])) setMark(S.cur,"ok"); answer(true, r.exact?null:"✓ "+it.he); }
  else answer(false,"התשובה: "+it.he+(r.other?" (כתבתם "+ITEMS[r.other].he+")":""),
    {what:r.other?"כתבתם "+ITEMS[r.other].he+".":"", revText:"התשובה: <b>"+it.he+"</b> – הקלידו אותה.", after:()=>{ replaceOnType=true; showTyped(); }});
}
$("check").onclick=submitRecall;
$("hint").onclick=()=>{ if(!S||S.locked) return; S.hinted=true; const he=ITEMS[S.cur].he; tip("מתחיל ב: "+he[0]+(he.length>6?" · "+he.length+" תווים":""),2500); };
$("idk").onclick=()=>{ if(!S||S.locked) return; S.locked=true; const he=ITEMS[S.cur].he;
  answer(false,"התשובה: "+he,{force:true,revText:"התשובה: <b>"+he+"</b> – הקלידו אותה.",after:()=>{ typed=""; replaceOnType=false; showTyped(); }}); };

function lev(a,b){
  if(a===b) return 0; const m=a.length,n=b.length; if(!m) return n; if(!n) return m;
  let prev=Array.from({length:n+1},(_,i)=>i),cur=new Array(n+1);
  for(let i=1;i<=m;i++){ cur[0]=i; for(let j=1;j<=n;j++){ cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1)); } [prev,cur]=[cur,prev]; }
  return prev[n];
}
function itemDist(v,sv,it){
  let best=99;
  for(let i=0;i<it.keys.length;i++){
    let k=it.keys[i], d=lev(v,k);
    if(k.startsWith("ה")&&!v.startsWith("ה")) d=Math.min(d,lev(v,k.slice(1)));
    if(v.startsWith("ה")&&!k.startsWith("ה")) d=Math.min(d,lev(v.slice(1),k));
    const ds=lev(sv,it.skeys[i]); d=Math.min(d, ds===0?0.5:ds+0.5);
    if(d<best) best=d;
  }
  return best;
}
function matchName(input,target){
  const v=nrm(input), sv=strip(v);
  let best=99,bestId=null; const dT=itemDist(v,sv,ITEMS[target]);
  for(const id in ITEMS){ const d=itemDist(v,sv,ITEMS[id]); if(d<best){best=d;bestId=id;} }
  const tl=ITEMS[target].keys[0].length;
  const tol=tl<=3?0.5:tl<=6?1:2;
  if(dT<=best && dT<=tol) return {ok:true,exact:dT===0};
  return {ok:false,other:(best<=1&&bestId!==target)?bestId:null};
}

/* ---------- map taps ---------- */
function onFeat(k,ev){
  if(!S) return;
  const F=FEAT[k];
  if(S.mode===1){
    if(S.chunk==="s0"){ exploreShow("C:"+F.cont); return; }
    if(S.items.includes(k)){ exploreShow(k); return; }
    if(S.chunk==="seaB"){ tip(featName(k)+" <small>(יבשה)</small>",1200); return; }
    tip(featName(k)+(F.type==="country"?" <small>(לא בחבילה הזו)</small>":""),1600); return;
  }
  if(S.locked&&nudgeCont()) return;
  if(S.locked||S.qmode!==3){ tip(featName(k),1300); if(k!==S.cur&&marks[k]!=="hl") peek(k); return; }
  const it=ITEMS[S.cur];
  if(it.kind==="ocean"||it.kind==="sea"){ tip("זו יבשה – מחפשים "+(it.kind==="sea"?"ים":"אוקיינוס")+", געו במים",1600); return; }
  if(it.kind==="cont"){
    const ok=F.cont===it.cont; S.locked=true;
    if(ok){ for(const x in FEAT) if(FEAT[x].cont===it.cont) setMark(x,"ok"); answer(true); }
    else {
      const wrongC=F.cont; for(const x in FEAT) if(FEAT[x].cont===wrongC) setMark(x,"bad");
      if(!retryMode()) for(const x in FEAT) if(FEAT[x].cont===it.cont) setMark(x,"hl");
      answer(false,"נגעתם "+bH(CONT[F.cont])+". "+it.he+" מסומנת בכתום.",
        {what:"נגעתם "+bH(CONT[F.cont])+".", revText:it.he+" מסומנת בכתום – געו בה.",
         reveal:()=>{ for(const x in FEAT) if(FEAT[x].cont===it.cont) setMark(x,"hl"); },
         after:()=>setTimeout(()=>{ for(const x in FEAT) if(FEAT[x].cont===wrongC&&marks[x]==="bad") setMark(x,null); },900)});
    }
    return;
  }
  S.locked=true;
  if(k===it.id){ setMark(k,S.persistMarks?"done":"ok"); rings=[]; drawFx(); answer(true); }
  else if(retryMode()){
    setMark(k,"bad"); tip(featName(k),1300);
    answer(false,"",{what:"נגעתם "+bH(featName(k))+".", revText:it.he+" מסומנת בכתום – געו בה.",
      reveal:()=>{ setMark(it.id,"hl"); const T=FEAT[it.id]; if(T.size*K<30) ringAt(T.c,16); if(T.size*K<14) showMag(it.id); onZoom(); ensureVisible(it.id); },
      after:()=>setTimeout(()=>{ if(marks[k]==="bad") setMark(k,baseMark(k)); },900)});
  }
  else revealLocate(it,k);
}
/* a country tapped just to see what it is (not the answer): light yellow for 4 seconds */
const peekT={};
function peek(k){ const F=FEAT[k]; if(!F) return; const els=[F.el,F.mk].filter(Boolean);
  els.forEach(el=>el.classList.add("peek")); clearTimeout(peekT[k]);
  peekT[k]=setTimeout(()=>{ els.forEach(el=>el.classList.remove("peek")); delete peekT[k]; },4000); }
function revealLocate(it,k){
  if(!isGeo(it)){
    if(it.kind==="cont") for(const x in FEAT) if(FEAT[x].cont===it.cont) setMark(x,"hl");
    if(it.kind==="ocean") oceanMark(it.id.slice(2),"hl");
    if(it.kind==="sea") seaMark(it.id.slice(2),"hl");
    answer(false,it.he+" מסומן בכתום."); return;
  }
  if(k){ setMark(k,"bad"); }
  setMark(it.id,"hl"); const F=FEAT[it.id]; if(F.size*K<30) ringAt(F.c,16); else {rings=[];drawFx();} if(F.size*K<14) showMag(it.id); onZoom(); ensureVisible(it.id);
  answer(false,(k?"נגעתם "+bH(featName(k))+". ":"")+it.he+" מסומנת בכתום.");
}
function onWater(ev){
  if(!S) return;
  const pt=d3.pointer(ev,G.node()); const ll=proj.invert(pt); if(!ll) return;
  const o=oceanAt(ll[0],ll[1]);
  const seasOn=S.chunk==="seaB"||(S.cur&&ITEMS[S.cur]&&ITEMS[S.cur].kind==="sea");
  if(seasOn){
    const sk=seaAt(ll[0],ll[1]);
    if(S.mode===1){ if(sk) exploreShow("S:"+sk); else tip((o?OCEANS[o].he:"ים")+" <small>(לא אחד מהימים בחבילה)</small>",1500); return; }
    if(S.locked&&nudgeCont()) return;
    if(S.locked||S.qmode!==3) return;
    const it=ITEMS[S.cur]; if(it.kind!=="sea"){ tip("זה ים 🌊 – נסו שוב",1200); return; }
    if(!sk){ tip("זה "+(o?OCEANS[o].he:"מחוץ לימים")+" – לא אחד מהימים. נסו שוב",1700); return; }
    S.locked=true; const tk=it.id.slice(2);
    if(sk===tk){ seaMark(sk,"ok"); answer(true); }
    else { seaMark(sk,"bad"); if(!retryMode()) seaMark(tk,"hl");
      answer(false,"נגעתם "+bH(ITEMS["S:"+sk].he)+". "+it.he+" צבוע בכתום.",
        {what:"נגעתם "+bH(ITEMS["S:"+sk].he)+".", revText:it.he+" צבוע בכתום – געו בו.", reveal:()=>seaMark(tk,"hl"),
         after:()=>setTimeout(()=>{ const e=SEAF[sk].el; if(e&&/\bbad\b/.test(e.getAttribute("class"))) seaMark(sk,null); },900)}); }
    return;
  }
  if(!o){ tip("הים הכספי – ים סגור, לא אוקיינוס",1600); return; }
  if(S.mode===1){ if(S.chunk==="s0") exploreShow("O:"+o); else tip(OCEANS[o].he,1200); return; }
  if(S.locked&&nudgeCont()) return;
  if(S.locked||S.qmode!==3){ return; }
  const it=ITEMS[S.cur];
  if(it.kind!=="ocean"){ tip("זה ים 🌊 – נסו שוב",1200); return; }
  S.locked=true;
  if("O:"+o===it.id){ oceanMark(o,"ok"); answer(true); }
  else { oceanMark(o,"bad"); if(!retryMode()) oceanMark(it.id.slice(2),"hl");
    answer(false,"נגעתם "+bH(OCEANS[o].he)+". "+it.he+" צבוע בכתום.",
      {what:"נגעתם "+bH(OCEANS[o].he)+".", revText:it.he+" צבוע בכתום – געו בו.",
       reveal:()=>oceanMark(it.id.slice(2),"hl"),
       after:()=>setTimeout(()=>{ const e=OCEANS[o].el; if(e&&e.getAttribute("class").includes("bad")) oceanMark(o,null); },900)}); }
}

/* ---------- answer & finish ---------- */
function answer(ok,msg,ctx){
  const id=S.cur; const firstTry=!(id in S.first);
  const counted = ok && !S.hinted;
  if(firstTry){ S.first[id]=counted; S.answered++;
    if(S.type!=="chunk"&&!(S.type==="daily"&&!P.srs[id])) srsUpdate(id,counted);
    trackErr(id,counted); }
  if(!counted && !S.oneShot && !S.tries){
    if(firstTry){ S.misses++; S.redo.push(id); if(S.type==="chunk"&&S.mode>1&&S.misses>=3) S.failNow=true; }
    else S.queue.push(id); // wrong again in the correction round – once more at the end
  }
  // practice: a wrong answer never moves on – try again until right (2nd miss reveals the answer)
  if(!ok && retryMode() && !S.failNow){
    S.tries++;
    const rev = S.tries>=2 || (ctx&&ctx.force);
    if(rev && ctx && ctx.reveal) ctx.reveal();
    const fb=$("fb"); fb.classList.remove("hidden"); fb.className="bad";
    const note = S.tries===1 ? (S.phase==="redo"?"<br><small style='font-weight:500'>תחזור שוב בסוף.</small>":"<br><small style='font-weight:500'>תחזור גם בסוף הסבב · טעות "+S.misses+" מתוך 3</small>") : "";
    fb.innerHTML=((ctx&&ctx.what)?ctx.what+" ":"")+(rev?(ctx&&ctx.revText||""):"<b>נסו שוב.</b>")+note;
    $("act").innerHTML=""; progress();
    S.locked=false; if(ctx&&ctx.after) ctx.after();
    snap(); return;
  }
  if(!ok && S.failNow && ctx && ctx.reveal) ctx.reveal();
  S.curDone = ok || !!S.oneShot; snap();
  if(S.type==="world" && !counted){ S.missed=(S.missed||[]); S.missed.push(id); }
  progress();
  const fb=$("fb"); fb.classList.remove("hidden");
  $("links").classList.add("hidden");
  if(ok){
    fb.className=(counted||S.tries)?"ok":"info"; fb.textContent=((S.hinted&&!S.tries)?"נכון (עם רמז) ":"נכון! ")+(msg||"");
    if(isGeo(ITEMS[id])&&S.qmode!==3) setMark(id,S.persistMarks?"done":"ok");
    $("act").innerHTML=""; S.adv=setTimeout(advance, counted&&!msg?650:1100);
  } else {
    fb.className="bad"; fb.innerHTML=msg||(ctx&&ctx.what)||"לא נכון";
    if(S.failNow) fb.innerHTML+=`<br><b>זו הטעות השלישית – הסבב יתחיל מחדש.</b>`;
    else if((S.type==="chunk"&&S.mode>1)||S.type==="weak") fb.innerHTML+=`<br><small style="font-weight:500">${S.phase==="redo"?"תחזור שוב בסוף.":"נחזור עליה בסוף הסבב · טעות "+S.misses+" מתוך 3"}</small>`;
    $("act").innerHTML=`<button class="btn navy" id="cont">המשך</button>`; $("cont").onclick=advance;
    if(S.qmode===4) $("check").textContent="המשך";
    try{ $("cont").scrollIntoView({block:"nearest"}); }catch(e){}
  }
}
function advance(){
  if(!S) return; clearTimeout(S.adv);
  if(S.failNow) return finish();
  if(S.persistMarks){ const id=S.cur; if(marks[id]==="hl"||marks[id]==="ok") setMark(id,S.first[id]?"done":"miss"); for(const k in marks) if(marks[k]==="bad") setMark(k, null); rings=[]; drawFx(); }
  askNext();
}
function finish(){
  S.finished=true; markDay(); delete P.sessions[sessKey(S)];
  const total=S.total; const correct=Object.values(S.first).filter(Boolean).length;
  const wrongIds=Object.keys(S.first).filter(k=>!S.first[k]);
  const pct=S.mode===1?100:Math.round(correct/total*100);
  let pass=false, html="";
  const geoW=wrongIds.filter(k=>FEAT[k]);
  const mistakes=!wrongIds.length?"":(S.type==="daily"
    ? `<p style="margin:12px 0 6px"><b>מה פספסתם:</b></p><div class="mcards">${wrongIds.map(k=>`<div class="mcard">${FEAT[k]?countryThumb(k):""}<span><b>${esc(ITEMS[k].he)}</b><small>${FEAT[k]?esc(nbText(k)):""}</small></span></div>`).join("")}</div>`
    : `<p style="margin-bottom:6px"><b>כדאי לחזור על:</b></p><div class="mgrid">${wrongIds.map(k=>`<div class="mg">${FEAT[k]?countryThumb(k):""}<span>${esc(ITEMS[k].he)}</span></div>`).join("")}</div>`);
  const missBtn=wrongIds.length&&S.type!=="daily"&&S.type!=="miss"?`<button class="btn sec" id="r5">לתרגל רק את ${wrongIds.length===1?"זו":"אלה"} (${wrongIds.length})</button><div class="gap"></div>`:"";
  if(S.type==="chunk"){
    pass = S.mode===1 || !S.failNow;
    if(pass){
      const prev=chunkLevel(S.chunk); P.chunks[S.chunk]=Math.max(prev,S.mode);
      if(S.mode===4&&prev<4){ S.justDone=S.chunk!=="s0"&&S.chunk!=="seaB"; for(const id of CH[S.chunk].items) if(!P.srs[id]) P.srs[id]={b:1,d:Date.now()+DAY-3*3600e3}; }
    }
    save();
    if(S.mode===1) html=`<div class="big">👀</div><h2>הכרתם את כולן</h2><p>עכשיו מתחילים לתרגל. השלב הבא: <b>זיהוי</b>.</p>`;
    else if(pass&&S.mode===4) html=`<div class="big">🏆</div><p class="score">${pct}%</p><h2 style="text-align:center">החבילה "${CH[S.chunk].title}" הושלמה!</h2><p>${S.chunk==="s0"?"היבשות והאוקיינוסים":S.chunk==="ukB"?"ארבע הארצות":"המדינות"} נכנסו לחזרה היומית – הם יחזרו מחר, ואז במרווחים הולכים וגדלים.${S.chunk==="s0"?" עכשיו נפתחות המדינות.":""}</p>${mistakes}`;
    else if(pass) html=`<div class="big">✅</div><p class="score">${pct}%</p><h2 style="text-align:center">עברתם!</h2><p>${wrongIds.length?"על הטעויות כבר עברתם שוב בסבב התיקון. ":""}השלב הבא בחבילה: <b>${MODES[S.mode+1].n}</b> – ${mdesc(S.mode+1,S.chunk)}.</p>${mistakes}`;
    else html=`<div class="big">🔁</div><h2 style="text-align:center">3 טעויות – מתחילים מחדש</h2><p>זה נורמלי – ככה זה נכנס לראש.</p>${mistakes}`;
  } else if(S.type==="exam"){
    pass=pct>=90; const key="ex_"+S.cont; const prev=P.exams[key]||{};
    P.exams[key]={pass:prev.pass||pass,best:Math.max(prev.best||0,pct)}; save();
    html=pass?`<div class="big">🎓</div><p class="score">${pct}%</p><h2 style="text-align:center">עברתם את מבחן ${CONT[S.cont]}!</h2><p>נפתחו המדינות הקטנות והנידחות של ${CONT[S.cont]} (שלב 3). אפשר להמשיך ליבשת הבאה או אליהן – ההמלצה: קודם כל היבשות במוכרות.</p>${mistakes}`
      :`<div class="big">📚</div><p class="score">${pct}%</p><h2 style="text-align:center">עוד לא – צריך 90%</h2><p>הטעויות כבר נכנסו לחזרה של מחר. מומלץ לחזור על החבילות שבהן נפלתם (אפשר לבחור שלב 'שליפה' בכל חבילה), ואז לנסות שוב.</p>${mistakes}`;
  } else if(S.type==="daily"){
    const grid=S.items.map(id=>S.first[id]?"🟩":"🟥").join("");
    P.daily=P.daily||{}; P.daily[S.dayKey]={score:correct,grid,v:legacyDay(S.dayKey)?0:2}; save(); pairPush(true).then(pairPull);
    const mt=P.mate&&P.mate.daily&&P.mate.daily[S.dayKey];
    html=`<div class="big">${correct>=S.items.length-1?"🏆":correct>=S.items.length*.7?"🎉":"🗺️"}</div><p class="score">${correct}/${S.items.length}</p>${tilesHTML(grid,false,true)}${mt?`<p style="text-align:center;margin-bottom:4px;color:var(--mate);font-weight:600">${esc(partnerName())}: ${mt.score}/${[...mt.grid].filter(c=>c==="🟩"||c==="🟥").length}</p>${tilesHTML(mt.grid,false,true)}`:""}<p style="text-align:center">אתגר חדש מחר.${pairOn()?"":" שלחו את התוצאה – ותראו מי מוביל היום."}</p>${mistakes}<button class="btn" id="shr" style="background:#25D366">שיתוף התוצאה</button><div class="gap"></div>`;
  } else if(S.type==="world"){
    pass=pct>=90; const prev=P.exams.world||{}; P.exams.world={pass:prev.pass||pass,best:Math.max(prev.best||0,pct)}; save();
    html=`<div class="big">${pass?"🌍":"🗺️"}</div><p class="score">${pct}%</p><h2 style="text-align:center">${pass?"אתם קוראים מפה עיוורת!":"כמעט שם"}</h2><p>${correct} מתוך ${total} מדינות. ${pass?"הישג אמיתי.":"הטעויות נכנסו לחזרה היומית."} סגרו את החלון כדי לראות את המפה הצבועה.</p>${mistakes}`;
  } else {
    save();
    html=`<div class="big">${pct>=90?"💪":"👍"}</div><p class="score">${pct}%</p><h2 style="text-align:center">${S.type==="review"?"החזרה הושלמה":S.type==="miss"?"תרגול הטעויות הושלם":"סיימתם"}</h2><p>${correct} מתוך ${total}. ${wrongIds.length?"מה שטעיתם בו יחזור מחר.":"הכול נדחה לחזרה רחוקה יותר."}</p>${mistakes}`;
  }
  const again = S.type==="chunk"&&!pass ? `<button class="btn" id="r2">להתחיל מחדש</button><div class="gap"></div>` :
                S.type==="chunk"&&pass&&S.mode<4 ? `<button class="btn" id="r3">המשך ל${MODES[S.mode+1].n} ←</button><div class="gap"></div>` :
                S.type==="exam"&&!pass ? `<button class="btn sec" id="r2">לנסות שוב עכשיו</button><div class="gap"></div>` : "";
  const extra = S.type==="world" ? `<button class="btn sec" id="r4">להסתכל על המפה</button><div class="gap"></div>` : "";
  const sv={...S}, celebrate=S.type==="chunk"&&pass&&S.mode===4&&S.justDone;
  const showRes=()=>{
  sheet(html+missBtn+again+extra+`<button class="btn ${again||missBtn||S.type==="daily"?"sec":""}" id="r1">חזרה למסלול</button>`);
  fillThumbs($("sheet"));
  if($("r5")) $("r5").onclick=()=>{ closeSheet(); startMiss(wrongIds, sv.type==="chunk"?[sv.mode]:(sv.modes||[3])); };
  $("r1").onclick=()=>{closeSheet();closePlay();};
  if($("r2")) $("r2").onclick=()=>{closeSheet(); sv.type==="chunk"?startChunk(sv.chunk,sv.mode):startExam(sv.cont);};
  if($("r3")) $("r3").onclick=()=>{closeSheet(); startChunk(sv.chunk,sv.mode+1);};
  if($("shr")) $("shr").onclick=()=>{ closeSheet(); closePlay(); shareDaily(sv.dayKey); };
  if($("r4")) $("r4").onclick=()=>{closeSheet(); for(const k in marks) if(marks[k]==="hl") setMark(k,"miss"); for(const id of S.queue||[]) setMark(id,"miss"); resetPanel(); $("q").textContent="המפה שלכם"; $("qsub").textContent="ירוק – מצאתם · אדום – פספסתם. ✕ למעלה כדי לצאת."; frameTo(worldBox()); S.locked=true; };
  };
  if(celebrate) celebrateChunk(sv,showRes); else showRes();
}
/* a whole pack done: the map flies to the region and its countries turn green one by one,
   then it pulls back to show everything learned so far */
function celebrateChunk(sv,done){
  if(matchMedia("(prefers-reduced-motion: reduce)").matches){ done(); return; }
  let over=false; const T=[]; const fin=()=>{ if(over) return; over=true; T.forEach(clearTimeout); $("map").removeEventListener("pointerdown",fin); done(); };
  clearTimeout(tipTimer); $("tip").style.opacity=0;
  resetPanel(); $("q").textContent="החבילה הושלמה!"; $("qsub").textContent=CH[sv.chunk].title;
  clearMarks();
  const learnedBefore=CHUNKS.filter(c=>c.id!==sv.chunk&&c.id!=="s0"&&c.tier!=="B"&&chunkDone(c.id)).flatMap(c=>c.items);
  learnedBefore.forEach(k=>{ if(FEAT[k]) setMark(k,"done"); });
  frameTo(sv.frame&&typeof sv.frame!=="function"?sv.frame:worldBox());
  const items=CH[sv.chunk].items.filter(k=>FEAT[k]);
  items.forEach((k,i)=>T.push(setTimeout(()=>setMark(k,"ok"),750+i*150)));
  const t1=750+items.length*150+700;
  // pull back to everything learned so far (main land of each country, so far-away islands don't stretch it)
  const all=learnedBefore.concat(items).filter(k=>FEAT[k]&&FEAT[k].type!=="sub").map(k=>mainPart(FEAT[k].feature));
  let wide=path.bounds({type:"FeatureCollection",features:all}); const pw=(wide[1][0]-wide[0][0])*.25+20, ph=(wide[1][1]-wide[0][1])*.25+20;
  wide=[[wide[0][0]-pw,wide[0][1]-ph],[wide[1][0]+pw,wide[1][1]+ph]];
  T.push(setTimeout(()=>{ frameTo(wide); $("qsub").textContent=learnedCountries()+" מתוך "+TOTAL+" מדינות כבר שלכם"; },t1));
  T.push(setTimeout(fin,t1+2300));
  setTimeout(()=>$("map").addEventListener("pointerdown",fin),300);
}
function startMiss(items,modes){
  items=items.filter(id=>ITEMS[id]); if(!items.length) return;
  S={type:"miss",items,title:"תרגול הטעויות",sub:items.length+(items.length===1?" פריט":" פריטים"),oneShot:false,modes,introKey:null,frame:null,perItemFrame:true};
  begin(null);
}

/* =============================== MODAL & HOME =============================== */
function sheet(html){ $("sheet").innerHTML=html; $("modal").classList.remove("hidden"); $("sheet").scrollTop=0; }
function closeSheet(){ $("modal").classList.add("hidden"); }
$("modal").addEventListener("click",e=>{ if(e.target.id==="modal"&&!$("modal").dataset.sticky) closeSheet(); });

function toastHome(t){ sheet(`<p style="text-align:center;font-size:17px">${t}</p><button class="btn" id="m1">סגירה</button>`); $("m1").onclick=closeSheet; }

function chunkSheet(id){
  const c=CH[id]; const lv=chunkLevel(id);
  let html=`<h2>${c.title}</h2><p style="font-size:14px;color:#6b7682;margin-bottom:6px">${c.items.map(x=>ITEMS[x].he).join(" · ")}</p><div class="steps">`;
  for(let m=1;m<=4;m++){
    const st = m<=lv?"done":m===lv+1?"cur":"lock";
    html+=`<button class="step ${st}" data-m="${m}" ${st==="lock"?"disabled":""}><span class="n">${st==="done"?"✓":m}</span><span><b>${MODES[m].n}</b><small>${mdesc(m,id)}</small></span></button>`;
  }
  html+=`</div><p style="font-size:13.5px;color:#6b7682">${lv>=4?"החבילה הושלמה. אפשר לתרגל כל שלב שוב בכל זמן – זה לא פוגע בהתקדמות.":"כל שלב נפתח אחרי שעוברים את הקודם. שלבים שעברתם – אפשר לחזור עליהם."}</p><button class="btn sec" id="m0">סגירה</button>`;
  html=html.replace('<div class="steps">','<div class="steps"><button class="step" id="study"><span class="n">📖</span><span><b>מפת לימוד</b><small>כל השמות על המפה בבת אחת – לפני תרגול או חזרה</small></span></button>');
  sheet(html);
  $("study").onclick=()=>{ closeSheet(); startStudy(id); };
  $("sheet").querySelectorAll(".step[data-m]:not([disabled])").forEach(b=>b.onclick=()=>{closeSheet();startChunk(id,+b.dataset.m);});
  $("m0").onclick=closeSheet;
}

function go(step){
  if(step.kind==="chunk") startChunk(step.id,step.mode);
  else if(step.kind==="exam") startExam(step.cont);
  else if(step.kind==="review") startReview();
  else if(step.kind==="world") startWorld();
  else startQuick();
}

/* ---------- line icons (replace emoji in the interface) ---------- */
const SV=(p,f)=>`<svg viewBox="0 0 24 24" fill="${f?"currentColor":"none"}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const IC={
  cal:SV('<rect x="3" y="4.5" width="18" height="16" rx="3"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/><path d="M7.5 14l2.5 2.5 5-5"/>'),
  users:SV('<circle cx="9" cy="8" r="3.2"/><path d="M3 19.5c.6-3.3 3-5 6-5s5.4 1.7 6 5"/><circle cx="17" cy="9" r="2.6"/><path d="M16.5 14.6c2.4.2 4 1.7 4.5 4.4"/>'),
  target:SV('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>'),
  mark:SV('<path d="M6.5 3.5h11v17l-5.5-4-5.5 4z"/>'),
  repeat:SV('<path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5"/><path d="M20 3.5v5h-5"/><path d="M20 12a8 8 0 0 1-13.7 5.6L4 15.5"/><path d="M4 20.5v-5h5"/>'),
  phone:SV('<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>'),
  cloud:SV('<path d="M7 18h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.6 9.1 4.5 4.5 0 0 0 7 18z"/><path d="M9.5 13.5l2 2 3.5-3.5"/>'),
  gear:SV('<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M4.2 7.5l2.1 1.2M17.7 15.3l2.1 1.2M4.2 16.5l2.1-1.2M17.7 8.7l2.1-1.2"/><circle cx="12" cy="12" r="7"/>'),
  check:SV('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  play:SV('<path d="M8 5.5v13l10-6.5z"/>',1),
  lock:SV('<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>'),
  flag:SV('<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>'),
  star:SV('<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>'),
  globe:SV('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.6 2.6 14.4 0 17M12 3.5c-2.6 2.6-2.6 14.4 0 17"/>'),
  bolt:SV('<path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z"/>'),
  chev:SV('<path d="M15 5l-7 7 7 7"/>')
};
const ICON_OF={"✓":IC.check,"▶":IC.play,"🔒":IC.lock,"🎓":IC.flag,"⭐":IC.star,"🌍":IC.globe,"⚡":IC.bolt};
const GLOBE=`<svg class="globe" viewBox="0 0 200 200" fill="none" stroke="#fff" stroke-width="1.4"><circle cx="100" cy="100" r="92"/><ellipse cx="100" cy="100" rx="30" ry="92"/><ellipse cx="100" cy="100" rx="62" ry="92"/><path d="M100 8v184"/><ellipse cx="100" cy="100" rx="92" ry="30"/><path d="M8 100h184M20 55h160M20 145h160"/></svg>`;
function tilesHTML(grid,locked,big){
  const arr=grid?[...grid].filter(c=>c==="🟩"||c==="🟥"):[];
  let h=`<div class="tiles${locked?" locked":""}${big?" big":""}">`;
  const n=Math.max(arr.length,grid?0:DAILY_N); h=h.replace('class="tiles','style="grid-template-columns:repeat('+n+',1fr)" class="tiles');
  for(let i=0;i<n;i++){ const c=arr[i]; h+=`<i class="${c==="🟩"?"g":c==="🟥"?"r":""}"></i>`; }
  return h+"</div>";
}
/* Daily challenge + pair: one "arena" card – both lanes of tiles side by side, then head-to-head and progress */
/* head to head. Reset on 5.12.2026 to שושי בן 2, שושי בת 0. Only challenges played under the new
   rules (from that day on, marked v:2 on both sides) are added. Each phone shows it from its own side. */
const H2H_FROM="2026-12-05", H2H_BASE={him:2,her:0};
function h2hCount(m){
  const him=isHim(); let me=him?H2H_BASE.him:H2H_BASE.her, them=him?H2H_BASE.her:H2H_BASE.him, tie=0;
  for(const dd in (P.daily||{})){ if(dd<H2H_FROM) continue; const t=m&&m.daily&&m.daily[dd], mine=P.daily[dd]; if(!t||mine.v!==2||t.v!==2) continue;
    if(mine.score>t.score) me++; else if(t.score>mine.score) them++; else tie++; }
  return [me,them,tie];
}
function arenaCard(){
  if(!chunkDone("s0")) return "";
  const dk=dayKey(), mine=P.daily&&P.daily[dk], pn=esc(partnerName());
  const paired=!!(window.PWA&&P.pair), m=paired?P.mate:null;
  const [,mo,d]=dk.split("-");
  const LK=dailyLock(dk), dch=dailyChunks(dk), dN=mine?[...mine.grid].filter(c=>c==="🟩"||c==="🟥").length:dailyItems(dk,dch).length;
  let h=`<div class="arena${LK?" locked":""}"><div class="arena-h"><span class="ico">${LK?IC.lock:IC.cal}</span><h3>האתגר היומי</h3><span class="datechip">${+d}.${+mo}</span></div>
    <p class="arena-sub">${dN?`${dN} מדינות, זהות לך ול${pn} · ${esc(dailyDesc(dch))}`:`נפתח כש${paired&&m?"שניכם מסיימים":"מסיימים"} אזור שלם – את כל 4 השלבים של אותה חבילה`}</p>
    <div class="lane me"><span class="who">אני</span>${tilesHTML(mine&&mine.grid)}<span class="sc">${mine?mine.score+"<small>/"+[...mine.grid].filter(c=>c==="🟩"||c==="🟥").length+"</small>":"<span class='wait'>עוד לא</span>"}</span></div>`;
  if(m){ const th=m.daily&&m.daily[dk];
    h+=`<div class="lane mate"><span class="who">${pn}</span>${th&&mine?tilesHTML(th.grid):tilesHTML(null,!!th)}<span class="sc">${th&&mine?th.score+"<small>/"+[...th.grid].filter(c=>c==="🟩"||c==="🟥").length+"</small>":th?"<span class='wait'>שיחק/ה ✓</span>":"<span class='wait'>עוד לא</span>"}</span></div>`;
    if(th&&!mine) h+=`<p class="arena-sub" style="margin:2px 16px 0">התוצאה של ${pn} תיחשף אחרי שתשחק/י</p>`;
  }
  if(LK) h+=`<div class="lockbox"><span class="ico">${IC.lock}</span><span>${esc(isHim()?LK.him:LK.her)}</span></div>
    <div class="act">${isHim()?`<button class="btn go" id="unlockd">חזרתי – לפתוח לשנינו</button>`:`<button class="linkbtn" id="unlockd">שושי בן חזר? לפתוח</button>`}</div>`;
  else if(mine||dN) h+=`<div class="act">${mine?`<button class="btn share" id="godaily">שיתוף התוצאה</button>`:`<button class="btn go" id="godaily">לשחק עכשיו</button>`}</div>`;
  if(m){
    const [me,them,tie]=h2hCount(m);
    const tot=me+them+tie;
    h+=`<div class="sect"><h4>ראש בראש</h4>`+(tot?`<div class="h2h"><span class="n me">${me}</span><div class="split"><i class="me" style="width:${me/tot*100}%"></i><i class="tie" style="width:${tie/tot*100}%"></i><i class="mate" style="width:${them/tot*100}%"></i></div><span class="n mate">${them}</span></div>
      <div class="h2h-l"><span>אני</span><span>${tie?"תיקו "+tie:""}</span><span>${pn}</span></div>`:`<p class="arena-sub" style="margin:0">עוד אין יום ששניכם שיחקתם. שחקו שניכם היום – והספירה מתחילה.</p>`)+`</div>`;
    const pr=(cls,who,l,k)=>`<div class="prog ${cls}"><span class="who">${who}</span><div class="pbar2"><i style="width:${Math.max(2,l/TOTAL*100)}%"></i></div><span class="v"><b>${l}</b>/${TOTAL} · ${k} בעל פה</span></div>`;
    h+=`<button class="sect sectbtn" id="mateprog"><h4>התקדמות <span class="more">לפירוט ${IC.chev}</span></h4>${pr("me","אני",learnedCountries(),longTerm())}${pr("mate",pn,m.learned||0,m.longTerm||0)}</button>
      <div class="foot2">${pn} עודכן/ה ${agoText(m.updated)}${m.stage?" · עכשיו ב: "+esc(m.stage):""}${m.streak?" · "+m.streak+" ימים ברצף":""}</div>`;
  } else if(paired){
    h+=`<div class="pairinvite"><span class="ico">${IC.users}</span><span>${P.pairErr?esc(P.pairErr)+". ":""}מחכה ש<b>${pn}</b> יתחבר/תתחבר עם הקוד <b style="color:var(--ink)">${esc(P.pair)}</b></span></div>`;
  } else if(window.PWA){
    h+=`<button class="pairinvite" id="gopair"><span class="ico">${IC.users}</span><span>לראות כאן גם את התוצאות של <b>${pn}</b></span><span class="ico" style="background:none;color:var(--muted);width:18px">${IC.chev}</span></button>`;
  }
  return h+`</div>`;
}
function note(icon,color,title,text,btn){ return `<div class="note"><span class="ico" style="background:${color}">${icon}</span><span class="t"><b>${title}</b>${text}</span>${btn||""}</div>`; }
/* small region maps for pack rows: drawn once per pack and state on a canvas, kept as images */
const THUMB={}; let geoB=null;
function countryThumb(id){ const k=id+":x"; return THUMB[k]?`<img class="thumb" alt="" src="${THUMB[k]}">`:`<img class="thumb" alt="" data-thumb="${k}">`; }
function thumbImg(id,st){ const k=id+":"+st; return THUMB[k]?`<img class="thumb" alt="" src="${THUMB[k]}">`:`<img class="thumb" alt="" data-thumb="${k}">`; }
function mainPart(f){ const g=f.geometry; if(!g||g.type!=="MultiPolygon") return f; let best=null,ba=-1;
  for(const c of g.coordinates){ const a=d3.geoArea({type:"Polygon",coordinates:c}); if(a>ba){ ba=a; best=c; } } return {type:"Feature",geometry:{type:"Polygon",coordinates:best}}; }
function drawThumb(k){
  const [id,st]=k.split(":"), one=st==="x", ch=one?{items:[id]}:CH[id]; if(!ch||(one&&!FEAT[id])) return null;
  if(!geoB){ geoB={}; for(const key in FEAT){ const F=FEAT[key]; if(F.feature) geoB[key]=d3.geoBounds(F.feature); } }
  const own=ch.items.filter(i=>FEAT[i]&&FEAT[i].feature);
  let parts=own.map(i=>({i,f:mainPart(FEAT[i].feature)})); parts.forEach(p=>p.a=d3.geoArea(p.f));
  const tot=parts.reduce((s,p)=>s+p.a,0); if(parts.length>2) parts=parts.filter(p=>p.a<=5*(tot-p.a)||parts.length===1);
  const S=96, cv=document.createElement("canvas"); cv.width=cv.height=S; const cx=cv.getContext("2d");
  // never closer than a few degrees across, so a small country still shows its neighbours
  let fitObj={type:"FeatureCollection",features:parts.map(p=>p.f)};
  const gb=d3.geoBounds(fitObj), span=one?16:7;
  if(gb[0][0]<=gb[1][0]&&Math.max(gb[1][0]-gb[0][0],gb[1][1]-gb[0][1])<span){ const c=d3.geoCentroid(fitObj), h=span/2; fitObj={type:"MultiPoint",coordinates:[[c[0]-h,c[1]-h],[c[0]+h,c[1]+h]]}; }
  const pr=d3.geoNaturalEarth1().rotate([-11,0]).fitExtent([[12,12],[S-12,S-12]],fitObj);
  const path=d3.geoPath(pr,cx);
  // which features can be in view: the corners of the canvas back on the globe
  const pts=[[0,0],[S/2,0],[S,0],[S,S/2],[S,S],[S/2,S],[0,S],[0,S/2],[S/2,S/2]].map(p=>pr.invert(p)).filter(p=>p&&isFinite(p[0]));
  let lo0=Math.min(...pts.map(p=>p[0])),lo1=Math.max(...pts.map(p=>p[0])),la0=Math.min(...pts.map(p=>p[1])),la1=Math.max(...pts.map(p=>p[1]));
  if(pts.length<9){ lo0=-180; lo1=180; la0=-90; la1=90; }
  const lock=st==="locked", col=one?"#d6453d":st==="done"?"#23955a":lock?"#b7c1cb":"#ff6b2c";
  cx.fillStyle=lock?"#eef1f4":"#cfe3f0"; cx.fillRect(0,0,S,S); cx.lineJoin="round";
  const inView=b=>{ if(b[1][1]<la0||b[0][1]>la1) return false; if(b[0][0]>b[1][0]) return true; return !(b[1][0]<lo0||b[0][0]>lo1); };
  const mine=new Set(own);
  for(const key in FEAT){ const F=FEAT[key]; if(!F.feature||mine.has(key)||F.type==="sub"||!inView(geoB[key])) continue;
    cx.beginPath(); path(F.feature); cx.fillStyle=lock?"#e2e6ea":"#ffffff"; cx.fill(); cx.strokeStyle=lock?"#cfd5db":"#9aa6b2"; cx.lineWidth=.8; cx.stroke(); }
  for(const key of own){ cx.beginPath(); path(FEAT[key].feature); cx.fillStyle=col; cx.fill(); cx.strokeStyle="#fff"; cx.lineWidth=1; cx.stroke();
    // a country too small to see gets a ring around it
    if(one&&path.area(FEAT[key].feature)<40){ const c=pr(d3.geoCentroid(FEAT[key].feature)); if(c){ cx.beginPath(); cx.arc(c[0],c[1],9,0,7); cx.strokeStyle=col; cx.lineWidth=3; cx.stroke(); } } }
  try{ return cv.toDataURL("image/png"); }catch(e){ return null; }
}
function fillThumbs(root){
  const imgs=[...(root||document).querySelectorAll("img[data-thumb]")]; let i=0;
  const step=()=>{ const t0=performance.now();
    while(i<imgs.length&&performance.now()-t0<12){ const im=imgs[i++], k=im.dataset.thumb; if(!THUMB[k]) THUMB[k]=drawThumb(k)||""; if(THUMB[k]) im.src=THUMB[k]; im.removeAttribute("data-thumb"); }
    if(i<imgs.length) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function row(cls,ic,name,small,right,attrs){ ic=ICON_OF[ic]||ic; if(String(ic).startsWith("<img")) return `<button class="row ${cls}" ${attrs||""}>${ic}<span class="nm"><b>${name}</b><small>${small}</small></span>${right||""}</button>`; return `<button class="row ${cls}" ${attrs||""}><span class="ic">${ic}</span><span class="nm"><b>${name}</b><small>${small}</small></span>${right||""}</button>`; }
function dots(id){ const lv=chunkLevel(id), av=chunkAvail(id);
  const txt=lv>=4?"הושלם":!av?"נעול":lv?"עכשיו: "+MODES[lv+1].n:"מתחילים בחקירה";
  return `<span class="stp"><span class="sg">${[1,2,3,4].map(m=>`<i class="${m<=lv?"on":""}"></i>`).join("")}</span><small>${txt}</small></span>`; }
function chunkRow(c){
  const done=chunkDone(c.id), av=chunkAvail(c.id), st=done?"done":av?"avail":"locked";
  return row(st, c.id==="s0"?(done?"✓":av?"▶":"🔒"):thumbImg(c.id,st), c.title, c.items.length+" "+(c.id==="s0"?"פריטים":"מדינות"), dots(c.id), `data-chunk="${c.id}"`);
}

/* animated globe in the header (Lottie). Loaded after the first paint from two side files,
   kept as one element that moves into the header on every redraw, paused when not on screen.
   If the files cannot load, the old line globe is drawn instead. */
const GLOBE_HOST=document.createElement("div"); GLOBE_HOST.className="globe-host"; GLOBE_HOST.setAttribute("aria-hidden","true");
let globeAnim=null, globeState=0; // 0 idle, 1 loading, 2 ready, 3 failed
function globeFail(){ globeState=3; GLOBE_HOST.className="globe"; GLOBE_HOST.innerHTML=GLOBE; const sv=GLOBE_HOST.firstChild; if(sv){ GLOBE_HOST.replaceWith(sv); } }
function loadGlobe(){
  if(globeState) return; globeState=1;
  const go=()=>{ try{
      globeAnim=lottie.loadAnimation({container:GLOBE_HOST,renderer:"canvas",loop:true,autoplay:false,path:"globe.json",rendererSettings:{clearCanvas:true,preserveAspectRatio:"xMidYMid meet"}});
      globeAnim.addEventListener("DOMLoaded",()=>{ globeState=2; globeTick(); });
      globeAnim.addEventListener("data_failed",globeFail);
    }catch(e){ globeFail(); } };
  if(window.lottie) return go();
  const sc=document.createElement("script"); sc.src="lottie.min.js"; sc.async=true; sc.onload=go; sc.onerror=globeFail; document.head.appendChild(sc);
  setTimeout(()=>{ if(globeState===1&&!globeAnim) globeFail(); },15000);
}
function globeTick(){
  if(globeState!==2||!globeAnim) return;
  const vis=!$("home").classList.contains("hidden")&&document.visibilityState!=="hidden"&&GLOBE_HOST.isConnected;
  if(matchMedia("(prefers-reduced-motion: reduce)").matches){ globeAnim.goToAndStop(30,true); return; }
  if(vis) globeAnim.play(); else globeAnim.pause();
}
function mountGlobe(){
  const row=$("home").querySelector(".top-row"); if(!row) return;
  if(globeState===3){ row.insertAdjacentHTML("afterbegin",GLOBE); return; }
  row.insertBefore(GLOBE_HOST,row.firstChild);
  if(!globeState) setTimeout(loadGlobe,300); else globeTick();
}
document.addEventListener("visibilitychange",()=>globeTick());
new MutationObserver(()=>globeTick()).observe($("home"),{attributes:true,attributeFilter:["class"]});

/* =============================== HOME =============================== */
/* The home screen is short: header with the three numbers, the next step, and four big cards.
   Each card opens its own window ("pane") with what used to be one long scroll. */
/* "My path": every phase is a group that opens and closes. Closed, it shows a short line per inner task.
   Phase 2 is split again by continent. What is open is remembered while the app is open. */
const OPEN={};
function focusLoc(){
  if(!chunkDone("s0")) return {ph:1};
  const inprog=CHUNKS.find(c=>c.id!=="s0"&&c.tier!=="B"&&chunkLevel(c.id)>0&&!chunkDone(c.id)&&chunkAvail(c.id));
  if(inprog) return {ph:inprog.tier==="H"?3:2,cont:inprog.cont};
  for(const cont of CONT_ORDER){ if(chunksOf(cont,"K").some(x=>!chunkDone(x.id))||(hasExam(cont)&&!examPassed(cont))) return {ph:2,cont}; }
  for(const cont of CONT_ORDER){ if(chunksOf(cont,"H").some(x=>!chunkDone(x.id))) return {ph:3,cont}; }
  return {ph:4};
}
function isOpen(k,def){ return k in OPEN?OPEN[k]:def; }
function grp(k,def,cls,head,sum,body){
  const op=isOpen(k,def);
  return `<div class="grp ${cls}${op?" open":""}" data-grp="${k}"><button class="grp-h" data-tog="1" aria-expanded="${op}">${head}<span class="chv">${IC.chev}</span></button><div class="grp-sum">${sum}</div><div class="grp-b">${body}</div></div>`;
}
function phaseHead(n,name,sub,cnt){ return `<span class="pn">${n}</span><span class="gt"><b>שלב ${n} · ${name}</b><small>${sub}</small></span>${cnt?`<span class="gc">${cnt}</span>`:""}`; }
function sumLine(name,right,sw){ return `<div class="sl">${sw?`<span class="sw" style="background:${sw}"></span>`:""}<span class="sn">${name}</span>${right}</div>`; }
function miniBar(d,n,color){ return `<span class="mb"><i style="width:${n?d/n*100:0}%;background:${color||"var(--ok)"}"></i></span><span class="mv">${d}/${n}</span>`; }
function examGlyph(cont){ return `<span class="eg ${examPassed(cont)?"ok":examAvail(cont)?"av":"lk"}">מבחן${examPassed(cont)?" ✓":""}</span>`; }
function chunkStatus(id){ const lv=chunkLevel(id);
  return lv>=4?`<span class="st okt">הושלם ✓</span>`:lv>0?`<span class="st">עכשיו: ${MODES[lv+1].n} · ${lv} מתוך 4</span>`:`<span class="st">${chunkAvail(id)?"עוד לא התחלתם":"נעול"}</span>`; }
/* one short line per continent: how many packs are done, what is next, and the exam */
function contStatus(cont,list){
  const N=list.length, nd=list.filter(c=>chunkDone(c.id)).length;
  if(nd===N){
    if(!hasExam(cont)) return ["הושלם ✓",true];
    if(examPassed(cont)) return ["הושלם · המבחן עבר ✓",true];
    const ex=P.exams["ex_"+cont]; return [ex?`נשאר המבחן · שיא ${ex.best}%, צריך 90%`:"כל החבילות הושלמו · נשאר המבחן",false];
  }
  const cur=list.find(c=>!chunkDone(c.id)&&chunkLevel(c.id)>0&&chunkAvail(c.id))||list.find(c=>!chunkDone(c.id)&&chunkAvail(c.id));
  if(!nd&&!(cur&&chunkLevel(cur.id)>0)) return [cur?"עוד לא התחלתם":"נעול",false];
  return [`${nd} מתוך ${N} חבילות`+(cur?` · עכשיו: ${cur.title}`:""),false];
}
function pathHTML(){
  const F=focusLoc();
  const kTotal=CHUNKS.filter(c=>c.tier==="K").reduce((a,c)=>a+c.items.length,0);
  const hTotal=CHUNKS.filter(c=>c.tier==="H").reduce((a,c)=>a+c.items.length,0);
  const sumItems=t=>CHUNKS.filter(c=>c.tier===t&&chunkDone(c.id)).reduce((a,c)=>a+c.items.length,0);
  // phase 1
  const seaRow=(()=>{ const b=CH.seaB, done=chunkDone("seaB"), av=chunkAvail("seaB"); return row(done?"done":av?"avail":"locked", done?"✓":av?"⭐":"🔒", b.title, "13 ימים ומפרצים · בונוס, לא נספר בהתקדמות", dots("seaB"), `data-chunk="seaB"`); })();
  let h=grp("p1",F.ph===1,"ph",phaseHead(1,"יסודות","7 יבשות ו-5 אוקיינוסים. עוגן לכל השאר.",chunkDone("s0")?"✓":`${chunkLevel("s0")}/4`),
    sumLine("יבשות ואוקיינוסים",chunkStatus("s0"))+sumLine("בונוס: ימים מרכזיים",chunkStatus("seaB")),
    `<div class="cont">${chunkRow(CH.s0)}${seaRow}</div>`);
  // phase 2, by continent
  let sum2="", secs="", body2=`<p class="sub">יבשת אחרי יבשת, בחבילות קטנות לפי אזור. כל חבילה: חקירה ← זיהוי ← איתור ← שליפה.</p>`;
  for(const cont of CONT_ORDER){
    const list=chunksOf(cont,"K"); const n=list.reduce((a,c)=>a+c.items.length,0); const dn=list.filter(c=>chunkDone(c.id)).reduce((a,c)=>a+c.items.length,0);
    sum2+=sumLine(CONT[cont],miniBar(dn,n,CONT_COLOR[cont])+(hasExam(cont)?examGlyph(cont):`<span class="eg"></span>`),CONT_COLOR[cont]);
    const bon=CHUNKS.filter(c=>c.cont===cont&&c.tier==="B");
    let cb=list.map(chunkRow).join("");
    if(hasExam(cont)) cb+=examRow(cont);
    for(const b of bon){ const done=chunkDone(b.id), av=chunkAvail(b.id);
      cb+=row(done?"done":av?"avail":"locked", thumbImg(b.id,done?"done":av?"avail":"locked"), b.title, "בונוס · לא נספר בהתקדמות", dots(b.id), `data-chunk="${b.id}"`); }
    const [stx,sok]=contStatus(cont,list);
    secs+=grp("c2_"+cont,F.ph===2&&F.cont===cont,"csec",
      `<span class="sw" style="background:${CONT_COLOR[cont]}"></span><span class="gt"><b>${CONT[cont]}</b><span class="cbar"><i style="width:${n?dn/n*100:0}%;background:${CONT_COLOR[cont]}"></i></span><small class="${sok?"okt":""}">${stx}</small></span><span class="gc">${dn}/${n}</span>`,"",cb);
  }
  body2+=`<div class="csecs">${secs}</div>`;
  h+=grp("p2",F.ph===2,"ph",phaseHead(2,"המדינות המוכרות",`${kTotal} מדינות, יבשת אחרי יבשת`,`${sumItems("K")}/${kTotal}`),sum2,body2);
  // phase 3: few chunks, all open inside
  let sum3="", body3=`<p class="sub">מיקרו-מדינות, איים ומובלעות. כל יבשת נפתחת אחרי שסיימתם את המוכרות שלה ועברתם את המבחן.</p>`;
  for(const cont of CONT_ORDER){
    const list=chunksOf(cont,"H"); if(!list.length) continue;
    const n=list.reduce((a,c)=>a+c.items.length,0), dn=list.filter(c=>chunkDone(c.id)).reduce((a,c)=>a+c.items.length,0);
    sum3+=sumLine(CONT[cont],miniBar(dn,n,CONT_COLOR[cont]),CONT_COLOR[cont]);
    body3+=`<div class="cont"><div class="cont-h"><span class="sw" style="background:${CONT_COLOR[cont]}"></span>${CONT[cont]}<span class="cnt">${dn}/${n}</span></div>${list.map(chunkRow).join("")}</div>`;
  }
  h+=grp("p3",F.ph===3,"ph",phaseHead(3,"הקטנות והנידחות",`${hTotal} מיקרו-מדינות, איים ומובלעות`,`${sumItems("H")}/${hTotal}`),sum3,body3);
  // phase 4
  const w=P.exams.world;
  h+=grp("p4",F.ph===4,"ph",phaseHead(4,"המפה העיוורת","המטרה הסופית: כל העולם, בלי עזרה.",w&&w.pass?"✓":""),
    sumLine("מפה עיוורת – 197 מדינות",`<span class="st">${w&&w.pass?"עבר · שיא "+w.best+"%":allDone()?(w?"שיא "+w.best+"%":"פתוח"):"נעול"}</span>`),
    `<div class="cont">${worldRow()}</div>`);
  return h;
}
function examRow(cont){ const ex=P.exams["ex_"+cont]; const pass=examPassed(cont), av=examAvail(cont);
  return row(pass?"done":av?"avail":"locked", pass?"✓":av?"🎓":"🔒","מבחן "+CONT[cont], pass?"עבר · שיא "+ex.best+"%":ex?"שיא "+ex.best+"% · צריך 90%":"כל המוכרות של היבשת, בלי רמזים","",`data-exam="${cont}"`); }
function worldRow(){ const w=P.exams.world;
  return row(w&&w.pass?"done":allDone()?"avail":"locked", w&&w.pass?"✓":allDone()?"🌍":"🔒","מפה עיוורת – 197 מדינות", w?"שיא "+w.best+"%":"נפתח אחרי שכל החבילות הושלמו","",`data-world="1"`); }
function quickRow(){ return row(quickAvail()?"avail":"locked", quickAvail()?"⚡":"🔒","מבחן עולמי מהיר", "30 פריטים אקראיים ממה שלמדתם","",`data-quick="1"`); }
function stoppedHTML(){
  const list=sessionList(); if(!list.length) return "";
  return `<div class="phase" style="margin-top:6px"><h3>עצרת באמצע <span class="hcnt">${list.length}</span></h3><div class="cont">${list.map(ss=>{
    const k=esc(sessKey(ss)), done=Object.keys(ss.first||{}).length, old=sessionDoneBefore(ss);
    return `<div class="stop"><div class="stop-t"><b>${esc(sessionLabel(ss))}</b><small>${done} מתוך ${ss.items.length}${ss.misses?" · "+ss.misses+(ss.misses===1?" טעות":" טעויות"):""} · ${agoText(ss.t)}</small>
      <small class="${old?"tagdone":"tagnew"}">${old?"כבר עברת נושא זה":"טרם השלמת נושא זה"}</small></div>
      <div class="stop-b"><button class="go" data-sres="${k}">להמשיך</button>${old?`<button class="ghost" data-sclose="${k}">לסגור</button>`:`<button class="ghost" data-srestart="${k}">מההתחלה</button>`}</div></div>`; }).join("")}</div></div>`;
}
function practiceHTML(){
  const due=dueList().length, wl=weakList(), items=[];
  items.push(note(IC.repeat,"var(--me)","חזרה יומית",due?`${due} פריטים מחכים לחזרה`:"אין כרגע מה לחזור – הכול בזמן",due?`<button class="go" id="gorev" style="background:var(--me)">לחזור</button>`:""));
  items.push(note(IC.target,"var(--bad)","המדינות הבעייתיות",wl.length>=3?`${wl.slice(0,3).map(id=>esc(ITEMS[id].he)).join(", ")}${wl.length>3?" ועוד "+(wl.length-3):""}`:wl.length?`${wl.length} – נפתח מ-3 ומעלה`:"אין כרגע – מה שטועים בו פעמיים נאסף לכאן",wl.length>=3?`<button class="go" id="goweak" style="background:var(--bad)">לתרגל</button>`:""));
  return `<p class="panelead">מה שכבר למדתם – כדי שלא יישכח.</p>${stoppedHTML()}<div class="notes" style="margin-top:${sessionList().length?16:0}px">${items.join("")}</div>
    <div class="phase" style="margin-top:16px"><h3>בדיקה עצמית</h3><div class="cont">${quickRow()}</div></div>`;
}
function testsHTML(){
  let h=`<p class="panelead">מבחן לכל יבשת (90% כדי לעבור), ובסוף – המפה העיוורת של כל העולם.</p><div class="cont">`;
  for(const cont of CONT_ORDER) if(hasExam(cont)) h+=examRow(cont);
  h+=`</div><div class="phase" style="margin-top:16px"><h3>כל העולם</h3><div class="cont">${worldRow()}${quickRow()}</div></div>`;
  return h;
}
const PANES={
  daily:{title:"האתגר היומי",body:()=>arenaCard()||`<p class="panelead">האתגר היומי נפתח אחרי שמסיימים את שלב 1 – יבשות ואוקיינוסים.</p>`},
  path:{title:"המסלול שלי",body:pathHTML},
  practice:{title:"חזרה ותרגול",body:practiceHTML},
  tests:{title:"מבחנים",body:testsHTML}
};
let paneOpen=null, paneSkip=false;
function openPane(k){
  paneOpen=k; renderPane();
  $("home").classList.add("hidden"); $("pane").classList.remove("hidden"); $("panebody").scrollTop=0;
  try{ if(location.hash!=="#pane") location.hash="pane"; }catch(e){}
}
function renderPane(){ if(!paneOpen) return; $("panetitle").textContent=PANES[paneOpen].title; $("panebody").innerHTML=`<div class="wrap">${PANES[paneOpen].body()}</div>`; bindAll($("panebody")); }
function closePane(fromBack){
  if(!paneOpen) return; paneOpen=null;
  if(!$("modal").classList.contains("hidden")&&!$("modal").dataset.sticky) closeSheet();
  $("pane").classList.add("hidden"); $("home").classList.remove("hidden");
  if(!fromBack){ try{ if(location.hash==="#pane"){ paneSkip=true; history.back(); } }catch(e){} }
  renderHome();
}
// leaving a pane to start a round: drop the pane without a history step, so "back" from the round lands home
function leavePaneForPlay(){ if(!paneOpen) return; paneOpen=null; $("pane").classList.add("hidden"); try{ if(location.hash==="#pane") history.replaceState(null,"",location.pathname+location.search); }catch(e){} }
$("paneback").onclick=()=>closePane();
window.addEventListener("hashchange",()=>{ if(paneSkip){ paneSkip=false; return; } if(paneOpen&&location.hash!=="#pane"&&location.hash!=="#play") closePane(true); });

function resumeSession(ss){ if(!ss) return;
  if(ss.kind==="chunk") startChunk(ss.chunk,ss.mode,ss); else if(ss.kind==="exam") startExam(ss.cont,ss);
  else if(ss.kind==="review") startReview(ss); else if(ss.kind==="world") startWorld(ss);
  else if(ss.kind==="weak") startWeak(ss); else if(ss.kind==="daily") startDaily(ss); else startQuick(ss); }
function restartSession(ss){ if(!ss) return; dropSession(ss);
  if(ss.kind==="chunk") startChunk(ss.chunk,ss.mode,null); else if(ss.kind==="exam") startExam(ss.cont,null);
  else if(ss.kind==="review") startReview(null); else if(ss.kind==="world") startWorld(null);
  else if(ss.kind==="weak") startWeak(null); else if(ss.kind==="daily") startDaily(null); else startQuick(null); }
function homeSession(){ return sessionList().find(ss=>!sessionDoneBefore(ss))||null; }
// one place that wires every button, wherever it is drawn (home or a pane)
function bindAll(root){
  const on=(id,f)=>{ const e=root.querySelector("#"+id); if(e) e.onclick=f; };
  on("gorev",()=>startReview()); on("godaily",()=>startDaily()); on("unlockd",()=>openLock(dayKey()));
  on("gopair",pairSheet); on("mateprog",mateSheet); on("goweak",()=>startWeak()); on("goresume",()=>resumeSession(homeSession()));
  root.querySelectorAll("[data-chunk]").forEach(b=>b.onclick=()=>{ const id=b.dataset.chunk; if(!chunkAvail(id)) return toastHome("🔒 "+lockReason(id)); chunkSheet(id); });
  root.querySelectorAll("[data-exam]").forEach(b=>b.onclick=()=>{ const c=b.dataset.exam; if(!examAvail(c)) return toastHome("🔒 המבחן נפתח אחרי שמסיימים את כל החבילות המוכרות של "+CONT[c]+"."); startExam(c); });
  root.querySelectorAll("[data-world]").forEach(b=>b.onclick=()=>{ if(!allDone()) return toastHome("🔒 המפה העיוורת נפתחת אחרי שכל החבילות בשלבים 1–3 הושלמו."); startWorld(); });
  root.querySelectorAll("[data-quick]").forEach(b=>b.onclick=()=>{ if(!quickAvail()) return toastHome("🔒 נפתח אחרי שמסיימים לפחות חבילה אחת של מדינות."); startQuick(); });
  root.querySelectorAll("[data-sres]").forEach(b=>b.onclick=()=>resumeSession(P.sessions[b.dataset.sres]));
  root.querySelectorAll("[data-srestart]").forEach(b=>b.onclick=()=>restartSession(P.sessions[b.dataset.srestart]));
  root.querySelectorAll("[data-sclose]").forEach(b=>b.onclick=()=>{ const ss=P.sessions[b.dataset.sclose]; if(!ss) return; dropSession(ss); renderPane(); });
  root.querySelectorAll("[data-tog]").forEach(b=>b.onclick=()=>{ const g=b.closest("[data-grp]"); const k=g.dataset.grp; const op=!g.classList.contains("open"); g.classList.toggle("open",op); OPEN[k]=op; b.setAttribute("aria-expanded",op); if(op) fillThumbs(g); });
  fillThumbs(root);
  root.querySelectorAll("[data-pane]").forEach(b=>b.onclick=()=>openPane(b.dataset.pane));
}
function renderHome(){
  if(!P.name){ onboarding(); }
  const learned=learnedCountries(), lt=longTerm(), due=dueList().length, st=streak();
  const ns=nextStep();
  let h=`<div class="top"><div class="top-row"><div class="hello">שלום${P.name?", "+esc(P.name):""}</div><button class="iconbtn" id="settings" aria-label="הגדרות">${IC.gear}</button></div>
   <div class="stats"><button class="stat" id="st1"><b>${learned}<small style="font-size:13px;opacity:.7">/${TOTAL}</small></b><span>מדינות נלמדו ${IC.chev}</span></button><button class="stat" id="st2"><b>${lt}</b><span>ידועות בעל פה ${IC.chev}</span></button><button class="stat" id="st3"><b>${st}${st?" 🔥":""}</b><span>ימים ברצף ${IC.chev}</span></button></div>
   <div class="bar"><i style="width:${learned/TOTAL*100}%"></i></div>${window.PWA?`<button class="bkline" id="bkline">${IC.cloud}<span>${esc(backupText())}</span></button>`:""}</div><div class="wrap">`;
  // the one main action: continue a stopped round, or the next step
  const ss=homeSession(), nStop=sessionList().length;
  if(ss){ const done=Object.keys(ss.first||{}).length;
    h+=`<div class="next"><div class="lbl">עצרת באמצע</div><h2>${esc(sessionLabel(ss))}</h2><p>עברת ${done} מתוך ${ss.items.length}. ממשיכים בדיוק מאותה נקודה.</p><button class="btn" id="goresume">להמשיך</button></div>`; }
  else h+=`<div class="next"><div class="lbl">הצעד הבא שלכם</div><h2>${ns.title}</h2><p>${ns.why}</p><button class="btn" id="gonext">יאללה</button></div>`;
  // four cards
  const dk=dayKey(), dr=P.daily&&P.daily[dk], LK=chunkDone("s0")&&dailyLock(dk), m=window.PWA&&P.pair?P.mate:null, mt=m&&m.daily&&m.daily[dk];
  const dOpen=!!dailyItems(dayKey()).length;
  const dailySub=!chunkDone("s0")?"נפתח אחרי שלב 1":LK?"נעול כרגע":!dr&&!dOpen?"מחכה לאזור ששניכם סיימתם":dr?`היום: ${dr.score}/${[...dr.grid].filter(c=>c==="🟩"||c==="🟥").length}`:"עוד לא שיחקת היום";
  const dailySub2=m?(mt&&dr?`${esc(partnerName())}: ${mt.score}`:mt?`${esc(partnerName())} כבר שיחק/ה`:`${esc(partnerName())}: עוד לא`):"";
  const pathCur=ss?"":(ns.kind==="chunk"?ns.title:"");
  const wl=weakList().length;
  const card=(k,icon,color,title,sub,sub2,badge,hot)=>`<button class="hcard${hot?" hot":""}" data-pane="${k}"><span class="ico" style="background:${color}">${icon}</span><b>${title}</b><span class="s1">${sub}</span>${sub2?`<span class="s2">${sub2}</span>`:""}${badge?`<span class="badge">${badge}</span>`:""}</button>`;
  h+=`<div class="hgrid">
    ${card("daily",LK?IC.lock:IC.cal,"var(--ok)","האתגר היומי",dailySub,dailySub2,"",chunkDone("s0")&&!dr&&!LK&&dOpen)}
    ${card("path",IC.globe,"var(--navy)","המסלול שלי",`${learned}/${TOTAL} מדינות`,pathCur?esc(pathCur):"","")}
    ${card("practice",IC.repeat,"var(--me)","חזרה ותרגול",due?`${due} לחזרה היום`:"אין חזרות להיום",[nStop?`${nStop} ${nStop===1?"סבב עצור":"סבבים עצורים"}`:"",wl>=3?`${wl} בעייתיות`:""].filter(Boolean).join(" · "),due?String(due):"",due>0)}
    ${card("tests",IC.flag,"var(--accent)","מבחנים","מבחני יבשות ומפה עיוורת",(()=>{ const p=CONT_ORDER.filter(c=>hasExam(c)&&examPassed(c)).length; return p?`עברת ${p}`:""; })(),"")}
  </div>`;
  const iOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
  const standalone=navigator.standalone||matchMedia("(display-mode: standalone)").matches;
  if(window.PWA&&iOS&&!standalone){ const other=/CriOS|FxiOS|EdgiOS/.test(navigator.userAgent);
    h+=`<div class="notes">${note(IC.phone,"var(--navy)","למסך מלא באייפון",`${other?"פתחו את הקישור ב-Safari (לא בכרום), ואז: ":""}כפתור השיתוף, ואז "הוספה למסך הבית". פותחים רק מהאייקון.`)}</div>`; }
  h+=`<p class="foot" id="foot"></p></div>`;
  $("home").innerHTML=h; mountGlobe();
  updFoot();
  if($("gonext")) $("gonext").onclick=()=>go(ns);
  $("settings").onclick=settings; if($("bkline")) $("bkline").onclick=()=>backupSheet();
  $("st1").onclick=learnedSheet; $("st2").onclick=knownSheet; $("st3").onclick=streakSheet;
  bindAll($("home"));
  if(paneOpen) renderPane();
}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

function onboarding(){
  $("modal").dataset.sticky="1";
  sheet(`<div class="big">🗺️</div><h2>בואו נלמד לקרוא מפה עיוורת</h2>
  <p>המטרה: להסתכל על מפת עולם בלי שמות, ולדעת מה כל דבר. כך זה עובד:</p>
  <ul>
   <li><b>שלב 1</b> – יבשות ואוקיינוסים. 10 דקות.</li>
   <li><b>שלב 2</b> – ${CHUNKS.filter(c=>c.tier==="K").reduce((a,c)=>a+c.items.length,0)} המדינות המוכרות, יבשת אחרי יבשת, בחבילות קטנות לפי אזור.</li>
   <li><b>שלב 3</b> – ${CHUNKS.filter(c=>c.tier==="H").reduce((a,c)=>a+c.items.length,0)} הקטנות והנידחות: מיקרו-מדינות, איים, מובלעות.</li>
   <li><b>שלב 4</b> – המפה העיוורת: כל העולם, בלי עזרה.</li>
  </ul>
  <p>כל חבילה עוברת 4 שלבים, מהקל לקשה: <b>חקירה ← זיהוי ← איתור ← שליפה</b>. וחזרה יומית קצרה דואגת שמה שלמדתם לא יישכח.</p>
  <p>אתם לא צריכים לזכור את כל זה – במסך הראשי תמיד יחכה לכם <b>"הצעד הבא"</b>.</p>
  <input class="intro-name" id="nm" placeholder="איך קוראים לך?" maxlength="20">
  <button class="btn" id="m1">בואו נתחיל</button>`);
  $("m1").onclick=()=>{ const n=$("nm").value.trim(); if(!n){ $("nm").focus(); return; } P.name=n; save(); delete $("modal").dataset.sticky; closeSheet(); renderHome(); };
}

/* =============================== PAIR SYNC (Firebase Firestore, REST) ===============================
   Each phone writes one small document: rooms/<pair code>/players/<device id> – name, progress
   summary and the last 60 daily-challenge results – and reads the others in the same room.
   Only in the installed (GitHub) app; offline it just keeps working and syncs on the next open. */
const FB={project:"worldmap-46066",key:"AIzaSyA2YO7vMMAyW2KyBZHQOjoeA6e_2hoAJJg"};
const FB_BASE="https://firestore.googleapis.com/v1/projects/"+FB.project+"/databases/(default)/documents";
const pairOn=()=>!!(window.PWA&&P.pair);
function toFS(v){
  if(typeof v==="string") return {stringValue:v};
  if(typeof v==="number") return Number.isInteger(v)?{integerValue:String(v)}:{doubleValue:v};
  if(typeof v==="boolean") return {booleanValue:v};
  if(v&&typeof v==="object"){ const f={}; for(const k in v) f[k]=toFS(v[k]); return {mapValue:{fields:f}}; }
  return {nullValue:null};
}
function fromFS(x){
  if(!x) return null;
  if("stringValue" in x) return x.stringValue; if("integerValue" in x) return +x.integerValue; if("doubleValue" in x) return +x.doubleValue;
  if("booleanValue" in x) return x.booleanValue; if("mapValue" in x){ const o={}, f=x.mapValue.fields||{}; for(const k in f) o[k]=fromFS(f[k]); return o; }
  return null;
}
function mySummary(){
  const days=Object.keys(P.daily||{}).sort().slice(-60), daily={};
  for(const d of days){ daily[d]={score:P.daily[d].score,grid:P.daily[d].grid}; if(P.daily[d].v) daily[d].v=P.daily[d].v; }
  const ns=nextStep();
  const unlock={}; Object.keys(P.unlock||{}).sort().slice(-10).forEach(k=>unlock[k]=1);
  const chunks={}; for(const k in P.chunks) if(P.chunks[k]) chunks[k]=P.chunks[k];
  const exams={}; for(const k in P.exams) exams[k]={pass:!!P.exams[k].pass,best:P.exams[k].best||0};
  const known={}; COUNTRIES.forEach(id=>{ if(P.srs[id]&&P.srs[id].b>=4) known[id]=1; });
  return {name:P.name||"",learned:learnedCountries(),longTerm:longTerm(),streak:streak(),stage:ns.title||"",daily,unlock,
    chunks,exams,known,weakN:weakList().length,days:(P.days||[]).length,dpool:P.dpool&&P.dpool.day===dayKey()?P.dpool:{day:"",chunks:""}};
}
let pairPushed="", pairBusy=false, pairT=null;
async function pairPush(force){
  if(!pairOn()||pairBusy) return; P.pid=P.pid||("d"+Math.random().toString(36).slice(2,10));
  const sum=mySummary(), sig=JSON.stringify(sum); if(!force&&sig===pairPushed) return;
  pairBusy=true;
  try{
    const fields={}; for(const k in sum) fields[k]=toFS(sum[k]); fields.updated=toFS(Date.now());
    const r=await fetch(FB_BASE+"/rooms/"+encodeURIComponent(P.pair)+"/players/"+P.pid+"?key="+FB.key,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({fields})});
    if(r.ok){ pairPushed=sig; P.pairErr=null; } else P.pairErr="שגיאה "+r.status;
  }catch(e){ P.pairErr="אין חיבור"; }
  pairBusy=false;
}
async function pairPull(){
  if(!pairOn()) return;
  try{
    const r=await fetch(FB_BASE+"/rooms/"+encodeURIComponent(P.pair)+"/players?key="+FB.key+"&pageSize=20"+SUM_MASK);
    if(!r.ok){ P.pairErr="שגיאה "+r.status; return; }
    const j=await r.json(); const others=(j.documents||[]).map(d=>{ const o={}; for(const k in (d.fields||{})) o[k]=fromFS(d.fields[k]); o.id=d.name.split("/").pop(); return o; }).filter(o=>o.id!==P.pid&&o.kind!=="backup"&&!/-bk$/.test(o.id));
    others.sort((a,b)=>(b.updated||0)-(a.updated||0));
    P.mate=others[0]||null; P.mateAt=Date.now(); P.pairErr=null;
    try{ localStorage.setItem(KEY,JSON.stringify(P)); }catch(e){}
    if(!$("home").classList.contains("hidden")&&$("modal").classList.contains("hidden")) renderHome();
  }catch(e){ P.pairErr="אין חיבור"; }
}
async function pairSync(){ await pairPush(); await pairPull(); backupNow(); }
const SUM_MASK=["name","learned","longTerm","streak","stage","daily","unlock","chunks","exams","known","weakN","days","dpool","updated","kind"].map(f=>"&mask.fieldPaths="+f).join("");

/* ---------- daily backup to Firebase, one per player ----------
   Once a day (on opening the app) the whole progress of this phone is saved as its own document,
   rooms/<pair code>/players/<device id>-bk. Settings → גיבוי shows it, can back up now, and can restore. */
function bkPayload(){ const o={...P}; delete o.mate; delete o.mateAt; delete o.pairErr; delete o.bkErr; return JSON.stringify(o); }
let bkBusy=false;
async function backupNow(force){
  if(!pairOn()||bkBusy) return false;
  if(!force&&P.bkAt&&dayKey(new Date(P.bkAt))===dayKey()&&!P.bkErr) return false;
  P.pid=P.pid||("d"+Math.random().toString(36).slice(2,10));
  bkBusy=true; const at=Date.now();
  try{
    const fields={kind:toFS("backup"),name:toFS(P.name||""),at:toFS(at),data:toFS(bkPayload())};
    const r=await fetch(FB_BASE+"/rooms/"+encodeURIComponent(P.pair)+"/players/"+P.pid+"-bk?key="+FB.key,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({fields})});
    if(r.ok){ P.bkAt=at; P.bkErr=null; } else P.bkErr="שגיאה "+r.status;
  }catch(e){ P.bkErr="אין חיבור"; }
  bkBusy=false; try{ localStorage.setItem(KEY,JSON.stringify(P)); }catch(e){}
  updBackupLine(); return !P.bkErr;
}
function whenAt(t){ const d=new Date(t), hm=String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");
  const k=dayKey(d), y=new Date(); y.setDate(y.getDate()-1);
  return k===dayKey()?"היום ב-"+hm:k===dayKey(y)?"אתמול ב-"+hm:d.getDate()+"."+(d.getMonth()+1)+" ב-"+hm; }
function backupText(){
  if(!P.pair) return "אין גיבוי – צריך קוד זוג";
  if(P.bkErr&&!P.bkAt) return "הגיבוי עוד לא הצליח ("+P.bkErr+")";
  if(!P.bkAt) return "מגבה…";
  return "גיבוי אחרון בוצע "+whenAt(P.bkAt)+(P.bkErr?" · הניסיון האחרון נכשל":"");
}
function updBackupLine(){ const b=$("bkline"); if(b) b.querySelector("span").textContent=backupText(); }
async function listBackups(){
  const r=await fetch(FB_BASE+"/rooms/"+encodeURIComponent(P.pair)+"/players?key="+FB.key+"&pageSize=20&mask.fieldPaths=kind&mask.fieldPaths=name&mask.fieldPaths=at");
  if(!r.ok) throw r.status; const j=await r.json();
  return (j.documents||[]).map(d=>{ const o={}; for(const k in (d.fields||{})) o[k]=fromFS(d.fields[k]); o.id=d.name.split("/").pop(); return o; })
    .filter(o=>o.kind==="backup").sort((a,b)=>(b.at||0)-(a.at||0));
}
async function restoreFrom(id){
  const r=await fetch(FB_BASE+"/rooms/"+encodeURIComponent(P.pair)+"/players/"+id+"?key="+FB.key); if(!r.ok) throw r.status;
  const d=await r.json(); const o=JSON.parse(fromFS(d.fields.data)); if(!o||typeof o!=="object"||!o.chunks) throw "bad";
  const pair=P.pair; P=o; P.pair=P.pair||pair; P.pid=id.replace(/-bk$/,""); P.mate=null; delete P.bkErr; fixP(); save();
}
function backupSheet(autoOffer){
  if(!pairOn()){ pairSheet(); return; }
  sheet(`<h2>${autoOffer?"נמצא גיבוי":"גיבוי"}</h2><p style="font-size:14.5px">${autoOffer?"במכשיר הזה עוד אין התקדמות, אבל יש גיבוי עם אותו קוד זוג. לשחזר?":"פעם ביום, כשפותחים את האפליקציה, כל ההתקדמות של הטלפון הזה נשמרת בענן. לכל אחד מכם גיבוי משלו.<br><b>"+esc(backupText())+"</b>"}</p>
    ${autoOffer?"":`<button class="btn" id="bk1">לגבות עכשיו</button><div class="gap"></div>`}<div id="bklist"><p style="font-size:13.5px;color:var(--muted)">טוען גיבויים…</p></div><div class="gap"></div><button class="btn sec" id="m0">סגירה</button>`);
  $("m0").onclick=closeSheet;
  if($("bk1")) $("bk1").onclick=async()=>{ $("bk1").textContent="מגבה…"; const ok=await backupNow(true); $("bk1").textContent=ok?"✓ גובה "+whenAt(P.bkAt):"לא הצלחתי – "+(P.bkErr||"נסו שוב"); };
  listBackups().then(list=>{ const box=$("bklist"); if(!box) return;
    if(!list.length){ box.innerHTML=`<p style="font-size:13.5px;color:var(--muted)">עוד אין גיבויים בענן.</p>`; return; }
    box.innerHTML=`<p style="font-size:13.5px;margin:4px 0 8px"><b>שחזור</b> – מחליף את ההתקדמות שבמכשיר הזה:</p>`+list.map(b=>`<button class="btn sec" data-rid="${esc(b.id)}" style="margin-bottom:8px">${esc(b.name||"ללא שם")}${b.id===P.pid+"-bk"?" (המכשיר הזה)":""} · ${esc(whenAt(b.at))}</button>`).join("");
    box.querySelectorAll("[data-rid]").forEach(btn=>btn.onclick=()=>{
      sheet(`<h2>לשחזר מהגיבוי?</h2><p>ההתקדמות שבמכשיר הזה תוחלף בגיבוי של <b>${esc(btn.textContent)}</b>. אי אפשר לבטל.</p><button class="btn" id="a1">כן, לשחזר</button><div class="gap"></div><button class="btn sec" id="a2">ביטול</button>`);
      $("a2").onclick=closeSheet;
      $("a1").onclick=async()=>{ $("a1").textContent="משחזר…"; try{ await restoreFrom(btn.dataset.rid); closeSheet(); renderHome(); toastHome("✓ ההתקדמות שוחזרה מהגיבוי"); pairSync(); }catch(e){ $("a1").textContent="לא הצלחתי לשחזר – נסו שוב"; } };
    });
  }).catch(()=>{ const box=$("bklist"); if(box) box.innerHTML=`<p style="font-size:13.5px;color:#d93a3a">אין חיבור לענן כרגע.</p>`; });
}
/* a phone with no progress that joins a pair code: offer its backup if there is one */
async function offerRestore(){
  if(!pairOn()||Object.keys(P.chunks||{}).some(k=>P.chunks[k])) return;
  try{ const list=await listBackups(); if(list.length&&$("modal").classList.contains("hidden")) backupSheet(true); }catch(e){}
}
function schedulePairPush(){ if(!pairOn()) return; clearTimeout(pairT); pairT=setTimeout(pairPush,2500); }
function agoText(t){ if(!t) return ""; const m=Math.round((Date.now()-t)/60000); return m<2?"עכשיו":m<60?"לפני "+m+" דק'":m<1440?"לפני "+Math.round(m/60)+" שע'":"לפני "+Math.round(m/1440)+" ימים"; }
function mateCard(){
  if(!window.PWA) return "";
  const pn=esc(partnerName());
  if(!P.pair) return `<div class="review" style="background:#f3effb;border-color:#d8cdf0"><span style="font-size:24px">👫</span><span class="t"><b>לראות את התוצאות של ${pn}</b><br>מחברים את שני הטלפונים בקוד זוג</span><button id="gopair" style="background:#6b4fbb;color:#fff">לחבר</button></div>`;
  const m=P.mate;
  if(!m) return `<div class="review" style="background:#f3effb;border-color:#d8cdf0"><span style="font-size:24px">👫</span><span class="t"><b>${pn}</b><br>${P.pairErr?esc(P.pairErr)+" · ":""}מחכה לחיבור של ${pn} עם אותו קוד (<b>${esc(P.pair)}</b>)</span></div>`;
  const dk=dayKey(), mine=P.daily&&P.daily[dk], theirs=m.daily&&m.daily[dk];
  let today;
  if(theirs&&mine) today=`היום: <b>${theirs.score}/${[...theirs.grid].filter(c=>c==="🟩"||c==="🟥").length}</b> <span style="letter-spacing:1px">${esc(theirs.grid)}</span>`;
  else if(theirs) today=`כבר שיחק/ה היום – התוצאה תיחשף אחרי שתשחק/י`;
  else today=`עוד לא שיחק/ה היום`;
  const [me,them,tie]=h2hCount(m);
  const h2h=(me+them+tie)?`ראש בראש: אני <b>${me}</b> · ${pn} <b>${them}</b>${tie?" · תיקו "+tie:""}`:"ראש בראש: עוד אין ימים משותפים";
  return `<div class="review" style="background:#f3effb;border-color:#d8cdf0;align-items:flex-start"><span style="font-size:24px">👫</span><span class="t" style="line-height:1.55"><b>${pn}</b> <small style="color:#6b7682">· עודכן ${agoText(m.updated)}</small><br>🗓️ ${today}<br>⚔️ ${h2h}<br>🗺️ ${m.learned||0}/${TOTAL} מדינות · ${m.longTerm||0} בעל פה · ${m.streak||0} ימים ברצף<br><small style="color:#6b7682">${esc(m.stage||"")}</small></span></div>`;
}
function pairSheet(){
  sheet(`<h2>קוד זוג</h2><p style="font-size:14.5px">שניכם מכניסים <b>אותו קוד</b> (לפחות 6 תווים, מילה שתמציאו). מרגע זה כל אחד רואה במסך הראשי את התוצאות של השני: האתגר היומי, ראש בראש וההתקדמות.<br><small>מי שיודע את הקוד יכול לראות את התוצאות – לא לשים בו מידע אישי.</small></p>
    <input class="intro-name" id="pc" maxlength="30" placeholder="למשל: shoshi2026" autocomplete="off" autocapitalize="off">
    <button class="btn" id="a1">שמירה וחיבור</button><div class="gap"></div>${P.pair?'<button class="btn sec" id="a3" style="color:#d93a3a">ניתוק</button><div class="gap"></div>':''}<button class="btn sec" id="a2">ביטול</button>`);
  $("pc").value=P.pair||"";
  $("a2").onclick=closeSheet;
  if($("a3")) $("a3").onclick=()=>{ P.pair=null; P.mate=null; save(); closeSheet(); renderHome(); };
  $("a1").onclick=()=>{ const v=$("pc").value.trim().toLowerCase().replace(/[\/\s]+/g,"-");
    if(v.length<6){ $("pc").style.borderColor="#d93a3a"; $("a1").textContent="לפחות 6 תווים"; return; }
    P.pair=v; P.mate=null; pairPushed=""; save(); closeSheet(); renderHome(); offerRestore().then(pairSync); };
}
/* ---------- detail windows for the three numbers on the home screen ---------- */
function chipList(ids,cls){ return `<div class="mistakes" style="margin-bottom:12px">${ids.map(id=>`<span class="${cls||"okc"}">${esc(ITEMS[id].he)}</span>`).join("")}</div>`; }
function learnedSheet(){
  let h=`<h2>מדינות נלמדו · ${learnedCountries()}/${TOTAL}</h2><p>מדינה נחשבת "נלמדה" כשסיימת את כל 4 השלבים של החבילה שלה.</p>`;
  for(const c of CONT_ORDER){
    const all=COUNTRIES.filter(id=>ITEMS[id].cont===c), got=all.filter(id=>chunkDone(ITEMS[id].chunk));
    h+=`<p style="margin:10px 0 4px"><b>${CONT[c]}</b> · ${got.length}/${all.length}</p>`+(got.length?chipList(got):`<p style="font-size:13.5px;color:#6b7682;margin:0 0 8px">עוד לא</p>`);
  }
  sheet(h+`<button class="btn sec" id="m0">סגירה</button>`); $("m0").onclick=closeSheet;
}
function whenText(d){ const n=Math.ceil((d-Date.now())/DAY); return n<=0?"היום":n===1?"מחר":"בעוד "+n+" ימים"; }
function knownSheet(){
  const ids=COUNTRIES.filter(id=>P.srs[id]);
  const known=ids.filter(id=>P.srs[id].b>=4), onway=ids.filter(id=>P.srs[id].b<4);
  let h=`<h2>ידועות בעל פה · ${known.length}</h2>
    <p>אחרי שמסיימים חבילה, המדינות שלה חוזרות בחזרה היומית: <b>מחר</b>, <b>עוד 3 ימים</b> ו<b>עוד שבוע</b>. מדינה שענית עליה נכון בשלוש הפעמים האלה – <b>ידועה בעל פה</b>. טעות מחזירה אותה להתחלה.</p>`;
  h+=`<p style="margin:10px 0 4px"><b>✅ ידועות בעל פה</b></p>`+(known.length?chipList(known):`<p style="font-size:13.5px;color:#6b7682;margin:0 0 8px">עוד אין – זה לוקח לפחות 11 יום מסיום חבילה.</p>`);
  for(const left of [1,2,3]){
    const g=onway.filter(id=>4-P.srs[id].b===left).sort((a,b)=>P.srs[a].d-P.srs[b].d); if(!g.length) continue;
    h+=`<p style="margin:10px 0 4px"><b>⏳ ${left===1?"עוד חזרה אחת":"עוד "+left+" חזרות"}</b> (${g.length})</p><div class="mistakes" style="margin-bottom:12px">${g.map(id=>`<span class="okc" style="background:#fff4d6;color:#7a5a00">${esc(ITEMS[id].he)} · ${whenText(P.srs[id].d)}</span>`).join("")}</div>`;
  }
  sheet(h+`<button class="btn sec" id="m0">סגירה</button>`); $("m0").onclick=closeSheet;
}
function streakSheet(){
  const st=streak();
  sheet(`<h2>ימים ברצף · ${st}</h2><p>כמה ימים ברציפות סיימת לפחות סבב אחד – תרגול, חזרה, מבחן או האתגר היומי. יום בלי סבב מאפס את הרצף.</p><p>${st?"כדי לשמור על הרצף – לסיים היום לפחות סבב אחד.":"סיים/י סבב אחד היום כדי להתחיל רצף."}</p><button class="btn sec" id="m0">סגירה</button>`);
  $("m0").onclick=closeSheet;
}
/* ---------- the other side's progress, in detail (next to mine) ---------- */
function mateSheet(){
  const m=P.mate; if(!m) return; const pn=esc(partnerName());
  const mc=m.chunks||{}, me=P.chunks||{}, mex=m.exams||{};
  const dd=(lv,cls)=>`<span class="dots ${cls}">${[1,2,3,4].map(k=>`<i class="${k<=lv?"on":""}"></i>`).join("")}</span>`;
  const crow=c=>`<div class="mrow"><span class="nm">${esc(c.title)}<small>${c.items.length} ${c.id==="s0"?"פריטים":"מדינות"}</small></span>${dd(mc[c.id]||0,"mate")}${dd(me[c.id]||0,"me")}</div>`;
  const erow=cont=>{ const e=mex["ex_"+cont], mine=P.exams["ex_"+cont];
    const f=(x)=>x?(x.pass?`<b style="color:var(--ok)">✓ ${x.best}%</b>`:`${x.best}%`):"–";
    return `<div class="mrow ex"><span class="nm">מבחן ${CONT[cont]}</span><span class="ev mate">${f(e)}</span><span class="ev me">${f(mine)}</span></div>`; };
  const tile=(v,l)=>`<div class="mt"><b>${v}</b><span>${l}</span></div>`;
  let h=`<h2>ההתקדמות של ${pn}</h2><p style="font-size:13.5px;color:var(--muted);margin-bottom:10px">עודכן ${agoText(m.updated)}${m.stage?" · עכשיו ב: "+esc(m.stage):""}</p>
    <div class="mtiles">${tile((m.learned||0)+"<small>/"+TOTAL+"</small>","מדינות נלמדו")}${tile(m.longTerm||0,"בעל פה")}${tile(m.streak||0,"ימים ברצף")}${tile(m.weakN||0,"בעייתיות")}</div>
    <div class="mlegend"><span><i style="background:var(--mate)"></i>${pn}</span><span><i style="background:var(--me)"></i>אני</span></div>`;
  h+=`<h4 class="mh">שלב 1 · יסודות</h4>${crow(CH.s0)}`;
  h+=`<h4 class="mh">שלב 2 · המדינות המוכרות</h4>`;
  for(const cont of CONT_ORDER){ h+=`<div class="mcont">${CONT[cont]}</div>`+chunksOf(cont,"K").map(crow).join("")+(hasExam(cont)?erow(cont):""); }
  h+=`<h4 class="mh">שלב 3 · הקטנות והנידחות</h4>`;
  for(const cont of CONT_ORDER){ const l=chunksOf(cont,"H"); if(l.length) h+=`<div class="mcont">${CONT[cont]}</div>`+l.map(crow).join(""); }
  h+=`<h4 class="mh">בונוסים</h4>${crow(CH.seaB)}${crow(CH.ukB)}`;
  const kn=Object.keys(m.known||{}).filter(id=>ITEMS[id]);
  h+=`<h4 class="mh">ידועות בעל פה אצל ${pn} (${kn.length})</h4>`+(kn.length?chipList(kn.sort((a,b)=>ITEMS[a].he.localeCompare(ITEMS[b].he,"he"))):`<p style="font-size:13.5px;color:var(--muted)">עוד אין.</p>`);
  sheet(h+`<div class="gap"></div><button class="btn sec" id="m0">סגירה</button>`); $("m0").onclick=closeSheet;
}
function settings(){
  sheet(`<h2>הגדרות וגיבוי</h2>
  <p style="font-size:14px">${cloudState==="cloud"?"ההתקדמות נשמרת בחשבון שלך ומסתנכרנת בין מכשירים. קוד גיבוי הוא רשת ביטחון נוספת.":"ההתקדמות שמורה בדפדפן במכשיר הזה. כדי לגבות או להעביר למכשיר אחר: מעתיקים את הקוד ושומרים אותו (למשל בהודעה לעצמכם)."}</p>
  <button class="btn sec" id="exp">העתקת קוד גיבוי</button><div class="gap"></div>
  <textarea id="impt" placeholder="להדביק כאן קוד גיבוי לשחזור"></textarea><div class="gap"></div>
  <button class="btn sec" id="imp">שחזור מקוד</button><div class="gap"></div>
  <button class="btn sec" id="how">איך האפליקציה עובדת?</button><div class="gap"></div>
  <button class="btn sec" id="ren">שינוי שם</button><div class="gap"></div>
  ${window.PWA?`<button class="btn sec" id="bkb">גיבוי בענן · ${esc(backupText())}</button><div class="gap"></div>`:""}
  ${window.PWA?`<button class="btn sec" id="pairb">👫 קוד זוג${P.pair?" ("+esc(P.pair)+")":""}</button><div class="gap"></div>`:""}
  <button class="btn sec" id="ptn">שם בן/בת הזוג באתגר היומי (${esc(partnerName())})</button><div class="gap"></div>
  <button class="btn sec" id="rst" style="color:#d93a3a">איפוס כל ההתקדמות</button><div class="gap"></div>
  <button class="btn" id="m0">סגירה</button>`);
  $("m0").onclick=closeSheet;
  $("exp").onclick=()=>{ const code=btoa(unescape(encodeURIComponent(JSON.stringify(P)))); $("impt").value=code; $("impt").select();
    const done=()=>{$("exp").textContent="✓ הועתק – שמרו אותו במקום בטוח";};
    if(navigator.clipboard) navigator.clipboard.writeText(code).then(done,()=>{$("exp").textContent="הקוד מופיע למטה – העתיקו ידנית";}); else $("exp").textContent="הקוד מופיע למטה – העתיקו ידנית"; };
  $("imp").onclick=()=>{ try{ const o=JSON.parse(decodeURIComponent(escape(atob($("impt").value.trim())))); if(!o||typeof o!=="object"||!o.chunks) throw 0; P=o; fixP(); save(); closeSheet(); renderHome(); toastHome("✓ ההתקדמות שוחזרה"); }catch(e){ $("imp").textContent="הקוד לא תקין"; } };
  $("how").onclick=()=>{ P.name=P.name; closeSheet(); const n=P.name; P.name=""; onboarding(); P.name=n; $("nm").value=n; };
  $("ren").onclick=()=>{ sheet(`<h2>שינוי שם</h2><input class="intro-name" id="nn" maxlength="20"><button class="btn" id="a1">שמירה</button><div class="gap"></div><button class="btn sec" id="a2">ביטול</button>`);
    $("nn").value=P.name; $("a2").onclick=closeSheet; $("a1").onclick=()=>{ const n=$("nn").value.trim(); if(n){P.name=n;save();renderHome();} closeSheet(); }; };
  if($("pairb")) $("pairb").onclick=()=>{ closeSheet(); pairSheet(); };
  if($("bkb")) $("bkb").onclick=()=>backupSheet();
  $("ptn").onclick=()=>{ sheet(`<h2>איך לקרוא לבן/בת הזוג?</h2><p style="font-size:14px">מופיע באתגר היומי: "זהות לך ול..."</p><input class="intro-name" id="pn" maxlength="20"><button class="btn" id="a1">שמירה</button><div class="gap"></div><button class="btn sec" id="a2">ביטול</button>`);
    $("pn").value=partnerName(); $("a2").onclick=closeSheet; $("a1").onclick=()=>{ const n=$("pn").value.trim(); if(n){P.partner=n;save();renderHome();} closeSheet(); }; };
  $("rst").onclick=()=>{ sheet(`<h2>לאפס הכול?</h2><p>כל ההתקדמות תימחק מהמכשיר הזה. אי אפשר לבטל.</p><button class="btn" id="a1" style="background:#d93a3a">כן, לאפס</button><div class="gap"></div><button class="btn sec" id="a2">ביטול</button>`);
    $("a1").onclick=()=>{ const n=P.name; P={name:n,chunks:{},exams:{},srs:{},intro:{},days:[],created:Date.now()}; save(); closeSheet(); renderHome(); };
    $("a2").onclick=closeSheet; };
}

// keep the play screen exactly above the on-screen keyboard (map shrinks, panel stays visible)
const VV=window.visualViewport;
// Keyboard opening/closing: keep the play screen above it. The map keeps its zoom; it only
// slides so the marked country stays visible. Small jitters (suggestion bar etc.) are ignored.
let vvT=null;
function fitVV(){
  if(!VV) return; const play=$("play"); if(play.classList.contains("hidden")) return;
  clearTimeout(vvT); vvT=setTimeout(()=>{
    const full=Math.abs(VV.height-window.innerHeight)<2&&VV.offsetTop<1;
    play.style.top=full?"":VV.offsetTop+"px"; play.style.height=full?"":VV.height+"px"; play.style.bottom=full?"":"auto";
    requestAnimationFrame(()=>{ const b=$("mapbox").getBoundingClientRect(); if(!G) return;
      const oldH=H, newH=Math.max(120,b.height); if(Math.abs(newH-oldH)<60) return;
      // keep the same map point at the centre of the (smaller/larger) visible area, same zoom
      const t=d3.zoomIdentity.translate(curT.x,curT.y+(newH-oldH)/2).scale(curT.k);
      H=newH; svg.call(zoom.transform,t);
      if(S&&S.cur&&ITEMS[S.cur]&&isGeo(ITEMS[S.cur])) ensureVisible(S.cur,true);
    });
  },120);
}
if(VV){ VV.addEventListener("resize",fitVV); VV.addEventListener("scroll",fitVV); }
let rz=null;
window.addEventListener("resize",()=>{ clearTimeout(rz); rz=setTimeout(()=>{ if(!$("play").classList.contains("hidden")){ const b=$("mapbox").getBoundingClientRect(); if(Math.abs(b.width-W)>40){ render(); if(curFrame) frameTo(curFrame,true);} } },250); });

try{ if(location.hash==="#play"||location.hash==="#pane") history.replaceState(null,"",location.pathname+location.search); }catch(e){}
renderHome();
cloudInit();
pairSync();
window.__app={get P(){return P;},startStudy,startWeak,startDaily,dailyItems,weakList,seaAt,ITEMS,CHUNKS,FEAT,matchName,oceanAt,startChunk,startExam,startWorld,startQuick,startReview,get S(){return S;},nextStep,dailyChunks,dayKey,h2hCount,pairSheet,save,backupNow};
})();
