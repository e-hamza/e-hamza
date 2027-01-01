/* fetches the locked pack, opens it with the private key, and keeps the files on this device */
const NS={C:'ns-files',
b64:s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),c=>c.charCodeAt(0)),
/* the real key comes from both halves: the private link and the password. Capitals and spaces do not matter */
async derive(link,pw){const p=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw.normalize('NFKC').toLowerCase().replace(/\s+/g,'')),'PBKDF2',false,['deriveBits']),d=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:NS.b64(link),iterations:2000000},p,256));return btoa(String.fromCharCode(...d)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},
async open1(k,b){const key=await crypto.subtle.importKey('raw',NS.b64(k),'AES-GCM',false,['decrypt']);return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12)},key,b.subarray(12)))},
async info(){const r=await fetch('v.json?'+Date.now(),{cache:'no-store'});if(!r.ok)throw 'net';return r.json()},
async linkOk(link,i){const h=new Uint8Array(await crypto.subtle.digest('SHA-256',NS.b64(link)));return [...h.slice(0,6)].map(x=>x.toString(16).padStart(2,'0')).join('')===i.l},
key(k){try{if(k===undefined)return localStorage.getItem('nsk')||'';k?localStorage.setItem('nsk',k):localStorage.removeItem('nsk')}catch(e){}return k||''},
has:async()=>!!(await(await caches.open(NS.C)).match('app.html')),
async ver(){return(await NS.info()).v},
hex:async(b,n)=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b)).slice(0,n)].map(x=>x.toString(16).padStart(2,'0')).join(''),
/* a download that gives up when nothing arrives for 15 seconds, so that it can be tried again */
async get(u,on,size){const a=new AbortController();let t;const arm=()=>{clearTimeout(t);t=setTimeout(()=>a.abort(),15e3)};arm();try{const r=await fetch(u,{cache:'no-store',signal:a.signal});if(!r.ok)throw 'net';const n=+r.headers.get('content-length')||size,rd=r.body.getReader(),ch=[];let g=0;for(;;){const{done,value}=await rd.read();if(done)break;arm();ch.push(value);g+=value.length;on&&on(Math.min(1,g/n))}
  const b=new Uint8Array(g);let o=0;ch.forEach(c=>{b.set(c,o);o+=c.length});return b}finally{clearTimeout(t)}},
split(d){const l=new DataView(d.buffer,d.byteOffset).getUint32(0);return{ix:JSON.parse(new TextDecoder().decode(d.subarray(4,4+l))),at:f=>d.slice(4+l+f.o,4+l+f.o+f.l)}},
/* writes the files, the page itself last, and removes what is no longer used */
async put(ix,body){const c=await caches.open(NS.C),keep=new Set(ix.map(f=>new URL(f.n,location.href).href));for(const f of ix.filter(f=>f.n!=='app.html').concat(ix.filter(f=>f.n==='app.html'))){const b=await body(f);if(b)await c.put(new URL(f.n,location.href).href,new Response(b,{headers:{'content-type':f.t}}))}
  for(const q of await c.keys())if(!keep.has(q.url))await c.delete(q)},
/* everything: for a new device, or when photos have changed */
async pull(k,on){const v=await NS.ver(),b=await NS.get('p.bin?'+v,on,6e6);let d;try{d=await NS.open1(k,b)}catch(e){throw 'key'}
  const kb=NS.b64(k),w=new Uint8Array(kb.length+d.length);w.set(kb);w.set(d,kb.length);if(await NS.hex(w,6)!==v)throw 'old';
  const{ix,at}=NS.split(d);await NS.put(ix,at);NS.v(v);return v},
/* only the page: the photos, maps and fonts on this device are kept when they are still the right ones */
async light(k){const v=await NS.ver();let raw;try{if(!window.DecompressionStream)throw 'net';raw=await NS.get('a.bin?'+v,null,5e5)}catch(e){if(e==='net')return NS.pull(k);throw e}
  try{const{ix,at}=NS.split(await NS.open1(k,raw));if(ix.v!==v)throw 'old';
  const c=await caches.open(NS.C);for(const f of ix.f)if(!f.z){const r=await c.match(new URL(f.n,location.href).href);if(!r||await NS.hex(await r.arrayBuffer(),6)!==f.h)return NS.pull(k)}
  const page=ix.f.find(f=>f.z),b=await new Response(new Blob([at(page)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();if(await NS.hex(b,6)!==page.h)throw 'old';
  await NS.put(ix.f,f=>f.z?b:null);NS.v(v);return v}catch(e){if(e==='old')throw e;return NS.pull(k)}},
v(v){try{if(v===undefined)return localStorage.getItem('nsv');localStorage.setItem('nsv',v)}catch(e){}return v},
/* a newer version loads quietly. Nothing touched yet: it shows at once. Otherwise a notice offers it, and coming back to the app shows it too */
watch(){let busy=0,ready=0,last=0,used=0,tm,bad=0;const use=()=>used=1,on=()=>document.visibilityState==='visible';['pointerdown','touchstart','keydown','wheel'].forEach(e=>addEventListener(e,use,{passive:true,capture:true}));
  const go=NS.check=async ask=>{if(ready){location.reload();return'new'}if(busy||!ask&&Date.now()-last<2e4)return'busy';busy=1;last=Date.now();clearTimeout(tm);let r='same';
    try{if(await NS.ver()!==NS.v()){await NS.light(NS.key());ready=1;r='new';if(ask||!used&&!location.hash)location.reload();else if(window.nsUpd)nsUpd()}bad=0}
    catch(e){r='fail';bad++;if(on())tm=setTimeout(go,Math.min(12e4,2e4*bad)+500)}busy=0;return r};
  document.addEventListener('visibilitychange',()=>{if(on()){if(ready)location.reload();else go()}});addEventListener('online',()=>{last=0;go()});setTimeout(go,600);setInterval(()=>{if(on())go()},6e5)}};
