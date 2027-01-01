/* Service worker: tiene l'app sul telefono per l'uso senza rete */
const CACHE='tab-aria-v1.10.0';
const FILES=['./','index.html','style.css','app.js','tecnico.js','impianto.js','calc.js','db.js','guida.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','lib/xlsx.full.min.js','lib/jszip.min.js','lib/pdf.min.js','lib/pdf.worker.min.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
 e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(res=>{if(res.ok&&new URL(e.request.url).origin===location.origin){const c=res.clone();caches.open(CACHE).then(x=>x.put(e.request,c))}return res}).catch(()=>caches.match('index.html'))))});
