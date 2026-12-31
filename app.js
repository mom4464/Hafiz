const $=s=>document.querySelector(s),KEY='hifz',DAY=864e5,STEPS=[1,3,7,14,30,60];
let D={lang:'ar',ayat:{},updated:0},Q=[],tab='home',cur=null,from=0,to=0,hide=false,rec=null,au=null,rep=3,msg='',ses=null,ac=null;
try{Object.assign(D,JSON.parse(localStorage.getItem(KEY)))}catch{}
let token=localStorage.getItem('tk')||'',gid=localStorage.getItem('gid')||'',synced=+localStorage.getItem('syn')||0;
const T={ar:{home:'السور',rev:'المراجعة',set:'الإعدادات',help:'المساعدة',search:'ابحث عن سورة',from:'من آية',to:'إلى آية',hide:'إخفاء',mic:'سمِّع',stop:'إيقاف',play:'استماع',rep:'تكرار',tip:'اضغط رقم الآية بعد حفظها لتدخل المراجعة',none:'لا توجد مراجعة مستحقة اليوم',good:'أتقنتها',again:'أعدها غداً',saved:'محفوظة',nomic:'التسميع الصوتي غير متاح هنا. جرّب فتح الرابط في Safari وتأكد من تفعيل الإملاء.',listen:'أستمع…',noaud:'تعذر تشغيل الصوت. تحتاج إلى إنترنت.',exp:'تصدير نسخة',imp:'استيراد نسخة',tok:'رمز GitHub (صلاحية gist فقط)',save:'حفظ الرمز والمزامنة',note:'أي شخص لديه رابط الـ Gist السري يستطيع قراءته.',cloud:'في السحابة نسخة أحدث. تحميلها بدلاً من بيانات هذا الجهاز؟',over:'استبدال نسخة السحابة ببيانات هذا الجهاز؟',ok:'تمت المزامنة',err:'تعذرت المزامنة، سأعيد المحاولة'},
en:{home:'Surahs',rev:'Review',set:'Settings',help:'Help',search:'Search surah number or Arabic name',from:'From ayah',to:'To ayah',hide:'Hide',mic:'Recite',stop:'Stop',play:'Listen',rep:'Repeat',tip:'Tap an ayah number once memorised to add it to review',none:'Nothing to review today',good:'Got it',again:'Again tomorrow',saved:'memorised',nomic:'Voice recitation is unavailable here. Try the link in Safari and turn on Dictation.',listen:'Listening…',noaud:'Could not play audio. Internet is needed.',exp:'Export backup',imp:'Import backup',tok:'GitHub token (gist scope only)',save:'Save token and sync',note:'Anyone with the secret Gist link can read it.',cloud:'The cloud copy is newer. Load it in place of this device’s data?',over:'Overwrite the cloud copy with this device’s data?',ok:'Synced',err:'Sync failed, will retry'}};
Object.assign(T.ar,{stat:'الإحصائيات',sum:'ملخص الجلسة',errs:'الأخطاء',okn:'تسميع صحيح',sess:'الجلسات',clean:'جلسات بلا خطأ',none0:'لا أخطاء، أحسنت',close:'إغلاق',ay:'آية',word:'الكلمة',alert:'صوت عند الخطأ',nodata:'لم تُسجَّل جلسات بعد'});
Object.assign(T.en,{stat:'Stats',sum:'Session summary',errs:'Mistakes',okn:'Correct recitations',sess:'Sessions',clean:'Sessions with no mistakes',none0:'No mistakes, well done',close:'Close',ay:'Ayah',word:'word',alert:'Sound on mistake',nodata:'No sessions yet'});
Object.assign(T.ar,{reciter:'القارئ',memo:'حفظتها (أضف للمراجعة)',unmemo:'إزالة من المراجعة',wait:'جارٍ التحميل…',off:'تعذر التحميل. تحتاج إلى إنترنت.',find2:'ابحث عن سورة أو كلمات من آية',size:'حجم خط الآيات',tip:'اضغط رقم الآية للتفسير والمعاني والحفظ'});
Object.assign(T.en,{reciter:'Reciter',memo:'Memorised (add to review)',unmemo:'Remove from review',wait:'Loading…',off:'Could not load. Internet is needed.',find2:'Search a surah or Arabic words from an ayah',size:'Ayah text size',tip:'Tap an ayah number for tafsir, word meanings and memorising'});
Object.assign(T.ar,{prev:'الآية السابقة',next:'الآية التالية',tafsir:'تفسير الآية',nomean:'هذه الكلمة ليس لها شرح خاص في كتاب السراج (يشرح الكلمات الغريبة فقط). افتح تفسير الآية.',others:'كلمات مشروحة في هذه الآية:',tip:'اضغط مطولاً على كلمة لمعناها، واضغط رقم الآية للتفسير والحفظ',fixtip:'إن كانت قراءتك صحيحة فاضغط الكلمة لإلغاء الخطأ'});
Object.assign(T.en,{prev:'Previous ayah',next:'Next ayah',tafsir:'Ayah tafsir',nomean:'Al-Siraj has no entry for this word (it explains uncommon words only). Open the ayah tafsir.',others:'Words explained in this ayah (Arabic):',tip:'Long-press a word for its meaning; tap an ayah number for tafsir and memorising',fixtip:'If you read it correctly, tap the word to remove the mistake'});
const t=k=>T[D.lang][k];
const REC=[['Alafasy_128kbps','العفاسي'],['Husary_128kbps','الحصري'],['Minshawy_Murattal_128kbps','المنشاوي'],['Abdul_Basit_Murattal_192kbps','عبد الباسط'],['Abdurrahmaan_As-Sudais_192kbps','السديس'],['Saood_ash-Shuraym_128kbps','الشريم'],['MaherAlMuaiqly128kbps','ماهر المعيقلي'],['Ghamadi_40kbps','الغامدي'],['Yasser_Ad-Dussary_128kbps','ياسر الدوسري']];
const SRC=[['arabic_moyassar','التفسير الميسر'],['arabic_mokhtasar','المختصر في التفسير'],['arabic_seraj','معاني الكلمات (السراج)'],['arabic_yaseer','بيان معاني القرآن'],['arabic_nafahat','النفحات المكية']];
const opts=(l,v)=>l.map(([k,n])=>`<option value="${k}" ${k===v?'selected':''}>${n}</option>`).join('');
const fix=x=>x.replace(/\u0657/g,'\u08F0').replace(/\u065E/g,'\u08F1').replace(/\u0656/g,'\u08F2');
let fs=+localStorage.getItem('fs')||28,idx=null;
function size(v){fs=Math.min(60,Math.max(18,v));document.documentElement.style.setProperty('--fs',fs+'px');localStorage.setItem('fs',fs)}
size(fs);
function save(){localStorage.setItem('pos',JSON.stringify({tab,cur,from,to,y:scrollY}))}
addEventListener('scroll',()=>{clearTimeout(save.x);save.x=setTimeout(save,300)});addEventListener('pagehide',save);
let pd=0,pf=0;const dist=e=>Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);
addEventListener('touchstart',e=>{if(e.touches.length===2){pd=dist(e);pf=fs}},{passive:true});
addEventListener('touchmove',e=>{if(e.touches.length===2&&pd)size(Math.round(pf*dist(e)/pd))},{passive:true});
addEventListener('touchend',()=>pd=0);
function go(k){const[x,a]=k.split(':').map(Number);stopAll();$('#ov')?.remove();tab='home';cur=x;from=a-a%10;to=Math.min(from+9,Q[x][1].length-1);render();$(`[data-a="${a}"]`).scrollIntoView({block:'center'})}
function sheet(a){$('#ov')?.remove();if(a<from||a>to){stopAll();$('#ov')?.remove();from=a-a%10;to=Math.min(from+9,Q[cur][1].length-1);render()}const k=cur+':'+a,d=document.createElement('div');d.id='ov';d.dataset.k=k;
 d.innerHTML=`<div><div class="row"><button id="close">${t('close')}</button><button id="memo" data-k="${k}">${t(D.ayat[k]?'unmemo':'memo')}</button></div><div class="row"><button data-n="${a-1}" ${a?'':'disabled'}>${t('prev')}</button><button data-n="${a+1}" ${a<Q[cur][1].length-1?'':'disabled'}>${t('next')}</button></div><h1>${Q[cur][0]}، ${t('ay')} ${a+1}</h1><div class="q">${fix(Q[cur][1][a])}</div><select id="src">${opts(SRC,D.src)}</select><p id="tf" dir="rtl"></p></div>`;document.body.append(d);tafsir()}
