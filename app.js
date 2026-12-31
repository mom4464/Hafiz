const $=s=>document.querySelector(s),KEY='hifz',DAY=864e5,STEPS=[1,3,7,14,30,60];
let D={lang:'ar',ayat:{},updated:0},Q=[],tab='home',cur=null,from=0,to=0,hide=false,rec=null,au=null,rep=3,msg='',ses=null,ac=null;
try{Object.assign(D,JSON.parse(localStorage.getItem(KEY)))}catch{}
let token=localStorage.getItem('tk')||'',gid=localStorage.getItem('gid')||'',synced=+localStorage.getItem('syn')||0;
const T={ar:{home:'السور',rev:'المراجعة',set:'الإعدادات',help:'المساعدة',search:'ابحث عن سورة',from:'من آية',to:'إلى آية',hide:'إخفاء',mic:'سمِّع',stop:'إيقاف',play:'استماع',rep:'تكرار',tip:'اضغط رقم الآية بعد حفظها لتدخل المراجعة',none:'لا توجد مراجعة مستحقة اليوم',good:'أتقنتها',again:'أعدها غداً',saved:'محفوظة',nomic:'التسميع الصوتي غير متاح هنا. جرّب فتح الرابط في Safari وتأكد من تفعيل الإملاء.',listen:'أستمع…',noaud:'تعذر تشغيل الصوت. تحتاج إلى إنترنت.',exp:'تصدير نسخة',imp:'استيراد نسخة',tok:'رمز GitHub (صلاحية gist فقط)',save:'حفظ الرمز والمزامنة',note:'أي شخص لديه رابط الـ Gist السري يستطيع قراءته.',cloud:'في السحابة نسخة أحدث. تحميلها بدلاً من بيانات هذا الجهاز؟',over:'استبدال نسخة السحابة ببيانات هذا الجهاز؟',ok:'تمت المزامنة',err:'تعذرت المزامنة، سأعيد المحاولة'},
en:{home:'Surahs',rev:'Review',set:'Settings',help:'Help',search:'Search surah number or Arabic name',from:'From ayah',to:'To ayah',hide:'Hide',mic:'Recite',stop:'Stop',play:'Listen',rep:'Repeat',tip:'Tap an ayah number once memorised to add it to review',none:'Nothing to review today',good:'Got it',again:'Again tomorrow',saved:'memorised',nomic:'Voice recitation is unavailable here. Try the link in Safari and turn on Dictation.',listen:'Listening…',noaud:'Could not play audio. Internet is needed.',exp:'Export backup',imp:'Import backup',tok:'GitHub token (gist scope only)',save:'Save token and sync',note:'Anyone with the secret Gist link can read it.',cloud:'The cloud copy is newer. Load it in place of this device’s data?',over:'Overwrite the cloud copy with this device’s data?',ok:'Synced',err:'Sync failed, will retry'}};
Object.assign(T.ar,{stat:'الإحصائيات',sum:'ملخص الجلسة',errs:'الأخطاء',okn:'تسميع صحيح',sess:'الجلسات',clean:'جلسات بلا خطأ',none0:'لا أخطاء، أحسنت',close:'إغلاق',ay:'آية',word:'الكلمة',alert:'صوت عند الخطأ',nodata:'لم تُسجَّل جلسات بعد'});
Object.assign(T.en,{stat:'Stats',sum:'Session summary',errs:'Mistakes',okn:'Correct recitations',sess:'Sessions',clean:'Sessions with no mistakes',none0:'No mistakes, well done',close:'Close',ay:'Ayah',word:'word',alert:'Sound on mistake',nodata:'No sessions yet'});
const t=k=>T[D.lang][k];
const stats=()=>D.st||={n:0,clean:0,a:{}};
function beep(){const m=$('#m');m.classList.remove('flash');m.offsetWidth;m.classList.add('flash');navigator.vibrate?.(200);
 if(!ac||D.mute)return;ac.resume();const o=ac.createOscillator(),g=ac.createGain();o.type='square';o.frequency.value=220;g.gain.value=.25;o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+.25)}
function finish(){const x=ses;ses=null;if(!x||!x.els.some(e=>e.classList.contains('ok')))return;
 const S=stats(),by={},bad=[];x.els.forEach(e=>{const[a,j]=e.dataset.p.split(':').map(Number);(by[a]||=[]).push(e);if(e.classList.contains('miss'))bad.push({a,j,w:e.textContent})});
 let good=0;for(const a in by){if(!by[a].some(e=>e.matches('.ok,.miss')))continue;const v=S.a[x.s+':'+a]||={ok:0,err:0,w:{}};if(by[a].every(e=>e.classList.contains('ok'))){v.ok++;good++}
  for(const b of bad)if(b.a==a){v.err++;(v.w[b.j]||={w:b.w,n:0}).n++}}
 S.n++;if(!bad.length)S.clean++;changed();
 const d=document.createElement('div');d.id='ov';d.innerHTML=`<div><h1>${t('sum')}</h1><p>${t('errs')}: <b>${bad.length}</b><br>${t('okn')} (${t('ay')}): <b>${good}</b></p>`+(bad.length?bad.map(b=>`<p>${Q[x.s][0]}، ${t('ay')} ${b.a+1}، ${t('word')} ${b.j+1}: <span class="miss">${b.w}</span></p>`).join(''):good?`<p>${t('none0')}</p>`:'')+`<button id="close">${t('close')}</button></div>`;document.body.append(d)}
