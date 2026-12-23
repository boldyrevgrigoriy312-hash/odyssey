// Большие режимы: общая рамка с подписью, ползунком, кнопками и отдельной 3D-сценой.
import * as THREE from 'three';

const $=id=>document.getElementById(id);
const defs={};
let app=null,current=null,def=null,api=null,wheel=0;
export const stageOpen=()=>current;
export const defineStage=(id,d)=>{defs[id]=d;};

// ---------- Подпись ----------
const said={};
const setText=(id,t)=>{if(said[id]!==t){said[id]=t;$(id).textContent=t;}};
export function caption(kicker,title,text){
 setText('stageKicker',kicker);setText('stageTitle',title);setText('stageText',text);
 $('stageTitle').classList.toggle('long',title.length>12);
}
export function chips(list,active,pick){
 $('stageChips').replaceChildren(...list.map(([id,name])=>{
  const b=document.createElement('button');b.className='chip'+(id===active?' on':'');b.textContent=name;b.onclick=()=>pick(id);return b;
 }));
}
export const setRange=v=>{$('stageRange').value=v;};
export const setPlaying=on=>{setText('stagePlay',on?'Ⅱ':'▶');$('stagePlay').title=on?'Пауза':'Продолжить';};

// ---------- Подписи в сцене ----------
const p=new THREE.Vector3();
export function label(text,cls=''){
 const e=document.createElement('span');e.className='stage-label '+cls;e.textContent=text;$('stageLabels').append(e);return e;
}
export function placeLabel(e,position,camera,alpha=1,dy=12){
 p.copy(position).project(camera);
 const on=alpha>.03&&p.z<1&&Math.abs(p.x)<1&&Math.abs(p.y)<1;
 e.style.display=on?'block':'none';
 if(on){e.style.opacity=alpha;e.style.transform=`translate(-50%,0) translate(${((p.x*.5+.5)*innerWidth).toFixed(1)}px,${((-p.y*.5+.5)*innerHeight+dy).toFixed(1)}px)`;}
}

// ---------- Помощники ----------
const loader=new THREE.TextureLoader();
export function texture(url,srgb=true,done){
 const t=loader.load(url,done,undefined,()=>console.error('[ODYSSEY] missing texture:',url));
 if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
}
let glowMap=null;
export function glow(color,size){
 if(!glowMap){
  const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.1,'rgba(255,255,255,.75)');g.addColorStop(.28,'rgba(255,255,255,.22)');g.addColorStop(.6,'rgba(255,255,255,.05)');g.addColorStop(1,'rgba(255,255,255,0)');
  x.fillStyle=g;x.fillRect(0,0,128,128);glowMap=new THREE.CanvasTexture(c);glowMap.userData.shared=true;
 }
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowMap,color,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));
 s.scale.setScalar(size);return s;
}
// Небо для отдельных сцен: тот же Млечный Путь, что и в основной.
export function sky(brightness=.35){
 const m=new THREE.Mesh(new THREE.SphereGeometry(900,48,32),new THREE.MeshBasicMaterial({side:THREE.BackSide,depthWrite:false,toneMapped:false,fog:false}));
 m.material.map=app.sky.material.map;m.material.color.setScalar(brightness);m.quaternion.copy(app.sky.quaternion);m.userData.sharedMap=true;return m;
}
// Камера, которую вращают мышью вокруг точки.
export function orbit(camera,{yaw=.6,pitch=.35,distance=5,min=1,max=20,low=-1.4,high=1.4}={}){
 const o={yaw,pitch,distance,min,max,target:new THREE.Vector3(),y:yaw,p:pitch,d:distance,
  drag(dx,dy){o.yaw-=dx*.005;o.pitch=THREE.MathUtils.clamp(o.pitch+dy*.005,low,high);},
  zoom(k){o.distance=THREE.MathUtils.clamp(o.distance*Math.exp(k*.0011),o.min,o.max);},
  update(dt){
   const k=1-Math.exp(-dt*9);o.y+=(o.yaw-o.y)*k;o.p+=(o.pitch-o.p)*k;o.d+=(o.distance-o.d)*k;
   camera.position.set(Math.sin(o.y)*Math.cos(o.p),Math.sin(o.p),Math.cos(o.y)*Math.cos(o.p)).multiplyScalar(o.d).add(o.target);camera.lookAt(o.target);
  }};
 return o;
}
function dispose(scene){
 scene?.traverse(o=>{
  o.geometry?.dispose();
  for(const m of [o.material].flat()){
   if(!m)continue;
   if(!o.userData.sharedMap){
    for(const v of Object.values(m))if(v?.isTexture&&!v.userData.shared)v.dispose();
    for(const u of Object.values(m.uniforms||{}))if(u.value?.isTexture&&!u.value.userData.shared)u.value.dispose();
   }
   m.dispose();
  }
  if(o.isInstancedMesh)o.dispose();
 });
}

