// Посадка: настоящие панорамы Марса и Луны, реконструкции Венеры и Титана.
import * as THREE from 'three';
import { defineStage, caption, chips, texture, openStage, closeStage } from './stage.js?v=37';

const RAD=Math.PI/180;
// top/bottom — углы над горизонтом, которые занимает снимок; yaw — куда смотреть сначала.
const places={
 mars:{name:'Марс',kicker:'Марс · кратер Езеро',title:'Первый взгляд',text:'Настоящая панорама марсохода Perseverance: 142 снимка, 21 февраля 2021 года. На горизонте край древнего кратера, где когда-то было озеро. Небо над кадром дорисовано.',
  file:'mars',top:7.6,bottom:-87.9,gain:1.55,sky:[.62,.44,.27],yaw:.2,pitch:-.12,low:-62,high:18,fov:55},
 moon:{name:'Луна',kicker:'Луна · долина Таурус-Литтров',title:'Аполлон-17',text:'Настоящая панорама, снятая астронавтами в декабре 1972 года. Днём небо чёрное, потому что воздуха нет. Модуль в кадре — их дом на трое суток. С тех пор люди на Луну не садились.',
  file:'moon',top:18.6,bottom:-25,gain:.8,sky:[0,0,0],yaw:-1.95,pitch:-.03,low:-3.5,high:24,fov:42},
 venus:{name:'Венера',kicker:'Венера · реконструкция',title:'Под облаками',text:'Около 464 градусов, давление как на глубине 900 метров. Сцена собрана по снимкам советских «Венер»: плоские каменные плиты и густой оранжевый свет. Дольше всех здесь проработала «Венера-13»: 127 минут.',yaw:.4,pitch:-.2,low:-60,high:35,fov:55},
 titan:{name:'Титан',kicker:'Титан · реконструкция',title:'Ледяная галька',text:'Минус 179 градусов. Сцена собрана по снимку зонда Huygens 2005 года. Галька здесь изо льда, твёрдого как камень, а обкатали её реки из жидкого метана.',yaw:.4,pitch:-.2,low:-60,high:35,fov:55}
};

