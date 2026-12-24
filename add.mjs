// Adds locked notes to n.json. Reads a JSON list on standard input. Notes can be added with this file, never read back.
import {webcrypto as c,createHash} from 'node:crypto';import {readFileSync,writeFileSync,existsSync} from 'node:fs';
const PUB='BMgmbZQjzS4W6rUNe8Vf-HezXgxXxoiQ96S2DZGS8BSqFIXdoti2uRHq7EC48jj9jBHJUnLgH8pNo4PMjZ8fg3Q',F=new URL('./n.json',import.meta.url),b64=b=>Buffer.from(b).toString('base64url'),die=m=>{console.error('refused: '+m);process.exit(1)};
if(process.argv[2]==='ok'){const k=JSON.parse(readFileSync(F,'utf8'));k.c=Date.now();writeFileSync(F,JSON.stringify(k));console.log('noted');process.exit(0)}
if(process.argv[2]==='known'){const k=existsSync(F)?JSON.parse(readFileSync(F,'utf8')):{t0:0,m:[]};console.log(JSON.stringify({start:new Date(k.t0).toISOString(),known:process.argv.slice(3).filter(x=>k.m.includes(createHash('sha256').update(x).digest('hex').slice(0,16)))}));process.exit(0)}
const l=JSON.parse(readFileSync(0,'utf8'));if(!Array.isArray(l)||!l.length||l.length>10)die('give a list of 1 to 10 notes');
const n=existsSync(F)?JSON.parse(readFileSync(F,'utf8')):{t0:0,m:[],i:[]},S=(v,k)=>typeof v==='string'&&v.trim()&&v.length<=k,OP=['code','fact','step','note','checkin','checkout','addr','tel','todo','done'];let added=0,had=0;
for(const x of l){if(!S(x.mid,120))die('mid missing');const h=createHash('sha256').update(x.mid+'|'+x.h).digest('hex').slice(0,16),mh=createHash('sha256').update(x.mid).digest('hex').slice(0,16);
  if(!S(x.h,90))die('h: 1 to 90 characters');if(x.b!=null&&!S(x.b,420))die('b: up to 420 characters');if(!S(x.from,40))die('from: 1 to 40 characters');if(!['code','place','time','msg','alert'].includes(x.k))die('k');if(typeof x.t!=='number'||x.t<17e11||x.t>19e11)die('t: milliseconds');
  if(x.at!=null&&!/^[a-z0-9]{2,20}$/.test(x.at))die('at');if(x.url!=null&&!/^https:\/\/mail\.google\.com\/mail\/#all\/[\w:-]+$/.test(x.url))die('url');
  if(x.set!=null&&(!Array.isArray(x.set)||x.set.length>12||x.set.some(p=>!OP.includes(p.op)||Object.values(p).some(v=>typeof v!=='string'||v.length>200))))die('set');
  if(n.i.length&&n.k&&n.k.includes(h)){had++;continue}
  const {mid,ex,...y}=x,e=await c.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']),ep=new Uint8Array(await c.subtle.exportKey('raw',e.publicKey)),pub=await c.subtle.importKey('raw',Buffer.from(PUB,'base64url'),{name:'ECDH',namedCurve:'P-256'},false,[]),hk=await c.subtle.importKey('raw',await c.subtle.deriveBits({name:'ECDH',public:pub},e.privateKey,256),'HKDF',false,['deriveKey']),k=await c.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:ep,info:new TextEncoder().encode('ns')},hk,{name:'AES-GCM',length:256},false,['encrypt']),iv=c.getRandomValues(new Uint8Array(12));
  let t=JSON.stringify({...y,id:h});t+=' '.repeat((512-Buffer.byteLength(t)%512)%512);
  n.i.push(b64(Buffer.concat([ep,iv,new Uint8Array(await c.subtle.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(t)))])));(n.k=n.k||[]).push(h);if(!n.m.includes(mh))n.m.push(mh);added++}
if(added)writeFileSync(F,JSON.stringify(n));console.log(`added ${added}, already there ${had}, total ${n.i.length}`);
