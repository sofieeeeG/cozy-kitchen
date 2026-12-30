const CACHE = "little-fridge-shell-v27";
const FILES = ["./","./index.html","./styles.css","./appearance.css","./stage2.css","./app.js","./money.js","./appearance.js","./stage2.js","./feedback.js","./sounds/chew-cc0.mp3","./sounds/boo-cc0.mp3","./manifest.webmanifest","./icon-192.png","./icon-512.png","./fonts/rounded.ttf","./fonts/latin.ttf","./fonts/patrick.ttf","./fonts/kalam.ttf","./fonts/dancing.ttf"];
self.addEventListener("install",event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll([...FILES,"./content-translation.js","./recipes.js","./recipes.css","./nutrition-tools.js","./recipe-nutrition.js","./wellness.js","./wellness.css","./language.js"].map(path=>path.endsWith(".js")?path+"?v=27":path))));self.skipWaiting();});
self.addEventListener("activate",event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith("little-fridge-shell-") && key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",event=>{
  if(event.request.method!=="GET" || new URL(event.request.url).origin!==self.location.origin || new URL(event.request.url).pathname.includes("/api/"))return;
  event.respondWith(fetch(event.request).then(response=>{if(response.status===200&&!event.request.headers.has("range")){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(event.request,copy)).catch(()=>{});}return response;}).catch(()=>caches.match(event.request).then(saved=>saved || (event.request.mode==="navigate"?caches.match("./index.html"):Response.error()))));
});
