/* SAMT 8.6 offline shell. Only own static assets are cached; maps and user data are never intercepted or uploaded. */
'use strict';
const VERSION='8.6-a78bad098adc';
const PREFIX='samt-field-shell:'+self.registration.scope+':';
const CACHE=PREFIX+VERSION;
const PATHS=[
  "./gis/as-built.css",
  "./gis/as-built.js",
  "./gis/backup86.js",
  "./gis/cad-command85.js",
  "./gis/cad-pro-core.js",
  "./gis/cad-pro84.js",
  "./gis/column-control.js",
  "./gis/commercial.css",
  "./gis/commercial.js",
  "./gis/concrete-control.css",
  "./gis/concrete-control.js",
  "./gis/fflate.js",
  "./gis/field-core.js",
  "./gis/fieldbook.css",
  "./gis/fieldbook.js",
  "./gis/geotiff.js",
  "./gis/gis.css",
  "./gis/gis.js",
  "./gis/guide-data.js",
  "./gis/guide-notices.js",
  "./gis/guide.css",
  "./gis/guide.js",
  "./gis/i18n-data.js",
  "./gis/i18n.js",
  "./gis/images/layers-2x.png",
  "./gis/images/layers.png",
  "./gis/images/marker-icon-2x.png",
  "./gis/images/marker-icon.png",
  "./gis/images/marker-shadow.png",
  "./gis/landxml-v6.css",
  "./gis/landxml-v6.js",
  "./gis/landxml-v61.css",
  "./gis/landxml-v61.js",
  "./gis/landxml-v62.css",
  "./gis/landxml-v62.js",
  "./gis/layer-manager84.js",
  "./gis/leaflet.css",
  "./gis/leaflet.js",
  "./gis/licenses/NOTICE.txt",
  "./gis/licenses/fflate.txt",
  "./gis/licenses/geotiff.txt",
  "./gis/licenses/leaflet.txt",
  "./gis/licenses/proj4.txt",
  "./gis/licenses/shpjs.txt",
  "./gis/licenses/sql.js.txt",
  "./gis/licenses/vazirmatn.txt",
  "./gis/mini-cad-core.js",
  "./gis/mini-cad.css",
  "./gis/mini-cad.js",
  "./gis/pro-ui.css",
  "./gis/pro-ui.js",
  "./gis/proj4.js",
  "./gis/section-icons.js",
  "./gis/shared-workspace.css",
  "./gis/shared-workspace.js",
  "./gis/shp.min.js",
  "./gis/slab-control.css",
  "./gis/slab-control.js",
  "./gis/sql-asm.js",
  "./gis/tape-area.css",
  "./gis/tape-area.js",
  "./gis/tools86-core.js",
  "./gis/tools86.css",
  "./gis/tools86.js",
  "./gis/workshop-form.css",
  "./gis/workshop-form.js",
  "./gis/workspace84.css",
  "./gis/workspace85.css",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./index.html",
  "./manifest.webmanifest",
  "./pwa.css",
  "./pwa.js"
];
const urls=new Set(PATHS.map(p=>new URL(p,self.registration.scope).href));
const shell=new URL('./index.html',self.registration.scope).href;
const root=new URL(self.registration.scope);
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 try{await cache.addAll([...urls].map(url=>new Request(url,{cache:'reload',credentials:'same-origin'})));}
 catch(err){await caches.delete(CACHE);throw err;}
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith(PREFIX)&&name!==CACHE)await caches.delete(name);
 await self.clients.claim();
})()));
self.addEventListener('message',e=>{if(e.data?.type==='SAMT_ACTIVATE_UPDATE')self.skipWaiting();});
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 const u=new URL(e.request.url);
 if(u.origin!==root.origin)return; // Do not cache external basemap tiles or other services.
 const isHome=e.request.mode==='navigate'&&(u.pathname===root.pathname||u.pathname===new URL(shell).pathname);
 const key=isHome?shell:u.href;
 if(!urls.has(key))return; // Do not intercept arbitrary paths/repositories.
 e.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  const cached=await cache.match(key);
  if(cached)return cached;
  const response=await fetch(e.request);
  if(response.ok&&response.type!=='opaque')await cache.put(key,response.clone());
  return response;
 })());
});