async function tafsir(){const o=$('#ov'),el=$('#tf'),src=$('#src').value,[x,a]=o.dataset.k.split(':').map(Number);el.textContent=t('wait');
 try{const r=await fetch(`https://quranenc.com/api/v1/translation/aya/${src}/${x+1}/${a+1}`);if(!r.ok)throw 0;const v=(await r.json()).result.translation;if($('#src')?.value===src&&o.isConnected)el.textContent=v}catch{el.textContent=t('off')}}
async function meaning(el){const[a,j]=el.dataset.p.split(':').map(Number),w=el.textContent;$('#pop')?.remove();
 const d=document.createElement('div');d.id='pop';d.innerHTML=`<div class="row"><button data-n="${a}">${t('tafsir')}</button><button id="px">${t('close')}</button></div><div class="q">${w}</div><p id="wm" dir="rtl">${t('wait')}</p>`;document.body.append(d);
 const out=d.querySelector('#wm'),r0=el.getBoundingClientRect(),place=()=>{const h=d.offsetHeight,below=r0.bottom+8;d.style.top=Math.max(50,below+h<innerHeight-130?below:r0.top-h-8)+'px'};place();
 try{const r=await fetch(`https://quranenc.com/api/v1/translation/aya/arabic_seraj/${cur+1}/${a+1}`);if(!r.ok)throw 0;
  const lines=((await r.json()).result.translation||'').split('\n').filter(x=>x.trim()),key=sk(w),same=(x,y)=>x===y||x.length>2&&y.length>2&&(x.endsWith(y)||y.endsWith(x));
  const found=lines.filter(l=>l.includes(':')&&l.split(':')[0].split(/\s+/).map(sk).some(h=>h&&same(h,key)));
  out.textContent=found.length?found.join('\n'):t('nomean')+(lines.length?'\n\n'+t('others')+'\n'+lines.join('\n'):'')}catch{out.textContent=t('off')}place()}
