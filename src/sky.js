// Небо вокруг системы: созвездия, чёрная дыра в центре Галактики, метки аппаратов
// и слои, которые можно включать и выключать.
import * as THREE from 'three';
import { constellations } from './constellation-data.js?v=37';
import { openStage } from './stage.js?v=37';

const RAD=Math.PI/180,$=id=>document.getElementById(id);
let app=null;

// ---------- Созвездия ----------
// Прямое восхождение и склонение → галактические координаты → направление в сцене.
const POLE_RA=192.85948*RAD,POLE_DEC=27.12825*RAD,NODE=122.93192*RAD;
function direction(ra,dec){
 const a=ra*RAD-POLE_RA,d=dec*RAD;
 const b=Math.asin(Math.sin(d)*Math.sin(POLE_DEC)+Math.cos(d)*Math.cos(POLE_DEC)*Math.cos(a));
 const l=NODE-Math.atan2(Math.cos(d)*Math.sin(a),Math.sin(d)*Math.cos(POLE_DEC)-Math.cos(d)*Math.sin(POLE_DEC)*Math.cos(a));
 return new THREE.Vector3(Math.cos(b)*Math.cos(l),Math.sin(b),-Math.cos(b)*Math.sin(l)).applyQuaternion(app.sky.quaternion);
}
const FAR=868,names=[];let chart=null,bright=null;
export const constellationList=constellations.map(([name,latin],index)=>({name,latin,index}));
function lines(list){
 const out=[],stars=new Map();
 for(const c of list)for(const poly of c[4])for(let i=0;i<poly.length;i+=2){
  const v=direction(poly[i]/10,poly[i+1]/10).multiplyScalar(FAR);stars.set(poly[i]+' '+poly[i+1],v);
  if(i){out.push(...direction(poly[i-2]/10,poly[i-1]/10).multiplyScalar(FAR),...v);}
 }
 return [out,[...stars.values()].flatMap(v=>[v.x,v.y,v.z])];
}
const buffer=list=>new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(list,3));
function dot(){
 const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d'),g=x.createRadialGradient(16,16,0,16,16,16);
 g.addColorStop(0,'#fff');g.addColorStop(.3,'rgba(220,234,255,.8)');g.addColorStop(1,'rgba(150,190,255,0)');x.fillStyle=g;x.fillRect(0,0,32,32);return new THREE.CanvasTexture(c);
}
function drawName(n){
 const text=(document.documentElement.lang==='en'?n.latin:n.name).toUpperCase().split('').join('\u200a\u2009');
 const c=n.canvas,x=c.getContext('2d');x.font="500 21px 'DM Mono',monospace";
 c.width=Math.ceil(x.measureText(text).width)+16;c.height=34;
 x.font="500 21px 'DM Mono',monospace";x.fillStyle='#a9c8ff';x.textBaseline='middle';x.fillText(text,8,18);
 n.sprite.material.map?.dispose();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;
 n.sprite.material.map=t;n.sprite.material.needsUpdate=true;sizeName(n);
}
// Высота строки около 17 пикселей при любом размере окна.
function sizeName(n){const h=17/innerHeight*2*Math.tan(23.5*RAD);n.sprite.scale.set(h*n.canvas.width/n.canvas.height,h,1);}
function buildConstellations(){
 chart=new THREE.Group();
 const [seg,stars]=lines(constellations);
 const line=new THREE.LineSegments(buffer(seg),new THREE.LineBasicMaterial({color:0x6f9fe8,transparent:true,opacity:.34,depthWrite:false,toneMapped:false}));
 const points=new THREE.Points(buffer(stars),new THREE.PointsMaterial({map:dot(),color:0xdbe8ff,size:4.5,sizeAttenuation:false,transparent:true,opacity:.8,depthWrite:false,toneMapped:false}));
 bright=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xbfd8ff,transparent:true,opacity:.95,depthWrite:false,toneMapped:false}));
 bright.visible=false;chart.add(line,points,bright);
 for(const [name,latin,ra,dec] of constellations){
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,opacity:.62,depthWrite:false,sizeAttenuation:false,toneMapped:false}));
  sprite.position.copy(direction(ra,dec).multiplyScalar(FAR-3));sprite.raycast=()=>{};
  const n={name,latin,sprite,canvas:document.createElement('canvas')};names.push(n);chart.add(sprite);
 }
 app.scene.add(chart);
 const redraw=()=>names.forEach(drawName);
 document.fonts.load("500 21px 'DM Mono'").then(redraw,redraw);
 new MutationObserver(redraw).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 addEventListener('resize',()=>names.forEach(sizeName));
}
export function showConstellation(index){
 setLayer('constellations',true);
 const c=constellations[index];app.lookTo(direction(c[2],c[3]));
 bright.geometry.dispose();bright.geometry=buffer(lines([c])[0]);bright.visible=true;
 names.forEach((n,i)=>n.sprite.material.opacity=i===index?1:.62);
}
export function clearConstellation(){if(bright?.visible){bright.visible=false;names.forEach(n=>n.sprite.material.opacity=.62);}}

