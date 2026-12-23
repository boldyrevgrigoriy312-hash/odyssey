// Блок в карточке: сколько лететь, вес на поверхности, размер рядом с другими планетами.
// Расстояния — самые близкие к Земле, млн км. Аппараты и сроки реальные.
const flight={
 sun:[149.6,'Parker Solar Probe до первого сближения','3 месяца'],
 mercury:[77,'Mariner 10','5 месяцев'],
 venus:[38,'«Венера-7»','4 месяца'],
 moon:[.384,'«Аполлон-11»','4 суток'],
 mars:[55,'Perseverance','7 месяцев'],
 jupiter:[588,'Voyager 2','2 года'],
 saturn:[1200,'Voyager 2','4 года'],
 uranus:[2580,'Voyager 2','8,5 года'],
 neptune:[4300,'Voyager 2','12 лет'],
 pluto:[4280,'New Horizons','9,5 года'],
 belt:[240,'Dawn, с остановкой у Весты','7,5 года'],
 halley:[63,'«Вега-1», через Венеру','15 месяцев'],
 haumea:[5100,'Как New Horizons, по расчёту','около 11 лет'],
 makemake:[5600,'Как New Horizons, по расчёту','около 12 лет'],
 eris:[5600,'Как New Horizons, по расчёту','около 12 лет'],
 sedna:[11200,'Как New Horizons, по расчёту','около 24 лет'],
 charon:[4280,'New Horizons','9,5 года'],
 vesta:[171,'Dawn','3 года 10 месяцев'],
 bennu:[.48,'OSIRIS-REx','2 года 3 месяца'],
 churyumov:[62,'Rosetta, с разгонами у планет','10 лет'],
 halebopp:[197,'Аппараты','ещё не летали'],
 atlas:[270,'Аппараты','ещё не летали'],
 iss:[.0004,'Корабль «Союз», быстрая схема','около 3 часов']
};
// Сила тяжести в долях земной.
const gravity={sun:27.9,mercury:.38,venus:.91,moon:.165,mars:.38,jupiter:2.53,saturn:1.06,uranus:.89,neptune:1.14,pluto:.063,haumea:.041,makemake:.05,eris:.084,belt:.029,phobos:.0006,io:.183,europa:.134,ganymede:.146,callisto:.126,enceladus:.0115,titan:.138,triton:.0795,charon:.0294,mimas:.0065,tethys:.0149,dione:.0237,rhea:.027,iapetus:.0228,hyperion:.0019,titania:.0371,miranda:.0081,vesta:.0255};
// Диаметры в тысячах километров.
const row=[['mercury',4.88],['venus',12.1],['earth',12.74],['mars',6.78],['jupiter',139.8],['saturn',116.5],['uranus',50.7],['neptune',49.2]];
const small={moon:3.47,pluto:2.38,haumea:1.6,makemake:1.43,eris:2.33,sedna:1,io:3.64,europa:3.12,ganymede:5.27,callisto:4.82,titan:5.15,triton:2.71,charon:1.21,mimas:.4,tethys:1.06,dione:1.12,rhea:1.53,iapetus:1.47,titania:1.58,miranda:.47,vesta:.53,sun:1392.7};

const num=(v,n=0)=>v.toLocaleString('ru-RU',{maximumFractionDigits:n});
function plural(n,one,few,many){const a=n%10,b=n%100;return a===1&&b!==11?one:a>1&&a<5&&(b<12||b>14)?few:many;}
function duration(seconds){
 const s=seconds,m=s/60,h=m/60,d=h/24,y=d/365.25;
 const say=(v,...w)=>{const r=Math.round(v);return num(r)+' '+plural(r,...w);};
 if(s<1)return 'доли секунды';
 if(s<90)return say(s,'секунда','секунды','секунд');
 if(m<90)return say(m,'минута','минуты','минут');
 if(h<48)return times(h,'час','часа','часов');
 if(d<330)return say(d,'день','дня','дней');
 return say(y,'год','года','лет');
}
// Дробное число всегда с формой «раза», «часа»: 3,7 раза.
const times=(v,...w)=>{const r=Math.round(v*10)/10;return num(r,1)+' '+(Number.isInteger(r)?plural(r,...w):w[1]);};
const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
let weight=60;

function flightBlock(id,parent){
 const f=flight[id]||flight[parent];if(!f)return null;
 const box=make('div','extra');box.append(make('div','meta','Сколько лететь от Земли'));
 for(const [k,v] of [['Самолёт, 900 км/ч',duration(f[0]*1e6/900*3600)],[f[1],f[2]],['Свет',duration(f[0]*1e6/299792)]]){
  const line=make('div','extra-line');line.append(make('span','',k),make('b','',v));box.append(line);
 }
 return box;
}
function weightBlock(id){
 const g=gravity[id];if(!g)return null;
 const box=make('div','extra'),line=make('label','extra-line'),left=make('span','','При весе на Земле, кг'),input=make('input'),out=make('b');
 box.append(make('div','meta','Сколько весили бы вы'));
 input.type='number';input.min=1;input.max=300;input.value=weight;
 const show=()=>{
  weight=Math.min(300,Math.max(0,Number(input.value)||0));
  const w=weight*g;out.textContent=w<1?num(w*1000)+' г':num(w,w<100?1:0)+' кг';
 };
 input.oninput=show;show();left.append(input);line.append(left,out);box.append(line);return box;
}
function sizeBlock(id,d,parent){
 const own=row.find(r=>r[0]===id),size=own?own[1]:small[id];if(!size)return null;
 const list=row.map(([k,s])=>[k,s]);
 if(!own&&id!=='sun')list.splice(parent?list.findIndex(r=>r[0]===parent)+1:list.length,0,[id,size]);
 const box=make('div','extra'),frame=make('div','sizes'),strip=make('div'),k=75/list.reduce((a,r)=>a+r[1],0);
 box.append(make('div','meta','Размеры в одном масштабе'));
 const files={venus:'2k_venus_surface',earth:'2k_earth_daymap',sedna:'2k_makemake'};
 const add=(key,s)=>{
  const c=make('i',key===id?'on':'');c.style.width=c.style.height=`max(2px,${(s*k).toFixed(3)}cqw)`;
  c.style.backgroundImage=`url('./assets/${files[key]||'2k_'+key}.jpg')`;strip.append(c);
 };
 // Солнце не помещается целиком — виден только его край.
 const sun=make('i','sun'+(id==='sun'?' on':''));sun.style.width=sun.style.height=(1392.7*k).toFixed(1)+'cqw';strip.append(sun);
 for(const [key,s] of list)add(key,s);
 frame.append(strip);box.append(frame);
 if(id!=='earth'){
  const r=size/12.74;
  box.append(make('p','extra-note',r>1?`Диаметр в ${times(r>20?Math.round(r):r,'раз','раза','раз')} больше земного`:`Диаметр в ${times(1/r,'раз','раза','раз')} меньше земного`));
 }else box.append(make('p','extra-note','Слева виден край Солнца: Земля меньше него в 109 раз'));
 return box;
}
export function renderFacts(root,id,d){
 const parent=d.parent||(id==='moon'?'earth':null);
 root.replaceChildren(...[flightBlock(id,parent),weightBlock(id),sizeBlock(id,d,parent)].filter(Boolean));
}
