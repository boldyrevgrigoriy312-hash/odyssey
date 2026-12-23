// Приближение к созвездию: настоящее небо с Земли, север вверху, без планет и подписей.
import * as THREE from 'three';
import { constellations } from './constellation-data.js?v=38';
import { magnitude, others, starNames } from './star-data.js?v=38';
import { stories } from './constellation-stories.js?v=38';
import { words } from './en.js?v=38';
import { defineStage, caption, chips, sky, label, placeLabel } from './stage.js?v=38';

const RAD=Math.PI/180;
for(const [ru,latin] of constellations)words[ru]??=latin;
for(const [ru,en] of starNames)words[ru]??=en;
constellations.forEach(([ru,latin])=>{const s=stories[latin];if(s)words[s[0]]=s[1];});

// Прямое восхождение и склонение → галактические координаты → направление в сцене.
const POLE_RA=192.85948*RAD,POLE_DEC=27.12825*RAD,NODE=122.93192*RAD;
export function direction(ra,dec,turn){
 const a=ra*RAD-POLE_RA,d=dec*RAD;
 const b=Math.asin(Math.sin(d)*Math.sin(POLE_DEC)+Math.cos(d)*Math.cos(POLE_DEC)*Math.cos(a));
 const l=NODE-Math.atan2(Math.cos(d)*Math.sin(a),Math.sin(d)*Math.cos(POLE_DEC)-Math.cos(d)*Math.sin(POLE_DEC)*Math.cos(a));
 return new THREE.Vector3(Math.cos(b)*Math.cos(l),Math.sin(b),-Math.cos(b)*Math.sin(l)).applyQuaternion(turn);
}
export const buffer=list=>new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(list,3));
// Отрезки фигур и их звёзды: [x,y,z,величина].
export function figure(list,turn,far){
 const seg=[],stars=new Map();
 for(const c of list)for(const poly of c[4])for(let i=0;i<poly.length;i+=2){
  const v=direction(poly[i]/10,poly[i+1]/10,turn).multiplyScalar(far),key=poly[i]+' '+poly[i+1];stars.set(key,[...v,magnitude[key]/10]);
  if(i)seg.push(...direction(poly[i-2]/10,poly[i-1]/10,turn).multiplyScalar(far),...v);
 }
 return [seg,[...stars.values()]];
}
// Чем ярче звезда на небе, тем крупнее и светлее точка.
export function starPoints(stars,ratio,scale=1){
 const g=buffer(stars.flatMap(s=>s.slice(0,3)));g.setAttribute('mag',new THREE.Float32BufferAttribute(stars.map(s=>s[3]),1));
 return new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{k:{value:ratio*scale}},
  vertexShader:`attribute float mag;uniform float k;varying float a;void main(){float b=clamp((5.5-mag)/6.,0.,1.);a=(.34+.66*smoothstep(0.,.62,b))*mix(1.,.4,clamp(mag-5.,0.,1.5)/1.5);gl_PointSize=k*(2.6+13.*pow(b,1.55));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float c=smoothstep(.62,.2,r)+.34*pow(1.-r,2.);gl_FragColor=vec4(.87,.93,1.,min(c,1.)*a);}`}));
}

// Мягкое свечение Млечного Пути без звёзд с фотографии: звёзды здесь стоят по каталогу.
function haze(map){
 const m=sky(.34),paint=(from,w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(from,0,0,w,h);return c;};
 let c=map.image;for(const w of [1500,600,300,160,400,1000])c=paint(c,w,w/2);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=map.wrapS;t.repeat.copy(map.repeat);t.offset.copy(map.offset);t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;
 m.material.map=t;m.userData.sharedMap=false;return m;
}