const plain=x=>x.split(/\s+/).map(norm).filter(Boolean).join(' ').replace(/وه(?= |$)/g,'ه');
function search(q){const v=plain(q);if(v.length<3)return'';idx||=Q.flatMap((s,i)=>s[1].map((x,a)=>[i,a,plain(x)]));
 return idx.filter(r=>r[2].includes(v)).slice(0,50).map(([i,a])=>`<button class="s hit" data-go="${i}:${a}"><span><small>${Q[i][0]} ${a+1}</small><br>${fix(Q[i][1][a])}</span></button>`).join('')}
const stats=()=>D.st||={n:0,clean:0,a:{}};
function beep(){const m=$('#m');m.classList.remove('flash');m.offsetWidth;m.classList.add('flash');navigator.vibrate?.(200);
 if(!ac||D.mute)return;ac.resume();const o=ac.createOscillator(),g=ac.createGain();o.type='square';o.frequency.value=220;g.gain.value=.25;o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+.25)}
let last=null;
function forgive(i,btn){const b=last?.bad[i];if(!b||b.done)return;b.done=true;btn.className='';btn.disabled=true;
 const S=stats(),v=S.a[last.s+':'+b.a];if(v){v.err=Math.max(0,v.err-1);if(v.w[b.j]&&--v.w[b.j].n<1)delete v.w[b.j];
  if(last.by[b.a].every(e=>e.matches('.ok,.f')||last.bad.some(z=>z.done&&e.dataset.p===z.a+':'+z.j)))v.ok++}
 if(--last.left===0)S.clean++;changed()}
