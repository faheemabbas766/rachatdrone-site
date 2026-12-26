// Garde seulement la page hors ligne : jamais de panier, commande ou page d'équipe en cache.
const C='hors-ligne-v1';
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.add('/offline.html')).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.mode==='navigate'&&e.request.method==='GET')e.respondWith(fetch(e.request).catch(()=>caches.match('/offline.html')));});
