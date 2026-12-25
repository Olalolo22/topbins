// Keeps a full offline copy. Change VERSION whenever any file changes, or phones keep the old one.
const VERSION='2e1244066e';
const FILES=[
"./",
"css/game.css",
"data/anims.json",
"data/player.json",
"fonts/barlow-latin-500-normal.woff2",
"fonts/barlow-latin-700-normal.woff2",
"fonts/big-shoulders-display-latin-700-normal.woff2",
"fonts/big-shoulders-display-latin-900-normal.woff2",
"icons/apple-touch-icon.png",
"icons/icon-192.png",
"icons/icon-512.png",
"icons/icon-maskable-512.png",
"img/cloth_n.jpg",
"img/face.webp",
"img/grass.jpg",
"index.html",
"js/anim.js",
"js/audio.js",
"js/data.js",
"js/input.js",
"js/install.js",
"js/kits.js",
"js/main.js",
"js/player.js",
"js/sim.js",
"js/stadium.js",
"js/ui.js",
"js/view.js",
"lib/three.module.min.js",
"manifest.webmanifest",
"snd/sfx.json",
"snd/voice.json"
];
self.addEventListener('install',e=>e.waitUntil(caches.open('topbins-'+VERSION).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('topbins-')&&n!=='topbins-'+VERSION).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
