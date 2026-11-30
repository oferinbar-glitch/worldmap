// Builds topo.json (countries) and uk.json (UK constituent countries).
// Base: Natural Earth 10m via world-atlas. Big countries are simplified; every border/coast arc
// that touches a small country keeps full detail, so micro-states have real, zoomable borders.
const fs=require("fs");
const tc=require("topojson-client"), ts=require("topojson-server"), tsimp=require("topojson-simplify");
const d3=require("d3");
const M=require("./meta.js");
// Natural Earth 10m admin-0 countries, unquantized (world-atlas's 10m file is quantized to ~400 m,
// which collapses the Vatican and blurs Monaco/San Marino).
const SRC="ne10.geojson";
const ne=JSON.parse(fs.readFileSync(SRC));
const RENAME={"North Macedonia":"Macedonia"};
ne.features.forEach(f=>{ const n=f.properties.NAME; f.properties={name:RENAME[n]||n}; });
const topo=ts.topology({c:ne});
const geoms=topo.objects.c.geometries;
const drop=new Set(M.DROP||[]);

const countryCont={};
for(const [id,cont,tier,title,mem] of M.CHUNKS) for(const n of mem){ if(countryCont[n]) throw "dup "+n; countryCont[n]=cont; }
const names=new Set(geoms.map(g=>g.properties.name));
for(const n in countryCont){ if(!M.HE[n]) throw "noHE "+n; if(!names.has(n)) throw "missing geom "+n; }

const groups={};
for(const g of geoms){
  let n=g.properties.name; if(drop.has(n)) continue; if(M.MERGE[n]) n=M.MERGE[n];
  if(!countryCont[n] && !M.TERR[n]) { console.log("UNHANDLED",n); continue; }
  (groups[n]=groups[n]||[]).push(g);
}
const feats=[];
for(const n in groups){
  const geom=groups[n].length===1? tc.feature(topo,groups[n][0]).geometry : tc.merge(topo,groups[n]);
  feats.push({type:"Feature",properties:{k:n,t:countryCont[n]?"c":"t"},geometry:geom});
}
let out=ts.topology({w:{type:"FeatureCollection",features:feats}});
out=tsimp.presimplify(out);
// protect arcs of small features (area threshold in steradians; ~ 5,000 km² ≈ 1.2e-4 sr)
const SMALL=+(process.env.SMALL||2.2e-5); // ≈ 900 km²
const protectedArcs=new Set();
const arcIdx=a=>a<0?~a:a;
function walk(arcs,f){ if(typeof arcs[0]==="number") arcs.forEach(a=>f(arcIdx(a))); else arcs.forEach(x=>walk(x,f)); }
let nSmall=0;
for(const g of out.objects.w.geometries){
  let area=d3.geoArea(tc.feature(out,g)); if(area>2*Math.PI) area=4*Math.PI-area; // ring winding
  if(area<SMALL){ nSmall++; walk(g.arcs,i=>protectedArcs.add(i)); }
}
for(const i of protectedArcs) for(const p of out.arcs[i]) p[2]=Infinity;
const KEEP=+(process.env.KEEP||0.04); // fraction of ordinary points kept
const thr=tsimp.quantile(out,KEEP);
out=tsimp.simplify(out,thr);
out=tc.quantize(out,4e6);
fs.writeFileSync("topo.json",JSON.stringify(out));
console.log("small features",nSmall,"protected arcs",protectedArcs.size,"topo bytes",fs.statSync("topo.json").size,"features",feats.length);

// UK constituent countries (Natural Earth 10m map units)
const ukfc=JSON.parse(fs.readFileSync("uk.geojson"));
let uk=ts.topology({u:ukfc}); uk=tsimp.presimplify(uk); uk=tsimp.simplify(uk,tsimp.quantile(uk,0.12)); uk=tc.quantize(uk,1e6);
fs.writeFileSync("uk.json",JSON.stringify(uk)); console.log("uk bytes",fs.statSync("uk.json").size);

// Seas bonus (Natural Earth 50m marine polygons, merged per sea)
const marine=JSON.parse(fs.readFileSync("marine50.geojson"));
const want={}; for(const id in M.SEAS) for(const n of M.SEAS[id][1]) want[n]=id;
const mfeat=marine.features.filter(f=>want[f.properties.name]).map(f=>({type:"Feature",properties:{k:want[f.properties.name]},geometry:f.geometry}));
for(const id in M.SEAS) if(!mfeat.some(f=>f.properties.k===id)) throw "sea missing "+id;
let st=ts.topology({m:{type:"FeatureCollection",features:mfeat}});
const byK={}; st.objects.m.geometries.forEach(g=>(byK[g.properties.k]=byK[g.properties.k]||[]).push(g));
const sfeat=Object.keys(byK).map(k=>({type:"Feature",properties:{k},geometry:tc.merge(st,byK[k])}));
let sea=ts.topology({s:{type:"FeatureCollection",features:sfeat}}); sea=tsimp.presimplify(sea); sea=tsimp.simplify(sea,tsimp.quantile(sea,0.25)); sea=tc.quantize(sea,1e5);
fs.writeFileSync("seas.json",JSON.stringify(sea)); console.log("seas bytes",fs.statSync("seas.json").size);
