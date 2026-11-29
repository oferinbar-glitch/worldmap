const fs=require("fs");
const tc=require("topojson-client"), ts=require("topojson-server"), tsimp=require("topojson-simplify");
const d3=require("d3");
const M=require("./meta.js");
const topo=JSON.parse(fs.readFileSync("node_modules/world-atlas/countries-50m.json"));
const geoms=topo.objects.countries.geometries;

const countryCont={}, countryChunk={};
for(const [id,cont,tier,title,mem] of M.CHUNKS) for(const n of mem){ if(countryCont[n]) throw "dup "+n; countryCont[n]=cont; countryChunk[n]=id; }
const names=new Set(geoms.map(g=>g.properties.name));
for(const n in countryCont){ if(!M.HE[n]) throw "noHE "+n; if(!names.has(n) && n!=="Tuvalu") throw "missing geom "+n; }
for(const n in M.HE) if(!countryCont[n]) throw "HE not in chunk "+n;
console.log("countries:",Object.keys(countryCont).length);

// group geometries
const groups={};
for(const g of geoms){
  let n=g.properties.name; if(M.MERGE[n]) n=M.MERGE[n];
  if(!countryCont[n] && !M.TERR[n]) { console.log("UNHANDLED",n); continue; }
  (groups[n]=groups[n]||[]).push(g);
}
const feats=[];
for(const n in groups){
  const geom=groups[n].length===1? tc.feature(topo,groups[n][0]).geometry : tc.merge(topo,groups[n]);
  feats.push({type:"Feature",properties:{k:n,t:countryCont[n]?"c":"t"},geometry:geom});
}
let out=ts.topology({w:{type:"FeatureCollection",features:feats}},1e5);
out=tsimp.presimplify(out);
out=tsimp.simplify(out, tsimp.quantile(out,0.25)); // drop the 25% least important points
out=tc.quantize? out : out;
const q=require("topojson-client").quantize(out,1e5);
fs.writeFileSync("topo.json",JSON.stringify(q));
console.log("topo bytes",fs.statSync("topo.json").size, "features",feats.length);
// UK constituent countries (Natural Earth map units)
const ukfc=JSON.parse(fs.readFileSync("uk.geojson"));
let uk=ts.topology({u:ukfc},1e5); uk=tsimp.presimplify(uk); uk=tsimp.simplify(uk,tsimp.quantile(uk,0.3)); uk=tc.quantize(uk,1e5);
fs.writeFileSync("uk.json",JSON.stringify(uk)); console.log("uk bytes",fs.statSync("uk.json").size);
