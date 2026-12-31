// Nur-Quran recognition; replaces recite() from app.js
(()=>{
const tx=(ar,en)=>D.lang==='ar'?ar:en;
const HF='https://huggingface.co/Itsmurat/Nur-Quran-listen-tiny/resolve/main/';
const ORT='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/';
const mel=f=>1127*Math.log(1+f/700),lo=mel(20),step=(mel(7600)-lo)/81;
const W=Array.from({length:400},(_,i)=>Math.pow(.5-.5*Math.cos(2*Math.PI*i/399),.85));
const F=Array.from({length:80},(_,m)=>{const r=[];for(let k=0;k<256;k++){const u=(mel(k*31.25)-lo)/step-m,w=u<=1?u:2-u;if(w>0)r.push([k,w])}return r});
function fft(re,im){const n=512;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j|=b;if(i<j)[re[i],re[j]]=[re[j],re[i]]}
for(let l=2;l<=n;l*=2)for(let i=0;i<n;i+=l)for(let k=0;k<l/2;k++){const a=-2*Math.PI*k/l,c=Math.cos(a),d=Math.sin(a),p=i+k,q=p+l/2,x=re[q]*c-im[q]*d,y=re[q]*d+im[q]*c;re[q]=re[p]-x;im[q]=im[p]-y;re[p]+=x;im[p]+=y}}
function fbank(pcm){const n=1+Math.floor((pcm.length-400)/160),X=new Float32Array(n*80);
for(let t=0;t<n;t++){const f=pcm.subarray(t*160,t*160+400),mean=f.reduce((a,b)=>a+b,0)/400,re=new Float64Array(512),im=new Float64Array(512);
for(let i=0;i<400;i++)re[i]=(f[i]-mean-.97*(f[Math.max(i-1,0)]-mean))*W[i];
fft(re,im);for(let m=0;m<80;m++){let e=0;for(const[k,w]of F[m])e+=w*(re[k]**2+im[k]**2);X[t*80+m]=Math.log(Math.max(e,1.19e-7))}}
return new ort.Tensor('float32',X,[1,n,80])}
async function cached(url){const c=await caches.open('hifz-data');let r=await c.match(url);if(!r){r=await fetch(url);if(!r.ok)throw Error('HTTP '+r.status);await c.put(url,r.clone())}return r}
let model,tokens,P;
async function load(){
if(!window.ort)await new Promise((ok,no)=>{const s=document.createElement('script');s.src=ORT+'ort.min.js';s.onload=ok;s.onerror=()=>no(Error('ort'));document.head.append(s)});
if(!P){const r=await fetch('phonetic.json');if(!r.ok)throw Error('phonetic.json');P=await r.json()}
if(!model){ort.env.wasm.wasmPaths=ORT;ort.env.wasm.numThreads=1;
tokens=(await(await cached(HF+'tokens.txt')).text()).trim().split('\n').map(l=>l.split(' ')[0]);
model=await ort.InferenceSession.create(await(await cached(HF+'nur-listen-tiny-stretch-v2.int8.onnx')).arrayBuffer())}}
async function hear(blob){
const c=new AudioContext(),a=await c.decodeAudioData(await blob.arrayBuffer());c.close();
const off=new OfflineAudioContext(1,Math.ceil((a.duration+1.2)*16000),16000),s=off.createBufferSource();s.buffer=a;s.connect(off.destination);s.start(.6); // silence helps the first word
const y=(await model.run({x:fbank((await off.startRendering()).getChannelData(0))})).log_probs.data;let prev=0,text='';
for(let r=0;r<y.length;r+=43){let b=0;for(let k=1;k<43;k++)if(y[r+k]>y[r+b])b=k;if(b&&b!==prev)text+=tokens[b];prev=b}return text}
const strict=()=>localStorage.getItem('strict')==='1';
const clean=s=>s.replace(/[\s\u0640ڇؙ۪ۜٲ]/g,'').replace(strict()?/([اۦۥوين۾ںم])\1+/g:/(.)\1+/g,'$1');
// alignment; returns [i,j] pairs (-1 = gap). free: score-based, extra heard text and unread end of a are ignored
function align(a,b,sub,free){const n=a.length,m=b.length,w=m+1,D0=new Int32Array((n+1)*w),hit=free?2:0,bad=free?-1:-sub,gap=-1;
let bi=0,bj=0,best=0;
for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){const p=i*w+j;if(!i){D0[p]=free?0:j*gap;continue}if(!j){D0[p]=i*gap;continue}
D0[p]=Math.max(D0[p-w-1]+(a[i-1]===b[j-1]?hit:bad),D0[p-w]+gap,D0[p-1]+gap);if(D0[p]>best){best=D0[p];bi=i;bj=j}}
let i=free?bi:n,j=free?bj:m;const out=[];while(i>0||(j>0&&!free)){const p=i*w+j;
if(i&&j&&D0[p]===D0[p-w-1]+(a[i-1]===b[j-1]?hit:bad))out.push([--i,--j]);else if(i&&D0[p]===D0[p-w]+gap)out.push([--i,-1]);else out.push([i-1,--j])}
return out.reverse()}
// words: [{text,aya}], ayat: {aya:phonemes}; returns 'ok' | 'miss' | '' per word
function judge(words,ayat,heard){
const keys=[...new Set(words.map(w=>w.aya))],ref=[],aya=[];for(const k of keys)for(const c of clean(ayat[k])){ref.push(c);aya.push(k)}
const L=[],of=[];words.forEach((w,n)=>{for(const c of w.text.replace(/[أإؤئ]/g,'ء').replace(/ة/g,'ه').replace(/[^ءبتثجحخدذرزسشصضطظعغفقكلمنهوي]/g,'')){L.push(c);of.push(n)}});
const R=ref.map(c=>/[ں۾]/.test(c)?'ن':c),id=Array(ref.length).fill(-1);
for(const[i,j]of align(L,R,2))if(i>=0&&j>=0&&L[i]===R[j])id[j]=of[i];
for(let j=ref.length-2;j>=0;j--)if(id[j]<0&&ref[j]===ref[j+1])id[j]=id[j+1];
let last=words.findIndex(w=>w.aya===keys[0]);for(let j=0;j<ref.length;j++){if(id[j]<0||words[id[j]].aya!==aya[j])id[j]=words[last].aya===aya[j]?last:words.findIndex(w=>w.aya===aya[j]);last=id[j]}
const h=[...clean(heard)],err={},add=(k,c)=>err[k]=(err[k]||0)+(/[\u064E-\u0650]/.test(c)&&!strict()?.4:1);let reach=-1;
for(const[i,j]of align(ref,h,1,true)){
if(i>=0&&j>=0){reach=Math.max(reach,id[i]);if(ref[i]!==h[j])add(id[i],ref[i])}
else if(j<0){const wasl=i>0&&(aya[i]!==aya[i-1]&&ref[i]==='ء'||i>1&&aya[i-1]!==aya[i-2]&&ref[i-1]==='ء');if(!wasl)add(id[i],ref[i])}
else if(i>=0&&i+1<ref.length&&aya[i]===aya[i+1])add(id[i],h[j])}
return words.map((w,n)=>n>reach?'':err[n]>=1?'miss':'ok')}
const oldRecite=recite,oldStop=stopAll,oldRender=render;let cur2=null;
function drop(){if(cur2){const r=cur2;cur2=null;r.onstop=()=>r.stream.getTracks().forEach(t=>t.stop());r.stop()}}
stopAll=function(){drop();oldStop()};
const useOld=()=>localStorage.getItem('oldrec')==='1';
recite=async function(){
if(useOld())return oldRecite();
if(cur2){const r=cur2;cur2=null;r.stop();return}
stopAll();
ac||=new(window.AudioContext||window.webkitAudioContext)();ac.resume();
try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});
hide=true;render();const els=[...document.querySelectorAll('.w')],sura=cur,parts=[],r=new MediaRecorder(stream);
els.forEach(e=>e.classList.remove('ok','miss','show','f'));
r.ondataavailable=e=>parts.push(e.data);
r.onstop=async()=>{stream.getTracks().forEach(t=>t.stop());say(tx('جارٍ التحليل… أول مرة ينزّل النموذج','Analysing… first time downloads the model'));
try{await load();const res=judge(els.map(e=>({text:e.textContent,aya:+e.dataset.p.split(':')[0]})),P[sura],await hear(new Blob(parts,{type:r.mimeType})));
if(cur!==sura||!els[0].isConnected)return;
ses={s:sura,els};els.forEach((e,k)=>{if(res[k])e.classList.add(res[k])});if(res.includes('miss'))beep();finish();say('')}
catch(e){say('Error: '+e.message)}
const b=document.querySelector('#mic');if(b){b.textContent=tx('🎙 تسميع','🎙 Recite');b.classList.remove('on')}};
r.start();cur2=r;const b=document.querySelector('#mic');b.textContent=t('stop');b.classList.add('on');say(tx('اقرأ الآن، ثم اضغط إيقاف','Recite now, then press stop'))}
catch(e){say(t('nomic'))}};
render=function(){oldRender();const m=document.querySelector('#msg');if(!m||!document.querySelector('#mic'))return;
const l=document.createElement('label');l.innerHTML='<input type="checkbox"> '+tx('استخدم التعرف القديم (Safari)','Use old recognition (Safari)');
const c=l.firstChild;c.checked=useOld();c.onchange=()=>{stopAll();localStorage.setItem('oldrec',c.checked?'1':'0')};m.before(l);
const x=document.createElement('label');x.innerHTML='<input type="checkbox"> '+tx('تدقيق صارم للحركات','Strict vowel check');x.style.display='block';
const y=x.firstChild;y.checked=strict();y.onchange=()=>localStorage.setItem('strict',y.checked?'1':'0');m.before(x)};
render();
})();
