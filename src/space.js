import * as THREE from 'three';
import { packed } from './offline.js?v=37';

// ---------- Млечный Путь ----------
// Панорама: ESO / S. Brunier, CC BY 4.0.
export function setupSky(starSphere,starOverlay){
 new THREE.TextureLoader().load('./assets/6k_milky_way.jpg',t=>{
  t.colorSpace=THREE.SRGBColorSpace;
  t.wrapS=THREE.RepeatWrapping;t.repeat.x=-1;t.offset.x=1; // изнутри сферы карта иначе зеркальна
  t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;
  starSphere.material.map=t;
  starSphere.material.color.setScalar(.4);
  starSphere.material.needsUpdate=true;
  starOverlay.material.opacity=.3;
 },undefined,()=>{}); // без файла остаётся прежнее небо
 // Центр Галактики стоит за Солнечной системой в общем обзоре, полоса идёт наискосок.
 const center=new THREE.Vector3(.12,-.42,-.9).normalize();
 const pole=new THREE.Vector3(.5,.75,0);
 pole.addScaledVector(center,-pole.dot(center)).normalize();
 starSphere.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(center,pole,new THREE.Vector3().crossVectors(center,pole)));
}

// ---------- Резкие карты ----------
// Карты Solar System Scope в 4K (Солнце — NASA/Goddard SVS, снимки SDO и STEREO). Грузятся при подлёте.
const sharp={
 sun:['sun_nasa'],mercury:['mercury'],venus:['venus_surface','venus_atmosphere'],
 earth:['earth_daymap','earth_nightmap','earth_clouds'],moon:['moon'],mars:['mars'],
 jupiter:['jupiter'],saturn:['saturn']
};
export function sharpen(id,textures){
 if(matchMedia('(pointer:coarse)').matches)return; // телефону хватает карт 2K, 4K съедают память
 for(const name of sharp[id]||[]){
  const t=textures.get(`2k_${name}.jpg`);
  if(!t||t.userData.sharp)continue;
  t.userData.sharp=true;
  const img=new Image();
  packed(`./assets/4k_${name}.jpg`).then(src=>{img.src=src;return img.decode();}).then(()=>{t.dispose();t.image=img;t.needsUpdate=true;}).catch(()=>{t.userData.sharp=false;});
 }
}

// ---------- Рельеф ----------
// Кратеры и горы проступают на границе дня и ночи.
function setupRelief(objects){
 for(const [id,scale] of [['moon',2.2],['mercury',2.2],['mars',1.6]]){
  const m=objects.get(id).mat;m.bumpMap=m.map;m.bumpScale=scale;m.needsUpdate=true;
 }
}

// ---------- Живое Солнце ----------
const time={value:0};
const noise=`
 float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}`;
function setupSun(sun){
 const map=sun.mat.map;
 // Поверхность медленно течёт: два сдвига карты плавно сменяют друг друга.
 sun.mesh.material=new THREE.ShaderMaterial({
  toneMapped:false,uniforms:{map:{value:map},time},
  vertexShader:`varying vec2 vUv;varying vec3 vN,vV,vS;
   void main(){vUv=uv;vS=normalize(position);vec4 p=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-p.xyz);gl_Position=projectionMatrix*p;}`,
  fragmentShader:`uniform sampler2D map;uniform float time;varying vec2 vUv;varying vec3 vN,vV,vS;${noise}
   // Шум берётся по точке на шаре, а не по развёртке — поэтому шва нет.
   float noise3(vec3 p){float z=floor(p.z),f=fract(p.z);f=f*f*(3.-2.*f);return mix(noise(p.xy+z*17.3),noise(p.xy+(z+1.)*17.3),f);}
   void main(){
    vec3 g=normalize(vS)*5.+40.;
    vec2 flow=vec2(noise3(g+time*.06),noise3(g.zxy+31.7-time*.05))-.5;
    float a=fract(time*.045),b=fract(a+.5);
    vec3 c=mix(texture2D(map,vUv+flow*.026*(a-.5)).rgb,texture2D(map,vUv+flow*.026*(b-.5)).rgb,abs(a*2.-1.));
    float cell=noise3(g*5.+flow.x*3.+time*.12);
    c*=.9+cell*.22;
    float mu=max(dot(normalize(vN),normalize(vV)),0.);
    c*=.62+.46*pow(mu,.55);                      // край диска темнее
    c+=vec3(1.,.36,.07)*pow(1.-mu,3.)*.5;        // тонкая хромосфера
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`
 });
 // Корона: плоскость всегда повёрнута к камере, лучи медленно меняются.
 const corona=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,toneMapped:false,blending:THREE.AdditiveBlending,
  uniforms:{time,radius:{value:sun.visualRadius},size:{value:sun.visualRadius*3.1}},
  vertexShader:`uniform float size;varying vec2 vP;
   void main(){vP=position.xy*size;gl_Position=projectionMatrix*(modelViewMatrix*vec4(0.,0.,0.,1.)+vec4(vP,0.,0.));}`,
  fragmentShader:`uniform float time,radius,size;varying vec2 vP;${noise}
   void main(){
    float r=length(vP)/radius;if(r<.96||r>size/radius)discard;
    vec2 d=normalize(vP);
    float rays=noise(d*1.7+time*.03)*.6+noise(d*4.1-time*.045+r*.5)*.28+noise(d*9.+time*.06-r*.9)*.12;
    float h=r-.98;
    float glow=exp(-h*4.2)*.4+exp(-h*(3.4-rays*1.9))*pow(rays,1.6)*.62;
    glow*=1.-smoothstep(size/radius*.6,size/radius,r);
    gl_FragColor=vec4(mix(vec3(1.,.72,.38),vec3(1.,.36,.1),smoothstep(0.,1.3,h))*glow,1.);
    #include <colorspace_fragment>
   }`
 }));
 corona.raycast=()=>{};corona.renderOrder=-1; // раньше линий орбит, иначе они вырезают в ней полосы
 sun.group.add(corona);
 if(sun.glow)sun.glow.material.opacity=.3;
}

