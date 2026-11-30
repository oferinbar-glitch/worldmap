const fs=require("fs");const M=require("./meta.js");
const pwa=process.argv.includes("--pwa");
let t=fs.readFileSync("template.html","utf8");
const data={topo:JSON.parse(fs.readFileSync("topo.json")),uk:JSON.parse(fs.readFileSync("uk.json")),seas:JSON.parse(fs.readFileSync("seas.json")),seaMeta:M.SEAS,chunks:M.CHUNKS,he:M.HE,terr:M.TERR};
const parts={D3:fs.readFileSync("node_modules/d3/dist/d3.min.js","utf8"),TOPOJSON:fs.readFileSync("node_modules/topojson-client/dist/topojson-client.min.js","utf8"),DATA:JSON.stringify(data),APP:fs.readFileSync("app.js","utf8")};
for(const k in parts) t=t.split("/*"+k+"*/").join(parts[k].replace(/<\/script/gi,"<\\/script"));
if(pwa){
  t=t.replace("<script>window.DATA=","<script>window.PWA=1;</script>\n<script>window.DATA=");
  t=t.replace("<title>",'<link rel="manifest" href="manifest.webmanifest">\n<link rel="apple-touch-icon" href="apple-touch-icon.png">\n<link rel="icon" href="icon-192.png">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="מפה עיוורת">\n<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n<title>');
  t=t.replace("</body>","<script>if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});</script>\n</body>");
}
const out=process.argv[2]&&!process.argv[2].startsWith("--")?process.argv[2]:"blind-map.html";
fs.writeFileSync(out,t);console.log(out,"bytes",t.length);
