// Панель инструментов, меню с поиском, слои, свет, памятка о сайте и полный экран.
import { openStage, stageOpen } from './stage.js?v=38';
import { startEclipse } from './journey.js?v=38';
import { openHistory } from './history.js?v=38';
import { craftList } from './craft.js?v=38';
import { words } from './en.js?v=38';
import { layers, layerGroups, setLayer, onLayers, constellationList, showConstellation } from './sky.js?v=38';

const $=id=>document.getElementById(id);
const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
let app=null;

// ---------- Окна ----------
const windows={aboutPanel:'infoButton',layersPanel:'layersButton',lightPanel:'lightButton',menuPanel:'menuButton'};
const isOpen=id=>!$(id).classList.contains('hidden');
function close(id){$(id).classList.add('hidden');$(windows[id]).classList.remove('on');$(windows[id]).setAttribute('aria-expanded','false');}
function closeAll(){let any=false;for(const id in windows)if(isOpen(id)){close(id);any=true;}return any;}
function open(id){closeAll();$(id).classList.remove('hidden');$(windows[id]).classList.add('on');$(windows[id]).setAttribute('aria-expanded','true');}
const toggle=id=>isOpen(id)?close(id):open(id);

// ---------- Меню и поиск ----------
const index=[];
function buildMenu(){
 const {objects,missions,select,overview}=app;
 const body=id=>({name:objects.get(id).d.name,en:objects.get(id).d.en,run:()=>select(id)});
 const all=[...objects.values()].map(o=>o.d),moonsOf=id=>all.filter(d=>d.parent===id&&d.id!=='iss').sort((a,b)=>a.satOrbit-b.satOrbit).map(d=>body(d.id));
 const planets=[];
 for(const id of ['sun','mercury','venus','earth','mars','jupiter','saturn','uranus','neptune']){
  planets.push(body(id));
  const list=id==='earth'?[body('moon')]:moonsOf(id);
  if(list.length)planets.push({list});
 }
 const stage=(id,name,note)=>({name,note,run:()=>openStage(id)});
 const columns=[
  ['Путешествия',[
   {name:'Автотур',note:'Десять остановок от Солнца до Плутона',run:()=>$('tourCta').click()},
   stage('voyage','К краю Вселенной','От Земли до границы видимого'),
   stage('ship','Корабль','Лети сам, куда хочешь'),
   stage('landing','Посадка','Луна, Марс, Венера и Титан'),
   stage('sunlife','Жизнь Солнца','От облака газа до белого карлика'),
   stage('constellation','Созвездия','Все 88: как они выглядят с Земли'),
   stage('blackhole','Чёрная дыра','Как она искривляет свет'),
   {name:'Затмение',note:'Тень Луны бежит по Земле',run:startEclipse},
   {name:'История полётов',note:'От первого спутника до наших дней',run:()=>{overview();openHistory();}},
   {name:'За пределами системы',note:'Туманности и галактики',run:()=>{overview();openHistory('beyond');}}]],
  ['Планеты и спутники',planets],
  ['Карликовые планеты и астероиды',[body('pluto'),{list:moonsOf('pluto')},...['haumea','makemake','eris','sedna'].map(body),{gap:true},...['belt','vesta','bennu'].map(body),{head:'Кометы'},...['halley','churyumov','halebopp','atlas'].map(body)]],
  ['Космические миссии',[...Object.entries(missions).map(([id,m])=>({name:m.name,run:()=>app.chooseMission(id)})),{head:'На орбите'},body('iss')]],
  ['Аппараты в 3D',craftList.map(c=>({name:c.name,run:()=>openStage('craft',c.id)}))]
 ];
 const go=run=>()=>{closeAll();run();};
 const button=(item,cls)=>{const b=make('button',cls);b.append(make('span','',item.name));if(item.note)b.append(make('small','',item.note));b.onclick=go(item.run);return b;};
 const note=(item,section)=>index.push({...item,section});
 for(const [title,items] of columns){
  const col=make('section');col.append(make('h3','',title));let section=title;
  for(const item of items){
   if(item.gap)col.append(make('i','menu-gap'));
   else if(item.head){section=item.head;col.append(make('h3','next',item.head));}
   else if(item.list){const box=make('div','menu-sub');for(const m of item.list){box.append(button(m,'menu-moon'));note(m,'Спутники');}col.append(box);}
   else{col.append(button(item,'menu-item'));note(item,section);}
  }
  $('menuColumns').append(col);
 }
 for(const c of constellationList)index.push({name:c.name,en:c.latin,section:'Созвездия',run:()=>showConstellation(c.index)});
 const plain=s=>s.toLowerCase().replaceAll('ё','е').replace(/[«»]/g,'');
 // Названия аппаратов латиницей можно искать и по-русски.
 const spoken={'Lucy':'Люси','Voyager 1':'Вояджер 1','Voyager 2':'Вояджер 2','Pioneer 10':'Пионер 10','Pioneer 11':'Пионер 11','Cassini':'Кассини','New Horizons':'Новые горизонты','Parker':'Паркер','Parker Solar Probe':'Паркер','Perseverance':'Персеверанс','Juno':'Юнона|Джуно','MESSENGER':'Мессенджер','Magellan':'Магеллан','Rosetta':'Розетта','Viking':'Викинг','Ingenuity':'Индженьюити|вертолёт','Space Shuttle':'Спейс шаттл|шаттл','James Webb':'Джеймс Уэбб|Уэбб','Nancy Grace Roman':'Нэнси Грейс Роман|Роман','3I/ATLAS':'Атлас'};
 for(const i of index)i.key=[i.name,i.en||'',words[i.name]||'',spoken[i.name]||''].map(plain).join('|');
 const input=$('menuSearch'),results=$('menuResults');
 const show=()=>{
  const q=plain(input.value.trim());$('menuColumns').hidden=!!q;results.hidden=!q;if(!q)return;
  const found=index.filter(i=>i.key.includes(q)).sort((a,b)=>rank(a,q)-rank(b,q)).slice(0,24);
  results.replaceChildren(...found.map(i=>{const b=button({name:i.name,run:i.run},'menu-item');b.append(make('small','',i.section));return b;}));
  if(!found.length)results.append(make('p','','Ничего не нашлось. Попробуй другое название.'));
 };
 const rank=(i,q)=>i.key.split('|').some(k=>k.startsWith(q))?0:1;
 input.oninput=show;
 input.onkeydown=e=>{if(e.key==='Enter')results.querySelector('button')?.click();};
 const start=focus=>{const was=isOpen('menuPanel');if(was&&!focus){close('menuPanel');return;}if(!was)open('menuPanel');input.value='';show();$('menuPanel').scrollTop=0;if(focus)input.focus();};
 $('menuButton').onclick=()=>start(false);$('searchButton').onclick=()=>start(true);
 $('menuClose').onclick=()=>close('menuPanel');$('modesCta').onclick=()=>start(false);
}

