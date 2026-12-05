// גרסה חדשה תמיד כשיש רשת; עותק שמור כשאין. גופנים (Google Fonts) נשמרים לשימוש בלי רשת.
const CACHE="worldmap-v25", ANIM="worldmap-anim-v1", FONTS="worldmap-fonts-v1";
const CORE=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable-512.png","apple-touch-icon.png"];
self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>Promise.all(CORE.map(u=>c.add(u).catch(()=>{})))))});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!==FONTS&&k!==ANIM).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET")return;
  const u=new URL(e.request.url);
  if(u.hostname==="fonts.googleapis.com"||u.hostname==="fonts.gstatic.com"){
    e.respondWith(caches.open(FONTS).then(c=>c.match(e.request).then(hit=>hit||fetch(e.request).then(res=>{c.put(e.request,res.clone());return res}))));
    return;
  }
  if(u.origin!==location.origin)return;
  // the header globe animation never changes: keep it once, serve it from storage
  if(/(globe\.json|lottie\.min\.js)$/.test(u.pathname)){
    e.respondWith(caches.open(ANIM).then(c=>c.match(e.request).then(hit=>hit||fetch(e.request).then(res=>{if(res.ok)c.put(e.request,res.clone());return res}))));
    return;
  }
  e.respondWith(fetch(e.request,{cache:"no-cache"}).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(e.request,copy))}return res})
    .catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match("./"))));
});
