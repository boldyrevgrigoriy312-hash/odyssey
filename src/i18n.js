// Русский и английский язык. Весь сайт написан по-русски, а этот файл на лету
// подставляет перевод в готовую страницу. Сами переводы лежат в en.js.
import { words } from './en.js?v=37';

const units={км:'km',м:'m',см:'cm',г:'g',кг:'kg',т:'t','км/ч':'km/h',ч:'h',мин:'min',млн:'million',млрд:'billion',тыс:'thousand',
 год:'year',года:'year',году:'year',лет:'year',сутки:'day',суток:'day',день:'day',дня:'day',дней:'day',час:'hour',часа:'hour',часов:'hour',
 минута:'minute',минуты:'minute',минут:'minute',секунда:'second',секунды:'second',секунд:'second',месяц:'month',месяца:'month',месяцев:'month',
 раз:'time',раза:'time',метра:'metre',около:'about',и:'and'};
const countable=/^(year|day|hour|minute|second|month|time|metre)$/;
const months={января:'January',февраля:'February',марта:'March',апреля:'April',мая:'May',июня:'June',июля:'July',августа:'August',сентября:'September',октября:'October',ноября:'November',декабря:'December'};
const from={Земли:'Earth',Марса:'Mars',Юпитера:'Jupiter',Сатурна:'Saturn',Нептуна:'Neptune',Плутона:'Pluto',Урана:'Uranus'};

// Числа с единицами: «57,9 млн км», «7 ч 39 мин», «около 3 часов».
function measure(s){
 s=s.replace(/св\. лет/g,'светолет');
 const all=s.match(/[а-яё]+(?:\/[а-яё]+)?/gi)||[];
 if(!/\d/.test(s)||!all.every(w=>units[w]||w==='светолет'))return null;
 let last='';
 return s.replace(/(\d) (?=\d{3}(?!\d))/g,'$1,').replace(/(\d),(\d{1,2})(?!\d)/g,'$1.$2')
  .replace(/[\d.,]+|[а-яё]+(?:\/[а-яё]+)?/gi,w=>{
   if(/^\d/.test(w)){last=w;return w;}
   if(w==='светолет')return 'light-years';
   const u=units[w];if(u==='million'||u==='billion')last='2';
   return countable.test(u)&&last!=='1'?u+'s':u;
  });
}
// Составные подписи, которые собираются из частей.
const rules=[
 [/^(\d{1,2}) ([а-я]+)(?: (\d{4})(?: г\.)?)?$/,(m,d,w,y)=>months[w]&&months[w]+' '+d+(y?', '+y:'')],
 [/^([\d ,]+) (млн|млрд)$/,(m,n,w)=>n.replace(',','.')+(w==='млн'?'M':'B')],
 [/^(\d+ \/ \d+) — (.+)$/,(m,n,t)=>n+' — '+tr(t)],
 [/^(.+?) (?:от|от центра) (Земли|Марса|Юпитера|Сатурна|Нептуна|Плутона|Урана)$/,(m,a,p)=>measure(a)&&measure(a)+' from '+from[p]],
 [/^Диаметр в (.+) (больше|меньше) земного$/,(m,n,w)=>'Its diameter is '+measure(n)+(w==='больше'?' larger':' smaller')+' than Earth’s'],
 [/^Вокруг на (.+)$/,(m,n)=>measure(n)+' in every direction'],
 [/^Через (.+)$/,(m,n)=>'In '+measure(n)],
 [/^(.+) назад$/,(m,n)=>measure(n)&&measure(n)+' ago'],
 [/^ИССЛЕДОВАТЬ (.+?) ↗$/,(m,n)=>'EXPLORE '+tr(n)+' ↗'],
 [/^(Перейти|Иллюстрация): (.+)$/,(m,a,n)=>(a==='Перейти'?'Go to: ':'Illustration: ')+tr(n)],
 [/^Кинематографическая иллюстрация миссии (.+)$/,(m,n)=>'Cinematic illustration of the '+tr(n)+' mission'],
 [/^(.+?) \/ (.+)$/,(m,a,b)=>tr(a)+' / '+tr(b)],
 [/^(.+?) · (.+)$/,(m,a,b)=>tr(a)+' · '+tr(b)]
];
const cyrillic=/[А-Яа-яЁё]/,cache=new Map();
export const missing=new Set();

function tr(source){
 if(!cyrillic.test(source))return source.replace(/^(\d+),(\d+)$/,'$1.$2').replace(/(\d)\s(?=\d{3}(?!\d))/g,'$1,');
 const key=source.replace(/\s+/g,' ').trim();
 if(cache.has(key))return cache.get(key);
 let out=words[key];
 for(const [test,make] of rules){if(out)break;const m=key.match(test);if(m)out=make(...m);}
 if(!out)out=measure(key);
 if(!out&&key===key.toUpperCase()){const k=Object.keys(words).find(w=>w.toUpperCase()===key);if(k)out=words[k].toUpperCase();}
 if(!out){missing.add(key);out=key;}
 if(cache.size>4000)cache.clear();
 cache.set(key,out);return out;
}
const keepSpaces=s=>{const t=tr(s);return s.match(/^\s*/)[0]+t.trim()+(s.trim()?s.match(/\s*$/)[0]:'');};

let lang='ru';
export const language=()=>lang;
const texts=new WeakMap(),marks=new WeakMap(),attrs=['title','aria-label','alt','placeholder'];

function text(node){
 const now=node.nodeValue,known=texts.get(node);
 if(known&&known.shown===now&&known.lang===lang)return;
 const ru=known&&known.shown===now?known.ru:now;
 if(!known&&lang==='ru')return;
 const shown=lang==='en'?keepSpaces(ru):ru;
 texts.set(node,{ru,shown,lang});
 if(shown!==now)node.nodeValue=shown;
}
function attributes(el){
 for(const a of attrs){
  const now=el.getAttribute(a);if(now==null)continue;
  const all=marks.get(el)||{},known=all[a];
  if(known&&known.shown===now&&known.lang===lang||!known&&lang==='ru')continue;
  const ru=known&&known.shown===now?known.ru:now,shown=lang==='en'?tr(ru):ru;
  all[a]={ru,shown,lang};marks.set(el,all);
  if(shown!==now)el.setAttribute(a,shown);
 }
}
function walk(root){
 if(root.nodeType===3)return text(root);
 if(root.nodeType!==1||root.tagName==='SCRIPT'||root.tagName==='STYLE')return;
 attributes(root);
 for(const child of root.childNodes)walk(child);
}
export function setLanguage(next){
 lang=next;document.documentElement.lang=next;
 try{localStorage.setItem('odyssey-lang',next);}catch{}
 document.title=next==='en'?'ODYSSEY — Atlas of the Solar System':'ODYSSEY — Атлас Солнечной системы';
 const b=document.getElementById('langButton');
 b.textContent=next==='en'?'RU':'EN';b.title=next==='en'?'Русский язык':'English';
 b.setAttribute('aria-label',b.title);
 walk(document.body);
}
export function setupLanguage(){
 const button=document.getElementById('langButton');
 new MutationObserver(list=>{
  for(const m of list){
   if(m.target===button||button.contains(m.target))continue;
   if(m.type==='characterData')text(m.target);
   else if(m.type==='attributes')attributes(m.target);
   else for(const n of m.addedNodes)walk(n);
  }
 }).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
 button.onclick=()=>setLanguage(lang==='en'?'ru':'en');
 let saved='ru';try{saved=localStorage.getItem('odyssey-lang')||'ru';}catch{}
 if(saved==='en')setLanguage('en');
}