function finish(){const x=ses;ses=null;if(!x||!x.els.some(e=>e.matches('.ok,.f,.miss')))return;
 const S=stats(),by={},bad=[];x.els.forEach(e=>{const[a,j]=e.dataset.p.split(':').map(Number);(by[a]||=[]).push(e);if(e.classList.contains('miss'))bad.push({a,j,w:e.textContent})});
 let good=0;for(const a in by){if(!by[a].some(e=>e.matches('.ok,.f,.miss')))continue;const v=S.a[x.s+':'+a]||={ok:0,err:0,w:{}};if(by[a].every(e=>e.matches('.ok,.f'))){v.ok++;good++}
  for(const b of bad)if(b.a==a){v.err++;(v.w[b.j]||={w:b.w,n:0}).n++}}
 S.n++;if(!bad.length)S.clean++;changed();last={s:x.s,bad,left:bad.length,by};
 const d=document.createElement('div');d.id='ov';d.innerHTML=`<div><h1>${t('sum')}</h1><p>${t('errs')}: <b>${bad.length}</b><br>${t('okn')} (${t('ay')}): <b>${good}</b></p>`+(bad.length?`<p><small>${t('fixtip')}</small></p>`+bad.map((b,i)=>`<p>${Q[x.s][0]}، ${t('ay')} ${b.a+1}، ${t('word')} ${b.j+1}: <button class="miss" data-fx="${i}">${b.w}</button></p>`).join(''):good?`<p>${t('none0')}</p>`:'')+`<button id="close">${t('close')}</button></div>`;document.body.append(d)}
function statPage(){const S=stats(),l=Object.entries(S.a),sum=k=>l.reduce((n,[,v])=>n+v[k],0);
 return`<h1>${t('stat')}</h1><p>${t('sess')}: <b>${S.n}</b><br>${t('clean')}: <b>${S.clean}</b><br>${t('errs')}: <b>${sum('err')}</b><br>${t('okn')} (${t('ay')}): <b>${sum('ok')}</b></p>`+(l.length?l.sort((a,b)=>b[1].err-a[1].err).map(([k,v])=>{const[s,a]=k.split(':').map(Number);return`<p><button data-go="${k}">${Q[s][0]}، ${t('ay')} ${a+1} ↗</button><br><small>${t('errs')}: ${v.err} | ${t('okn')}: ${v.ok}</small><br>${Object.entries(v.w).map(([j,w])=>`<span class="miss">${w.w}</span> <small>(${t('word')} ${+j+1}) ×${w.n}</small>`).join('، ')}</p>`}).join(''):`<p>${t('nodata')}</p>`)}
