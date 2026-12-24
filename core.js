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
async pull(k,on){const v=await NS.ver(),r=await fetch('p.bin?'+v,{cache:'no-store'});if(!r.ok)throw 'net';const n=+r.headers.get('content-length')||6e6,rd=r.body.getReader(),ch=[];let g=0;for(;;){const{done,value}=await rd.read();if(done)break;ch.push(value);g+=value.length;on&&on(Math.min(1,g/n))}
  const b=new Uint8Array(g);let o=0;ch.forEach(c=>{b.set(c,o);o+=c.length});let d;
  try{d=await NS.open1(k,b)}catch(e){throw 'key'}
  const hl=new DataView(d.buffer).getUint32(0),ix=JSON.parse(new TextDecoder().decode(d.subarray(4,4+hl))),c=await caches.open(NS.C),keep=new Set();
  for(const f of ix.filter(f=>f.n!=='app.html').concat(ix.filter(f=>f.n==='app.html'))){const u=new URL(f.n,location.href).href;keep.add(u);await c.put(u,new Response(d.slice(4+hl+f.o,4+hl+f.o+f.l),{headers:{'content-type':f.t}}))}
  for(const q of await c.keys())if(!keep.has(q.url))await c.delete(q);NS.v(v);return v},
v(v){try{if(v===undefined)return localStorage.getItem('nsv');localStorage.setItem('nsv',v)}catch(e){}return v},
/* a newer version loads quietly, then shows the next time the app comes back to the front */
watch(){const t0=Date.now();let busy=0,ready=0,last=0;const go=async()=>{if(busy||Date.now()-last<3e4)return;busy=1;last=Date.now();try{if(await NS.ver()!==NS.v()){await NS.pull(NS.key());ready=1;if(Date.now()-t0<9e3&&!location.hash)location.reload()}}catch(e){}busy=0};
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){if(ready)location.reload();else go()}});addEventListener('online',go);setTimeout(go,900)}};