// ---------- Чёрная дыра ----------
// Стрелец A* стоит там, где он есть на самом деле: в направлении центра Галактики.
let hole=null;
function buildHole(){
 const map=new THREE.TextureLoader().load('./assets/blackhole.png');map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
 hole=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));
 hole.position.set(1,0,0).applyQuaternion(app.sky.quaternion).multiplyScalar(640);hole.scale.setScalar(118);hole.renderOrder=-2;
 app.scene.add(hole);
}
export function holeHit(raycaster){return hole.visible&&raycaster.intersectObject(hole).some(h=>Math.hypot(h.uv.x-.5,(h.uv.y-.5)*1.7)<.4);}

// ---------- Аппараты в сцене ----------
// Направления настоящие (эклиптические долгота и широта), расстояния сжаты.
const outward=(lon,lat,r)=>new THREE.Vector3(Math.cos(lat*RAD)*Math.cos(lon*RAD),Math.sin(lat*RAD),-Math.cos(lat*RAD)*Math.sin(lon*RAD)).multiplyScalar(r);
const probes=[
 {id:'lucy',name:'Lucy',near:'jupiter',ahead:.6},
 {id:'voyager1',name:'Voyager 1',at:outward(256,35,124)},
 {id:'voyager',name:'Voyager 2',at:outward(290,-37,116)},
 {id:'pioneer10',name:'Pioneer 10',at:outward(78,3,112)},
 {id:'pioneer11',name:'Pioneer 11',at:outward(284,14,106)},
 {id:'newhorizons',name:'New Horizons',at:outward(289,2,88)},
 {id:'parker',name:'Parker',near:'sun',r:6.4,y:.5,pace:.5},
 {id:'webb',name:'James Webb',near:'earth',away:3.4},
 {id:'juno',name:'Juno',near:'jupiter',r:5.6,y:2.4,pace:.35},
 {id:'cassini',name:'Cassini',near:'saturn',r:7,y:3.4,pace:.2}
];
const craftGroup=new THREE.Group(),up=new THREE.Vector3(0,1,0),v=new THREE.Vector3(),w=new THREE.Vector3();
function label(text,cls,run){
 const e=document.createElement('button');e.className='orbital-label '+cls;e.textContent=text;e.title='Перейти: '+text;e.style.display='none';e.onclick=run;$('planetLabels').append(e);return e;
}
function buildProbes(){
 const map=dot();
 for(const p of probes){
  p.sprite=new THREE.Sprite(new THREE.SpriteMaterial({map,color:0x9fd0ff,transparent:true,depthWrite:false,sizeAttenuation:false,toneMapped:false}));
  p.sprite.scale.setScalar(.009);p.sprite.raycast=()=>{};if(p.at)p.sprite.position.copy(p.at);
  p.angle=Math.random()*6;p.label=label(p.name,'craft',()=>openStage('craft',p.id));craftGroup.add(p.sprite);
 }
 app.scene.add(craftGroup);
}

