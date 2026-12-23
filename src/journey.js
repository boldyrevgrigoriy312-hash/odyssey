// Автотур, положение планет на дату, затмение и пути аппаратов.
import * as THREE from 'three';
import { setCometDate, eclipse } from './space.js?v=38';

// Средние элементы орбит JPL (1800–2050): большая полуось не нужна, орбиты в сцене сжаты.
// e, средняя долгота, её ход за столетие, долгота перигелия, её ход.
const elements={
 mercury:[.20563593,252.2503235,149472.67411175,77.45779628,.16047689],
 venus:[.00677672,181.9790995,58517.81538729,131.60246718,.00268329],
 earth:[.01671123,100.46457166,35999.37244981,102.93768193,.32327364],
 mars:[.0933941,-4.55343205,19140.30268499,-23.94362959,.44441088],
 jupiter:[.04838624,34.39644051,3034.74612775,14.72847983,.21252668],
 saturn:[.05386179,49.95424423,1222.49362201,92.59887831,-.41897216],
 uranus:[.04725744,313.23810451,428.48202785,170.9542763,.40805281],
 neptune:[.00859048,-55.12002969,218.45945325,44.96476227,-.32241464],
 pluto:[.2488273,238.92903833,145.20780515,224.06891629,-.04062942]
};
const RAD=Math.PI/180,DAY=864e5,J2000=Date.UTC(2000,0,1,12);
function longitude(id,ms){
 const [e,L,dL,w,dw]=elements[id],T=(ms-J2000)/DAY/36525,peri=(w+dw*T)*RAD;
 const M=((L+dL*T)*RAD-peri)%(Math.PI*2);
 let E=M;for(let i=0;i<8;i++)E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));
 return peri+2*Math.atan2(Math.sqrt(1+e)*Math.sin(E/2),Math.sqrt(1-e)*Math.cos(E/2));
}
function moonLongitude(ms){
 const d=(ms-J2000)/DAY;
 return (218.316+13.176396*d+6.289*Math.sin((134.963+13.064993*d)*RAD))*RAD;
}

const stops=[
 ['sun','Здесь начинается путешествие. В этой звезде собрано 99,86 % массы всей системы.'],
 ['mercury','Самая быстрая планета: год длится всего 88 земных суток.'],
 ['venus','Самая горячая планета. Под облаками около 464 градусов.'],
 ['earth','Наш дом и пока единственное известное место, где есть жизнь.'],
 ['mars','Здесь стоит Олимп — вулкан высотой больше двадцати километров.'],
 ['jupiter','Крупнейшая планета. Она тяжелее всех остальных, вместе взятых.'],
 ['saturn','Кольца шире 270 тысяч километров, а толщиной местами всего десяток метров.'],
 ['uranus','Планета лежит на боку и катится по орбите, как шар.'],
 ['neptune','Самые быстрые ветры в системе: до двух тысяч километров в час.'],
 ['pluto','Свет от Солнца идёт сюда пять с половиной часов. Дальше — межзвёздная тьма.']
];
const at=(y,m,d)=>Date.UTC(y,m-1,d);
const routes={
 voyager:{height:150,points:[
  ['earth',at(1977,8,20),'Старт с мыса Канаверал'],
  ['jupiter',at(1979,7,9),'Юпитер разгоняет аппарат своей гравитацией'],
  ['saturn',at(1981,8,26),'Сатурн поворачивает траекторию к Урану'],
  ['uranus',at(1986,1,24),'Первая и пока единственная встреча с Ураном'],
  ['neptune',at(1989,8,25),'Последняя планета на пути'],
  [null,at(1993,1,1),'Дальше — к границе Солнечной системы',80]]},
 cassini:{height:105,points:[
  ['earth',at(1997,10,15),'Старт. Для прямого полёта аппарат слишком тяжёл'],
  ['venus',at(1998,4,26),'Первый разгон у Венеры'],
  ['venus',at(1999,6,24),'Второй разгон у Венеры'],
  ['earth',at(1999,8,18),'Разгон у Земли'],
  ['jupiter',at(2000,12,30),'Последний толчок даёт Юпитер'],
  ['saturn',at(2004,7,1),'Выход на орбиту Сатурна']]},
 perseverance:{height:62,points:[
  ['earth',at(2020,7,30),'Старт, когда Марс удобно расположен. Такое бывает раз в 26 месяцев'],
  ['mars',at(2021,2,18),'Посадка в кратере Езеро']]},
 newhorizons:{height:150,points:[
  ['earth',at(2006,1,19),'Самый быстрый старт с Земли'],
  ['jupiter',at(2007,2,28),'Юпитер сокращает дорогу на три года'],
  ['pluto',at(2015,7,14),'Пролёт в 12 500 километрах от Плутона']]}
};
// В туре и при затмении планеты не уходят по орбитам, иначе камера окажется с ночной стороны.
export const orbitsHeld=()=>mode==='tour'||mode==='eclipse'||document.body.classList.contains('stage-ship');
export const hasRoute=id=>!!routes[id];

