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
async function hear(pcm,rate){
const off=new OfflineAudioContext(1,Math.ceil((pcm.length/rate+1.2)*16000),16000),buf=off.createBuffer(1,pcm.length,rate),s=off.createBufferSource();buf.getChannelData(0).set(pcm);s.buffer=buf;s.connect(off.destination);s.start(.6); // silence helps the first word
const y=(await model.run({x:fbank((await off.startRendering()).getChannelData(0))})).log_probs.data;let prev=0,text='';
for(let r=0;r<y.length;r+=43){let b=0;for(let k=1;k<43;k++)if(y[r+k]>y[r+b])b=k;if(b&&b!==prev)text+=tokens[b];prev=b}return text}
const strict=()=>localStorage.getItem('strict')==='1';
const clean=s=>s.replace(/[\s\u0640ڇؙ۪ۜٲ]/g,'').replace(strict()?/([اۦۥوين۾ںم])\1+/g:/(.)\1+/g,'$1').replace(/ں/g,'ن').replace(/۾/g,'م');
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
const ex=words.map(()=>''),hr=words.map(()=>'');
for(const[i,j]of align(ref,h,1,true)){if(i>=0){if(j>=0){ex[id[i]]+=ref[i];hr[id[i]]+=h[j]}else ex[id[i]]+=ref[i]}else if(j>=0&&id[0]!==undefined)hr[id[0]]+=h[j];
if(i>=0&&j>=0){reach=Math.max(reach,id[i]);if(ref[i]!==h[j])add(id[i],ref[i])}
else if(j<0){const wasl=i>0&&(aya[i]!==aya[i-1]&&ref[i]==='ء'||i>1&&aya[i-1]!==aya[i-2]&&ref[i-1]==='ء');if(!wasl)add(id[i],ref[i])}
else if(i>=0&&i+1<ref.length&&aya[i]===aya[i+1])add(id[i],h[j])}
judge.info={ex,hr,err};
return words.map((w,n)=>n>reach?'':err[n]>=1?'miss':'ok')}
const oldRecite=recite,oldStop=stopAll,oldRender=render;let cur2=null;
function drop(){if(cur2){const r=cur2;cur2=null;r.close()}}
stopAll=function(){drop();dropBoth();oldStop()};
// same letters, same length, different vowel = a vowel mistake; anything else from the model is ignored
function vowelSlip(exp,got,end){const c=x=>x.replace(/(.)\1+/g,'$1'),bare=x=>x.replace(/[\u064E-\u0650]/g,'');let a=c(exp),b=c(got);
if(end){a=a.replace(/[\u064E-\u0650]$/,'');b=b.replace(/[\u064E-\u0650]$/,'')}return a!==b&&a.length===b.length&&bare(a)===bare(b)}
const useBoth=()=>localStorage.getItem('both')==='1';
let both=null,micCtx=null,trace=[],t0=0;
const note=m=>trace.push(`+${((Date.now()-t0)/1000).toFixed(1)}s ${m}`);
const dump=()=>localStorage.setItem('dbg',(localStorage.getItem('dbg')||'')+'\n\ntrace:\n'+trace.join('\n'));
// one audio context for the whole visit: iPhone may keep a second new one silent
function context(){if(!micCtx||micCtx.state==='closed')micCtx=new(window.AudioContext||window.webkitAudioContext)();micCtx.resume();return micCtx}
async function capture(onData){const ctx=context();try{if(navigator.audioSession)navigator.audioSession.type='play-and-record'}catch{}
 const stream=await navigator.mediaDevices.getUserMedia({audio:true});
 if(!ctx.tapReady)ctx.tapReady=ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([TAP],{type:'text/javascript'})));
 await ctx.tapReady;await ctx.resume();
 const node=new AudioWorkletNode(ctx,'tap'),src=ctx.createMediaStreamSource(stream);node.port.onmessage=e=>onData(e.data);src.connect(node);node.connect(ctx.destination);
 return()=>{node.port.onmessage=null;src.disconnect();node.disconnect();stream.getTracks().forEach(t=>t.stop());try{if(navigator.audioSession)navigator.audioSession.type='auto'}catch{}}}
