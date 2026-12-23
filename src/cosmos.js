// Полёт от Земли до края Вселенной и чёрная дыра.
import * as THREE from 'three';
import { defineStage, caption, chips, setRange, setPlaying, label, placeLabel, texture, glow, orbit, sky, openStage } from './stage.js?v=38';

const LY=9.4607e12,AU=1.496e8,RAD=Math.PI/180;
const ramp=(a,b,v)=>THREE.MathUtils.smoothstep(v,Math.min(a,b),Math.max(a,b));
// Сцена стоит в галактических координатах: X — к центру Галактики, Y — к её северному полюсу.
const galactic=(l,b,r=1)=>new THREE.Vector3(Math.cos(b*RAD)*Math.cos(l*RAD),Math.sin(b*RAD),-Math.cos(b*RAD)*Math.sin(l*RAD)).multiplyScalar(r);
const equatorial=(ra,dec)=>[Math.cos(dec*RAD)*Math.cos(ra*15*RAD),Math.cos(dec*RAD)*Math.sin(ra*15*RAD),Math.sin(dec*RAD)];
function fromSky(ra,dec,r=1){
 const v=new THREE.Vector3(...equatorial(ra,dec)),c=new THREE.Vector3(...equatorial(17.7611,-28.936)),n=new THREE.Vector3(...equatorial(12.8573,27.128)),e=new THREE.Vector3().crossVectors(n,c);
 return new THREE.Vector3(v.dot(c),v.dot(n),-v.dot(e)).multiplyScalar(r);
}
// Звёзды: прямое восхождение (ч), склонение, расстояние (св. лет), цвет, яркость. Подписаны только известные.
const stars=[
 ['Альфа Центавра',14.66,-60.8,4.37,0xffe9c4,1.3],['',17.96,4.7,5.96,0xff8d5a,.6],['',10.94,7,7.86,0xff7a4a,.5],['',11.06,36,8.3,0xff9562,.6],
 ['Сириус',6.75,-16.7,8.6,0xcfe0ff,1.9],['',1.65,-18,8.7,0xff7a4a,.5],['',18.83,-23.8,9.7,0xff7a4a,.5],['',23.7,44.2,10.3,0xff7a4a,.5],['',3.55,-9.5,10.5,0xffc58c,.8],
 ['',23.1,-35.9,10.7,0xff9562,.6],['',11.8,.8,11,0xff7a4a,.5],['',22.64,-15.3,11.1,0xff7a4a,.5],['',21.12,38.8,11.4,0xffb277,.8],['Процион',7.66,5.2,11.5,0xfff3df,1.4],
 ['',18.71,59.6,11.5,0xff8d5a,.5],['',.31,44,11.6,0xff8d5a,.5],['',22.06,-56.8,11.9,0xffb277,.7],['Тау Кита',1.73,-15.9,11.9,0xffe0b0,.9],
 ['Альтаир',19.85,8.9,16.7,0xe6eeff,1.4],['Фомальгаут',22.96,-29.6,25.1,0xdfe9ff,1.4],['Вега',18.62,38.8,25,0xd2e0ff,1.7],['Поллукс',7.76,28,33.8,0xffcf96,1.4],['Арктур',14.26,19.2,36.7,0xffbe7d,1.8],['Капелла',5.28,46,42.9,0xffe6b8,1.7],
 ['Альдебаран',4.6,16.5,65,0xffa766,1.8],['Регул',10.14,12,79,0xc9dbff,1.5],['Спика',13.42,-11.2,250,0xbcd2ff,1.8],['Полярная',2.53,89.3,433,0xfff0cf,1.8],['Бетельгейзе',5.92,7.4,548,0xff8a4c,2.2],['Антарес',16.49,-26.4,550,0xff8246,2.1],['Ригель',5.24,-8.2,863,0xbfd4ff,2.3],['Денеб',20.69,45.3,2600,0xd8e4ff,2.2]
];
const planets=[['Меркурий',.387,0xb8a898],['Венера',.723,0xe8cfa0],['Земля',1,0x7db4ff],['Марс',1.524,0xff8a5c],['Юпитер',5.2,0xe3bd92],['Сатурн',9.54,0xead3a0],['Уран',19.2,0xa8e0e4],['Нептун',30.1,0x6f93ff]];