const H={ar:['في GitHub أنشئ مستودعاً عاماً (Public).','فك الضغط في تطبيق الملفات، ثم Add file ← Upload files وارفع كل الملفات.','Settings ← Pages ← Deploy from a branch ← main ← / (root).','افتح https://USERNAME.github.io/REPO/ في Safari، ثم مشاركة ← إضافة إلى الشاشة الرئيسية.','للتسميع: الإعدادات ← عام ← لوحة المفاتيح ← تفعيل الإملاء، واسمح بالميكروفون. التعرف تقريبي ولا يفحص التجويد أو التشكيل. اقرأ بتمهل متصل في مكان هادئ. اضغط مطولاً على كلمة لمعناها، واضغط الكلمة الحمراء لإلغاء الخطأ. كبّر الخط وصغّره بإصبعين.','للمزامنة: GitHub ← Settings ← Developer settings ← Personal access tokens ← Tokens (classic)، اختر gist فقط، والصق الرمز في الإعدادات.','صدّر نسخة احتياطية دورياً. حذف أيقونة التطبيق قد يمحو البيانات.'],
en:['On GitHub create a Public repository.','Unzip in Files, then Add file → Upload files and upload every file.','Settings → Pages → Deploy from a branch → main → / (root).','Open https://USERNAME.github.io/REPO/ in Safari, then Share → Add to Home Screen.','For recitation: iPhone Settings → General → Keyboard → Enable Dictation, and allow the microphone. Matching is approximate and does not check tajweed or vowels. Recite steadily somewhere quiet. Long-press a word for its meaning and tap a red word to clear the mistake. Pinch with two fingers to resize text.','For sync: GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic), tick gist only, paste it in Settings.','Export a backup regularly. Deleting the Home Screen icon can erase data.']};
function store(){localStorage.setItem(KEY,JSON.stringify(D))}
function changed(){D.updated=Date.now();store();clearTimeout(changed.x);changed.x=setTimeout(sync,2000)}
async function api(path,opt={}){const r=await fetch('https://api.github.com/gists'+path,{...opt,cache:'no-store',headers:{Authorization:'Bearer '+token}});if(!r.ok)throw r.status;return r.json()}
async function sync(){if(!token||sync.busy)return;sync.busy=true;try{
 if(!gid){const l=await api('?per_page=100');gid=(l.find(g=>g.files['hifz.json'])||{}).id||'';localStorage.setItem('gid',gid)}
 let cloud=null;if(gid){const f=(await api('/'+gid)).files['hifz.json'];cloud=JSON.parse(f.truncated?await(await fetch(f.raw_url)).text():f.content)}
 if(cloud&&cloud.updated!==synced&&cloud.updated!==D.updated){
  if(confirm(t('cloud'))){D=cloud;store();mark(D.updated);render();return}
  if(!confirm(t('over')))return}
 if(!cloud||cloud.updated!==D.updated){const body=JSON.stringify({public:false,files:{'hifz.json':{content:JSON.stringify(D)}}});
  const g=await api(gid?'/'+gid:'',{method:gid?'PATCH':'POST',body});gid=g.id;localStorage.setItem('gid',gid)}
 mark(D.updated);say(t('ok'))}catch{say(t('err'))}finally{sync.busy=false}}
function mark(v){synced=v;localStorage.setItem('syn',v)}
function say(s){msg=s;const e=$('#msg');if(e)e.textContent=s}
addEventListener('online',sync);
const norm=w=>w.replace(/ـٰ|ٰ/g,'').replace(/[^\u0621-\u064A\u0671]/g,'').replace(/[اأإآٱء]/g,'').replace(/ة/g,'ه').replace(/[ىئ]/g,'ي').replace(/ؤ/g,'و');
function near(a,b){if(a===b)return true;if(Math.min(a.length,b.length)<3)return false;let i=0;while(a[i]===b[i])i++;const x=a.length-b.length;return x===0?a.slice(i+1)===b.slice(i+1):x===1?a.slice(i+1)===b.slice(i):x===-1&&a.slice(i)===b.slice(i+1)}
const bare=w=>w.replace(/[^\u0621-\u064A\u0671]/g,'');
const sk=w=>norm(w).replace(/(.)\1+/g,'$1');
const MQ={الم:'الف لام ميم',المص:'الف لام ميم صاد',الر:'الف لام را',المر:'الف لام ميم را',كهيعص:'كاف ها يا عين صاد',طه:'طا ها',طسم:'طا سين ميم',طس:'طا سين',يس:'يا سين',ص:'صاد',حم:'حا ميم',عسق:'عين سين قاف',ق:'قاف',ن:'نون'};
// مطابقة الحروف المتصلة حتى لا يُحسب الإدغام ودمج الكلمات أو فصلها خطأً
function match(words,heard){
 const E=[],own=[],opt=[],W=words.map(x=>sk(x.text));
 words.forEach((x,k)=>{const m=x.first&&MQ[bare(x.text)];if(m){W[k]=sk(m.replace(/ /g,''));heard=heard.map(h=>h===bare(x.text)?m:h)}});
 const H=heard.join(' ').split(/\s+/).map(sk).join('').replace(/(.)\1+/g,'$1');
 let len=0,n=0;while(n<W.length&&len<H.length+30)len+=W[n++].length;
 for(let k=0;k<n;k++){const w=W[k],next=W.slice(k+1).find(Boolean)||'',r=bare(words[k].text);
  [...w].forEach((c,i)=>{const last=i===w.length-1&&!!next;E.push(c);own.push(k);
   opt.push(last&&(c===next[0]||r.endsWith('ن')&&/^[ينملوربي]/.test(next)||r.endsWith('م')&&/^[مب]/.test(next)))})}
 const R=H.length,C=E.length,D_=[];
 for(let i=0;i<=R;i++){D_[i]=new Float32Array(C+1);for(let j=0;j<=C;j++){
  if(!i&&!j)continue;let v=1e9;
  if(i)v=D_[i-1][j]+1;
  if(j)v=Math.min(v,D_[i][j-1]+(opt[j-1]?0:1));
  if(i&&j)v=Math.min(v,D_[i-1][j-1]+(H[i-1]===E[j-1]?0:opt[j-1]?.2:1));
  D_[i][j]=v}}
 let j=0;for(let k=1;k<=C;k++)if(D_[R][k]<D_[R][j])j=k;
 const hit=W.map(()=>0),need=W.map(()=>0);E.forEach((c,x)=>{if(!opt[x])need[own[x]]++});
 for(let i=R;i>0&&j>0;){
  if(H[i-1]===E[j-1]&&D_[i][j]===D_[i-1][j-1]){if(!opt[j-1])hit[own[j-1]]++;i--;j--}
  else if(D_[i][j]===D_[i][j-1]+(opt[j-1]?0:1))j--;
  else if(D_[i][j]===D_[i-1][j]+1)i--;
  else{i--;j--}}
 const good=W.map((w,k)=>w&&(need[k]?hit[k]/need[k]>=(need[k]<3?.5:.6):false));
 let end=0;good.forEach((g,k)=>{if(g)end=k+1});
 return{end,res:W.slice(0,end).map((w,k)=>!w?'':good[k]||!need[k]?'ok':'miss')}}