// ---------- Открыть и закрыть ----------
export function openStage(id,arg){
 app.overview();app.controls.enabled=false;
 def=defs[id];current=id;
 document.body.classList.add('staged','stage-'+id);$('stage').classList.remove('hidden');
 $('stageLabels').replaceChildren();$('stageChips').replaceChildren();$('stageHint').textContent=def.hint||'Тяни мышью, чтобы осмотреться. Колесо — ближе и дальше';
 const range=def.range;$('stageBar').classList.toggle('no-range',!range);$('stageMarks').replaceChildren();
 if(range){
  const r=$('stageRange');[r.min,r.max,r.step]=[range[0],range[1],(range[1]-range[0])/2000];
  for(const [v,name] of def.marks||[]){const m=document.createElement('span');m.textContent=name;m.style.left=(v-range[0])/(range[1]-range[0])*100+'%';$('stageMarks').append(m);}
 }
 api=def.open({renderer:app.renderer,camera:new THREE.PerspectiveCamera(45,innerWidth/innerHeight,.01,2500),app,arg});
 frameCamera();
}
function frameCamera(){
 const c=api?.camera;if(!c||def.main)return;
 c.aspect=innerWidth/innerHeight;c.clearViewOffset();
 if(def.shift&&innerWidth>650)c.setViewOffset(innerWidth,innerHeight,-innerWidth*def.shift,-(def.lift||0)*innerHeight,innerWidth,innerHeight);
 else if(def.shift){const k=1.9,w=innerWidth/k,h=innerHeight/k;c.setViewOffset(w,h,(w-innerWidth)/2,(h-innerHeight)/2+innerHeight*.16,innerWidth,innerHeight);}
 c.updateProjectionMatrix();api.resize?.();
}
export function closeStage(){
 if(!current)return;
 app.controls.enabled=true;
 const a=api;document.body.classList.remove('staged','stage-'+current);$('stage').classList.add('hidden');
 current=null;def=null;api=null;a?.close?.();if(a&&!a.shared)dispose(a.scene);
}
// Возвращает true, если режим рисует кадр сам и основная сцена не нужна.
export function stageFrame(dt){
 if(!api)return false;
 if(def.main){api.update(dt);return false;}
 api.update(dt);
 if(api.render)api.render();else{app.renderer.setRenderTarget(null);app.renderer.render(api.scene,api.camera);}
 return true;
}
export function setupStage(context){
 app=context;
 const canvas=app.renderer.domElement,fingers=new Map();let last=null,gap=0;
 canvas.addEventListener('pointerdown',e=>{fingers.set(e.pointerId,[e.clientX,e.clientY]);gap=0;if(current){last=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);}});
 canvas.addEventListener('pointermove',e=>{
  if(fingers.has(e.pointerId))fingers.set(e.pointerId,[e.clientX,e.clientY]);
  if(current&&fingers.size>1){ // два пальца — ближе и дальше
   const [a,b]=[...fingers.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap)api?.wheel?.((gap-d)*3);gap=d;last=null;return;
  }
  if(current&&last){api?.drag?.(e.clientX-last[0],e.clientY-last[1]);last=[e.clientX,e.clientY];}});
 for(const n of ['pointerup','pointercancel'])canvas.addEventListener(n,e=>{fingers.delete(e.pointerId);last=null;gap=0;});
 canvas.addEventListener('wheel',e=>{if(!current)return;e.preventDefault();api?.wheel?.(e.deltaY*(e.deltaMode===1?33:1));},{passive:false});
 addEventListener('resize',frameCamera);
 $('stageRange').oninput=e=>api?.range?.(Number(e.target.value));
 $('stagePlay').onclick=()=>api?.play?.();
 $('stageClose').onclick=()=>app.overview();
 for(const b of document.querySelectorAll('[data-stage]'))b.onclick=()=>openStage(b.dataset.stage);
}