// Подписи по ходу полёта. Первое число — логарифм видимого расстояния в километрах.
const stops=[
 [4,'Земля','Диаметр 12 742 километра. Все люди, которые когда-либо жили, жили здесь.'],
 [5.2,'Луна','384 тысячи километров — самое далёкое место, где бывал человек.'],
 [7.2,'Соседние планеты','До Солнца 150 миллионов километров. Свет проходит их за восемь минут.'],
 [9.05,'Солнечная система','До Нептуна свет идёт четыре часа, а Voyager 2 летел двенадцать лет.'],
 [10.9,'Облако Оорта','Предполагаемый рой ледяных тел, откуда приходят долгие кометы. Увидеть его пока не удалось.'],
 [13.1,'Ближайшие звёзды','До Альфы Центавра 4,4 световых года. Voyager летел бы туда больше семидесяти тысяч лет.'],
 [14.5,'Звёзды нашего неба','Почти всё, что видно ночью без телескопа, умещается в этом пузырьке.'],
 [16.4,'Млечный Путь','От ста до четырёхсот миллиардов звёзд. Солнце обходит центр примерно за 230 миллионов лет.'],
 [18.6,'Местная группа','Млечный Путь и Андромеда сближаются. Через миллиарды лет они могут слиться.'],
 [20.2,'Скопления галактик','Каждая точка — галактика. Их собирает гравитация, между нитями почти пусто.'],
 [22.4,'Наблюдаемая Вселенная','46 миллиардов световых лет во все стороны. Дальше свет до нас ещё не дошёл.']
];
const num=(v,d=0)=>v.toLocaleString('ru-RU',{maximumFractionDigits:d});
const nice=v=>v>=100?num(Number(v.toPrecision(2))):num(v,v<10?1:0);
function distance(km){
 if(km<1e6)return nice(km)+' км';
 if(km<1e9)return nice(km/1e6)+' млн км';
 if(km<LY*.1)return nice(km/1e9)+' млрд км';
 const ly=km/LY;
 return (ly<1e6?nice(ly):ly<1e9?nice(ly/1e6)+' млн':nice(ly/1e9)+' млрд')+' св. лет';
}

function pointCloud(positions,colors,sizes,scale){
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('tint',new THREE.Float32BufferAttribute(colors,3));g.setAttribute('size',new THREE.Float32BufferAttribute(sizes,1));
 const m=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,
  uniforms:{alpha:{value:1},px:{value:scale}},
  vertexShader:`attribute vec3 tint;attribute float size;uniform float px;varying vec3 vC;varying float vF;
   void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;float s=size*px;gl_PointSize=max(1.,s);vC=tint;vF=min(1.,s)*smoothstep(0.,.5,-v.z);}`,
  fragmentShader:`uniform float alpha;varying vec3 vC;varying float vF;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC,pow(max(0.,1.-d),1.7)*alpha*vF);
   #include <colorspace_fragment>
  }`}));
 m.frustumCulled=false;return m;
}
const gauss=()=>(Math.random()+Math.random()+Math.random()+Math.random()-2)*.86;

// Паутина галактик: узлы и нити между соседними узлами.
function web(count,radius,nodes,home){
 const N=[],pos=[],col=[],size=[],c=new THREE.Color();
 for(let i=0;i<nodes;i++){const v=new THREE.Vector3().randomDirection().multiplyScalar(radius*Math.cbrt(Math.random()));N.push(v);}
 if(home)N[0].set(0,0,0);
 const links=N.map((a,i)=>N.map((b,j)=>[a.distanceToSquared(b),j]).filter(x=>x[1]!==i).sort((x,y)=>x[0]-y[0]).slice(0,3).map(x=>x[1]));
 const spread=radius/Math.cbrt(nodes);
 for(let i=0;i<count;i++){
  const n=Math.floor(Math.random()*nodes),a=N[n],v=a.clone(),knot=Math.random()<.34;
  if(!knot)v.lerp(N[links[n][Math.floor(Math.random()*3)]],Math.random());
  const w=spread*(knot?.13:.06);v.x+=gauss()*w;v.y+=gauss()*w;v.z+=gauss()*w;
  if(v.length()>radius)continue;
  pos.push(v.x,v.y,v.z);c.setHSL(knot?.08:.6,knot?.6:.55,knot?.72:.68);col.push(c.r,c.g,c.b);size.push(.6+Math.pow(Math.random(),6)*2.4);
 }
 return [pos,col,size];
}