// ---------- Тени Сатурна ----------
let saturnUniforms=null,saturnBody=null;
function setupSaturn(saturn){
 const R=saturn.visualRadius,ringMap=saturn.ring.material.map;
 saturnBody=saturn;
 saturnUniforms={ringMap:{value:ringMap},bodyCenter:{value:new THREE.Vector3()},ringNormal:{value:new THREE.Vector3()},bodyRadius:{value:R}};
 const world=(shader)=>{
  Object.assign(shader.uniforms,saturnUniforms);
  shader.vertexShader='varying vec3 vWorldP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vWorldP=(modelMatrix*vec4(position,1.)).xyz;');
  shader.fragmentShader='varying vec3 vWorldP;uniform sampler2D ringMap;uniform vec3 bodyCenter,ringNormal;uniform float bodyRadius;\n'+shader.fragmentShader;
 };
 // Солнце стоит в начале координат, поэтому луч к нему — просто −P.
 saturn.mat.onBeforeCompile=s=>{world(s);s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  {vec3 L=normalize(-vWorldP);float t=dot(bodyCenter-vWorldP,ringNormal)/dot(L,ringNormal);
   if(t>0.){float r=length(vWorldP+L*t-bodyCenter)/bodyRadius;float u=(r-1.24)/1.22;
    if(u>0.&&u<1.)diffuseColor.rgb*=1.-texture2D(ringMap,vec2(u,.5)).a*.78;}}`);};
 saturn.ring.material.onBeforeCompile=s=>{world(s);s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  {vec3 L=normalize(-vWorldP),d=bodyCenter-vWorldP;float along=dot(d,L);
   if(along>0.){float miss=length(d-L*along);diffuseColor.rgb*=mix(.05,1.,smoothstep(bodyRadius*.965,bodyRadius*1.03,miss));}}`);};
 saturn.mat.needsUpdate=saturn.ring.material.needsUpdate=true;
}

