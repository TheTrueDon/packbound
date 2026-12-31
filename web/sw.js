'use strict';
const CACHE='packbound3-shell-art-051';
const FILES=['./index.html','./assets/style.css','./assets/game.js','./assets/v2.js','./assets/icons-data.js','./assets/art.js','./assets/status.js','./assets/ui.js','./assets/online.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('packbound3-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==self.location.origin)return;
 // Never cache PHP responses, account information or API data.
 if(e.request.mode==='navigate'&&(/\/$|\/index\.html$|\/index\.php$/.test(u.pathname))){
   e.respondWith(fetch(e.request).catch(()=>caches.match('./index.html')));return;
 }
 if(FILES.some(f=>new URL(f,self.registration.scope).href===u.href)){
   e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request)));
 }
});