const $=id=>document.getElementById(id);
const dateText=ms=>new Date(ms).toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
let app=null,mode=null,clock=0,index=0,internal=false,dated=false,route=null;

function setBody(id,ms){app.objects.get(id).pivot.rotation.y=longitude(id,ms);}
function placeMoon(){const m=app.objects.get('moon');app.objects.get('earth').group.getWorldPosition(m.pivot.position);}
function setSky(ms){
 for(const id in elements)setBody(id,ms);
 app.objects.get('moon').pivot.rotation.y=moonLongitude(ms);placeMoon();setCometDate(ms);
}
function caption(kicker,title,text){
 $('journeyKicker').textContent=kicker;$('journeyTitle').textContent=title;$('journeyText').textContent=text;
 $('journeyTitle').classList.toggle('long',title.length>10);
}
function show(name){
 mode=name;clock=0;index=0;
 document.body.classList.remove('tour','route','dated');document.body.classList.add(name==='route'?'route':'tour');
 $('journey').classList.remove('hidden');
}
function call(fn){internal=true;try{fn();}finally{internal=false;}}

// Вызывается, когда человек сам куда-то перешёл.
export function leaveJourney(){
 if(internal||!mode)return;
 if(mode==='route'){route.group.removeFromParent();route.tube.geometry.dispose();route.tube.material.dispose();route.craft.material.dispose();route=null;if(dated)setSky(datedAt);else app.setMotion(true);}
 if(mode==='eclipse')eclipse.value=0;
 mode=null;document.body.classList.remove('tour','route');
 if(dated)showDate();else $('journey').classList.add('hidden');
}

// ---------- Дата ----------
let datedAt=0;
function showDate(){
 document.body.classList.add('dated');$('journey').classList.remove('hidden');
 caption('Положение планет',dateText(datedAt),'Планеты стоят так, как в этот день. Кнопка ▶ вернёт движение.');
}
export function clearDate(){
 if(!dated)return;dated=false;$('skyDate').value='';document.body.classList.remove('dated');
 if(!mode)$('journey').classList.add('hidden');
}
function chooseDate(){
 const ms=$('skyDate').valueAsNumber;
 if(!Number.isFinite(ms)){if(dated)app.setMotion(true);return;}
 const year=new Date(ms).getUTCFullYear();
 if(year<1800||year>2050)return; // год ещё набирают
 leaveJourney();dated=true;datedAt=ms+DAY/2;app.setMotion(false);setSky(datedAt);showDate();
}

// ---------- Тур ----------
function stop(i){
 index=i;clock=0;const [id,text]=stops[i];
 call(()=>app.select(id));
 caption(`${i+1} / ${stops.length}`,app.objects.get(id).d.name,text);
}
function startTour(){leaveJourney();show('tour');stop(0);}

// ---------- Затмение ----------
export function startEclipse(){
 leaveJourney();show('eclipse');call(()=>app.select('earth'));eclipse.value=1;
 caption('Солнечное затмение','Тень Луны','Луна проходит между Солнцем и Землёй, и по планете бежит её тень. В самом тёмном пятне день на несколько минут превращается в ночь.');
}

