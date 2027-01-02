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
// HisnLabs tajweed-v2 (Apache-2.0): same phonetic alphabet, Whisper log-mel input
const HT='ءبتثجحخدذرزسشصضطظعغفقكلمنهوياۦۥَُِ۪ـٲڇں۾ؙۜ';
const HL='https://huggingface.co/';
const h2m=h=>h<1000?h*3/200:15+Math.log(h/1000)/(Math.log(6.4)/27),m2h=m=>m<15?m*200/3:1000*Math.exp((m-15)*Math.log(6.4)/27);
const pts=Array.from({length:82},(_,i)=>m2h(h2m(8000)*i/81));
const MF=Array.from({length:80},(_,m)=>{const r=[],[a,b,c]=pts.slice(m,m+3);for(let k=0;k<201;k++){const f=k*40,w=Math.max(0,Math.min((f-a)/(b-a),(c-f)/(c-b)));if(w)r.push([k,w*2/(c-a)])}return r});
const CS=Float64Array.from({length:400},(_,i)=>Math.cos(2*Math.PI*i/400)),SN=Float64Array.from({length:400},(_,i)=>Math.sin(2*Math.PI*i/400));
function logmel(pcm){const N=pcm.length,n=Math.min(3000,Math.floor(N/160/2)*2),X=new Float32Array(80*n),P2=new Float64Array(201),f=new Float64Array(400);let top=-1e9;
for(let t=0;t<n;t++){for(let i=0;i<400;i++){let j=t*160-200+i;if(j<0)j=-j;if(j>=N)j=2*N-2-j;f[i]=pcm[j]*(.5-.5*CS[i])}
for(let k=0;k<201;k++){let re=0,im=0;for(let i=0,q=0;i<400;i++){re+=f[i]*CS[q];im+=f[i]*SN[q];q+=k;if(q>=400)q-=400}P2[k]=re*re+im*im}
for(let m=0;m<80;m++){let e=0;for(const[k,w]of MF[m])e+=w*P2[k];const v=Math.log10(Math.max(e,1e-10));X[m*n+t]=v;if(v>top)top=v}}
for(let i=0;i<X.length;i++)X[i]=(Math.max(X[i],top-8)+4)/4;return{X,n}}
let hisn,hisnLoading;
const loadHisn=()=>hisnLoading||=(async()=>{for(const u of['Hisnlabs/tajweed-v2/resolve/main/onnx/model-int8.onnx','quran-program/practice-listener-models/resolve/main/tajweed-v2/model-int8-matmul.onnx']){
try{hisn=await ort.InferenceSession.create(await(await cached(HL+u)).arrayBuffer());return}catch(e){note('hisn: '+e.message)}}throw Error('HisnLabs model failed')})().catch(e=>{hisnLoading=null;throw e});
const engine=()=>localStorage.getItem('engine2')||'blend';
const engines=()=>engine()==='agree'?['nur','hisn']:[engine()];
async function hear(pcm,rate,eng='nur'){
const off=new OfflineAudioContext(1,Math.ceil((pcm.length/rate+1.2)*16000),16000),buf=off.createBuffer(1,pcm.length,rate),s=off.createBufferSource();buf.getChannelData(0).set(pcm);s.buffer=buf;s.connect(off.destination);s.start(.6); // silence helps the first word
const au=(await off.startRendering()).getChannelData(0);let y;
if(eng==='hisn'){await loadHisn();const{X,n}=logmel(au),o=await hisn.run({mel:new ort.Tensor('float32',X,[1,80,n]),riwaya:new ort.Tensor('int64',BigInt64Array.of(0n),[1])});y=o[hisn.outputNames[0]].data}
else y=(await model.run({x:fbank(au)})).log_probs.data;let prev=0,text='';
for(let r=0;r<y.length;r+=43){let b=0;for(let k=1;k<43;k++)if(y[r+k]>y[r+b])b=k;if(b&&b!==prev)text+=eng==='hisn'?HT[b-1]:tokens[b];prev=b}return text}
const strict=()=>level()===5;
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
const pairs=align(ref,h,1,true),times={};pairs.forEach(([i,j])=>{if(i>=0&&j>=0)times[i]=(times[i]||0)+1});const seen={},V=/[\u064E-\u0650]/;
// حرفان متماثلان بين كلمتين (فيهِ هُدى) قد يدمجهما النموذج
const twin=i=>{const c=V.test(ref[i])?i-1:i;let n=c+1;while(n<ref.length&&V.test(ref[n]))n++;return ref[c]===ref[n]&&id[c]!==id[n]};
for(const[i,j]of pairs){
// نص زائد طويل يعني أن القارئ أعاد المقطع، فلا يُحسب خطأ
if(i>=0&&j>=0){if(seen[i]&&times[i]>3)continue;seen[i]=1}
if(i>=0){if(j>=0){ex[id[i]]+=ref[i];hr[id[i]]+=h[j]}else ex[id[i]]+=ref[i]}else if(j>=0&&id[0]!==undefined)hr[id[0]]+=h[j];
if(i>=0&&j>=0){reach=Math.max(reach,id[i]);if(ref[i]!==h[j])add(id[i],ref[i])}
else if(j<0){const wasl=i>0&&(aya[i]!==aya[i-1]&&ref[i]==='ء'||i>1&&aya[i-1]!==aya[i-2]&&ref[i-1]==='ء');if(!wasl&&!twin(i))add(id[i],ref[i])}
else if(i>=0&&i+1<ref.length&&aya[i]===aya[i+1])add(id[i],h[j])}
judge.info={ex,hr,err};
return words.map((w,n)=>n>reach?'':err[n]>=1?'miss':'ok')}
const oldRecite=recite,oldStop=stopAll,oldRender=render;let cur2=null;
function drop(){if(cur2){const r=cur2;cur2=null;r.close()}}
stopAll=function(){drop();dropBoth();oldStop()};
// same letters, same length, different vowel = a vowel mistake; anything else from the model is ignored
function vowelSlip(exp,got,end){const c=x=>x.replace(/(.)\1+/g,'$1'),bare=x=>x.replace(/[\u064E-\u0650]/g,'');let a=c(exp),b=c(got);
if(end){a=a.replace(/[\u064E-\u0650]$/,'');b=b.replace(/[\u064E-\u0650]$/,'')}return a!==b&&a.length===b.length&&bare(a)===bare(b)}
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
// long recitations: finished stretches are read once and kept, only the last few seconds are read again
function quietest(p,from,to,rate){const w=Math.round(rate*.2);let best=to,low=Infinity;for(let i=from;i+w<=to;i+=w){let e=0;for(let j=i;j<i+w;j+=8)e+=p[j]*p[j];if(e<low){low=e;best=i+(w>>1)}}return best}
async function longHear(st,pcm,rate,eng){while(pcm.length-st.done>14*rate){const cut=quietest(pcm,st.done+8*rate,st.done+13*rate,rate);st.text+=await hear(pcm.subarray(st.done,cut),rate,eng);st.done=cut;await new Promise(ok=>setTimeout(ok,30))}
 const tail=pcm.subarray(st.done);return st.text+(tail.length>rate*.3?await hear(tail,rate,eng):'')}
