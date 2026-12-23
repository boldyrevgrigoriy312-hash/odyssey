// Аппараты в 3D и полёт на корабле. Модели: NASA.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { defineStage, caption, chips, glow, orbit, sky, label, placeLabel } from './stage.js?v=38';

let loader=null;
function load(file,done){
 if(!loader){const draco=new DRACOLoader();draco.setDecoderPath('./vendor/three/addons/libs/draco/');draco.setWorkerLimit(1);loader=new GLTFLoader();loader.setDRACOLoader(draco);}
 loader.load(`./assets/models/${file}.glb`,g=>done(g.scene),undefined,e=>console.error('[ODYSSEY] model',file,e));
}
// Карты отражений в сценах нет: чистый металл выглядел бы чёрным.
function soften(model){model.traverse(o=>{if(!o.isMesh)return;for(const m of [o.material].flat()){m.metalness=Math.min(m.metalness??0,.3);m.roughness=Math.max(m.roughness??1,.42);if(m.map)m.map.anisotropy=8;}});}

const craft={
 voyager:['Voyager 2','Длинная штанга отодвигает магнитометр от корпуса, чтобы электроника не мешала измерениям. На борту золотая пластинка со звуками Земли.','Антенна 3,7 м · 722 кг',1.75],
 cassini:['Cassini','Сбоку закреплён золотистый диск: это зонд Huygens, который сел на Титан. Высота станции — почти семь метров.','Высота 6,8 м · 5,6 т с топливом',1.7],
 hubble:['Хаббл','Размером с автобус. Летает вокруг Земли с 1990 года, и астронавты пять раз прилетали его чинить и обновлять.','Длина 13,2 м · зеркало 2,4 м',1.75],
 webb:['Джеймс Уэбб','Золотое зеркало из 18 сегментов и пятислойный щит размером с теннисный корт. В тени щита около минус 230 градусов.','Зеркало 6,5 м · щит 21 × 14 м',1.75],
 newhorizons:['New Horizons','Размером с рояль. Чёрный цилиндр сбоку — ядерная батарея: у Плутона солнечного света слишком мало для панелей.','Длина 2,7 м · 478 кг',1.8],
 parker:['Parker','Белый щит из углеродного композита держит около 1400 градусов, а приборы за ним работают почти при комнатной температуре.','Щит 2,4 м · до 690 тыс. км/ч',2],
 perseverance:['Perseverance','Марсоход размером с автомобиль. Каждое из шести колёс вращает свой мотор, а на мачте стоят камеры-глаза.','Длина 3 м · 1025 кг',1.75],
 voyager1:['Voyager 1','Самый далёкий предмет, созданный людьми. Сигнал с него идёт до Земли почти сутки, а в 2012 году аппарат вышел в межзвёздное пространство.','Запуск 1977 · 722 кг',1.75,'voyager'],
 pioneer10:['Pioneer 10','Первым пролетел пояс астероидов и увидел Юпитер вблизи. На борту табличка с рисунком людей и картой, где искать Солнце. Связь прервалась в 2003 году.','Запуск 1972 · 258 кг',1.5,'pioneer'],
 pioneer11:['Pioneer 11','Близнец десятого и первый аппарат у Сатурна: он пролетел там в 1979 году и проверил дорогу для «Вояджеров».','Запуск 1973 · 259 кг',1.5,'pioneer'],
 juno:['Juno','Летает вокруг Юпитера с 2016 года и питается только от Солнца. Каждая из трёх панелей почти девять метров длиной.','Размах 20 м · 3,6 т с топливом',1.6],
 lucy:['Lucy','Летит к троянским астероидам: они кружат по орбите Юпитера впереди и позади него, и никто ещё не видел их вблизи. По дороге уже сфотографировала астероиды Динкинеш и Дональдджохансон. Две круглые панели по семь метров каждая.','Размах 15,8 м · запуск 2021',1.6],
 messenger:['MESSENGER','Первый спутник Меркурия. Белый экран из керамической ткани закрывал приборы от Солнца, которое светит там до одиннадцати раз ярче.','Запуск 2004 · 1,1 т с топливом',1.7],
 magellan:['Magellan','Радаром рассмотрел сквозь облака почти всю Венеру. Большую антенну ему сделали из запасной детали «Вояджера».','Антенна 3,7 м · 1989–1994',1.6],
 rosetta:['Rosetta','Десять лет догоняла комету Чурюмова — Герасименко, первой вышла на орбиту вокруг кометы и высадила на неё зонд Philae.','Размах 32 м · 2004–2016',1.5],
 viking:['Viking','Две такие станции сели на Марс в 1976 году, передали первые чёткие снимки с поверхности и искали в грунте следы жизни.','Посадка 1976 · 600 кг',1.7],
 ingenuity:['Ingenuity','Первый вертолёт на другой планете. Планировали пять полётов, а получилось семьдесят два.','Винты 1,2 м · 1,8 кг',1.7],
 eagle:['Лунный модуль','На таком «Орле» Армстронг и Олдрин сели на Луну. Нижняя часть с ногами осталась там до сих пор.','Высота 7 м · 15 т с топливом',1.8],
 shuttle:['Space Shuttle','Первый многоразовый космический корабль. За тридцать лет шаттлы слетали 135 раз, вывели «Хаббл» и помогли построить МКС.','Длина 37 м · 1981–2011',1.7],
 saturnv:['Сатурн-5','Ракета, которая отправила людей к Луне. Все тринадцать стартов прошли без потери ракеты.','Высота 110 м · около 2900 т',1.7],
 roman:['Nancy Grace Roman','Телескоп с зеркалом как у «Хаббла», но его камера захватывает участок неба примерно в сто раз больше.','Зеркало 2,4 м · NASA',1.7]
};
const same={apollo:'eagle'}; // миссия и модель называются по-разному
export const hasModel=id=>!!(craft[id]||same[id]);
export const craftList=Object.entries(craft).map(([id,c])=>({id,name:c[0]}));
defineStage('craft',{
 shift:.17,hint:'Тяни мышью, чтобы покрутить. Колесо — ближе и дальше. Модели: NASA',
 open({camera,arg}){
  const scene=new THREE.Scene(),view=orbit(camera,{yaw:.7,pitch:.3,distance:2,min:.7,max:4}),holder=new THREE.Group();let id=null,alive=true,idle=0;
  scene.add(sky(.3),holder,new THREE.HemisphereLight(0xcfdcff,0x2a2622,.75));
  const sun=new THREE.DirectionalLight(0xfff3e0,3.6),rim=new THREE.DirectionalLight(0x8fb0ff,.9);sun.position.set(1.2,1,1.1);rim.position.set(-1.4,.2,-1);scene.add(sun,rim);
  const clear=()=>{holder.traverse(o=>{o.geometry?.dispose();for(const m of [o.material].flat())if(m){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose();}});holder.clear();};
  function show(next){
   id=next;const [name,text,size,distance,file]=craft[id];clear();
   chips(Object.entries(craft).map(([k,v])=>[k,v[0]]),id,show);caption(size,name,text);
   view.distance=distance;view.d=distance*1.7;view.yaw=view.y=.7;view.pitch=.3;
   load(file||id,model=>{
    if(!alive||id!==next)return;soften(model);
    const box=new THREE.Box3().setFromObject(model),dim=box.getSize(new THREE.Vector3()),c=box.getCenter(new THREE.Vector3());
    model.position.sub(c);const g=new THREE.Group();g.add(model);g.scale.setScalar(1.35/Math.max(dim.x,dim.y,dim.z));holder.add(g);
   });
  }
  show(craft[arg]?arg:same[arg]||'voyager');
  return {scene,camera,drag(x,y){view.drag(x,y);idle=0;},wheel:d=>view.zoom(d),close(){alive=false;},
   update(dt){idle+=dt;if(idle>2)view.yaw+=dt*.12;view.update(dt);}};
 }
});