function statPage(){const S=stats(),l=Object.entries(S.a),sum=k=>l.reduce((n,[,v])=>n+v[k],0);
 return`<h1>${t('stat')}</h1><p>${t('sess')}: <b>${S.n}</b><br>${t('clean')}: <b>${S.clean}</b><br>${t('errs')}: <b>${sum('err')}</b><br>${t('okn')} (${t('ay')}): <b>${sum('ok')}</b></p>`+(l.length?l.sort((a,b)=>b[1].err-a[1].err).map(([k,v])=>{const[s,a]=k.split(':').map(Number);return`<p><b>${Q[s][0]}، ${t('ay')} ${a+1}</b><br><small>${t('errs')}: ${v.err} | ${t('okn')}: ${v.ok}</small><br>${Object.entries(v.w).map(([j,w])=>`<span class="miss">${w.w}</span> <small>(${t('word')} ${+j+1}) ×${w.n}</small>`).join('، ')}</p>`}).join(''):`<p>${t('nodata')}</p>`)}
const H={ar:['في GitHub أنشئ مستودعاً عاماً (Public).','فك الضغط في تطبيق الملفات، ثم Add file ← Upload files وارفع كل الملفات.','Settings ← Pages ← Deploy from a branch ← main ← / (root).','افتح https://USERNAME.github.io/REPO/ في Safari، ثم مشاركة ← إضافة إلى الشاشة الرئيسية.','للتسميع: الإعدادات ← عام ← لوحة المفاتيح ← تفعيل الإملاء، واسمح بالميكروفون. التعرف تقريبي ولا يفحص التجويد أو التشكيل.','للمزامنة: GitHub ← Settings ← Developer settings ← Personal access tokens ← Tokens (classic)، اختر gist فقط، والصق الرمز في الإعدادات.','صدّر نسخة احتياطية دورياً. حذف أيقونة التطبيق قد يمحو البيانات.'],
en:['On GitHub create a Public repository.','Unzip in Files, then Add file → Upload files and upload every file.','Settings → Pages → Deploy from a branch → main → / (root).','Open https://USERNAME.github.io/REPO/ in Safari, then Share → Add to Home Screen.','For recitation: iPhone Settings → General → Keyboard → Enable Dictation, and allow the microphone. Matching is approximate and does not check tajweed or vowels.','For sync: GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic), tick gist only, paste it in Settings.','Export a backup regularly. Deleting the Home Screen icon can erase data.']};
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
function match(exp,heard,i){const res={};for(const h of heard){for(let j=i;j<Math.min(i+4,exp.length);j++)if(near(exp[j],h)){for(;i<j;i++)if(exp[i])res[i]='miss';res[j]='ok';i=j+1;break}while(i<exp.length&&!exp[i])i++}return[res,i]}
function stopAll(){if(rec){const r=rec;rec=null;r.onresult=null;r.stop()}finish();if(au){au.pause();au=null}}
function recite(){const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(rec){stopAll();return render()}stopAll();if(!R)return say(t('nomic'));
 hide=true;render();ac||=new(window.AudioContext||window.webkitAudioContext)();ac.resume();const els=[...document.querySelectorAll('.w')],exp=els.map(e=>norm(e.textContent));els.forEach(e=>e.classList.remove('ok','miss','show'));
 let pos=0,end=0;const told=new Set();ses={s:cur,els};rec=new R();rec.lang='ar-SA';rec.continuous=true;rec.interimResults=true;
 rec.onresult=e=>{const heard=[...e.results].map(r=>r[0].transcript).join(' ').split(/\s+/).map(norm).filter(Boolean);const[res,i]=match(exp,heard,pos);end=i;
  els.forEach((el,k)=>{if(k>=pos){el.classList.remove('ok','miss');if(res[k])el.classList.add(res[k])}});if(els.some((el,k)=>el.classList.contains('miss')&&!told.has(k)&&told.add(k)))beep();if(res[i-1])els[i-1].scrollIntoView({block:'center'})};
 rec.onerror=e=>{if(e.error!=='no-speech'){rec=null;finish();render();say(t('nomic'))}};
 rec.onend=()=>{if(rec){pos=Math.max(pos,end);try{rec.start()}catch{rec=null;finish();render()}}};
 rec.start();$('#mic').textContent=t('stop');$('#mic').classList.add('on');say(t('listen'))}
function play(){if(au){stopAll();return render()}stopAll();render();let a=from,n=0;const p=x=>String(x).padStart(3,'0');au=new Audio();
 const go=()=>{au.src=`https://everyayah.com/data/Alafasy_128kbps/${p(cur+1)}${p(a+1)}.mp3`;au.play().catch(()=>say(t('noaud')))};
 au.onended=()=>{if(++n>=rep){n=0;if(++a>to){au=null;return render()}}go()};go();$('#play').textContent=t('stop')}