// orange = only the first engine says wrong; the model then turns it red or normal
function paint(c){c.x.els.forEach(e=>{if(e.classList.contains('f'))return;const v=e.dataset.v,m=e.dataset.m;
 const now=m==='miss'||(m==='bad'&&v==='miss')?'miss':m==='ok'||v==='ok'?'ok':v==='miss'?'maybe':'';
 e.classList.remove('ok','miss','maybe');if(now)e.classList.add(now);
 if(now==='miss')e.dataset.sim=e.dataset.slip?'v':e.dataset.ms??e.dataset.ss??0;
 if(now==='miss')e.dataset.why=(e.dataset.slip||e.dataset.s||why(''))+(!e.dataset.slip&&e.dataset.hr?tx(' | النموذج سمع: ',' | model heard: ')+e.dataset.hr:'')});soften(c.x.els)}
async function analyze(c,final){const blob=c.mr&&new Blob(c.chunks,{type:c.mr.mimeType});if(!blob?.size){if(final)throw new Error(tx('لم يصل صوت إلى النموذج','No audio reached the model'));return}
 await load();const a=await new OfflineAudioContext(1,1,16000).decodeAudioData(await blob.arrayBuffer()),pcm=a.getChannelData(0);
 let peak=0;for(let i=0;i<pcm.length;i+=16)peak=Math.max(peak,Math.abs(pcm[i]));
 if(peak<.005){if(final)throw new Error(tx('لم يصل صوت إلى النموذج','No audio reached the model'));return}
 const els=c.x.els,words=els.map(e=>({text:e.textContent,aya:+e.dataset.p.split(':')[0]})),t1=Date.now(),heard=await longHear(c.long,pcm,a.sampleRate,'hisn');
 judge(words,P[c.x.s],heard);note(`${final?'final':'live'} check: ${(pcm.length/a.sampleRate).toFixed(1)}s audio in ${((Date.now()-t1)/1000).toFixed(1)}s`);
 if(ses!==c.x||!els[0].isConnected)return;
 const info=judge.info;let reach=-1;info.hr.forEach((h,k)=>{if(h)reach=k});
 const log=[],bad=[];c.heard=heard;
 els.forEach((e,k)=>{const ex=info.ex[k],hr=info.hr[k];delete e.dataset.m;delete e.dataset.slip;delete e.dataset.hr;delete e.dataset.ms;
  if(!hr||(!final&&k>reach-2))return; // the newest words may still be half spoken
  e.dataset.hr=hr;e.dataset.ms=alike(bareL(ex),bareL(hr));
  const slip=level()>2&&vowelSlip(ex,hr,words[k+1]?.aya!==words[k].aya),good=bareL(hr)===bareL(ex)||(info.err[k]||0)<1||(ex.length>=4&&info.err[k]<=1);
  let m=slip?'miss':good?'ok':'bad';
  if(m!=='ok'){bad[k]=m;if(!final&&c.prev[k]!==m)return} // red needs two checks in a row
  e.dataset.m=m;
  if(slip){e.dataset.slip=tx('خطأ حركة. المتوقع: ','Vowel mistake. Expected: ')+ex+tx('، وسمعت: ',', heard: ')+hr;log.push(`vowel ${e.dataset.p} ${e.textContent} | expected ${ex} | heard ${hr}`)}
  else if(e.dataset.v==='miss')log.push(`${m==='ok'?'rescued':'both wrong'} ${e.dataset.p} ${e.textContent} | ${hr}`)});
 c.prev=bad;c.log=log;paint(c);
 if(!final)localStorage.setItem('dbg','live trace (stays if the app closes):\n'+trace.slice(-40).join('\n'));
 els.forEach((e,k)=>{if(e.classList.contains('miss')&&!e.classList.contains('near')&&!c.told.has(k)){c.told.add(k);c.loud=true}});
 if(c.loud){c.loud=false;oldBeep()}}