defineStage('voyage',{
 range:[4,23.8],shift:.15,lift:-.03,hint:'Крути колесо или веди ползунок. Мышью можно повернуть вид. Рисунок Галактики: Nick Risinger',
 marks:[[4,'Земля'],[9.6,'Солнечная система'],[13.6,'Звёзды'],[17.6,'Галактика'],[20.9,'Скопления'],[23.8,'Край']],
 open({renderer,camera}){
  const scene=new THREE.Scene(),layers=[],labels=[],px=renderer.getPixelRatio()*2.6;
  scene.background=new THREE.Color(0x010103);
  const back=sky(0);scene.add(back);
  const view=orbit(camera,{yaw:2.4,pitch:.52,distance:3,min:3,max:3});
  // Слой хранит длины в единицах 10^e км и виден только на своём масштабе.
  const layer=(e,a,b,c,d)=>{const g=new THREE.Group();scene.add(g);const l={g,e,fade:s=>ramp(a,b,s)*(1-ramp(c,d,s)),parts:[],alpha:0};layers.push(l);return l;};
  const add=(l,o,k=1)=>{l.g.add(o);l.parts.push([o,k]);if(o.isSprite)fix(l,o);return o;};
  // Эти точки одного размера на экране при любом масштабе слоя.
  const fix=(l,o)=>{o.userData.size=o.scale.x;(l.fixed??=[]).push(o);};
  const name=(l,text,v,cls)=>{labels.push({l,v,e:label(text,cls)});};

  const earth=layer(3,2,3,6.1,7);
  const sun=new THREE.DirectionalLight(0xfff4e2,3.2);sun.position.set(-1,.25,.9);scene.add(sun,new THREE.AmbientLight(0xffffff,.05));
  const globe=new THREE.Mesh(new THREE.SphereGeometry(6.371,96,64),new THREE.MeshStandardMaterial({map:texture('./assets/4k_earth_daymap.jpg'),roughness:1,transparent:true}));
  const clouds=new THREE.Mesh(new THREE.SphereGeometry(6.43,96,64),new THREE.MeshStandardMaterial({map:texture('./assets/2k_earth_clouds.jpg'),blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));
  add(earth,globe);add(earth,clouds,.5);globe.rotation.z=clouds.rotation.z=.41;
  const ring=(r,color)=>new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({length:360},(_,i)=>new THREE.Vector3(Math.cos(i*RAD)*r,0,Math.sin(i*RAD)*r))),new THREE.LineBasicMaterial({color,transparent:true,toneMapped:false,depthWrite:false}));
  const moonLayer=layer(5,4.4,5,7,7.8);
  add(moonLayer,ring(3.844,0x9aa7b8),.5);
  const moon=add(moonLayer,new THREE.Mesh(new THREE.SphereGeometry(.0174*2.2,48,32),new THREE.MeshStandardMaterial({map:texture('./assets/2k_moon.jpg'),roughness:1,transparent:true})));
  moon.position.set(3.844*Math.cos(2.2),0,3.844*Math.sin(2.2));name(moonLayer,'Луна',moon.position);

  // Плоскость планетных орбит наклонена к плоскости Галактики на 60 градусов.
  const system=layer(9,6.9,7.7,11.1,12),pole=fromSky(18,66.56),tilt=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),pole);
  const disc=new THREE.Group();disc.quaternion.copy(tilt);system.g.add(disc);
  const earthAngle=1.1,unit=AU/1e9,here=new THREE.Vector3(Math.cos(earthAngle)*unit,0,Math.sin(earthAngle)*unit);
  disc.position.copy(here.clone().applyQuaternion(tilt).negate()); // Земля остаётся в центре кадра
  planets.forEach(([n,a,color],i)=>{
   const o=ring(a*unit,color);disc.add(o);system.parts.push([o,.55]);
   const t=n==='Земля'?earthAngle:earthAngle+i*i*1.7+.9,dot=glow(color,.055);dot.material.sizeAttenuation=false;dot.position.set(Math.cos(t)*a*unit,0,Math.sin(t)*a*unit);disc.add(dot);fix(system,dot);system.parts.push([dot,1]);
   const w=dot.position.clone().applyQuaternion(tilt).add(disc.position);
   labels.push({l:system,v:w,e:label(n),show:s=>i<4?1-ramp(8.7,9.1,s):ramp(8.3,8.8,s)});
  });
  const star=glow(0xffd9a0,.2);star.material.sizeAttenuation=false;disc.add(star);fix(system,star);system.parts.push([star,1]);
  labels.push({l:system,v:disc.position.clone(),e:label('Солнце')});

  const cloudP=[],cloudC=[],cloudS=[];for(let i=0;i<9000;i++){const v=new THREE.Vector3().randomDirection().multiplyScalar(2+Math.pow(Math.random(),1.4)*11);cloudP.push(v.x,v.y,v.z);cloudC.push(.55,.72,.95);cloudS.push(.55);}
  const oort=layer(12,10.6,11.4,13,13.7);add(oort,pointCloud(cloudP,cloudC,cloudS,px),.8);
  const home=layer(12,11.2,11.8,17.2,18.4),self=glow(0xffe2b4,.09);self.material.sizeAttenuation=false;add(home,self);
  labels.push({l:home,v:new THREE.Vector3(),e:label('Солнце','key'),show:s=>1-ramp(17,17.8,s)});

  const unitLy=LY/1e13,near=layer(13,12.6,13.3,16,16.7);
  for(const [n,ra,dec,d,color,k] of stars){
   const v=fromSky(ra,dec,d*unitLy),g=glow(color,.034*k);g.material.sizeAttenuation=false;g.position.copy(v);add(near,g);
   if(n)labels.push({l:near,v,e:label(n),show:s=>{const x=Math.log10(d*LY);return ramp(x-1.1,x-.7,s+.35)*(1-ramp(x+.75,x+1.15,s));}});
  }
  // Безымянные звёзды вокруг, чтобы пространство между ними не пустовало.
  const fp=[],fc=[],fs=[],c=new THREE.Color();
  for(let i=0;i<9000;i++){
   const r=12*Math.pow(300,Math.random()),v=new THREE.Vector3().randomDirection().multiplyScalar(r*unitLy);if(r>500)v.y*=500/r;
   fp.push(v.x,v.y,v.z);c.setHSL(Math.random()<.7?.07:.61,.7,.72);fc.push(c.r,c.g,c.b);fs.push(.6+Math.pow(Math.random(),5)*2);
  }
  add(near,pointCloud(fp,fc,fs,px),.85);

  // Галактика: рисунок Ника Райзингера, плюс звёзды над плоскостью для объёма.
  const galaxy=layer(17,15.9,17,20,20.8),R=52000*LY/1e17,G0=26700*LY/1e17;
  const map=texture('./assets/deep/milkyway.jpg');
  const plane=new THREE.Mesh(new THREE.PlaneGeometry(R*2.2,R*2.2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false,uniforms:{map:{value:map},alpha:{value:1}},
   vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform sampler2D map;uniform float alpha;varying vec2 vUv;void main(){vec3 c=texture2D(map,vUv).rgb;float r=length(vUv-.5)*2.;c=max(c-.012,0.)*(1.-smoothstep(.72,1.,r));gl_FragColor=vec4(c*1.5,alpha);
    #include <colorspace_fragment>
   }`}));
  plane.rotation.x=-Math.PI/2;plane.position.x=G0;add(galaxy,plane);
  const gp=[],gc=[],gs=[];for(let i=0;i<12000;i++){
   const bulge=Math.random()<.32,a=Math.random()*6.283,r=bulge?Math.abs(gauss())*R*.2:R*Math.pow(Math.random(),.62);
   gp.push(G0+Math.cos(a)*r,gauss()*R*(bulge?.075*Math.exp(-r/R*4):.012),Math.sin(a)*r);c.setHSL(bulge?.1:.6,.5,.7);gc.push(c.r,c.g,c.b);gs.push(.7);}
  add(galaxy,pointCloud(gp,gc,gs,px),.35);
  labels.push({l:galaxy,v:new THREE.Vector3(G0,0,0),e:label('Стрелец A*'),show:s=>ramp(16.6,17.2,s)*(1-ramp(18.3,18.8,s))});
  labels.push({l:galaxy,v:new THREE.Vector3(),e:label('Мы здесь','key'),show:s=>ramp(17,17.6,s)*(1-ramp(18.3,18.8,s))});

  // Местная группа.
  const group=layer(19,17.8,18.5,20.7,21.3);
  const milky=glow(0xffe6c8,.05);milky.material.sizeAttenuation=false;add(group,milky,.55);
  labels.push({l:group,v:new THREE.Vector3(),e:label('Млечный Путь','key'),show:s=>ramp(18.6,19.1,s)});
  const andromeda=galactic(121.2,-21.6,2.5e6*LY/1e19);
  const am=texture('./assets/deep/andromeda.jpg');
  const ag=new THREE.Mesh(new THREE.PlaneGeometry(.75,.5),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,uniforms:{map:{value:am},alpha:{value:1}},
   vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform sampler2D map;uniform float alpha;varying vec2 vUv;void main(){vec3 c=max(texture2D(map,vUv).rgb-.06,0.)*(1.-smoothstep(.45,1.,length((vUv-.5)*2.)));gl_FragColor=vec4(c*1.7,alpha);
    #include <colorspace_fragment>
   }`}));
  ag.position.copy(andromeda);ag.onBeforeRender=(r,s,cam)=>ag.quaternion.copy(cam.quaternion);add(group,ag);
  labels.push({l:group,v:andromeda,e:label('Галактика Андромеды')});
  for(const [n,l,b,d,k] of [['',133.6,-31.3,2.73e6,.05],['Магеллановы Облака',280.5,-32.9,1.6e5,.02],['',302.8,-44.3,2e5,.016],['',120.7,-22,2.49e6,.016],['',121.1,-21.1,2.6e6,.014],['',25.3,-18.4,1.63e6,.018],['',196.9,52.4,2.6e6,.016],['',129.8,-60.6,2.38e6,.016],['',237.2,-65.7,4.7e5,.012],['',86.4,34.7,2.6e5,.012]]){
   const v=galactic(l,b,d*LY/1e19),g=glow(0xcfdcff,k);g.material.sizeAttenuation=false;g.position.copy(v);add(group,g,.8);if(n)labels.push({l:group,v,e:label(n),show:s=>1-ramp(18.9,19.3,s)});
  }
  const clusters=layer(20,19.8,20.8,22.6,23.2);add(clusters,pointCloud(...web(15000,900e6*LY/1e20,170,true),px),.95);
  labels.push({l:clusters,v:galactic(283.8,74.5,54e6*LY/1e20),e:label('Скопление Девы'),show:s=>1-ramp(21.4,21.9,s)});
  labels.push({l:clusters,v:new THREE.Vector3(),e:label('Мы здесь','key')});
  const edge=46.5e9*LY/1e23,universe=layer(23,22.4,23.1,30,31);add(universe,pointCloud(...web(26000,edge,620,true),px),.9);
  const shell=add(universe,new THREE.Mesh(new THREE.SphereGeometry(edge*1.01,96,64),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,uniforms:{alpha:{value:1}},
   vertexShader:'varying vec3 vN,vV;void main(){vec4 v=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-v.xyz);gl_Position=projectionMatrix*v;}',
   fragmentShader:'uniform float alpha;varying vec3 vN,vV;void main(){float r=pow(1.-abs(dot(vN,vV)),3.2);gl_FragColor=vec4(vec3(1.,.62,.36)*r*.75*alpha,1.);}'})));
  labels.push({l:universe,v:new THREE.Vector3(),e:label('Мы здесь','key')});

  let s=4,goal=4,auto=true;setRange(4);setPlaying(true);
  chips([['hole','К чёрной дыре в центре Галактики ↗']],null,()=>openStage('blackhole'));
  const hole=document.querySelector('#stageChips .chip'),v=new THREE.Vector3(),shift=new THREE.Vector3();
  const halt=()=>{auto=false;setPlaying(false);};
  return {scene,camera,
   drag:(x,y)=>view.drag(x,y),
   wheel(d){halt();goal=THREE.MathUtils.clamp(goal+d*.0022,4,23.8);},
   range(value){halt();goal=value;},
   play(){if(auto)return halt();if(goal>23.6){goal=s=4;}auto=true;setPlaying(true);},
   update(dt){
    if(auto){goal=Math.min(23.8,goal+dt*.34);if(goal>=23.8)halt();}
    s+=(goal-s)*(1-Math.exp(-dt*5));setRange(s);
    view.update(dt);globe.rotation.y+=dt*.05;clouds.rotation.y+=dt*.056;
    // На масштабе Галактики кадр плавно переезжает к её центру.
    shift.set(-26700*LY*ramp(16.9,17.7,s)*(1-ramp(18.6,19.3,s)),0,0);
    for(const l of layers){
     l.alpha=l.fade(s);l.g.visible=l.alpha>.004;if(!l.g.visible)continue;
     const k=1.2*Math.pow(10,l.e-s);l.g.scale.setScalar(k);l.g.position.copy(shift).multiplyScalar(k/Math.pow(10,l.e));
     for(const o of l.fixed||[])o.scale.setScalar(o.userData.size/k);
     for(const [o,m] of l.parts){if(o.material.uniforms)o.material.uniforms.alpha.value=l.alpha*m;else o.material.opacity=l.alpha*m;}
    }
    back.material.color.setScalar(.3*(1-ramp(11.2,13,s)));back.visible=s<13;
    scene.updateMatrixWorld();
    for(const n of labels){
     const a=n.l.alpha*(n.show?n.show(s):1);
     if(a<.03){n.e.style.display='none';continue;}
     placeLabel(n.e,v.copy(n.v).multiplyScalar(n.l.g.scale.x).add(n.l.g.position),camera,a);
    }
    hole.style.visibility=s>16.7&&s<18.8?'visible':'hidden';
    let i=0;while(i<stops.length-1&&s>=stops[i+1][0])i++;
    caption('Вокруг на '+distance(Math.min(Math.pow(10,s),46.5e9*LY)),stops[i][1],stops[i][2]);
   }};
 }
});