function stopAll(){if(rec){const r=rec;rec=null;r.onresult=null;r.stop()}finish();if(au){au.pause();au=null}}
function recite(){const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(rec){stopAll();return render()}stopAll();if(!R)return say(t('nomic'));
 hide=true;render();ac||=new(window.AudioContext||window.webkitAudioContext)();ac.resume();const els=[...document.querySelectorAll('.w')],all=els.map(e=>({text:e.textContent,first:e.dataset.p.endsWith(':0')}));els.forEach(e=>e.classList.remove('ok','miss','show','f'));
 let pos=0,end=0;const told=new Set();ses={s:cur,els};rec=new R();rec.lang='ar-SA';rec.continuous=true;rec.interimResults=true;
 rec.onresult=e=>{const l=[...e.results],heard=l.map(r=>r[0].transcript).join(' ').split(/\s+/).filter(x=>norm(x));if(!heard.length)return;
  const done=l.at(-1).isFinal,m=match(all.slice(pos),heard);end=pos+m.end;let bad=false;
  els.forEach((el,k)=>{if(k<pos||el.classList.contains('f'))return;el.classList.remove('ok','miss');let v=m.res[k-pos];
   // لا يُحكم بالخطأ إلا بعد التأكد
   if(v==='miss'&&m.res.slice(k-pos+1).filter(x=>x==='ok').length<(done?1:3))v='';
   if(v)el.classList.add(v);if(v==='miss'&&!told.has(k)){told.add(k);bad=true}});
  if(bad)beep();if(end>pos)els[end-1].scrollIntoView({block:'center'})};
 rec.onerror=e=>{if(e.error!=='no-speech'){rec=null;finish();render();say(t('nomic'))}};
 rec.onend=()=>{if(rec){pos=Math.max(pos,end);try{rec.start()}catch{rec=null;finish();render()}}};
 rec.start();$('#mic').textContent=t('stop');$('#mic').classList.add('on');say(t('listen'))}
function play(){if(au){stopAll();return render()}stopAll();render();let a=from,n=0;const p=x=>String(x).padStart(3,'0');au=new Audio();
 const go=()=>{au.src=`https://everyayah.com/data/${D.reciter||REC[0][0]}/${p(cur+1)}${p(a+1)}.mp3`;au.play().catch(()=>say(t('noaud')))};
 au.onended=()=>{if(++n>=rep){n=0;if(++a>to){au=null;return render()}}go()};go();$('#play').textContent=t('stop')}
