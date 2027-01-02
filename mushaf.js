// صفحة كمصحف المدينة: نفس الأسطر والكلمات. بيانات التوزيع: quran-qcf4 (MIT)
(()=>{
let M=null;const oldRender=render,tx=(ar,en)=>D.lang==='ar'?ar:en,num=n=>n.toLocaleString('ar-EG'),letter=/[\u0621-\u064A\u0671]/;
const pageOf=(s,a)=>M.findIndex(p=>p.some(l=>Array.isArray(l[1])&&l[1].some(g=>g[0]===s&&g[1]===a)));
// كل كلمة مع علامات الوقف التالية لها، ورقمها كما يعرفه التطبيق
function tokens(s,a){const r=[];fix(Q[s][1][a]).split(/\s+/).forEach((w,j)=>{if(letter.test(w))r.push({j,w});else if(r.length)r.at(-1).w+=' '+w});return r}
function line(l){if(l[1]==='h')return`<div class="ml mh">سُورَةُ ${Q[l[2]][0]}</div>`;
 if(l[1]==='b')return`<div class="ml mc">${fix(Q[0][1][0])}</div>`;
 let h='';for(const[s,a,from,to,end]of l[1]){const mine=s===cur;
  for(const{j,w}of tokens(s,a).slice(from,to))h+=mine?`<span class="w" data-p="${a}:${j}">${w}</span> `:`<span>${w}</span> `;
  if(end)h+=mine?`<button class="a ${D.ayat[s+':'+a]?'done':''}" data-a="${a}">${num(a+1)}</button> `:`<span class="a">${num(a+1)}</span> `}
 return`<div class="ml">${h}</div>`}
// حجم خط واحد يجعل أطول سطر بعرض الشاشة
function fit(q){if(!q.isConnected)return;const L=[...q.children];q.style.fontSize='20px';L.forEach(e=>e.style.justifyContent='flex-start');
 const W=q.clientWidth,wide=L.map(e=>[...e.children].reduce((t,c)=>t+c.getBoundingClientRect().width,0)+4*e.children.length),max=Math.max(...wide);
 if(max)q.style.fontSize=Math.min(34,20*W/max*.99)+'px';
 L.forEach((e,i)=>e.style.justifyContent=!e.children.length||wide[i]<max*.75?'center':'space-between')}
function turn(step){const p=pageOf(cur,from)+step;if(p<0||p>=M.length)return;stopAll();$('#ov')?.remove();
 const segs=M[p].filter(l=>Array.isArray(l[1])).flatMap(l=>l[1]),g=segs.find(g=>g[0]===cur)||segs[0];
 cur=g[0];from=g[1];to=Math.max(...segs.filter(x=>x[0]===cur).map(x=>x[1]));render();scrollTo(0,0)}
render=function(){oldRender();if(tab!=='home'||cur===null||!M)return;
 const on=D.page!==false,row=document.querySelector('.top .row'),q=document.querySelector('#m .q');
 const btn=(text,label,fn)=>{const b=document.createElement('button');b.textContent=text;b.setAttribute('aria-label',label);b.onclick=e=>{e.stopPropagation();fn()};return b};
 row.append(btn(on?'☰':'📖',on?tx('عرض الآيات','Ayah view'):tx('صفحة المصحف','Mushaf page'),()=>{stopAll();D.page=!on;changed();render()}));
 if(!on)return;const p=pageOf(cur,from),mine=M[p].filter(l=>Array.isArray(l[1])).flatMap(l=>l[1]).filter(g=>g[0]===cur).map(g=>g[1]);
 from=Math.min(...mine);to=Math.max(...mine);
 document.querySelectorAll('#from,#to').forEach(e=>e.remove());
 const label=document.createElement('span');label.textContent=num(p+1);label.style.textAlign='center';
 row.lastChild.before(btn('›',tx('الصفحة السابقة','Previous page'),()=>turn(-1)),label,btn('‹',tx('الصفحة التالية','Next page'),()=>turn(1)));
 row.querySelectorAll('button')[1].style.direction=row.querySelectorAll('button')[2].style.direction='ltr';
 q.classList.add('mushaf');q.innerHTML=M[p].map(line).join('');fit(q);document.fonts.load('20px QF').then(()=>fit(q))};
addEventListener('resize',()=>{const q=document.querySelector('.mushaf');if(q)fit(q)});
fetch('mushaf.json').then(r=>r.json()).then(d=>{M=d;if(cur!==null&&!rec)render()});
H.ar.push('في صفحة السورة: زر ☰ يبدل إلى عرض الآيات وزر 📖 يعيد صفحة المصحف. السهمان لتقليب الصفحات.');H.en.push('On a surah page, ☰ switches to ayah view and 📖 returns to the mushaf page. The arrows turn pages.');
})();
