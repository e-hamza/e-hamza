const F='ns-files',S='ns-shell-4',SH=['./','core.js','icon-180.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(S).then(c=>c.addAll(SH.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(k=>k!==F&&k!==S).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url),b=new URL('./',self.location).pathname;if(e.request.method!=='GET'||u.origin!==location.origin||!u.pathname.startsWith(b))return;const p=u.pathname.slice(b.length);if(/^(v\.json|[ap]\.bin|n\.json|sw\.js)$/.test(p))return;
  const done=(async()=>{const f=await(await caches.open(F)).match(u.origin+u.pathname);if(f)return f;if(p==='app.html')return Response.redirect(b,302);
    const s=await caches.open(S),k=p===''||p==='index.html'?'./':p,net=fetch(e.request).then(r=>{if(r.ok&&SH.includes(k))s.put(k,r.clone());return r}),had=await s.match(k);if(had){e.waitUntil(net.catch(()=>{}));return had}return net})();e.respondWith(done)});