// ---------- Корабль ----------
const facts={
 sun:'Ближе всех к нему подлетал Parker: 6,1 миллиона километров.',mercury:'Днём здесь +430 градусов, ночью −180.',venus:'Сутки на Венере длиннее её года.',earth:'Отсюда ты стартовал. Рядом Луна и МКС.',
 moon:'Луна удаляется от Земли почти на четыре сантиметра в год.',mars:'Песок рыжий из-за ржавчины: в нём много железа.',belt:'Церера — самое большое тело пояса, 940 километров.',jupiter:'Большое Красное Пятно шире Земли.',saturn:'Плотность Сатурна меньше, чем у воды.',
 uranus:'Планета лежит на боку, и зима у полюса длится 21 год.',neptune:'Его сначала вычислили на бумаге и только потом нашли в телескоп.',pluto:'На нём есть ледяная равнина в форме сердца.',halley:'Вернётся к Солнцу в 2061 году.',iss:'Станция облетает Землю за 93 минуты.',
 phobos:'Фобос медленно падает на Марс.',io:'Самое вулканически активное тело системы.',europa:'Подо льдом скрыт океан солёной воды.',ganymede:'Крупнейший спутник, больше Меркурия.',callisto:'Вся поверхность покрыта древними кратерами.',enceladus:'Из трещин у южного полюса бьют гейзеры.',titan:'Единственный спутник с плотной атмосферой.',triton:'Обращается в обратную сторону.',
 eris:'Из-за неё Плутон перестали считать планетой.',haumea:'Крутится так быстро, что вытянулась в яйцо.',makemake:'Покрыта замёрзшим метаном.',sedna:'Один её год длится больше одиннадцати тысяч лет.',
 charon:'Вдвое меньше Плутона и всегда смотрит на него одной стороной.',mimas:'Из-за огромного кратера похож на «Звезду смерти».',tethys:'Почти целиком состоит из водяного льда.',dione:'Светлые полосы на нём — ледяные обрывы.',rhea:'Второй по размеру спутник Сатурна.',iapetus:'Одна половина чёрная, другая белая.',hyperion:'Похож на губку и кувыркается без порядка.',
 titania:'Самый большой спутник Урана.',miranda:'Здесь стоит обрыв высотой около двадцати километров.',vesta:'Самый яркий астероид: его иногда видно без телескопа.',bennu:'Кусочки Бенну уже лежат в лабораториях на Земле.',churyumov:'На эту комету впервые сел аппарат.',halebopp:'В 1997 году её видели без телескопа полтора года подряд.',atlas:'Прилетела от другой звезды и больше не вернётся.'
};
const keys={KeyW:'f',ArrowUp:'f',KeyS:'b',ArrowDown:'b',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r',Space:'u',KeyC:'d',ShiftLeft:'x',ShiftRight:'x'};
export const flying=()=>document.body.classList.contains('stage-ship');
defineStage('ship',{
 main:true,hint:'W и S — вперёд и назад · A и D — поворот · мышь — куда лететь · Пробел и C — вверх и вниз · Shift — ускорение',
 open({app}){
  const {objects,scene,mainCamera:camera}=app,ship=new THREE.Group(),model=new THREE.Group(),pressed={};
  const quat=new THREE.Quaternion(),look=new THREE.Euler(0,0,0,'YXZ'),v=new THREE.Vector3(),forward=new THREE.Vector3(),velocity=new THREE.Vector3(),centre=new THREE.Vector3();
  let yaw=0,pitch=0,bank=0,alive=true,text='';
  // Старт у Земли, носом к ней, с освещённой стороны.
  objects.get('earth').group.getWorldPosition(centre);const out=centre.clone().negate().normalize(),side=new THREE.Vector3(-out.z,0,out.x);
  ship.position.copy(centre).addScaledVector(out,6.2).addScaledVector(side,5).add(v.set(0,2,0));
  v.copy(centre).sub(ship.position).normalize();yaw=Math.atan2(-v.x,-v.z);pitch=Math.asin(v.y);
  ship.add(model);scene.add(ship);
  const lamp=new THREE.PointLight(0xdfe8ff,.5,2.2,1.2);lamp.position.set(.25,.4,.5);ship.add(lamp);
  const engine=glow(0x86b8ff,.12);engine.position.set(0,-.125,-.46);ship.add(engine);
  load('newhorizons',m=>{
   if(!alive)return;soften(m);const box=new THREE.Box3().setFromObject(m),d=box.getSize(new THREE.Vector3()),c=box.getCenter(new THREE.Vector3());
   m.position.sub(c);model.add(m);model.scale.setScalar(.115/Math.max(d.x,d.y,d.z));model.position.set(0,-.105,-.5);model.rotation.set(-1.15,0,0);
   m.traverse(o=>{if(o.isMesh)o.raycast=()=>{};});
  });
  engine.raycast=()=>{};
  const key=e=>{const k=keys[e.code];if(!k||e.ctrlKey||e.metaKey||e.altKey)return;e.preventDefault();pressed[k]=e.type==='keydown';},drop=()=>{for(const k in pressed)pressed[k]=false;};
  addEventListener('keydown',key);addEventListener('keyup',key);addEventListener('blur',drop);
  document.activeElement?.blur?.();
  // Подпись не просвечивает сквозь тело, которое её заслоняет.
  const hide=new THREE.Vector3(),ray=new THREE.Vector3();
  const hidden=(point,far,body)=>{body.group.getWorldPosition(hide).sub(ship.position);ray.copy(point).sub(ship.position).divideScalar(far);const along=hide.dot(ray);return along>0&&along<far-body.visualRadius&&hide.lengthSq()-along*along<body.visualRadius**2;};
  const tags=['sun','mercury','venus','earth','mars','belt','jupiter','saturn','uranus','neptune','pluto'].map(id=>({id,e:label(objects.get(id).d.name)}));
  caption('Корабль','Управление у тебя','Подлети к любой планете или спутнику, и здесь появится подсказка.');
  return {scene,camera,shared:true,
   drag(x,y){yaw-=x*.0032;pitch=THREE.MathUtils.clamp(pitch-y*.0032,-1.45,1.45);},
   wheel(d){velocity.addScaledVector(forward,-d*.006);},
   update(dt){
    const turn=(pressed.l?1:0)-(pressed.r?1:0);yaw+=turn*dt*1.05;bank+=(turn*.45-bank)*(1-Math.exp(-dt*4));
    look.set(pitch,yaw,0);quat.setFromEuler(look);ship.quaternion.slerp(quat,1-Math.exp(-dt*8));
    forward.set(0,0,-1).applyQuaternion(ship.quaternion);
    // Ближайшее тело: рядом с ним корабль сам идёт медленнее и не проваливается внутрь.
    let near=null,gap=1e9,seen=null,score=1e9;
    for(const [id,o] of objects){o.group.getWorldPosition(centre);const g=centre.distanceTo(ship.position)-o.visualRadius;if(g<gap){gap=g;near=id;}if(g/o.visualRadius<score&&v.copy(centre).sub(ship.position).normalize().dot(forward)>.55){score=g/o.visualRadius;seen=id;}}
    const cruise=THREE.MathUtils.clamp(gap*.85,.5,22)*(pressed.x?2.6:1);
    v.set(0,0,0).addScaledVector(forward,(pressed.f?1:0)-(pressed.b?.6:0));v.y+=(pressed.u?.7:0)-(pressed.d?.7:0);v.multiplyScalar(cruise);
    velocity.lerp(v,1-Math.exp(-dt*2.2));if(velocity.length()>cruise*1.5)velocity.setLength(cruise*1.5);
    ship.position.addScaledVector(velocity,dt);
    const o=objects.get(near);o.group.getWorldPosition(centre);const least=o.visualRadius*1.12+.55;v.copy(ship.position).sub(centre);
    if(v.length()<least){ship.position.copy(centre).addScaledVector(v.normalize(),least);velocity.addScaledVector(v,-Math.min(0,velocity.dot(v)));}
    if(ship.position.length()>340)ship.position.setLength(340);
    model.rotation.z=bank;engine.material.opacity=.15+Math.min(.85,velocity.length()/8);engine.scale.setScalar(.04+Math.min(.07,velocity.length()*.008));
    ship.updateMatrixWorld();camera.position.copy(ship.position);camera.quaternion.copy(ship.quaternion);camera.updateMatrixWorld();
    // Подсказка — про то тело, которое сейчас крупнее всех впереди.
    const S=objects.get(seen||near),close=score*S.visualRadius<Math.max(2,S.visualRadius*2.6),t=close?seen:'';
    if(t!==text){text=t;if(close)caption('Рядом',S.d.name,facts[seen]||'');else caption('Корабль','Открытый космос','Лети к подписанным планетам. Возле каждой появится подсказка.');}
    for(const b of tags){const q=objects.get(b.id);q.group.getWorldPosition(centre);const far=centre.distanceTo(ship.position);placeLabel(b.e,centre,camera,far>q.visualRadius*5&&!hidden(centre,far,S)?.85:0,16);}
   },
   close(){alive=false;removeEventListener('keydown',key);removeEventListener('keyup',key);removeEventListener('blur',drop);
    ship.removeFromParent();ship.traverse(o=>{o.geometry?.dispose();for(const m of [o.material].flat())if(m){for(const t of Object.values(m))if(t?.isTexture&&!t.userData.shared)t.dispose();m.dispose();}});
    camera.up.set(0,1,0);}};
 }
});