// ---------- Слои ----------
const kinds=id=>{
 const d=app.objects.get(id).d;
 if(id==='iss')return'craft';if(id==='moon'||d.parent)return'moons';
 if(['halley','churyumov','halebopp','atlas'].includes(id))return'comets';
 if(['belt','vesta','bennu'].includes(id))return'asteroids';
 if(id==='pluto'||d.dwarf)return'dwarfs';return'planets';
};
export const layers={interface:true,planets:true,moons:true,dwarfs:true,asteroids:true,comets:true,craft:true,constellations:true,milky:true,blackhole:true,orbits:true,labels:true,list:true};
export const layerGroups=[
 ['Интерфейс',[['interface','Интерфейс'],['list','Список планет'],['labels','Названия']]],
 ['Тела',[['planets','Планеты'],['moons','Спутники'],['dwarfs','Карликовые планеты'],['asteroids','Астероиды'],['comets','Кометы'],['craft','Аппараты']]],
 ['Небо',[['orbits','Орбиты'],['constellations','Созвездия'],['milky','Млечный Путь'],['blackhole','Чёрная дыра']]]
];
const watchers=[];
export const onLayers=fn=>watchers.push(fn);
export function setLayer(id,on){if(layers[id]!==on){layers[id]=on;applyLayers();}}
function applyLayers(){
 const {scene,objects,orbits}=app;
 for(const [id,o] of objects)o.pivot.visible=layers[kinds(id)];
 for(const [id,line] of orbits)line.visible=layers.orbits&&layers[kinds(id)];
 for(const o of scene.children){
  if(o.userData.orbitOf)o.visible=layers.orbits&&layers[kinds(o.userData.orbitOf)];
  if(o.userData.belt)o.visible=layers.asteroids;
 }
 chart.visible=layers.constellations;hole.visible=layers.blackhole;craftGroup.visible=layers.craft;
 for(const o of app.milky)o.visible=layers.milky;
 const c=document.body.classList;c.toggle('no-labels',!layers.labels);c.toggle('clean',!layers.interface);c.toggle('no-list',!layers.list);
 watchers.forEach(f=>f());
}
export const revealBody=id=>setLayer(kinds(id),true);

// ---------- Кадр ----------
// Подписи новых объектов уступают место названиям планет: наложившиеся не показываются.
const taken=[];
let hero=null,frame=0;
function place(e,point,camera,show,dy){
 let on=show;
 if(on){v.copy(point).project(camera);on=v.z<1&&Math.abs(v.x)<.97&&Math.abs(v.y)<.94;}
 if(on){
  const x=(v.x*.5+.5)*innerWidth,y=(-v.y*.5+.5)*innerHeight+dy,half=e.textContent.length*3.5+11;
  if(hero&&x-half<hero.right&&y>hero.top-20&&y<hero.bottom)on=false;
  else if(y>innerHeight-96&&Math.abs(x-innerWidth/2)<280+half)on=false;
  else if(taken.some(t=>Math.abs(t[0]-x)<t[2]+half&&Math.abs(t[1]-y)<24))on=false;
  else{taken.push([x,y,half]);e.style.left=x+'px';e.style.top=y+'px';}
 }
 const d=on?'block':'none';if(e.style.display!==d)e.style.display=d;
}
const minorIds=['pluto','belt','halley','haumea','makemake','eris','sedna','atlas','halebopp','churyumov','vesta','bennu'];
let holeLabel=null;
export function updateSky(dt,camera,bodyLabels,overview){
 for(const p of probes){
  if(!p.near)continue;
  const o=app.objects.get(p.near);o.group.getWorldPosition(w);
  if(p.ahead)p.sprite.position.copy(w).applyAxisAngle(up,p.ahead); // троянцы идут по орбите впереди Юпитера
  else if(p.away)p.sprite.position.copy(w).addScaledVector(v.copy(w).normalize(),p.away);
  else{p.angle+=dt*p.pace;p.sprite.position.set(Math.cos(p.angle)*p.r,Math.sin(p.angle)*p.y,Math.sin(p.angle)*p.r).add(w);}
 }
 taken.length=0;
 if(frame++%40===0){
  const box=overview&&document.querySelector('aside').getBoundingClientRect();
  hero=box?{top:box.top,bottom:box.bottom,right:document.getElementById('modesCta').getBoundingClientRect().right+10}:null;
 }
 for(const pass of [0,1])for(const [id,e] of bodyLabels){
  if(pass&&id==='pluto')place(holeLabel,hole.position,camera,overview&&hole.visible,Math.max(26,innerHeight*.045));
  const small=minorIds.includes(id);if(small!==!!pass)continue;
  const o=app.objects.get(id);o.group.getWorldPosition(w);
  place(e,w,camera,overview&&o.pivot.visible,Math.max(18,o.visualRadius*2.2));
 }
 for(const p of probes)place(p.label,p.sprite.position,camera,overview&&craftGroup.visible,9);
}
export function setupSkyLayers(context){
 app=context;buildConstellations();buildHole();buildProbes();
 holeLabel=label('Чёрная дыра','hole',()=>openStage('blackhole'));
 applyLayers();
}