function ayah(i){return Q[cur][1][i].split(/\s+/).map((w,j)=>/[\u0621-\u064A\u0671]/.test(w)?`<span class="w" data-p="${i}:${j}">${w}</span>`:w).join(' ')+` <button class="a ${D.ayat[cur+':'+i]?'done':''}" data-a="${i}">﴿${(i+1).toLocaleString('ar-EG')}﴾</button> `}
const count=s=>Object.keys(D.ayat).filter(k=>k.startsWith(s+':')).length;
function render(){document.documentElement.lang=D.lang;document.documentElement.dir=D.lang==='ar'?'rtl':'ltr';let h='';
 if(tab==='home'&&cur===null)h=`<h1>${t('home')}</h1><input id="find" placeholder="${t('search')}">`+Q.map((s,i)=>`<button class="s" data-s="${i}"><span>${i+1}. ${s[0]}</span><small>${count(i)}/${s[1].length} ${t('saved')}</small></button>`).join('');
 else if(tab==='home'){const n=Q[cur][1].length,o=v=>Q[cur][1].map((_,i)=>`<option value="${i}" ${i===v?'selected':''}>${i+1}</option>`).join('');
  h=`<div class="row"><button id="back">${t('home')}</button><h1>${Q[cur][0]}</h1></div><div class="row"><label>${t('from')}<select id="from">${o(from)}</select></label><label>${t('to')}<select id="to">${o(to)}</select></label><label>${t('rep')}<select id="rep">${[1,3,5,10].map(x=>`<option ${x===rep?'selected':''}>${x}</option>`).join('')}</select></label></div><small>${t('tip')}</small><p id="msg"></p><div class="q ${hide?'hide':''}">`;
  for(let i=from;i<=Math.min(to,n-1);i++)h+=ayah(i);
  h+=`</div><div id="bar"><button id="hide" class="${hide?'on':''}">${t('hide')}</button><button id="play">${t('play')}</button><button id="mic">${t('mic')}</button></div>`}
 else if(tab==='rev'){const due=Object.entries(D.ayat).filter(([,v])=>v.due<=Date.now());h=`<h1>${t('rev')} (${due.length})</h1>`+(due.length?due.slice(0,20).map(([k])=>{const[s,a]=k.split(':').map(Number);return`<p><small>${Q[s][0]} ${a+1}</small></p><div class="q hide">${Q[s][1][a].split(' ').map(w=>`<span class="w">${w}</span>`).join(' ')}</div><div class="row"><button data-g="${k}">${t('good')}</button><button data-r="${k}">${t('again')}</button></div>`}).join(''):`<p>${t('none')}</p>`)}
 else if(tab==='stat')h=statPage();
 else if(tab==='set')h=`<h1>${t('set')}</h1><div class="row"><button data-l="ar">العربية</button><button data-l="en">English</button></div><div class="row"><button id="mute" class="${D.mute?'':'on'}">${t('alert')}</button></div><div class="row"><button id="exp">${t('exp')}</button><label class="file">${t('imp')}<input type="file" id="imp" accept=".json"></label></div><label>${t('tok')}<input type="password" id="tok" value="${token.replace(/"/g,'')}"></label><div class="row"><button id="savetok">${t('save')}</button></div><p><small>${t('note')}</small></p><p id="msg">${msg}</p>`;
 else h=`<h1>${t('help')}</h1><ol>${H[D.lang].map(x=>`<li>${x}</li>`).join('')}</ol><small>Text: QuranEnc via quran-json (CC BY-SA 4.0). Audio: everyayah.com</small>`;
 $('#m').innerHTML=h;$('#n').innerHTML=['home','rev','stat','set','help'].map(k=>`<button data-t="${k}" class="${k===tab?'on':''}">${t(k)}</button>`).join('')}
document.onclick=e=>{const b=e.target.closest('button,.w');if(!b)return;const d=b.dataset;
 if(b.classList.contains('w'))return b.classList.toggle('show');
 if(b.id==='close')return $('#ov').remove();
 if(b.id==='mic')return recite();if(b.id==='play')return play();
 if(d.a){const k=cur+':'+d.a;if(D.ayat[k])delete D.ayat[k];else D.ayat[k]={step:0,due:Date.now()+DAY};b.classList.toggle('done');return changed()}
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
 if(x.id==='from'||x.id==='to'){stopAll();if(x.id==='from'){from=+x.value;to=Math.max(to,from)}else{to=+x.value;from=Math.min(from,to)}render()}
 if(x.id==='imp'){try{const n=JSON.parse(await x.files[0].text());if(!n.ayat)throw 0;D=n;changed();render()}catch{alert('✗')}}};
document.oninput=e=>{if(e.target.id==='find'){const v=norm(e.target.value),r=e.target.value.trim();document.querySelectorAll('.s').forEach(s=>s.hidden=!!r&&!(+r?+s.dataset.s+1===+r:norm(Q[s.dataset.s][0]).includes(v)))}};
fetch('quran.json').then(r=>r.json()).then(q=>{Q=q;render();sync()});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
