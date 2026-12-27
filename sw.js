// À chaque version : incrémenter V (et APP_V dans app.js) pour que les téléphones reçoivent la mise à jour.
const V='oikoumania-v6-1';
const FILES=['./','index.html','style.css','app.js','arbre.js','carte.js','carte.json','questions.json','taxonomie.json','manifest.webmanifest','icone.svg','icone-192.png','icone-512.png','polices/bricolage-grotesque.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
// Les autres jeux partagent le même domaine : ne supprimer que les anciens caches d'Oikoumania.
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('oikoumania-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
// Réseau d'abord (pour recevoir les nouvelles questions), cache en secours hors ligne.
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{
    if(r.ok){const c=r.clone();e.waitUntil(caches.open(V).then(x=>x.put(e.request,c)))}
    return r;
  }).catch(()=>caches.open(V).then(c=>c.match(e.request))));
});