const oldBeep=beep;beep=function(){if(!both)oldBeep()}; // in combined mode only a confirmed mistake beeps
const oldFinish=finish;finish=function(){ses?.els.forEach(e=>{if(e.classList.contains('maybe'))e.classList.replace('maybe','miss')});oldFinish()};
const load0=load;let loading;load=()=>loading||=load0().catch(e=>{loading=null;throw e});
async function combined(){
if(both&&!rec)dropBoth();
if(both){const c=both,r=rec;both=null;rec=null;r.onresult=null;r.stop();clearInterval(c.timer);button(false);
 say(tx('جارٍ التأكيد الأخير…','Final check…'));
 try{c.stopping=true;if(c.mr){if(c.mr.state!=='inactive')c.mr.stop();await c.done;note(`stop: ${c.bytes} bytes ${c.mr.mimeType}`)}c.off();await c.busy;
 await analyze(c,true);finish();say('');if(c.log)localStorage.setItem('dbg',localStorage.getItem('dbg')+['','combined mode, model heard:',c.heard,...c.log].join('\n'))}
 catch(e){note('error: '+e.message);finish();say('Error: '+e.message)}
 return dump()}
context(); // must happen inside the tap
stopAll();trace=[];t0=Date.now();note('start (recorder)');oldRecite();if(!rec){note('recognition did not start');return dump()}
const chunks=[],c=both={x:ses,long:{done:0,text:''},chunks,prev:[],told:new Set(),bytes:0,off(){this.dead=true;clearInterval(this.timer);if(this.mr&&this.mr.state!=='inactive')this.mr.stop();this.stream?.getTracks().forEach(t=>t.stop())}};
rec.addEventListener?.('error',e=>{note('recognition error: '+e.error);if(e.error!=='no-speech'){if(both===c)dropBoth();setTimeout(dump)}});
const safari=rec.onresult;rec.onresult=ev=>{const els=c.x.els;
 els.forEach(e=>{e.classList.remove('ok','miss','maybe');if(e.dataset.v)e.classList.add(e.dataset.v)});safari(ev);
 els.forEach(e=>{const v=e.classList.contains('miss')?'miss':e.classList.contains('ok')?'ok':'';if(v)e.dataset.v=v;else delete e.dataset.v;if(v==='miss'){e.dataset.s=e.dataset.why;e.dataset.ss=e.dataset.sim}});paint(c)};
load().then(()=>note('model loaded'),e=>note('model failed: '+e.message));
try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});
 if(c.dead)return stream.getTracks().forEach(t=>t.stop());
 c.stream=stream;const tr=stream.getAudioTracks?.()[0];note(`microphone open, muted ${tr?.muted}, ${tr?.readyState}`);
 c.mr=new MediaRecorder(stream);c.mr.ondataavailable=e=>{if(e.data.size){if(!c.bytes)note('first audio');chunks.push(e.data);c.bytes+=e.data.size}};
 c.done=new Promise(ok=>c.mr.onstop=ok);c.mr.start(1000);const began=Date.now();
 c.timer=setInterval(()=>say(c.bytes?`● ${tx('تسجيل النموذج','Model recording')} ${Math.round((Date.now()-began)/1000)}s`:tx('⚠️ لا يصل صوت إلى النموذج','⚠️ No audio reaching the model')),1000)}