// ---------- Атмосфера Земли ----------
// Ярче всего у самой поверхности, к краю слоя сходит на нет, поэтому рамки не видно.
function setupAtmosphere(earth){
 const k=1.04,shell=new THREE.Mesh(new THREE.SphereGeometry(earth.visualRadius*k,96,64),new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`varying vec3 vN,vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`varying vec3 vN,vP;void main(){
   vec3 n=normalize(vN);float c=dot(n,normalize(cameraPosition-vP));
   float b=sqrt(max(0.,1.-c*c))*${k.toFixed(2)};
   float rim=b>1.?pow((${k.toFixed(2)}-b)/${(k-1).toFixed(2)},2.2):pow(b,9.);
   float day=smoothstep(-.18,.45,dot(n,normalize(-vP)));
   gl_FragColor=vec4(.24,.5,1.,rim*day*.42);
  }`
 }));
 shell.raycast=()=>{};
 earth.group.add(shell);
}

// ---------- Кометы ----------
// Орбиты вытянуты и наклонены; масштаб сжат, как и у планет.
// a и e — форма орбиты, tilt и turn — её положение, dir — сторона движения, tail — длина хвоста.
const cometData={
 halley:{a:34,e:.72,tilt:.32,turn:1.15,dir:-1,start:-.85,pace:.012,perihelion:Date.UTC(1986,1,9),days:27509,tail:1,count:5200,ion:0x4d99ff,dust:0xffd194,color:0x8fb4c8},
 churyumov:{a:28.5,e:.27,tilt:.12,turn:2.7,dir:1,start:.9,pace:.02,perihelion:Date.UTC(2021,10,2),days:2352,tail:.42,count:1800,ion:0x6fa8e8,dust:0xffdcb0,color:0x9fb0a4},
 halebopp:{a:85,e:.8,tilt:1.3,turn:3.5,dir:1,start:-.62,pace:.004,perihelion:Date.UTC(1997,3,1),days:924000,tail:1.35,count:4600,ion:0x3f86ff,dust:0xfff0cf,color:0x8fb4c8},
 // Межзвёздная комета летит по разомкнутой кривой и уже не вернётся.
 atlas:{q:21.5,e:6.1,tilt:.1,turn:.35,dir:-1,start:1.05,pace:.01,perihelion:Date.UTC(2025,9,29),perDay:.127,tail:.8,count:2600,ion:0x57d6c0,dust:0xd8f0d8,color:0x7fd0bf}
};
const comets=[],ahead=new THREE.Vector3();
function solve(m,E){let e=m;for(let i=0;i<9;i++)e-=(e-E*Math.sin(e)-m)/(1-E*Math.cos(e));return e;}
function cometPoint(c,k,out){
 if(c.q){const a=c.q/(c.e-1),b=a*Math.sqrt(c.e*c.e-1);out.set(c.q-a*(Math.cosh(k)-1),0,b*Math.sinh(k)*c.dir);}
 else out.set(c.a*(Math.cos(k)-c.e),0,c.a*Math.sqrt(1-c.e*c.e)*Math.sin(k)*c.dir);
 return out.applyMatrix4(c.basis);
}
let comaMap=null;
function setupComet(scene,o,id){
 const c={...cometData[id],o,m:cometData[id].start};comets.push(c);
 c.basis=new THREE.Matrix4().makeRotationY(c.turn).multiply(new THREE.Matrix4().makeRotationX(c.tilt));
 o.pivot.rotation.set(0,0,0);
 const pts=[];for(let i=0;i<=400;i++)pts.push(cometPoint(c,c.q?(i/200-1)*2.35:i/200*Math.PI,new THREE.Vector3()));
 const path=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:c.color,transparent:true,opacity:.17}));
 path.userData.orbitOf=id;scene.add(path);
 const n=c.count,seed=new Float32Array(n*4),pos=new Float32Array(n*3);
 for(let i=0;i<n;i++){
  const a=Math.random()*Math.PI*2,r=Math.sqrt(-2*Math.log(1-Math.random()*.985))*.5;
  seed.set([Math.random(),Math.cos(a)*r,Math.sin(a)*r,i<n*.42?0:1],i*4); // 0 — ионный хвост, 1 — пылевой
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('seed',new THREE.BufferAttribute(seed,4));
 const flat=hex=>new THREE.Vector3((hex>>16&255)/255,(hex>>8&255)/255,(hex&255)/255);
 c.points=new THREE.Points(g,new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  uniforms:{time,away:{value:new THREE.Vector3(1,0,0)},trail:{value:new THREE.Vector3(0,0,1)},len:{value:10},height:{value:innerHeight},gain:{value:5200/n*Math.min(1,c.tail*c.tail+.05)},ion:{value:flat(c.ion)},dustTint:{value:flat(c.dust)}},
  vertexShader:`attribute vec4 seed;uniform float time,len,height,gain;uniform vec3 away,trail,ion,dustTint;varying vec3 vC;varying float vA;
   void main(){
    float dust=seed.w,t=fract(seed.x+time*mix(.05,.022,dust));
    float s=pow(t,1.35);
    vec3 side=normalize(cross(away,abs(away.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.))),up=cross(side,away);
    float w=mix(.05+s*.42,.09+s*1.5,dust);
    vec3 p=away*s*len*mix(1.,.72,dust)+trail*dust*s*s*len*.34+(side*seed.y+up*seed.z)*w;
    vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
    gl_PointSize=clamp(mix(.16+s*.3,.24+s*.95,dust)*height*1.15/-v.z,1.,90.);
    vC=mix(ion,dustTint,dust);
    vA=pow(1.-t,1.5)*smoothstep(0.,.12,t)*mix(.036,.015,dust)*gain;
   }`,
  fragmentShader:`varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC,vA*pow(max(0.,1.-d*d),2.));}`
 }));
 c.points.renderOrder=-1;c.points.frustumCulled=false;c.points.raycast=()=>{};
 if(!comaMap){
  const cv=document.createElement('canvas');cv.width=cv.height=128;const x=cv.getContext('2d'),gr=x.createRadialGradient(64,64,0,64,64,64);
  gr.addColorStop(0,'rgba(226,246,255,.95)');gr.addColorStop(.12,'rgba(190,232,245,.5)');gr.addColorStop(.35,'rgba(120,190,215,.1)');gr.addColorStop(.65,'rgba(105,175,208,.025)');gr.addColorStop(1,'rgba(90,160,200,0)');
  x.fillStyle=gr;x.fillRect(0,0,128,128);comaMap=new THREE.CanvasTexture(cv);
 }
 const coma=new THREE.Sprite(new THREE.SpriteMaterial({map:comaMap,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:id==='churyumov'?.42:.75}));
 coma.scale.setScalar(2.1);coma.raycast=()=>{};
 o.group.add(c.points,coma);
 moveComet(c);
}
function moveComet(c){
 const k=c.q?c.m:solve(c.m,c.e),p=cometPoint(c,k,c.o.group.position),r=p.length(),u=c.points.material.uniforms;
 u.away.value.copy(p).normalize();
 cometPoint(c,k-.01,ahead).sub(p).normalize(); // хвост пыли отстаёт и загибается назад
 u.trail.value.copy(ahead).addScaledVector(u.away.value,-ahead.dot(u.away.value));
 u.len.value=THREE.MathUtils.clamp(300/r,5,18)*c.tail;
}

// Кометы на дату: от последнего прохождения рядом с Солнцем.
export function setCometDate(ms){
 for(const c of comets){
  const days=(ms-c.perihelion)/864e5;
  if(c.q){let h=Math.asinh(days*c.perDay/c.e);for(let i=0;i<8;i++)h-=(c.e*Math.sinh(h)-h-days*c.perDay)/(c.e*Math.cosh(h)-1);c.m=THREE.MathUtils.clamp(h,-2.3,2.3);}
  else c.m=days/c.days%1*Math.PI*2;
  moveComet(c);
 }
}

// ---------- Затмение ----------
export const eclipse={value:0};
const moonCenter={value:new THREE.Vector3()};let moonBody=null;
function setupEclipse(earth,moon){
 moonBody=moon;
 earth.mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{moonCenter,eclipse,moonRadius:{value:moon.visualRadius}});
  s.vertexShader='varying vec3 vWorldP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vWorldP=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader='varying vec3 vWorldP;uniform vec3 moonCenter;uniform float eclipse,moonRadius;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   {vec3 L=normalize(-vWorldP),d=moonCenter-vWorldP;float along=dot(d,L);
    if(along>0.)diffuseColor.rgb*=mix(1.,mix(.03,1.,smoothstep(.12,1.02,length(d-L*along)/moonRadius)),eclipse);}`);
 };
 earth.mat.needsUpdate=true;
}

export function setupSpace(scene,objects){
 setupRelief(objects);setupSun(objects.get('sun'));setupSaturn(objects.get('saturn'));
 setupEclipse(objects.get('earth'),objects.get('moon'));setupAtmosphere(objects.get('earth'));for(const id of Object.keys(cometData))setupComet(scene,objects.get(id),id);
}
export function updateSpace(dt){
 time.value+=dt;
 for(const c of comets){c.m+=dt*c.pace;if(c.q&&c.m>2.3)c.m=-2.3;moveComet(c);}
 if(eclipse.value)moonBody.mesh.getWorldPosition(moonCenter.value);
 saturnBody.mesh.getWorldPosition(saturnUniforms.bodyCenter.value);
 saturnUniforms.ringNormal.value.set(0,0,1).transformDirection(saturnBody.ring.matrixWorld);
}