const popular=['Ursa Major','Ursa Minor','Cassiopeia','Orion','Taurus','Gemini','Leo','Virgo','Scorpius','Sagittarius','Cygnus','Lyra','Aquila','Pegasus','Andromeda','Canis Major','Crux'];
const FAR=800;
defineStage('constellation',{
 shift:.17,hint:'Тяни мышью, чтобы осмотреть небо. Колесо — ближе и дальше. В поиске есть все 88 созвездий',
 open({renderer,camera,app,arg}){
  const scene=new THREE.Scene(),turn=app.sky.quaternion,ratio=renderer.getPixelRatio();
  const north=direction(0,90,turn),east=direction(90,0,turn),zero=direction(0,0,turn);
  const [seg,stars]=figure(constellations,turn,FAR);
  for(let i=0;i<others.length;i+=3)stars.push([...direction(others[i]/10,others[i+1]/10,turn).multiplyScalar(FAR),others[i+2]/10]);
  const line=(list,color,opacity)=>new THREE.LineSegments(buffer(list),new THREE.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false,toneMapped:false}));
  const chosen=line([],0xcfe1ff,.95);chosen.frustumCulled=false;
  scene.add(haze(app.sky.material.map),line(seg,0x6f9fe8,.17),chosen,starPoints(stars,ratio,innerWidth<=650?1.35:1.9));
  const tags=constellations.map(c=>({e:label(c[0],'sky'),at:direction(c[2],c[3],turn).multiplyScalar(FAR)}));let bright=[],id=0;
  const goal={dir:new THREE.Vector3(0,0,-1),fov:40},m=new THREE.Matrix4(),q=new THREE.Quaternion(),x=new THREE.Vector3(),y=new THREE.Vector3(),none=new THREE.Vector3(),v=new THREE.Vector3();let pace=2.6;
  camera.position.set(0,0,0);camera.quaternion.copy(app.mainCamera.quaternion);camera.fov=70;
  // Середина фигуры и угол, в который она помещается целиком.
  function frame(){
   const pts=figure([constellations[id]],turn,1)[1].map(s=>new THREE.Vector3(...s)),c=new THREE.Vector3();pts.forEach(v=>c.add(v));c.normalize();let w=0,h=0;
   for(let n=0;n<14;n++){
    x.crossVectors(c,north).normalize();y.crossVectors(x,c);
    const px=pts.map(v=>v.dot(x)/v.dot(c)),py=pts.map(v=>v.dot(y)/v.dot(c)),a=Math.min(...px),b=Math.max(...px),d=Math.min(...py),e=Math.max(...py);
    w=(b-a)/2;h=(e-d)/2;c.addScaledVector(x,(a+b)*.35).addScaledVector(y,(d+e)*.35).normalize();
   }
   const phone=innerWidth<=650,t=Math.max(h/(phone?.8:.66),w/((phone?1.55:.5)*innerWidth/innerHeight));
   goal.dir.copy(c);goal.fov=THREE.MathUtils.clamp(2*Math.atan(t)/RAD,14,100);pace=2.6;
  }
  function show(next){
   id=Number(next);const c=constellations[id],s=stories[c[1]],list=popular.map(n=>constellations.findIndex(k=>k[1]===n));if(!list.includes(id))list.unshift(id);
   chips(list.map(i=>[i,constellations[i][0]]),id,show);caption('Созвездие',c[0],s?s[0]:'');
   chosen.geometry.dispose();const [lines,own]=figure([c],turn,FAR);chosen.geometry=buffer(lines);
   bright.forEach(b=>b.e.remove());bright=starNames.map(n=>({n,at:direction(n[2]/10,n[3]/10,turn).multiplyScalar(FAR)})).filter(b=>own.some(o=>Math.hypot(o[0]-b.at.x,o[1]-b.at.y,o[2]-b.at.z)<4)).map(b=>({at:b.at,e:label(b.n[0],'star')}));
   frame();
  }
  show(constellations[arg]?arg:constellations.findIndex(c=>c[1]==='Ursa Major'));
  return {scene,camera,
   drag(dx,dy){
    const k=2*Math.tan(camera.fov*RAD/2)/innerHeight*(innerWidth<=650?1.9:1);let dec=Math.asin(THREE.MathUtils.clamp(goal.dir.dot(north),-1,1)),ra=Math.atan2(goal.dir.dot(east),goal.dir.dot(zero));
    ra+=dx*k/Math.max(.15,Math.cos(dec));dec=THREE.MathUtils.clamp(dec+dy*k,-1.54,1.54);
    goal.dir.set(0,0,0).addScaledVector(zero,Math.cos(dec)*Math.cos(ra)).addScaledVector(east,Math.cos(dec)*Math.sin(ra)).addScaledVector(north,Math.sin(dec));pace=14;
   },
   wheel(d){goal.fov=THREE.MathUtils.clamp(goal.fov*Math.exp(d*.0009),8,100);pace=Math.max(pace,6);},
   resize(){if(pace<3)frame();},
   update(dt){
    const k=1-Math.exp(-Math.min(dt,.05)*pace);
    m.lookAt(none,goal.dir,north);camera.quaternion.slerp(q.setFromRotationMatrix(m),k);
    camera.fov*=Math.pow(goal.fov/camera.fov,k);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    tags.forEach((t,i)=>placeLabel(t.e,t.at,camera,i===id?0:.62,-6));
    // Имена звёзд, которые налезли бы друг на друга, появляются при приближении.
    const taken=[];
    for(const b of bright){
     v.copy(b.at).project(camera);const px=v.x*innerWidth/2,py=v.y*innerHeight/2,half=b.e.textContent.length*3.6+4,free=!taken.some(t=>Math.abs(t[0]-px)<t[2]+half&&Math.abs(t[1]-py)<15);
     if(free)taken.push([px,py,half]);placeLabel(b.e,b.at,camera,free?1:0,9);
    }
   }};
 }
});