// ---------- Слои ----------
function buildLayers(){
 const boxes=[];
 for(const [title,list] of layerGroups){
  $('layersList').append(make('div','meta',title));
  for(const [id,name] of list){
   const row=make('label','layer'),box=make('input');box.type='checkbox';box.checked=layers[id];
   box.onchange=()=>setLayer(id,box.checked);boxes.push([id,box]);row.append(box,make('span','',name));$('layersList').append(row);
  }
 }
 onLayers(()=>{
  for(const [id,box] of boxes)box.checked=layers[id];
  const on=layers.labels,b=$('labelsButton');b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.title=on?'Скрыть названия':'Показать названия';
 });
 $('labelsButton').onclick=()=>setLayer('labels',!layers.labels);
}

// ---------- Свет ----------
const lights=[['Естественный','Как в космосе: ночная сторона почти чёрная',.028,2.15],['Мягкий','Видно и то, что в тени',.5,2],['Полный','Тело освещено со всех сторон',1.7,1]];
function buildLight(){
 const rows=lights.map(([name,note,ambient,sun],i)=>{
  const b=make('button','light-row'+(i?'':' on'));b.append(make('b','',name),make('small','',note));
  b.onclick=()=>{app.ambient.intensity=ambient;app.sunlight.intensity=sun;rows.forEach(r=>r.classList.toggle('on',r===b));};return b;
 });
 $('lightList').append(...rows);
}

// ---------- Масштаб и экран ----------
function zoom(sign){
 let n=7;const canvas=app.renderer.domElement;
 const step=()=>{canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:sign*48,bubbles:true,cancelable:true,clientX:innerWidth/2,clientY:innerHeight/2}));if(--n)requestAnimationFrame(step);};step();
}
function setupScreen(){
 const b=$('screenButton');
 b.hidden=!document.fullscreenEnabled;b.onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{});};
 document.addEventListener('fullscreenchange',()=>{const on=!!document.fullscreenElement;b.classList.toggle('on',on);b.title=on?'Выйти из полного экрана':'На весь экран';});
}

export function setupInterface(context){
 app=context;
 buildMenu();buildLayers();buildLight();setupScreen();
 $('infoButton').onclick=()=>toggle('aboutPanel');$('layersButton').onclick=()=>toggle('layersPanel');$('lightButton').onclick=()=>toggle('lightPanel');
 for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>close(b.dataset.close);
 $('zoomIn').onclick=()=>zoom(-1);$('zoomOut').onclick=()=>zoom(1);
 $('nowButton').onclick=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');$('skyDate').value=`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`;$('skyDate').dispatchEvent(new Event('change'));};
 // Esc сначала закрывает открытое окно и только потом возвращает к обзору.
 addEventListener('keydown',e=>{if(e.key==='Escape'&&closeAll())e.stopImmediatePropagation();},true);
 // Стрелки листают небесные тела, если открыт обзор или карточка.
 addEventListener('keydown',e=>{
  if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight'||e.ctrlKey||e.altKey||e.metaKey||stageOpen()||/^(INPUT|TEXTAREA)$/.test(e.target.tagName))return;
  if(document.body.classList.contains('mission')||document.body.classList.contains('history')||isOpen('menuPanel'))return;
  $(e.key==='ArrowLeft'?'previous':'next').click();
 });
 app.renderer.domElement.addEventListener('pointerdown',()=>{for(const id of ['layersPanel','lightPanel','menuPanel'])if(isOpen(id))close(id);});
}
export const closeWindows=closeAll;