function panorama(d,scene){
 const u={map:{value:texture(`./assets/surface/${d.file}.jpg`)},sky:{value:new THREE.Vector3(...d.sky)},span:{value:new THREE.Vector2(d.top*RAD,d.bottom*RAD)},gain:{value:d.gain}};
 u.map.value.wrapS=THREE.RepeatWrapping;u.map.value.generateMipmaps=false;u.map.value.minFilter=THREE.LinearFilter;
 scene.add(new THREE.Mesh(new THREE.SphereGeometry(50,96,64),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,toneMapped:false,uniforms:u,
  vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D map;uniform vec3 sky;uniform vec2 span;uniform float gain;varying vec3 vD;
   void main(){
    vec3 d=normalize(vD);float el=asin(d.y),x=atan(d.x,-d.z)/6.2831853+.5;
    float v=(el-span.y)/(span.x-span.y);
    vec3 c=textureLod(map,vec2(x,clamp(v,.004,.985)),0.).rgb;
    // Выше кадра небо продолжается мягким переходом от его верхней кромки.
    float over=el-span.x;
    if(over>-.05){vec3 e=vec3(0.);for(int i=-6;i<=6;i++)e+=textureLod(map,vec2(x+float(i)*.012,.965),0.).rgb;
     e=mix(e/13.,sky,smoothstep(-.03,.3,over));c=mix(c,e,smoothstep(-.05,-.012,over));}
    c=1.-exp(-c*gain*1.35);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`})));
}

// ---------- Реконструкции ----------
const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s);};
function noise(x,y){const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);
 return (hash(i,j)*(1-f)+hash(i+1,j)*f)*(1-g)+(hash(i,j+1)*(1-f)+hash(i+1,j+1)*f)*g;}
const hills=(x,y,k)=>((noise(x*.12,y*.12)-.5)*1.1+(noise(x*.4+9,y*.4)-.5)*.3)*k*Math.min(1,Math.hypot(x,y)/9);
function stone(seed,flat,detail){
 const g=new THREE.IcosahedronGeometry(1,detail),p=g.attributes.position,uv=g.attributes.uv,v=new THREE.Vector3();
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i);
  const k=1+.17*Math.sin(v.x*2.3+seed)*Math.cos(v.y*2.1+seed*2)+.1*Math.sin(v.z*3.7+v.x*2.9+seed)+(flat?.07*Math.sin(v.x*7+seed)*Math.sin(v.z*8.3):.02*Math.sin(v.y*8+v.z*7));
  uv.setXY(i,(v.x+v.y*.4)*.42,(v.z+v.y*.4)*.42);
  if(flat)v.y=Math.sign(v.y)*Math.pow(Math.abs(v.y),.45);
  p.setXYZ(i,v.x*k,v.y*k*(flat?.28:.66),v.z*k*.86);
 }
 // Общие вершины соседних граней сглаживаются по направлению, иначе камень был бы гранёным.
 const n=g.attributes.normal,acc=new Map(),key=i=>`${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
 g.computeVertexNormals();
 for(let i=0;i<p.count;i++){const k=key(i),a=acc.get(k)||new THREE.Vector3();a.add(v.fromBufferAttribute(n,i));acc.set(k,a);}
 for(let i=0;i<p.count;i++){v.copy(acc.get(key(i))).normalize();n.setXYZ(i,v.x,v.y,v.z);}
 return g;
}
function terrain(kind,scene){
 const venus=kind==='venus',fog=new THREE.Color(venus?0xc98634:0xa8702c);
 scene.fog=new THREE.FogExp2(fog,venus?.028:.034);scene.background=fog;
 const file=n=>`./assets/surface/${kind}_${n}.jpg`,rep=(t,k)=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(k,k);return t;};
 const tile=venus?22:30,size=130,tint=venus?0xfff2d2:0xffe9c4;
 const g=new THREE.PlaneGeometry(size,size,150,150);g.rotateX(-Math.PI/2);
 const p=g.attributes.position,k=venus?1:.55;
 // Сетка гуще рядом с камерой.
 for(let i=0;i<p.count;i++){const s=v=>Math.sign(v)*Math.pow(Math.abs(v)/(size/2),1.9)*size/2,x=s(p.getX(i)),z=s(p.getZ(i));p.setXYZ(i,x,hills(x,z,k),z);g.attributes.uv.setXY(i,x/size+.5,z/size+.5);}
 g.computeVertexNormals();
 const maps=k=>({map:rep(texture(file('diff')),k),normalMap:rep(texture(file('nor'),false),k)});
 const ground=new THREE.Mesh(g,new THREE.MeshStandardMaterial({...maps(tile),color:tint,roughness:1,normalScale:new THREE.Vector2(1.5,1.5)}));
 ground.material.bumpMap=null;scene.add(ground);
 const rock=new THREE.MeshStandardMaterial({...maps(1),color:venus?0xe2d2b4:0xfff0d2,roughness:venus?.95:.8,normalScale:new THREE.Vector2(.9,.9)}),m=new THREE.Object3D(),c=new THREE.Color();
 for(let s=0;s<5;s++){
  // Вблизи камни подробные, вдали упрощённые: разницы не видно, а рисовать легче.
  const n=venus?70:240,near=[],far=[],limit=venus?9:4.5;
  for(let i=0;i<n;i++){
   const a=Math.random()*6.283,r=(venus?2.4:1.7)+Math.pow(Math.random(),1.6)*(venus?32:24),x=Math.cos(a)*r,z=Math.sin(a)*r;
   const w=(venus?.12:.05)+Math.pow(Math.random(),3)*(venus?.75:.3);
   m.position.set(x,hills(x,z,k)+w*(venus?.05:.2),z);m.rotation.set((Math.random()-.5)*.3,Math.random()*6.283,(Math.random()-.5)*.3);
   m.scale.set(w*(1+Math.random()*.5),w,w);m.updateMatrix();(r<limit?near:far).push(m.matrix.clone());
  }
  for(const [list,detail] of [[near,venus?14:10],[far,3]]){
   const mesh=new THREE.InstancedMesh(stone(s*2.1+.7,venus,detail),rock,list.length);
   list.forEach((x,i)=>{mesh.setMatrixAt(i,x);mesh.setColorAt(i,c.setScalar(.72+Math.random()*.4));});
   mesh.computeBoundingSphere();scene.add(mesh);
  }
 }
 scene.add(new THREE.HemisphereLight(venus?0xffd49a:0xf4c890,venus?0x6a4a28:0x4a3620,venus?2.7:2.2));
 const sun=new THREE.DirectionalLight(venus?0xffd090:0xffc98a,venus?1.5:1.3);sun.position.set(-.8,.75,-.5);scene.add(sun);
 // Небо: у горизонта плотная дымка, выше чуть светлее там, где за ней Солнце.
 scene.add(new THREE.Mesh(new THREE.SphereGeometry(400,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{low:{value:fog},high:{value:new THREE.Color(venus?0xe0a550:0x8a5a26)},sun:{value:sun.position.clone().normalize()}},
  vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform vec3 low,high,sun;varying vec3 vD;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
   void main(){vec3 d=normalize(vD);vec3 c=mix(low,high,smoothstep(.03,.65,d.y));c+=vec3(.32,.2,.08)*pow(max(dot(d,sun),0.),5.)*smoothstep(0.,.4,d.y);gl_FragColor=vec4(c+(h(gl_FragCoord.xy)-.5)*.008,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   }`})));
}

defineStage('landing',{
 hint:'Тяни мышью, чтобы оглядеться. Колесо — приблизить',
 open({camera,arg}){
  const id=places[arg]?arg:'mars',d=places[id],scene=new THREE.Scene();
  let yaw=d.yaw,pitch=d.pitch,y=yaw,p=pitch,fov=d.fov,f=fov*1.35,idle=0;
  if(d.file)panorama(d,scene);else terrain(id,scene);
  if(d.file)document.getElementById('stageHint').textContent+=id==='mars'?'. Снимок: NASA/JPL-Caltech/ASU/MSSS':'. Снимок: NASA/JSC';
  camera.position.set(0,d.file?0:1.55,0);camera.rotation.order='YXZ';camera.near=.05;
  caption(d.kicker,d.title,d.text);
  chips(Object.entries(places).map(([k,v])=>[k,v.name]),id,k=>{closeStage();openStage('landing',k);});
  return {scene,camera,
   drag(dx,dy){const k=fov/innerHeight*RAD;yaw+=dx*k;pitch=THREE.MathUtils.clamp(pitch+dy*k,d.low*RAD,d.high*RAD);idle=0;},
   wheel(v){fov=THREE.MathUtils.clamp(fov*Math.exp(v*.0008),18,d.fov);idle=0;},
   update(dt){
    idle+=dt;if(idle>4)yaw-=dt*.018;
    const k=1-Math.exp(-dt*10);y+=(yaw-y)*k;f+=(fov-f)*(1-Math.exp(-dt*3));
    // У снимка есть нижняя кромка: чем шире угол зрения, тем меньше можно наклонить взгляд.
    const floor=d.file?(d.bottom+f/2+.4)*RAD:-9;p+=(Math.max(pitch,floor)-p)*k;p=Math.max(p,floor);
    camera.rotation.set(p,y,0);camera.fov=f;camera.updateProjectionMatrix();
   }};
 }
});
export const canLand=id=>!!places[id];