function ayah(i){return fix(Q[cur][1][i]).split(/\s+/).map((w,j)=>/[\u0621-\u064A\u0671]/.test(w)?`<span class="w" data-p="${i}:${j}">${w}</span>`:w).join(' ')+` <button class="a ${D.ayat[cur+':'+i]?'done':''}" data-a="${i}">﴿${(i+1).toLocaleString('ar-EG')}﴾</button> `}
const count=s=>Object.keys(D.ayat).filter(k=>k.startsWith(s+':')).length;
function render(){document.documentElement.lang=D.lang;document.documentElement.dir=D.lang==='ar'?'rtl':'ltr';let h='';
 if(tab==='home'&&cur===null)h=`<h1>${t('home')}</h1><input id="find" placeholder="${t('find2')}"><div id="res"></div>`+Q.map((s,i)=>`<button class="s" data-s="${i}"><span>${i+1}. ${s[0]}</span><small>${count(i)}/${s[1].length} ${t('saved')}</small></button>`).join('');
 else if(tab==='home'){const n=Q[cur][1].length,o=v=>Q[cur][1].map((_,i)=>`<option value="${i}" ${i===v?'selected':''}>${i+1}</option>`).join('');
  h=`<div class="row"><button id="back">${t('home')}</button><h1>${Q[cur][0]}</h1></div><div class="row"><label>${t('from')}<select id="from">${o(from)}</select></label><label>${t('to')}<select id="to">${o(to)}</select></label><label>${t('rep')}<select id="rep">${[1,3,5,10].map(x=>`<option ${x===rep?'selected':''}>${x}</option>`).join('')}</select></label></div><div class="row"><label>${t('reciter')}<select id="reciter">${opts(REC,D.reciter)}</select></label></div><small>${t('tip')}</small><p id="msg"></p><div class="q ${hide?'hide':''}">`;
  for(let i=from;i<=Math.min(to,n-1);i++)h+=ayah(i);
  h+=`</div><div id="bar"><button id="hide" class="${hide?'on':''}">${t('hide')}</button><button id="play">${t('play')}</button><button id="mic">${t('mic')}</button></div>`}
 else if(tab==='rev'){const due=Object.entries(D.ayat).filter(([,v])=>v.due<=Date.now());h=`<h1>${t('rev')} (${due.length})</h1>`+(due.length?due.slice(0,20).map(([k])=>{const[s,a]=k.split(':').map(Number);return`<p><button data-go="${k}">${Q[s][0]} ${a+1} ↗</button></p><div class="q hide">${fix(Q[s][1][a]).split(' ').map(w=>`<span class="w">${w}</span>`).join(' ')}</div><div class="row"><button data-g="${k}">${t('good')}</button><button data-r="${k}">${t('again')}</button></div>`}).join(''):`<p>${t('none')}</p>`)}
 else if(tab==='stat')h=statPage();
 else if(tab==='set')h=`<h1>${t('set')}</h1><div class="row"><button data-l="ar">العربية</button><button data-l="en">English</button></div><div class="row"><button id="mute" class="${D.mute?'':'on'}">${t('alert')}</button></div><div class="row"><button id="exp">${t('exp')}</button><label class="file">${t('imp')}<input type="file" id="imp" accept=".json"></label></div><label>${t('tok')}<input type="password" id="tok" value="${token.replace(/"/g,'')}"></label><div class="row"><button id="savetok">${t('save')}</button></div><p><small>${t('note')}</small></p><p id="msg">${msg}</p>`;
 else h=`<h1>${t('help')}</h1><ol>${H[D.lang].map(x=>`<li>${x}</li>`).join('')}</ol><small>Text: QuranEnc via quran-json (CC BY-SA 4.0). Audio: everyayah.com. Tafsir: quranenc.com</small>`;
 $('#m').innerHTML=h;setTimeout(save);$('#n').innerHTML=['home','rev','stat','set','help'].map(k=>`<button data-t="${k}" class="${k===tab?'on':''}">${t(k)}</button>`).join('')}