catch(e){note('microphone failed: '+e.message);return say(tx('تعذر تسجيل الصوت لفحص الحركات','Could not record for the vowel check'))}
let failed=false;while(!c.dead&&!c.stopping){await new Promise(ok=>setTimeout(ok,2500));if(c.dead||c.stopping)break;
 c.busy=analyze(c,false).catch(e=>{if(!failed){failed=true;note('live check failed: '+e.message)}});await c.busy}}
const TAP="registerProcessor('tap',class extends AudioWorkletProcessor{process(i){if(i[0][0])this.port.postMessage(i[0][0].slice());return true}})";
const button=on=>{const b=document.querySelector('#mic');if(b){b.textContent=on?t('stop'):tx('🎙 تسميع','🎙 Recite');b.classList.toggle('on',on)}};
recite=async function(){
if(both||engine()==='blend'&&!cur2)return combined();
if(engine()==='old'&&!cur2)return oldRecite();
if(cur2){const r=cur2;cur2=null;r.stopped=true;button(false);say(tx('جارٍ التحليل الأخير…','Final check…'));return}
stopAll();
const ctx=context();ac||=ctx;ac.resume();
let stop=null,opened=false;const rec2={stopped:false,dead:false,close(){this.dead=true;this.off()},off(){stop?.();stop=null}};
try{cur2=rec2;const parts=[];let len=0;
stop=await capture(d=>{if(!rec2.stopped){parts.push(d);len+=d.length}});opened=true;
if(rec2.dead)return rec2.off();
hide=true;render();const els=[...document.querySelectorAll('.w')],sura=cur,words=els.map(e=>({text:e.textContent,aya:+e.dataset.p.split(':')[0]})),told=new Set(),flags=[];let prev=[];const long={nur:{done:0,text:''},hisn:{done:0,text:''}};
els.forEach(e=>e.classList.remove('ok','miss','show','f'));button(true);
say(tx('جارٍ تجهيز النموذج… ','Preparing the model… '));await load();if(engines().includes('hisn'))await loadHisn();
if(!rec2.dead&&!rec2.stopped)say(tx('اقرأ الآن، تظهر الكلمات أثناء قراءتك','Recite now, words appear as you go'));
let done=0;
while(!rec2.dead){
const last=rec2.stopped;if(last)rec2.off();
if(len-done>ctx.sampleRate*(last?0:1)){done=len;const pcm=new Float32Array(len);let p=0;for(const c of parts){pcm.set(c,p);p+=c.length}
const runs=[];for(const g of engines()){const h=await longHear(long[g],pcm,ctx.sampleRate,g);runs.push({g,h,res:judge(words,P[sura],h),info:judge.info})}
const info={ex:[],hr:[],err:{}},res=words.map((w,k)=>{const p=runs.find(r=>r.res[k]==='ok')||runs.at(-1);info.ex[k]=p.info.ex[k];info.hr[k]=p.info.hr[k];info.err[k]=p.info.err[k];return runs.some(r=>r.res[k]==='ok')?'ok':runs.every(r=>r.res[k]==='miss')?'miss':''}),heard=runs.map(r=>r.g+': '+r.h).join('\n');
if(rec2.dead||!els[0]?.isConnected)break;
let reach=-1;res.forEach((r,k)=>{if(r)reach=k});
let fresh=false,shown=-1;els.forEach((e,k)=>{if(e.classList.contains('f'))return;
const r=res[k]==='miss'&&!last&&(k>reach-2||prev[k]!=='miss')?'':res[k]; // wait for two passes before flagging
e.classList.remove('ok','miss');if(r==='miss')e.dataset.why=info.hr[k]?tx('سمعت: ','Heard: ')+info.hr[k]+tx('، المتوقع: ',', expected: ')+info.ex[k]:why('');if(r){e.classList.add(r);shown=k}if(r==='miss')e.dataset.sim=!info.hr[k]?0:bareL(info.hr[k])===bareL(info.ex[k])?'v':alike(bareL(info.ex[k]),bareL(info.hr[k]));soften([e]);if(r==='miss'&&!e.classList.contains('near')&&!told.has(k)){told.add(k);fresh=true;flags.push(`${e.dataset.p} ${e.textContent} | heard then: ${info.hr[k]}`)}});prev=res;
report(`${engine()} ${strict()?'strict':'normal'}${last?' final':''}`,sura,['heard:',heard,'reference:',...[...new Set(words.map(w=>w.aya))].map(a=>`${a}: ${P[sura][a]}`),'words (ayah:word | original | expected | heard | errors | verdict):',...els.map((e,k)=>`${e.dataset.p} | ${e.textContent} | ${info.ex[k]} | ${info.hr[k]} | ${(info.err[k]||0).toFixed(1)} | ${verdict(e)}`),'flagged while reciting:',...flags]);
if(fresh)beep();if(shown>=0){ses={s:sura,els};els[shown].scrollIntoView({block:'center'})}}
if(last){finish();say('');break}
await new Promise(ok=>setTimeout(ok,700))}
rec2.off()}
catch(e){rec2.off();if(cur2===rec2)cur2=null;button(false);say(opened?'Error: '+e.message:t('nomic'))}};
render=function(){oldRender();if(tab!=='set')return;const m=document.querySelector('#m');
const box=document.createElement('label');box.textContent=tx('طريقة التعرف','Recognition method');
const sel=document.createElement('select');sel.innerHTML=[['blend',tx('مدمج: القديم مع HisnLabs (موصى به)','Blended: old + HisnLabs (recommended)')],['old',tx('القديم (Safari) بدون تجويد','Old (Safari), no tajweed')],['hisn','HisnLabs'],['nur','Nur'],['agree','Nur + HisnLabs']].map(([v,n])=>`<option value="${v}">${n}</option>`).join('');sel.value=engine();sel.onchange=()=>{stopAll();localStorage.setItem('engine2',sel.value)};box.append(sel);m.querySelector('h1').after(box);
const h=document.createElement('h1');h.textContent=tx('سجلات آخر ثلاث تسميعات','Last three recitation logs');m.append(h);
const logs=[localStorage.getItem('dbg'),...history3()].filter(Boolean).slice(0,3);if(!logs.length)h.after(tx('لا يوجد سجل بعد','No log yet'));
logs.forEach((v,i)=>{const d=document.createElement('details'),s=document.createElement('summary'),b=document.createElement('button'),p=document.createElement('pre');
s.textContent=`${i+1}. ${v.split('\n').find(x=>x.startsWith('Hafiz'))?.split('|').slice(1).join('|')||''}`;b.textContent=tx('📋 نسخ','📋 Copy');p.textContent=v;p.dir='ltr';
b.onclick=async e=>{e.stopPropagation();try{await navigator.clipboard.writeText(v);b.textContent=tx('تم النسخ','Copied')}catch{getSelection().selectAllChildren(p)}};d.append(s,b,p);m.append(d)})};
const history3=()=>{try{return JSON.parse(localStorage.getItem('dbgs'))||[]}catch{return[]}};
const run=recite;recite=function(){if(!cur2&&!both&&!rec){const d=localStorage.getItem('dbg');if(d){try{localStorage.setItem('dbgs',JSON.stringify([d,...history3()].slice(0,2)));localStorage.removeItem('dbg')}catch{}}}return run()};
const fin=finish;finish=function(){const x=ses;if(x&&engine()==='old'&&x.els.some(e=>e.matches('.ok,.miss')))report('old',x.s,x.els.map(e=>`${e.dataset.p} | ${e.textContent} | ${verdict(e)} | ${e.dataset.why||''}`));fin()};
if(D.rep)rep=D.rep;
H.ar.push('من الإعدادات اختر طريقة التعرف ومستوى الصرامة (الحركات تُفحص مع النماذج فقط). سجلات التسميع في أسفل الإعدادات.');H.en.push('In Settings choose the recognition method and strictness (vowels are checked by the models only). Recitation logs are at the bottom of Settings.');
render();
})();