function dropBoth(){if(both){both.off();both=null}}
const bareL=x=>x.replace(/[\u064E-\u0650]/g,'').replace(/(.)\1+/g,'$1');
async function combined(){
if(both&&!rec)dropBoth();
if(both){const c=both,r=rec;both=null;rec=null;r.onresult=null;r.stop();clearInterval(c.timer);button(false);
 say(tx('جارٍ فحص الحركات…','Checking vowels…'));await new Promise(ok=>setTimeout(ok,50));
 try{let pcm=new Float32Array(0),rate=16000;
 if(c.mr){if(c.mr.state!=='inactive')c.mr.stop();await c.done;const blob=c.blob();note(`stop: ${blob.size} bytes ${blob.type}`);c.off();
  if(blob.size){const a=await context().decodeAudioData(await blob.arrayBuffer());pcm=a.getChannelData(0);rate=a.sampleRate}}else c.off();
 let peak=0;for(let i=0;i<pcm.length;i+=16)peak=Math.max(peak,Math.abs(pcm[i]));note(`${(pcm.length/rate).toFixed(1)}s audio, peak ${peak.toFixed(3)}`);
 if(peak<.005)throw new Error(tx('لم يصل صوت إلى النموذج','No audio reached the model'));
 await load();note('model ready');
 const words=c.x.els.map(e=>({text:e.textContent,aya:+e.dataset.p.split(':')[0]})),heard=await hear(pcm,rate);judge(words,P[c.x.s],heard);note('analysis done');
 if(ses!==c.x||!c.x.els[0].isConnected){note('screen changed, result dropped');return dump()}
 const info=judge.info,log=[];c.x.els.forEach((e,k)=>{if(e.classList.contains('f'))return;const ex=info.ex[k],hr=info.hr[k];
  // a word is wrong only if both engines disagree with the text
  if(!e.classList.contains('ok')&&hr&&(bareL(hr)===bareL(ex)||(info.err[k]||0)<1||(ex.length>=4&&info.err[k]<=1))){e.classList.remove('miss');e.classList.add('ok');log.push(`rescued ${e.dataset.p} ${e.textContent} | ${hr}`)}
  if(e.classList.contains('ok')&&vowelSlip(ex,hr,words[k+1]?.aya!==words[k].aya)){e.classList.replace('ok','miss');e.dataset.why=tx('خطأ حركة. المتوقع: ','Vowel mistake. Expected: ')+ex+tx('، وسمعت: ',', heard: ')+hr;log.push(`vowel ${e.dataset.p} ${e.textContent} | expected ${ex} | heard ${hr}`)}
  else if(e.classList.contains('miss')){if(hr)e.dataset.why+=tx(' | النموذج سمع: ',' | model heard: ')+hr;log.push(`both wrong ${e.dataset.p} ${e.textContent} | model ${hr}`)}});
 if(c.x.els.some(e=>e.classList.contains('miss')))beep();finish();say('');
 localStorage.setItem('dbg',localStorage.getItem('dbg')+['','combined mode, model heard:',heard,...log].join('\n'))}
 catch(e){note('error: '+e.message);finish();say('Error: '+e.message)}
 return dump()}
context(); // must happen inside the tap
stopAll();trace=[];t0=Date.now();note('start (recorder)');oldRecite();if(!rec){note('recognition did not start');return dump()}
const chunks=[],c=both={x:ses,bytes:0,off(){this.dead=true;clearInterval(this.timer);if(this.mr&&this.mr.state!=='inactive')this.mr.stop();this.stream?.getTracks().forEach(t=>t.stop())}};
rec.addEventListener?.('error',e=>{note('recognition error: '+e.error);if(e.error!=='no-speech'){if(both===c)dropBoth();setTimeout(dump)}});
load().then(()=>note('model loaded'),e=>note('model failed: '+e.message));
try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});
 if(c.dead)return stream.getTracks().forEach(t=>t.stop());
 c.stream=stream;const tr=stream.getAudioTracks?.()[0];note(`microphone open, muted ${tr?.muted}, ${tr?.readyState}`);
 c.mr=new MediaRecorder(stream);c.mr.ondataavailable=e=>{if(e.data.size){if(!c.bytes)note('first audio');chunks.push(e.data);c.bytes+=e.data.size}};
 c.done=new Promise(ok=>c.mr.onstop=ok);c.mr.start(1000);const began=Date.now();
 c.blob=()=>new Blob(chunks,{type:c.mr.mimeType});
 c.timer=setInterval(()=>say(c.bytes?`● ${tx('تسجيل النموذج','Model recording')} ${Math.round((Date.now()-began)/1000)}s`:tx('⚠️ لا يصل صوت إلى النموذج','⚠️ No audio reaching the model')),1000)}
