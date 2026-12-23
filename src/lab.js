// Жизнь Солнца.
import * as THREE from 'three';
import { defineStage, caption, setRange, setPlaying, label, placeLabel, texture, glow, orbit, sky } from './stage.js?v=38';

const lerp=THREE.MathUtils.lerp,RAD=Math.PI/180;
const ring=(r,color,opacity)=>new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({length:240},(_,i)=>new THREE.Vector3(Math.cos(i*1.5*RAD)*r,0,Math.sin(i*1.5*RAD)*r))),new THREE.LineBasicMaterial({color,transparent:true,opacity,toneMapped:false}));

// ---------- Поверхность звезды ----------
function star(){
 const u={map:{value:texture('./assets/2k_sun_nasa.jpg')},tint:{value:new THREE.Color(1,1,1)},time:{value:0},flatness:{value:0}};
 return {u,mesh:new THREE.Mesh(new THREE.SphereGeometry(1,96,64),new THREE.ShaderMaterial({toneMapped:false,uniforms:u,
  vertexShader:'varying vec2 vUv;varying vec3 vN,vV,vS;void main(){vUv=uv;vS=position;vec4 p=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-p.xyz;gl_Position=projectionMatrix*p;}',
  fragmentShader:`uniform sampler2D map;uniform vec3 tint;uniform float time,flat_;varying vec2 vUv;varying vec3 vN,vV,vS;
   void main(){vec3 s=texture2D(map,vUv).rgb;float l=dot(s,vec3(.3,.55,.15));
    l*=1.+.12*sin(vS.x*9.+time)*sin(vS.y*8.-time*.8)*sin(vS.z*7.+time*.6);
    float mu=max(dot(normalize(vN),normalize(vV)),0.);
    vec3 c=mix(tint*(.35+l*1.5),tint*1.15,flat_)*(.55+.5*pow(mu,.6))+tint*vec3(1.,.5,.25)*pow(1.-mu,3.)*.4;
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`.replaceAll('flat_','flatness')}))};
}
// Облако газа: в начале сжимается в звезду, в конце разлетается туманностью.
function gas(n,shell){
 const seed=new Float32Array(n*4),v=new THREE.Vector3();
 for(let i=0;i<n;i++){v.randomDirection();if(!shell)v.y*=.75;const r=shell?.42+Math.pow(Math.random(),.6)*.66:Math.pow(Math.random(),.55);seed.set([v.x*r,v.y*r,v.z*r,Math.random()],i*4);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('seed',new THREE.BufferAttribute(seed,4));
 const m=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,
  uniforms:{size:{value:1},alpha:{value:0},spin:{value:0},time:{value:0},h:{value:innerHeight},flatten:{value:1},a:{value:new THREE.Color()},b:{value:new THREE.Color()}},
  vertexShader:`attribute vec4 seed;uniform float size,spin,time,h,flatten;uniform vec3 a,b;varying vec3 vC;
   void main(){vec3 p=seed.xyz;float r=length(p),t=spin/(.25+r)+time*.05;p.xz=mat2(cos(t),-sin(t),sin(t),cos(t))*p.xz;
    p+=.13*vec3(sin(p.y*5.+seed.w*3.),sin(p.z*4.+p.x*3.)*.6,cos(p.x*5.+seed.w*2.));p.y*=flatten;p*=size;
    vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp((.3+seed.w*.8)*size*.17*h/-v.z,1.,150.);
    vC=mix(a,b,smoothstep(.3,1.05,r+seed.w*.25-.12));}`,
  fragmentShader:`uniform float alpha;varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC,pow(max(0.,1.-d*d),2.)*alpha);
   #include <colorspace_fragment>
  }`}));
 m.frustumCulled=false;return m;
}
// Доля пути, радиус, цвет, сияние, возраст (млрд лет), подпись.
const life=[
 [0,.05,[1,.45,.2],0,-.05,'Облако газа','Холодное облако из водорода и пыли начинает сжиматься под собственной тяжестью.'],
 [.12,.75,[1,.4,.16],.9,0,'Протозвезда','Центр облака раскалился. Вокруг вращается диск, из которого слипнутся планеты.'],
 [.24,.5,[1,.8,.52],1,.1,'Молодое Солнце','Водород превращается в гелий, и звезда светит сама. Пока она на треть тусклее, чем сейчас.'],
 [.42,.55,[1,.62,.26],1.15,4.6,'Наши дни','Солнце прожило почти половину жизни. Каждую секунду оно теряет четыре миллиона тонн вещества, превращая их в свет.'],
 [.56,.62,[1,.7,.34],1.3,5.7,'Земля пересыхает','Солнце стало ярче на десятую часть. Примерно через миллиард лет океаны Земли начнут испаряться.'],
 [.7,.95,[1,.6,.25],1.4,10,'Водород кончается','Ядро сжимается, а внешние слои раздуваются. Звезда сходит с привычного режима.'],
 [.84,3.35,[.95,.2,.05],1.7,12.2,'Красный гигант','Меркурий и Венера исчезают внутри Солнца. Судьба Земли неясна, но жизни на ней уже нет.'],
 [.92,.35,[.85,.9,1],1.4,12.3,'Планетарная туманность','Внешние слои улетают в космос светящейся оболочкой. Обнажается раскалённое ядро.'],
 [1,.035,[.8,.88,1],.5,14,'Белый карлик','От Солнца осталось ядро размером с Землю. Чайная ложка его вещества весит тонны. Оно будет остывать миллиарды лет.']
];
defineStage('sunlife',{
 range:[0,1],shift:.17,hint:'Веди ползунок по времени. Мышью можно повернуть вид, колесом приблизить',
 marks:[[0,'Рождение'],[.42,'Сейчас'],[.84,'Красный гигант'],[1,'Конец']],
 open({camera}){
  const scene=new THREE.Scene(),view=orbit(camera,{yaw:.5,pitch:.42,distance:11,min:4,max:24});
  scene.add(sky(.3));
  const s=star(),cloud=gas(3600),shell=gas(3000,true),halo=glow(0xffffff,1),light=new THREE.PointLight(0xffffff,2,0,0);
  scene.add(s.mesh,cloud,shell,halo,light,new THREE.AmbientLight(0xffffff,.03));
  cloud.material.uniforms.a.value.set(0xffa45c);cloud.material.uniforms.b.value.set(0x5a6fb8);
  shell.material.uniforms.a.value.set(0x58d6d0);shell.material.uniforms.b.value.set(0xe0553a);
  const bodies=[['mercury','Меркурий','2k_mercury',1.45,.1,1.9],['venus','Венера','2k_venus_atmosphere',2.35,.16,1.2],['earth','Земля','2k_earth_daymap',3.5,.17,.8],['mars','Марс','2k_mars',4.8,.13,.5]].map(([id,name,file,r,size,w],i)=>{
   const m=new THREE.Mesh(new THREE.SphereGeometry(size,48,32),new THREE.MeshStandardMaterial({map:texture(`./assets/${file}.jpg`),roughness:1})),line=ring(r,0x8899aa,.25);
   scene.add(m,line);return{id,m,line,r,w,a:i*2.1+.6,e:label(name)};
  });
  let u=0,goal=0,auto=true,time=0;const tint=new THREE.Color(),burnt=new THREE.Color(0x5b2a17),plain=new THREE.Color(1,1,1);
  setPlaying(true);const halt=()=>{auto=false;setPlaying(false);},bump=(a,b,c,d,x)=>THREE.MathUtils.smoothstep(x,a,b)*(1-THREE.MathUtils.smoothstep(x,c,d));
  return {scene,camera,drag:(x,y)=>view.drag(x,y),wheel:d=>view.zoom(d),
   range(v){halt();goal=v;},play(){if(auto)return halt();if(goal>.995)goal=u=0;auto=true;setPlaying(true);},
   update(dt){
    time+=dt;if(auto){goal=Math.min(1,goal+dt*.022);if(goal>=1)halt();}
    u+=(goal-u)*(1-Math.exp(-dt*6));setRange(u);view.yaw+=dt*.015;view.update(dt);
    let i=0;while(i<life.length-2&&u>=life[i+1][0])i++;
    const A=life[i],B=life[i+1],t=THREE.MathUtils.clamp((u-A[0])/(B[0]-A[0]),0,1),e=t*t*(3-2*t);
    const R=lerp(A[1],B[1],e),G=lerp(A[3],B[3],e),age=lerp(A[4],B[4],t);
    tint.setRGB(lerp(A[2][0],B[2][0],e),lerp(A[2][1],B[2][1],e),lerp(A[2][2],B[2][2],e));
    s.mesh.scale.setScalar(R);s.mesh.rotation.y+=dt*.1;s.u.tint.value.copy(tint);s.u.time.value=time;s.u.flatness.value=THREE.MathUtils.smoothstep(u,.86,.93);
    halo.material.color.copy(tint);halo.material.opacity=Math.min(1,G*.62);halo.scale.setScalar(R*5.2+(u>.9?1.1:.3)*G);
    light.color.copy(tint).lerp(plain,.5);light.intensity=G*2.1;
    const c=cloud.material.uniforms,k=THREE.MathUtils.smoothstep(u,0,.2);
    c.size.value=lerp(6.4,4.6,k);c.flatten.value=lerp(1,.07,k);c.spin.value=k*2.4+time*.02;c.time.value=time;c.alpha.value=.05*(1-THREE.MathUtils.smoothstep(u,.15,.27));cloud.visible=c.alpha.value>.001;
    const n=shell.material.uniforms;n.size.value=lerp(2.4,8.5,THREE.MathUtils.smoothstep(u,.85,1.02));n.time.value=time*.2;n.alpha.value=.075*bump(.855,.915,.97,1.06,u);shell.visible=n.alpha.value>.001;
    for(const b of bodies){
     b.a+=dt*b.w*.35;b.m.position.set(Math.cos(b.a)*b.r,0,Math.sin(b.a)*b.r);b.m.rotation.y+=dt*.5;
     const born=THREE.MathUtils.smoothstep(u,.17,.25),lost=b.r<3?u>.7&&(u>.84||R>b.r-.05):false;
     b.m.visible=b.line.visible=born>.02&&!lost;b.m.scale.setScalar(Math.max(.01,born));b.line.material.opacity=.25*born;
     if(b.id==='earth')b.m.material.color.copy(plain).lerp(burnt,THREE.MathUtils.smoothstep(u,.52,.78));
     placeLabel(b.e,b.m.position,camera,b.m.visible?born:0,14);
    }
    let n0=0;while(n0<life.length-1&&u>=lerp(life[n0][0],life[n0+1][0],.55))n0++;
    const from=age-4.6,when=age<0?'До рождения Солнца':Math.abs(from)<.12?'Сегодня · Солнцу 4,6 млрд лет':(from<0?'':'Через ')+Math.abs(from).toLocaleString('ru-RU',{maximumFractionDigits:1})+' млрд лет'+(from<0?' назад':'');
    caption(when,life[n0][5],life[n0][6]);
   }};
 }
});