let lt=0,lp=false,lx=0,ly=0;const unpress=()=>clearTimeout(lt);
document.addEventListener('pointerdown',e=>{unpress();lp=false;const w=e.target.closest('.w[data-p]');if(!w||!e.isPrimary)return;lx=e.clientX;ly=e.clientY;lt=setTimeout(()=>{lp=true;meaning(w)},500)});
document.addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-lx,e.clientY-ly)>10)unpress()});
for(const n of['pointerup','pointercancel','touchstart'])document.addEventListener(n,e=>{if(n!=='touchstart'||e.touches.length>1)unpress()},{passive:true});
document.addEventListener('contextmenu',e=>{if(e.target.closest('.w'))e.preventDefault()});
document.onclick=e=>{if(lp){lp=false;return}
 if($('#pop')){if(!e.target.closest('#pop'))return $('#pop').remove();if(e.target.id==='px')return $('#pop').remove()}
 const b=e.target.closest('button,.w');if(!b)return;const d=b.dataset;
 if(d.fx!==undefined)return forgive(+d.fx,b);
 if(b.classList.contains('w')){if(b.classList.contains('miss')){b.classList.remove('miss');return b.classList.add('f','show')}return b.classList.toggle('show')}
 if(d.n){$('#pop')?.remove();return sheet(+d.n)}
 if(b.id==='close')return $('#ov').remove();
 if(b.id==='mic')return recite();if(b.id==='play')return play();
 if(d.go)return go(d.go);if(d.a)return sheet(+d.a);
 if(b.id==='memo'){const k=d.k;if(D.ayat[k])delete D.ayat[k];else D.ayat[k]={step:0,due:Date.now()+DAY};b.textContent=t(D.ayat[k]?'unmemo':'memo');$(`[data-a="${k.split(':')[1]}"]`)?.classList.toggle('done');return changed()}
 stopAll();
 if(d.t){tab=d.t;msg='';scrollTo(0,0)}else if(d.s){cur=+d.s;from=0;to=Math.min(9,Q[cur][1].length-1);scrollTo(0,0)}
 else if(b.id==='back')cur=null;else if(b.id==='hide')hide=!hide;
 else if(d.g||d.r){const v=D.ayat[d.g||d.r];v.step=d.g?Math.min(v.step+1,5):0;v.due=Date.now()+STEPS[v.step]*DAY;changed()}
 else if(d.l){D.lang=d.l;changed()}
 else if(b.id==='mute'){D.mute=!D.mute;changed()}
 else if(b.id==='exp'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(D)],{type:'application/json'}));a.download='hifz-backup.json';a.click()}
 else if(b.id==='savetok'){token=$('#tok').value.trim();localStorage.setItem('tk',token);sync()}
 render()};
document.onchange=async e=>{const x=e.target;if(x.id==='rep')return rep=+x.value;
 if(x.id==='src'){D.src=x.value;changed();return tafsir()}
 if(x.id==='reciter'){D.reciter=x.value;stopAll();changed();return render()}
 if(x.id==='from'||x.id==='to'){stopAll();if(x.id==='from'){from=+x.value;to=Math.max(to,from)}else{to=+x.value;from=Math.min(from,to)}render()}
 if(x.id==='imp'){try{const n=JSON.parse(await x.files[0].text());if(!n.ayat)throw 0;D=n;changed();render()}catch{alert('✗')}}};
document.oninput=e=>{if(e.target.id==='find'){$('#res').innerHTML=search(e.target.value);const v=norm(e.target.value),r=e.target.value.trim();document.querySelectorAll('.s[data-s]').forEach(s=>s.hidden=!!r&&!(+r?+s.dataset.s+1===+r:norm(Q[s.dataset.s][0]).includes(v)))}};
fetch('quran.json').then(r=>r.json()).then(q=>{Q=q;let p={};try{p=JSON.parse(localStorage.getItem('pos'))||{}}catch{}if(p.tab){tab=p.tab;cur=p.cur;from=p.from;to=p.to}render();document.fonts.ready.then(()=>scrollTo(0,p.y||0));sync()});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