// ---------- Чёрная дыра ----------
// Лучи света считаются по уравнению движения фотона у невращающейся дыры, поэтому искажения настоящие.
defineStage('blackhole',{
 shift:.13,hint:'Тяни мышью, чтобы облететь. Колесо — ближе и дальше',
 open({renderer,app}){
  const camera=new THREE.PerspectiveCamera(50,1,.1,10),scene=new THREE.Scene(),flat=new THREE.Scene(),ortho=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const view=orbit(camera,{yaw:.4,pitch:.17,distance:17,min:7,max:40});
  const u={sky:{value:app.sky.material.map},time:{value:0},eye:{value:new THREE.Vector3()},view:{value:new THREE.Matrix3()},fov:{value:Math.tan(25*RAD)},aspect:{value:1},off:{value:new THREE.Vector2()}};
  const quad=new THREE.PlaneGeometry(2,2);
  const pass=new THREE.Mesh(quad,new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:u,
   vertexShader:'varying vec2 vP;void main(){vP=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`uniform sampler2D sky;uniform float time,fov,aspect;uniform vec3 eye;uniform mat3 view;uniform vec2 off;varying vec2 vP;
    float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float noise(vec2 p,float w){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float x=mod(i.x+1.,w);i.x=mod(i.x,w);
     return mix(mix(hash(i),hash(vec2(x,i.y)),f.x),mix(hash(i+vec2(0,1)),hash(vec2(x,i.y+1.)),f.x),f.y);}
    vec3 heat(float t){return mix(mix(vec3(.75,.12,.015),vec3(1.,.5,.13),smoothstep(0.,.45,t)),vec3(1.,.9,.74),smoothstep(.4,1.,t));}
    vec4 disc(vec3 p,vec3 dir){
     float r=length(p.xz),a=atan(p.z,p.x);
     float w=1.9*pow(r,-1.5);
     // Две фазы узора сменяют друг друга: иначе внутренний край закрутился бы в кашу.
     float t0=fract(time*.05),t1=fract(t0+.5),f=0.;
     for(int k=0;k<2;k++){float t=k==0?t0:t1,ph=(a-w*t*20.)/6.28318;float n=noise(vec2(ph*14.,r*2.6+float(k)*7.),14.)*.55+noise(vec2(ph*40.,r*7.),40.)*.3+noise(vec2(ph*90.,r*17.),90.)*.15;f+=n*(k==0?1.-abs(t0*2.-1.):1.-abs(t1*2.-1.));}
     float edge=smoothstep(2.7,3.4,r)*(1.-smoothstep(7.5,12.5,r));
     vec3 v=vec3(-p.z,0.,p.x)/r*sqrt(.5/max(r-1.,.6)); // скорость газа на орбите
     float g=sqrt(max(1.-1.5/r,.05))/(1.+dot(v,dir)); // сдвиг света: к нам — ярче и белее
     float heatK=pow(3./r,.8)*g;
     float dens=edge*(.35+f*1.1);
     return vec4(heat(clamp(heatK*.8,0.,1.))*pow(g,3.)*pow(3./r,1.5)*(.5+f*1.7)*3.*edge,clamp(dens,0.,.94));
    }
    void main(){
     vec3 rd=normalize(view*vec3((vP.x+off.x)*fov*aspect,(vP.y+off.y)*fov,-1.)),p=eye;
     vec3 h=cross(p,rd);float h2=dot(h,h);vec4 sum=vec4(0.);bool fell=false;
     for(int i=0;i<150;i++){
      float r=length(p);
      if(r<1.){fell=true;break;}
      if(r>45.&&dot(p,rd)>0.)break;
      float dt=clamp((r-.9)*.16,.03,2.4);
      vec3 q=p;
      vec3 a=-1.5*h2*p/pow(r,5.);
      p+=rd*dt+.5*a*dt*dt;float r2=length(p);rd+=.5*(a-1.5*h2*p/pow(r2,5.))*dt;
      if(q.y*p.y<0.){vec3 c=mix(q,p,q.y/(q.y-p.y));float rc=length(c.xz);
       if(rc>2.6&&rc<12.6){vec4 d=disc(c,normalize(rd));sum.rgb+=d.rgb*(1.-sum.a);sum.a+=d.a*(1.-sum.a);if(sum.a>.97)break;}}
     }
     vec3 col=vec3(0.);
     if(!fell){rd=normalize(rd);vec2 uv=vec2(atan(rd.z,rd.x)/6.28318+.5,asin(clamp(rd.y,-1.,1.))/3.14159+.5);col=textureLod(sky,uv,0.).rgb*.62;}
     col=col*(1.-sum.a)+sum.rgb;
     col=1.-exp(-col*1.25);
     gl_FragColor=vec4(pow(col,vec3(1./2.2)),1.);
    }`}));
  scene.add(pass);
  // Кадр считается в пониженном разрешении и растягивается: так хватает и встроенной видеокарты.
  const target=new THREE.WebGLRenderTarget(2,2,{depthBuffer:false});
  const copy=new THREE.Mesh(quad,new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{map:{value:target.texture}},
   vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D map;varying vec2 vUv;void main(){gl_FragColor=texture2D(map,vUv);}'}));
  flat.add(copy);
  caption('Чёрная дыра','Горизонт событий','Чёрный круг — тень дыры: свет оттуда не возвращается. Яркая дуга сверху — это дальняя сторона диска, её изображение загнула гравитация. Одна половина диска ярче: там газ летит к нам.');
  return {scene,camera,shared:true,
   drag:(x,y)=>view.drag(x,y),wheel:d=>view.zoom(d),
   resize(){const k=Math.min(1,960/innerWidth);target.setSize(Math.round(innerWidth*k),Math.round(innerHeight*k));u.aspect.value=innerWidth/innerHeight;u.off.value.set(innerWidth>650?-.26:0,0);},
   update(dt){view.yaw+=dt*.015;view.update(dt);camera.updateMatrixWorld();u.time.value+=dt;u.eye.value.copy(camera.position);u.view.value.setFromMatrix4(camera.matrixWorld);},
   render(){renderer.setRenderTarget(target);renderer.render(scene,ortho);renderer.setRenderTarget(null);renderer.render(flat,ortho);},
   close(){target.dispose();quad.dispose();pass.material.dispose();copy.material.dispose();}};
 }
});