// ---------- Пути аппаратов ----------
// Монотонная интерполяция: между планетами путь не делает лишних петель.
function curve(xs,ys){
 const n=xs.length,h=[],s=[],m=[];
 for(let i=0;i<n-1;i++){h[i]=xs[i+1]-xs[i];s[i]=(ys[i+1]-ys[i])/h[i];}
 m[0]=s[0];m[n-1]=s[n-2];
 for(let i=1;i<n-1;i++)m[i]=s[i-1]*s[i]<=0?0:3*(h[i-1]+h[i])/((2*h[i]+h[i-1])/s[i-1]+(h[i]+2*h[i-1])/s[i]);
 return x=>{
  let i=0;while(i<n-2&&x>xs[i+1])i++;
  const t=Math.min(1,Math.max(0,(x-xs[i])/h[i])),a=t*t,b=a*t;
  return (2*b-3*a+1)*ys[i]+(b-2*a+t)*h[i]*m[i]+(3*a-2*b)*ys[i+1]+(b-a)*h[i]*m[i+1];
 };
}
function craftSprite(){
 const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
 g.addColorStop(0,'#fff');g.addColorStop(.2,'#fff');g.addColorStop(.3,'rgba(255,214,170,.65)');g.addColorStop(1,'rgba(255,190,130,0)');
 x.fillStyle=g;x.fillRect(0,0,64,64);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false,depthWrite:false,sizeAttenuation:false,toneMapped:false}));
 s.scale.setScalar(.024);s.raycast=()=>{};return s;
}
export function startRoute(id){
 const data=routes[id],v=new THREE.Vector3(),ang=[],rad=[],hgt=[],times=data.points.map(p=>p[1]);
 leaveJourney();call(()=>app.overview());show('route');app.setMotion(false);
 for(const [body,ms,,far] of data.points){
  let a,r,y;
  if(body){setBody(body,ms);app.objects.get(body).group.getWorldPosition(v);a=Math.atan2(-v.z,v.x);r=Math.hypot(v.x,v.z);y=v.y;}
  else{a=ang.at(-1)+.16;r=far;y=-6;}
  while(ang.length&&a<ang.at(-1))a+=Math.PI*2;
  ang.push(a);rad.push(r);hgt.push(y);
 }
 // Каждый перелёт длится на экране не меньше трёх с половиной секунд.
 const marks=[0];for(let i=1;i<times.length;i++)marks.push(marks[i-1]+Math.max(times.length===2?9:3.5,(times[i]-times[i-1])/DAY/365*1.2));
 const fa=curve(times,ang),fr=curve(times,rad),fy=curve(times,hgt);
 const point=ms=>{const a=fa(ms),r=fr(ms);return new THREE.Vector3(Math.cos(a)*r,fy(ms),-Math.sin(a)*r);};
 const when=s=>{let i=0;while(i<marks.length-2&&s>marks[i+1])i++;return times[i]+(times[i+1]-times[i])*Math.min(1,(s-marks[i])/(marks[i+1]-marks[i]));};
 const total=marks.at(-1),N=420,pts=[];for(let i=0;i<=N;i++)pts.push(point(when(i/N*total)));
 // Точки уже идут с равным шагом по времени показа, поэтому линия растёт вместе с аппаратом.
 const line=new THREE.CatmullRomCurve3(pts);line.getPointAt=line.getPoint;line.getTangentAt=line.getTangent;
 const tube=new THREE.Mesh(new THREE.TubeGeometry(line,N,data.height*.0011,6),new THREE.MeshBasicMaterial({color:0xf0c49a,transparent:true,opacity:.9,toneMapped:false}));
 tube.geometry.setDrawRange(0,0);tube.raycast=()=>{};
 const craft=craftSprite(),group=new THREE.Group();group.add(tube,craft);app.scene.add(group);
 const last={};data.points.forEach(p=>{if(p[0])last[p[0]]=p[1];});
 route={id,data,marks,total,when,point,group,tube,craft,N,last,name:app.missions[id].name};
 app.flyTo(new THREE.Vector3(0,data.height,data.height*.62));
 step(0);
}
function step(dt){
 clock=Math.min(route.total,clock+dt);
 const ms=route.when(clock);
 for(const id in elements){
  const outer=['jupiter','saturn','uranus','neptune','pluto'].includes(id);
  // Внутренние планеты за годы полёта сделали бы десятки витков, поэтому точны до последней встречи.
  if(outer||ms<=(route.last[id]||0))setBody(id,ms);
  else{const o=app.objects.get(id);o.pivot.rotation.y+=dt*o.d.speed*.065;}
 }
 placeMoon();
 route.craft.position.copy(route.point(ms));
 route.tube.geometry.setDrawRange(0,Math.floor(clock/route.total*route.N)*36);
 let i=0;while(i<route.marks.length-1&&clock>=route.marks[i+1]-.05)i++;
 const p=route.data.points[i];
 caption(dateText(ms),route.name,(p[0]?app.objects.get(p[0]).d.name+' · ':'')+p[2]);
 $('journeyBar').style.transform=`scaleX(${clock/route.total})`;
}

// Вызывается из основного цикла каждый кадр.
export function updateJourney(dt){
 if(!mode)return;
 if(mode==='route'){if(clock<route.total)step(dt);return;}
 clock+=dt;
 if(mode==='tour'){
  $('journeyBar').style.transform=`scaleX(${Math.min(1,(index+clock/9)/stops.length)})`;
  if(clock>9){if(index+1<stops.length)stop(index+1);else app.overview();}
 }else if(mode==='eclipse'){
  const t=Math.min(1,clock/20),moon=app.objects.get('moon');
  $('journeyBar').style.transform=`scaleX(${t})`;
  // Луна медленно пересекает линию Солнце — Земля.
  if(t<1){placeMoon();moon.pivot.rotation.y=app.objects.get('earth').pivot.rotation.y+Math.PI-.5+t;}
 }
}
export function setupJourney(context){
 app=context;
 $('tourCta').onclick=startTour;
 $('journeyClose').onclick=()=>{if(mode)app.overview();else{app.setMotion(true);}};
 $('skyDate').onchange=chooseDate;
}