catch(e){note('microphone failed: '+e.message);say(tx('تعذر تسجيل الصوت لفحص الحركات','Could not record for the vowel check'))}}
const useOld=()=>localStorage.getItem('oldrec')==='1';
const TAP="registerProcessor('tap',class extends AudioWorkletProcessor{process(i){if(i[0][0])this.port.postMessage(i[0][0].slice());return true}})";
const button=on=>{const b=document.querySelector('#mic');if(b){b.textContent=on?t('stop'):tx('🎙 تسميع','🎙 Recite');b.classList.toggle('on',on)}};
recite=async function(){
if(useBoth())return combined();
if(useOld())return oldRecite();
if(cur2){const r=cur2;cur2=null;r.stopped=true;button(false);say(tx('جارٍ التحليل الأخير…','Final check…'));return}
stopAll();
const ctx=context();ac||=ctx;ac.resume();
let stop=null,opened=false;const rec2={stopped:false,dead:false,close(){this.dead=true;this.off()},off(){stop?.();stop=null}};
try{cur2=rec2;const parts=[];let len=0;
stop=await capture(d=>{if(!rec2.stopped){parts.push(d);len+=d.length}});opened=true;
if(rec2.dead)return rec2.off();
hide=true;render();const els=[...document.querySelectorAll('.w')],sura=cur,words=els.map(e=>({text:e.textContent,aya:+e.dataset.p.split(':')[0]})),told=new Set(),flags=[];let prev=[];
els.forEach(e=>e.classList.remove('ok','miss','show','f'));button(true);
say(tx('جارٍ تجهيز النموذج… ','Preparing the model… '));await load();
if(!rec2.dead&&!rec2.stopped)say(tx('اقرأ الآن، تظهر الكلمات أثناء قراءتك','Recite now, words appear as you go'));
let done=0;
while(!rec2.dead){
const last=rec2.stopped;if(last)rec2.off();
if(len-done>ctx.sampleRate*(last?0:1)){done=len;const pcm=new Float32Array(len);let p=0;for(const c of parts){pcm.set(c,p);p+=c.length}
const heard=await hear(pcm,ctx.sampleRate),res=judge(words,P[sura],heard),info=judge.info;
if(rec2.dead||!els[0]?.isConnected)break;
let reach=-1;res.forEach((r,k)=>{if(r)reach=k});
let fresh=false,shown=-1;els.forEach((e,k)=>{if(e.classList.contains('f'))return;
const r=res[k]==='miss'&&!last&&(k>reach-2||prev[k]!=='miss')?'':res[k]; // wait for two passes before flagging
e.classList.remove('ok','miss');if(r==='miss')e.dataset.why=info.hr[k]?tx('سمعت: ','Heard: ')+info.hr[k]+tx('، المتوقع: ',', expected: ')+info.ex[k]:why('');if(r){e.classList.add(r);shown=k}if(r==='miss'&&!told.has(k)){told.add(k);fresh=true;flags.push(`${e.dataset.p} ${e.textContent} | heard then: ${info.hr[k]}`)}});prev=res;
report(`nur ${strict()?'strict':'normal'}${last?' final':''}`,sura,['heard:',heard,'reference:',...[...new Set(words.map(w=>w.aya))].map(a=>`${a}: ${P[sura][a]}`),'words (ayah:word | original | expected | heard | errors | verdict):',...els.map((e,k)=>`${e.dataset.p} | ${e.textContent} | ${info.ex[k]} | ${info.hr[k]} | ${(info.err[k]||0).toFixed(1)} | ${verdict(e)}`),'flagged while reciting:',...flags]);
if(fresh)beep();if(shown>=0){ses={s:sura,els};els[shown].scrollIntoView({block:'center'})}}
if(last){finish();say('');break}
await new Promise(ok=>setTimeout(ok,700))}
rec2.off()}
catch(e){rec2.off();if(cur2===rec2)cur2=null;button(false);say(opened?'Error: '+e.message:t('nomic'))}};
render=function(){oldRender();const m=document.querySelector('#msg');if(!m||!document.querySelector('#mic'))return;
const l=document.createElement('label');l.innerHTML='<input type="checkbox"> '+tx('استخدم التعرف القديم (Safari)','Use old recognition (Safari)');
const c=l.firstChild;c.checked=useOld();c.onchange=()=>{stopAll();localStorage.setItem('oldrec',c.checked?'1':'0')};m.before(l);
const x=document.createElement('label');x.innerHTML='<input type="checkbox"> '+tx('تدقيق صارم للحركات','Strict vowel check');x.style.display='block';
const cp=document.createElement('button');cp.textContent=tx('📋 انسخ سجل آخر تسميع','📋 Copy last recitation log');cp.onclick=async ev=>{ev.stopPropagation();const v=localStorage.getItem('dbg');if(!v)return say(tx('لا يوجد سجل بعد','No log yet'));
try{await navigator.clipboard.writeText(v);say(tx('تم النسخ، الصقه في المحادثة','Copied, paste it in the chat'))}catch{const a=document.createElement('textarea');a.value=v;a.rows=10;a.style.width='100%';cp.after(a);a.select()}};m.before(cp);
const y=x.firstChild;y.checked=strict();y.onchange=()=>localStorage.setItem('strict',y.checked?'1':'0');m.before(x);
const z=document.createElement('label');z.innerHTML='<input type="checkbox"> '+tx('دمج الوضعين (تجريبي)','Combine both modes (experimental)');z.style.display='block';
const w=z.firstChild;w.checked=useBoth();w.onchange=()=>{stopAll();localStorage.setItem('both',w.checked?'1':'0')};m.before(z)};
render();
})();
