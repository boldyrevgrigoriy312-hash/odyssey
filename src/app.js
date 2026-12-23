// Главная сцена. После правок в src собрать заново: bun tools/build.mjs
import './offline.js?v=37';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { newEntries, newTypes, newArticles, newMissions, setupAdditions, updateAdditions, satelliteView, relatedBodies, prepareBody } from './additions.js?v=37';
import { setupHistory, openHistory, closeHistory, historyOpen } from './history.js?v=37';
import { setupSky, sharpen, setupSpace, updateSpace } from './space.js?v=37';
import { renderFacts } from './facts.js?v=37';
import { setupJourney, updateJourney, leaveJourney, clearDate, startEclipse, startRoute, hasRoute, orbitsHeld } from './journey.js?v=37';
import { setupStage, openStage, closeStage, stageOpen, stageFrame } from './stage.js?v=37';
import './cosmos.js?v=37';
import { canLand } from './landing.js?v=37';
import './lab.js?v=37';
import { hasModel } from './craft.js?v=37';
import { setupSound } from './sound.js?v=37';
import { setupLanguage } from './i18n.js?v=37';
import { setupSkyLayers, updateSky, holeHit, revealBody, clearConstellation } from './sky.js?v=37';
import { setupInterface } from './interface.js?v=37';

const $ = id => document.getElementById(id);
const base = './assets/';
const entries = [
 {id:'sun',name:'Солнце',en:'SUN',texture:'2k_sun_nasa.jpg',radius:4.2,orbit:0,speed:0,period:'—',distance:'0 км',diameter:'1 392 700 км',temp:'5 500 °C',description:'Звезда в центре Солнечной системы. Именно её свет определяет день и ночь на планетах, а гравитация удерживает всё на орбитах.'},
 {id:'mercury',name:'Меркурий',en:'MERCURY',texture:'2k_mercury.jpg',radius:.46,orbit:9,speed:4.15,period:'88 суток',distance:'57,9 млн км',diameter:'4 879 км',temp:'167 °C',description:'Самая близкая к Солнцу и самая маленькая планета. Её поверхность покрыта древними кратерами и скалистыми разломами.'},
 {id:'venus',name:'Венера',en:'VENUS',texture:'2k_venus_surface.jpg',radius:.84,orbit:13.6,speed:1.62,period:'225 суток',distance:'108,2 млн км',diameter:'12 104 км',temp:'464 °C',description:'Планета с плотной атмосферой и сильнейшим парниковым эффектом. Облака полностью скрывают раскалённую поверхность.'},
 {id:'earth',name:'Земля',en:'EARTH',texture:'2k_earth_daymap.jpg',night:'2k_earth_nightmap.jpg',radius:.9,orbit:18.4,speed:1,period:'365 суток',distance:'149,6 млн км',diameter:'12 742 км',temp:'15 °C',description:'Единственная известная планета с жизнью. Океаны, облака, атмосфера и огни ночной стороны делают её визуально самой сложной в системе.'},
 {id:'mars',name:'Марс',en:'MARS',texture:'2k_mars.jpg',radius:.64,orbit:23.5,speed:.53,period:'687 суток',distance:'227,9 млн км',diameter:'6 779 км',temp:'−63 °C',description:'Красная планета с гигантскими каньонами, потухшими вулканами и следами древней воды.'},
 {id:'jupiter',name:'Юпитер',en:'JUPITER',texture:'2k_jupiter.jpg',radius:2.4,orbit:33,speed:.084,period:'11,86 года',distance:'778,6 млн км',diameter:'139 820 км',temp:'−110 °C',description:'Крупнейшая планета Солнечной системы. Газовый гигант с полосатой атмосферой и Большим Красным Пятном.'},
 {id:'saturn',name:'Сатурн',en:'SATURN',texture:'2k_saturn.jpg',radius:2.04,orbit:43,speed:.034,period:'29,45 года',distance:'1,43 млрд км',diameter:'116 460 км',temp:'−140 °C',description:'Газовый гигант с самыми выразительными кольцами. Лёд и пыль формируют сложную полупрозрачную структуру.'},
 {id:'uranus',name:'Уран',en:'URANUS',texture:'2k_uranus.jpg',radius:1.34,orbit:53,speed:.012,period:'84 года',distance:'2,87 млрд км',diameter:'50 724 км',temp:'−195 °C',description:'Ледяной гигант с необычным наклоном оси. Кажется спокойным, но в его атмосфере тоже происходят сложные процессы.'},
 {id:'neptune',name:'Нептун',en:'NEPTUNE',texture:'2k_neptune.jpg',radius:1.28,orbit:63,speed:.006,period:'164,8 года',distance:'4,50 млрд км',diameter:'49 244 км',temp:'−200 °C',description:'Самая дальняя планета системы. Глубокий синий цвет связан с присутствием метана в атмосфере.'},
 {id:'moon',name:'Луна',en:'MOON',texture:'2k_moon.jpg',radius:.27,orbit:0,speed:12,period:'27,3 суток',distance:'384 400 км от Земли',diameter:'3 475 км',temp:'−20 °C (сред.)',description:'Естественный спутник Земли. Его древняя поверхность сохранила историю миллиардов лет столкновений.'}
];

entries.push(...newEntries);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020305);
const camera = new THREE.PerspectiveCamera(47, innerWidth/innerHeight, .05, 2000);
camera.position.set(0, 100, 140);

const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
renderer.physicallyCorrectLights = false;
$('scene').appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = .055;
controls.enablePan = false;
controls.minDistance = 2;
controls.maxDistance = 330;
controls.maxPolarAngle = Math.PI * .88;

const OVERVIEW_CAMERA = new THREE.Vector3(0, 100, 140);
function setEditorialFraming(active){
  camera.clearViewOffset();
  if(active && innerWidth>650){
    // A centered object projects at approx 70% of the viewport width.
    camera.setViewOffset(innerWidth, innerHeight, -innerWidth*.20, 0, innerWidth, innerHeight);
  } else if(active){
    // Телефон: карточка снизу, поэтому тело поднято в верхнюю часть экрана.
    const k=1.35,w=innerWidth/k,h=innerHeight/k;
    camera.setViewOffset(w, h, (w-innerWidth)/2, (h-innerHeight)/2+innerHeight*.22, innerWidth, innerHeight);
  }
  camera.updateProjectionMatrix();
}
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene,camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight), .06, .28, 1.18);
composer.addPass(bloom);

const hemi = new THREE.HemisphereLight(0x9aa9c8, 0x060608, .09);
scene.add(hemi);
const ambient = new THREE.AmbientLight(0xffffff, .028);
scene.add(ambient);
const sunlight = new THREE.PointLight(0xfff2d6, 2.15, 0, 0);
sunlight.position.set(0,0,0);
scene.add(sunlight);

const textureCache = new Map();
const missingOptional = new Set();
function warn(){ $('assetWarning').hidden = false; }
function texturePath(file){ return base + file; }
function loadTexture(file, {optional=false}={}){
 if(textureCache.has(file)) return textureCache.get(file);
 const t = new THREE.TextureLoader().load(texturePath(file), undefined, undefined, () => {
   if(optional){ missingOptional.add(file); } else { console.error('[ODYSSEY] missing texture:', file); warn(); }
 });
 t.colorSpace = THREE.SRGBColorSpace;
 t.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 16);
 textureCache.set(file, t);
 return t;
}

// background sphere using Milky Way if available
const bgGeo = new THREE.SphereGeometry(900, 48, 32);
const bgMat = new THREE.MeshBasicMaterial({side:THREE.BackSide, color:0xffffff, toneMapped:false});
const starSphere = new THREE.Mesh(bgGeo, bgMat);
scene.add(starSphere);
const milky = loadTexture('2k_stars_milky_way.jpg', {optional:true});
const starsMap = loadTexture('2k_stars.jpg', {optional:true});
bgMat.map = milky; bgMat.needsUpdate=true;
const starOverlay = new THREE.Mesh(
 new THREE.SphereGeometry(885, 48, 32),
 new THREE.MeshBasicMaterial({map:starsMap, side:THREE.BackSide, transparent:true,
  opacity:.62, blending:THREE.AdditiveBlending, depthWrite:false, toneMapped:false})
);
scene.add(starOverlay);
setupSky(starSphere, starOverlay);

// fallback star particles for depth
const starGeometry = new THREE.BufferGeometry(), stars = 14000;
const positions = new Float32Array(stars*3), colors = new Float32Array(stars*3);
for(let i=0;i<stars;i++){
 const theta=Math.random()*Math.PI*2, z=Math.random()*2-1, r=Math.sqrt(1-z*z), dist=240+Math.random()*620;
 positions.set([Math.cos(theta)*r*dist,z*dist,Math.sin(theta)*r*dist], i*3);
 const c=new THREE.Color().setHSL(.56+Math.random()*.1, .15+Math.random()*.2, .55+Math.random()*.35);
 colors.set([c.r,c.g,c.b], i*3);
}
starGeometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
starGeometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
scene.add(new THREE.Points(starGeometry,new THREE.PointsMaterial({size:.85,sizeAttenuation:true,vertexColors:true,transparent:true,opacity:.38,depthWrite:false})));

const editorialArticles = {
 "sun": [
  "Солнце — обычная по звёздным меркам звезда, но для нашей системы это главный источник энергии. В его недрах водород постепенно превращается в гелий, высвобождая огромное количество света и тепла. Именно благодаря этому потоку энергии на Земле существует привычный нам климат и возможна жизнь.",
  "Возраст Солнца составляет около 4,6 миллиарда лет. Большая часть его вещества — водород и гелий; твёрдой поверхности у звезды нет. Видимый слой, фотосфера, кажется ровным только издалека: на снимках заметны зернистые структуры, пятна и области интенсивной магнитной активности.",
  "Над фотосферой расположена раскалённая корона, из которой в космос непрерывно уходит поток заряженных частиц — солнечный ветер. Взаимодействуя с магнитным полем Земли, он может вызывать полярные сияния, но во время сильных вспышек способен мешать работе спутников и радиосвязи.",
  "Сегодня Солнце изучают орбитальные обсерватории и зонд Parker Solar Probe. Он подходит к звезде гораздо ближе других аппаратов, позволяя исследовать процессы, которые невозможно подробно наблюдать с земной поверхности."
 ],
 "mercury": [
  "Меркурий — маленькая каменистая планета, которая обращается вокруг Солнца быстрее всех остальных. Полный оборот занимает всего 88 земных суток. При этом сама планета вращается медленно, поэтому одни участки поверхности долго освещены, а другие столь же долго остаются в темноте.",
  "На первый взгляд Меркурий напоминает Луну: сероватый грунт, бесчисленные ударные кратеры и следы древних столкновений. Однако внутри находится необычайно крупное металлическое ядро. Когда планета остывала и сжималась, её кора растрескивалась, образуя огромные уступы и разломы.",
  "Плотной атмосферы здесь практически нет. Поэтому солнечный свет сильно нагревает дневную сторону, а ночная быстро остывает. Интересно, что в постоянно затенённых кратерах около полюсов обнаружены признаки водяного льда, несмотря на общую близость планеты к Солнцу.",
  "Первые подробные снимки передал аппарат Mariner 10. Позднее станция MESSENGER исследовала химический состав, магнитное поле и рельеф планеты. Благодаря этим миссиям Меркурий перестал быть почти неизвестным маленьким миром."
 ],
 "venus": [
  "Венера похожа на Землю размерами и массой, но условия на этих двух планетах разошлись радикально. Почти всю солнечную энергию, попадающую в атмосферу Венеры, удерживает мощный парниковый эффект. Поэтому её поверхность горячее, чем поверхность Меркурия, хотя Венера находится дальше от Солнца.",
  "Густой слой облаков скрывает планету от обычных камер. В этих облаках присутствуют капли серной кислоты, а сама атмосфера почти целиком состоит из углекислого газа. Давление у поверхности примерно в 92 раза превышает земное: привычные нам аппараты выдерживают такие условия с большим трудом.",
  "Под облаками лежат обширные вулканические равнины, горные области и древние лавовые потоки. Изучать их пришлось с помощью радара: станция Magellan смогла получить карту рельефа сквозь непрозрачный облачный покров.",
  "Советские посадочные аппараты серии «Венера» передали первые изображения непосредственно с поверхности. Эти короткие, но исключительно ценные наблюдения показали, насколько необычным может быть мир, внешне столь похожий на нашу планету."
 ],
 "earth": [
  "Земля — единственное известное нам небесное тело, на котором существует жизнь. Она находится на таком расстоянии от Солнца, что значительная часть воды может оставаться жидкой. Но одной удачной орбиты недостаточно: важную роль играют атмосфера, магнитное поле, океаны и сложная геологическая история.",
  "Океаны покрывают приблизительно 71% поверхности. Они накапливают тепло и вместе с воздушными потоками помогают перераспределять его между широтами. На суше движение тектонических плит постепенно поднимает горы, формирует впадины и меняет очертания континентов.",
  "В этой 3D-модели дневная сторона показывает поверхность Земли под солнечным светом, а на ночной видны городские огни. Облачный слой движется отдельно: в реальной атмосфере облака переносятся ветрами, поэтому их рисунок не закреплён за поверхностью планеты.",
  "Наблюдения Земли с орбиты позволяют изучать климат, состояние лесов, океанские течения и погодные процессы. А Луна, наш ближайший естественный спутник, заметно влияет на приливы и долговременную динамику вращения Земли."
 ],
 "mars": [
  "Марс — холодный каменистый мир, который в прошлом, по-видимому, был гораздо влажнее. Высохшие русла, древние отложения и минералы, образующиеся в присутствии воды, показывают, что история планеты не всегда была похожа на её нынешнее состояние.",
  "Красноватый цвет поверхности связан с соединениями железа в пыли и грунте. Здесь находится Олимп — один из крупнейших вулканов Солнечной системы, а также система каньонов Долины Маринер, протянувшаяся на тысячи километров.",
  "Атмосфера Марса очень разреженная и состоит преимущественно из углекислого газа. Она плохо удерживает тепло, поэтому температура сильно меняется в течение суток. При этом пыльные бури иногда охватывают почти всю планету и меняют вид её поверхности из космоса.",
  "Марсоходы Curiosity и Perseverance изучают древние породы и ищут следы условий, в которых могла существовать микробная жизнь. Вокруг Марса обращаются два маленьких спутника — Фобос и Деймос."
 ],
 "jupiter": [
  "Юпитер — крупнейшая планета Солнечной системы и мир, устроенный совсем не так, как Земля. Он состоит главным образом из водорода и гелия. Под видимыми облаками давление постепенно возрастает, а вещество переходит в состояния, которые невозможно встретить у земной поверхности.",
  "Светлые и тёмные полосы на диске Юпитера — гигантские атмосферные течения. Некоторые вихри живут десятилетиями и даже столетиями. Самый знаменитый из них, Большое Красное Пятно, представляет собой огромный шторм, размеры которого меняются со временем.",
  "Хотя кольца Юпитера гораздо слабее сатурнианских, они действительно существуют. Их образует преимущественно мелкая пыль, выбитая ударами микрометеоритов с небольших спутников. В этой визуализации кольца сделаны заметнее, чем в природе, чтобы их можно было рассмотреть.",
  "Особый интерес представляют четыре крупнейших спутника: Ио с активными вулканами, покрытая льдом Европа, гигантский Ганимед и древний Каллисто. Аппарат Juno исследует атмосферу и внутреннюю структуру самого Юпитера, помогая понять, как формировались планеты-гиганты."
 ],
 "saturn": [
  "Сатурн легко узнать по великолепной системе колец. Но сам он не менее интересен: это огромная газовая планета, состоящая в основном из водорода и гелия. На видимом облачном покрове заметны полосы, сильные ветры и долгоживущие атмосферные образования.",
  "Кольца кажутся сплошными лишь издалека. На самом деле они состоят из бесчисленных ледяных и каменных частиц, каждая из которых движется по собственной орбите. Широкие светлые участки разделяются тёмными промежутками; один из наиболее известных — деление Кассини.",
  "В системе Сатурна много спутников. На Титане есть плотная атмосфера и озёра жидких углеводородов, а под ледяной поверхностью Энцелада скрывается океан. Из трещин у его южного полюса в космос вырываются струи водяного пара и ледяных частиц.",
  "Миссия Cassini–Huygens позволила подробно изучить планету, кольца и спутники. Орбитальный аппарат Cassini работал более тринадцати лет, а зонд Huygens совершил посадку на Титан, впервые показав его поверхность вблизи."
 ],
 "uranus": [
  "Уран — ледяной гигант необычного голубовато-зелёного цвета. Этот оттенок связан с метаном в атмосфере, который поглощает часть красного солнечного света. Под внешними слоями газа находится сложная смесь веществ, испытывающих колоссальные давления.",
  "Самая удивительная особенность Урана — наклон оси вращения примерно на 98 градусов. Планета словно катится по своей орбите на боку. Из-за этого на ней необычно сменяются сезоны: полярные области могут подолгу быть обращены к Солнцу или находиться во тьме.",
  "Уран окружён системой узких и очень тёмных колец. Они состоят из мелких частиц, которые отражают гораздо меньше света, чем ледяные кольца Сатурна. Поэтому издалека их трудно разглядеть. В атласе показаны характерные полосы, а их контраст слегка усилен.",
  "Пока единственным аппаратом, пролетавшим рядом с Ураном, остаётся Voyager 2. Современные телескопы продолжают наблюдать облака, сезонные изменения и кольца, но многие вопросы о внутреннем устройстве планеты остаются открытыми."
 ],
 "neptune": [
  "Нептун — самая далёкая из восьми планет Солнечной системы. От Солнца до него свет идёт более четырёх часов. Несмотря на это, в атмосфере Нептуна возникают мощные штормы и одни из самых быстрых ветров, известных на планетах нашей системы.",
  "Как и Уран, Нептун относится к ледяным гигантам. Внешние слои содержат водород, гелий и метан, а глубже вещество находится в условиях огромного давления. Планета излучает заметное внутреннее тепло, которое влияет на движение атмосферы.",
  "Нептун окружён тонкими тёмными кольцами. Некоторые их участки образуют более плотные дуги: материал распределён неравномерно, а не образует идеально одинаковую полосу вокруг всей планеты. В нашей модели эти дуги подчеркнуты, чтобы их было видно при приближении.",
  "Нептун был открыт в XIX веке благодаря расчётам движения Урана. В 1989 году Voyager 2 передал детальные изображения планеты и её крупнейшего спутника Тритона. С тех пор Нептун исследуют преимущественно с помощью мощных телескопов."
 ],
 "moon": [
  "Луна — ближайший крупный сосед Земли и единственное небесное тело за её пределами, на котором побывали люди. Она обращается вокруг нашей планеты примерно за месяц и повёрнута к ней почти всё время одной стороной.",
  "Тёмные участки, которые можно различить даже невооружённым глазом, называют лунными морями. Это не вода, а огромные равнины древней застывшей лавы. Светлые высокогорья намного сильнее испещрены кратерами и сохраняют следы многочисленных столкновений.",
  "Почти полное отсутствие плотной атмосферы означает, что здесь нет привычной земной погоды. Следы на поверхности могут сохраняться чрезвычайно долго, а температура между освещёнными и затенёнными участками меняется очень сильно.",
  "Образцы лунного грунта, доставленные экспедициями Apollo и автоматическими станциями, помогли восстановить раннюю историю Земли и Луны. Современные исследования уделяют особое внимание полярным областям, где в постоянно затенённых кратерах может сохраняться водяной лёд."
 ]
};

const knowledge = {
 sun:{type:'Звезда спектрального класса G2V',intro:'Солнце содержит почти всю массу Солнечной системы. Энергия рождается при термоядерном синтезе в ядре и достигает поверхности после длительного переноса через внутренние слои.',discovery:'Его фотосфера имеет температуру около 5 500 °C; корона намного горячее. Солнечный ветер формирует гелиосферу и влияет на магнитосферы планет.',features:['Возраст около 4,6 млрд лет','Свет до Земли идёт около 8 минут 20 секунд','Источник освещения всей сцены']},
 mercury:{type:'Каменистая планета',intro:'Меркурий — ближайшая к Солнцу планета, практически лишённая атмосферы. Древняя поверхность сохранила огромное число кратеров и следы длительной геологической истории.',discovery:'Один оборот вокруг оси длится около 59 земных суток. Из-за почти полного отсутствия атмосферы дневная и ночная температуры сильно различаются.',features:['Очень большое металлическое ядро','Сутки по Солнцу — 176 земных суток','Исследован аппаратами Mariner 10 и MESSENGER']},
 venus:{type:'Каменистая планета',intro:'Венера почти равна Земле по размеру, но её плотная атмосфера создаёт экстремальный парниковый эффект. Сквозь облака поверхность в видимом свете почти не наблюдается.',discovery:'Атмосфера в основном состоит из углекислого газа; давление у поверхности примерно в 92 раза выше земного. Венера вращается очень медленно и в обратном направлении относительно большинства планет.',features:['Самая горячая планета системы','Облака серной кислоты','Поверхность картографировали радаром Magellan']},
 earth:{type:'Каменистая планета',intro:'Земля — единственный известный мир с устойчивой жизнью на поверхности. Океаны, активная геология и атмосфера образуют единую климатическую систему.',discovery:'День и ночь определяются освещением Солнца; городские огни на ночной карте остаются привязанными к поверхности и вращаются вместе с планетой. Облака движутся относительно поверхности из-за атмосферной циркуляции.',features:['Около 71% поверхности покрыто водой','Один естественный спутник — Луна','Магнитное поле защищает от части солнечного ветра']},
 mars:{type:'Каменистая планета',intro:'Марс — холодный пустынный мир с тонкой атмосферой. Его красноватый оттенок связан с оксидами железа в пыли на поверхности.',discovery:'На Марсе находятся гигантский вулкан Олимп и система каньонов Маринер. Орбитальные аппараты и марсоходы обнаружили многочисленные свидетельства древней воды.',features:['Два спутника: Фобос и Деймос','Длительность суток около 24 ч 37 мин','Цель исследований возможной древней жизни']},
 jupiter:{type:'Газовый гигант',intro:'Юпитер — крупнейшая планета Солнечной системы. Видимые полосы состоят из облаков и атмосферных потоков, а Большое Красное Пятно — гигантский долговременный вихрь.',discovery:'У Юпитера есть очень слабая пылевая система колец, обнаруженная аппаратом Voyager 1. В атласе кольцо показано с усиленным контрастом, иначе его почти невозможно заметить.',features:['Четыре крупнейших спутника — галилеевы','Сильнейшее магнитное поле среди планет','Большое Красное Пятно — атмосферный шторм']},
 saturn:{type:'Газовый гигант',intro:'Сатурн — газовый гигант с системой ярких колец. Кольца состоят из огромного количества частиц льда и каменных обломков разного размера.',discovery:'Кольца очень широкие, но необычайно тонкие по отношению к диаметру. Аппарат Cassini изучал планету и её спутники более 13 лет.',features:['Титан обладает плотной атмосферой','Энцелад выбрасывает струи водяного пара','Кольца разделены многочисленными промежутками']},
 uranus:{type:'Ледяной гигант',intro:'Уран — холодная планета с атмосферой из водорода, гелия и метана. Метан поглощает красную часть спектра и придаёт планете голубовато-зелёный цвет.',discovery:'Ось вращения наклонена примерно на 98°, поэтому сезоны здесь отличаются от привычных земных. У Урана есть слабые тёмные кольца.',features:['Наклон оси около 98°','Один оборот вокруг Солнца — 84 года','Исследован вблизи Voyager 2']},
 neptune:{type:'Ледяной гигант',intro:'Нептун — самая дальняя из восьми планет. В его атмосфере наблюдаются мощные ветры, штормы и облачные образования.',discovery:'Планета была открыта благодаря математическим расчётам её положения. Аппарат Voyager 2 пролетел рядом в 1989 году.',features:['Оборот вокруг Солнца — около 165 лет','Крупнейший спутник — Тритон','В атмосфере есть метан и мощные ветры']},
 moon:{type:'Естественный спутник Земли',intro:'Луна — ближайший к Земле крупный небесный объект. Её поверхность покрыта кратерами, горами и тёмными базальтовыми равнинами.',discovery:'Луна постоянно обращена к Земле почти одной стороной благодаря синхронному вращению. Она вызывает большую часть приливных явлений.',features:['Среднее расстояние до Земли — 384 400 км','Первое посещение людьми — 1969 год','Практически нет плотной атмосферы']}
};
const chapters = {
 sun:{origin:'Солнце образовалось около 4,6 миллиарда лет назад при сжатии части газопылевого облака. Сегодня в его ядре водород превращается в гелий, а высвобождаемая энергия поддерживает излучение и нагревает планеты.',surface:'Видимая поверхность называется фотосферой. Её температура около 5 500 °C, а тёмные солнечные пятна — сравнительно холодные области, связанные с магнитным полем. Над фотосферой расположены хромосфера и разреженная корона.',missions:'Космические обсерватории SOHO, SDO и Parker Solar Probe изучают солнечную активность, магнитные поля и солнечный ветер. Эти исследования важны и для космической погоды, которая может влиять на спутники и связь.',rings:'Колец нет; вокруг Солнца обращаются планеты, малые тела и пылевые частицы.'},
 mercury:{origin:'Меркурий — внутренний каменистый мир с непропорционально большим металлическим ядром. Из-за близости к Солнцу и медленного вращения его условия сильно отличаются от земных, хотя внешне поверхность похожа на лунную.',surface:'Его поверхность покрыта ударными кратерами и гигантскими уступами: они возникали по мере охлаждения и сокращения планеты. Практически отсутствует плотная атмосфера, поэтому днём поверхность может нагреваться примерно до 430 °C, а ночью охлаждаться до −180 °C.',missions:'Mariner 10 впервые подробно сфотографировал Меркурий. MESSENGER затем изучил состав поверхности, магнитное поле и следы водяного льда в постоянно затенённых полярных кратерах.',rings:'Колец и известных естественных спутников нет.'},
 venus:{origin:'Венера близка Земле по размеру, но её эволюция оказалась иной: очень плотная атмосфера удерживает тепло так эффективно, что поверхность горячее, чем у Меркурия.',surface:'Атмосфера преимущественно состоит из углекислого газа; облачный покров образован каплями серной кислоты. Давление у поверхности примерно в 92 раза больше земного. Под облаками лежат вулканические равнины, горные области и следы геологических процессов.',missions:'Советские аппараты серии «Венера» передали данные непосредственно с поверхности. Орбитальная станция Magellan составила радиолокационные карты рельефа, потому что обычная камера не может видеть сквозь непрозрачные облака.',rings:'Колец и естественных спутников нет. В режиме атласа можно рассматривать поверхность под полупрозрачным учебным слоем облаков.'},
 earth:{origin:'Земля сформировалась около 4,54 миллиарда лет назад. Её жидкая вода, движение литосферных плит и обмен веществом между океаном, сушей и атмосферой создали сложную взаимосвязанную природную систему.',surface:'Около 71% поверхности покрыто океанами. Атмосфера сглаживает температурные перепады и участвует в круговороте воды. Освещённая сторона показывает дневную текстуру; на ночной стороне видны реальные по смыслу распределения городских огней.',missions:'Наблюдения с орбиты помогают отслеживать облачность, океаны, климат и изменения поверхности. Снимки Земли из космоса стали важным инструментом географии, метеорологии и экологических исследований.',rings:'Колец у Земли нет. Луна — её единственный естественный спутник; приливное взаимодействие влияет на океаны и замедляет вращение планеты.'},
 mars:{origin:'Марс — небольшая каменистая планета с тонкой атмосферой. В древности его климат, вероятно, был значительно более влажным, чем сегодня, о чём говорят высохшие русла и отложения минералов.',surface:'Красный цвет связан с оксидами железа. Здесь находятся вулкан Олимп высотой более 20 км и протяжённая система каньонов Долины Маринер. Атмосфера в основном углекислая, но очень разреженная; пылевые бури могут охватывать большие области.',missions:'Посадочные аппараты Viking, марсоходы Spirit, Opportunity, Curiosity и Perseverance исследовали грунт, геологию и условия для возможной древней жизни. Аппараты на орбите картографируют поверхность и помогают поддерживать связь.',rings:'У Марса два маленьких спутника — Фобос и Деймос. Устойчивой системы колец сейчас нет.'},
 jupiter:{origin:'Юпитер состоит главным образом из водорода и гелия; твёрдой поверхности в земном смысле у него нет. С увеличением глубины газ переходит в плотные состояния под колоссальным давлением.',surface:'Полосы — это широкие атмосферные течения и облачные системы. Большое Красное Пятно является устойчивым штормом. Внутреннее тепло планеты помогает поддерживать интенсивную атмосферную динамику.',missions:'Pioneer и Voyager впервые подробно исследовали Юпитер при пролётах. Galileo изучал планету и её спутники с орбиты, а Juno наблюдает внутреннюю структуру, магнитное поле и атмосферу.',rings:'У Юпитера есть тонкие и чрезвычайно слабые пылевые кольца. В атласе их яркость усилена для наглядности. Среди важнейших спутников — Ио, Европа, Ганимед и Каллисто.'},
 saturn:{origin:'Сатурн — второй по размеру газовый гигант, состоящий преимущественно из водорода и гелия. Его средняя плотность меньше плотности воды, хотя сравнение условно из-за размеров планеты.',surface:'Верхние слои атмосферы покрыты облачными полосами и сильными ветрами. Вблизи северного полюса наблюдается знаменитый шестиугольный атмосферный вихрь.',missions:'Аппарат Cassini более 13 лет изучал систему Сатурна. Зонд Huygens опустился на поверхность Титана. Исследования показали, что на Энцеладе есть подповерхностный океан и выбросы водяного пара.',rings:'Кольца образованы бесчисленными ледяными и каменными частицами. Их яркие полосы разделены промежутками, в том числе делением Кассини. Тонкая текстура кольца загружена из твоего набора ассетов.'},
 uranus:{origin:'Уран относят к ледяным гигантам: помимо водорода и гелия, его внутренние слои содержат вещества, называемые в планетологии «льдами», например воду, аммиак и метан, находящиеся при огромных давлениях.',surface:'Метан в атмосфере поглощает красный свет, создавая голубовато-зелёный оттенок. Ось планеты наклонена примерно на 98°, поэтому полюса попеременно надолго обращаются к Солнцу.',missions:'Voyager 2 — единственный аппарат, исследовавший Уран с близкого расстояния. Дальнейшие наблюдения телескопами позволяют отслеживать облака, сезоны и кольца.',rings:'Кольца Урана узкие, тёмные и сравнительно малозаметные. В атласе они показаны отдельными тонкими полосами; их яркость слегка усилена, чтобы можно было рассмотреть структуру.'},
 neptune:{origin:'Нептун — самый дальний ледяной гигант. Его обнаружили в XIX веке после расчётов, объяснявших отклонения в движении Урана; это один из известных примеров открытия через математическое предсказание.',surface:'Атмосфера содержит водород, гелий и метан; в ней наблюдаются быстродвижущиеся облака и мощные ветры. Несмотря на удалённость от Солнца, планета излучает значительное внутреннее тепло.',missions:'Voyager 2 пролетел мимо Нептуна в 1989 году и исследовал атмосферу, магнитное поле, кольца и спутник Тритон. Новые наблюдения ведутся с помощью космических телескопов.',rings:'У Нептуна есть слабые пылевые кольца, а некоторые их участки выглядят более яркими дугами. В атласе эти дуги показаны схематично для наглядности.'},
 moon:{origin:'Луна, вероятно, образовалась после гигантского столкновения молодой Земли с крупным протопланетным телом. Она существенно влияет на приливы и долговременную динамику земного вращения.',surface:'Светлые высокогорья испещрены кратерами, а тёмные «моря» — это древние базальтовые равнины. Луна практически не имеет плотной атмосферы, поэтому следы ударов сохраняются миллиарды лет.',missions:'В 1969 году Apollo 11 впервые доставил людей на поверхность. Автоматические станции разных стран продолжают изучать грунт, полярные области и ресурсы для будущих исследований.',rings:'У Луны нет кольцевой системы. Она совершает один оборот вокруг своей оси примерно за то же время, что и оборот вокруг Земли, поэтому мы видим почти одну и ту же сторону.'}
};
Object.assign(editorialArticles,newArticles);
Object.assign(knowledge,newTypes);
const objects = new Map();
const overviewLabels = new Map();
const sphere = new THREE.SphereGeometry(1, 192, 128);
const orbits = [];

// Directional lighting in world space. The shaded hemisphere keeps a faint
// texture-visible bounce light rather than becoming a featureless solid disc.
// The primary surface uses Three.js's tested standard lighting shader.
// Textures stay visible even when a custom effect fails to compile.
function createPlanetMaterial(dayTex){
 return new THREE.MeshStandardMaterial({
  map:dayTex, color:0xf6f3ef, roughness:1.0, metalness:0,
  emissive:0x000000, flatShading:false
 });
}
function tuneInnerPlanetMaterial(mat, id){
 if(id==='mercury'){ mat.color.set(0xddd7cf); }
 if(id==='venus'){ mat.color.set(0xe7dccb); }
 mat.needsUpdate=true;
}
function createNightLights(nightTex, radius){
 const geometry=new THREE.SphereGeometry(radius*1.008,128,96);
 const mat=new THREE.ShaderMaterial({
  uniforms:{nightMap:{value:nightTex}, lightDirection:{value:new THREE.Vector3(1,0,0)}},
  transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
  vertexShader:`varying vec2 vUv; varying vec3 vNormalW;
   void main(){ vUv=uv; vNormalW=normalize(mat3(modelMatrix)*normal);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader:`uniform sampler2D nightMap; uniform vec3 lightDirection;
   varying vec2 vUv; varying vec3 vNormalW;
   void main(){ float d=dot(normalize(vNormalW),normalize(lightDirection));
    float dark=1.0-smoothstep(-0.14,0.12,d);
    vec3 lights=texture2D(nightMap,vUv).rgb;
    gl_FragColor=vec4(lights*.7, dark*.85); }`
 });
 return new THREE.Mesh(geometry,mat);
}
function createGlow(){
 const c=document.createElement('canvas'); c.width=c.height=512; const x=c.getContext('2d');
 const g=x.createRadialGradient(256,256,20,256,256,256);
 g.addColorStop(0,'rgba(255,248,225,0.92)'); g.addColorStop(.18,'rgba(255,205,120,0.82)'); g.addColorStop(.38,'rgba(255,142,38,0.42)'); g.addColorStop(.68,'rgba(255,95,0,0.12)'); g.addColorStop(1,'rgba(255,95,0,0)');
 x.fillStyle=g; x.fillRect(0,0,512,512);
 const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}

for(const d of entries){
 const pivot = new THREE.Group();
 const group = new THREE.Group();
 scene.add(pivot); pivot.add(group);
 let mesh, mat;
 if(d.id === 'sun'){
   mat = new THREE.MeshBasicMaterial({ map: loadTexture(d.texture), toneMapped:false, color:0xffffff });
 }else if(d.id === 'earth'){
   const day = loadTexture(d.texture);
   const night = loadTexture(d.night || '2k_earth_nightmap.jpg');
   mat = createPlanetMaterial(day);
 }else{
   mat = createPlanetMaterial(loadTexture(d.texture));
 }
 if(d.id==='mercury' || d.id==='venus') tuneInnerPlanetMaterial(mat, d.id);
 mesh = new THREE.Mesh(sphere, mat);
 const visualRadius = d.visual ? d.visual : d.id==='sun' ? d.radius : d.id==='moon' ? .5 : Math.max(d.radius*1.65, 1.2);
 mesh.scale.setScalar(visualRadius);
 mesh.rotation.z = (d.id==='uranus'?1.71:d.id==='earth'?.409:0);
 group.add(mesh);
 group.position.x = d.orbit;
 objects.set(d.id,{d,pivot,group,mesh,mat,visualRadius,angle:Math.random()*Math.PI*2});

 if(d.orbit && d.id !== 'moon'){
   const pts=[]; for(let j=0;j<=320;j++){ const a=j/320*Math.PI*2; pts.push(new THREE.Vector3(Math.cos(a)*d.orbit,0,Math.sin(a)*d.orbit)); }
   const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({color:0x667483, transparent:true, opacity:.16}));
   if(d.incline) line.rotation.x=d.incline;
   if(d.id!=='belt') scene.add(line);
   orbits.push([d.id,line]);
 }
 if(d.id === 'earth'){
   const lightsMesh=createNightLights(loadTexture('2k_earth_nightmap.jpg'),visualRadius);
   lightsMesh.rotation.copy(mesh.rotation); group.add(lightsMesh); objects.get(d.id).nightLights=lightsMesh;
   const clouds = loadTexture('2k_earth_clouds.jpg');
   // The dark pixels in this JPEG are background, not opaque cloud cover.
   const cloudMat = new THREE.MeshBasicMaterial({
     map:clouds, transparent:true, opacity:.10, blending:THREE.AdditiveBlending,
     depthWrite:false, color:0xc0cfde
   });
   const cloud = new THREE.Mesh(new THREE.SphereGeometry(visualRadius*1.015,96,72),cloudMat);
   cloud.rotation.copy(mesh.rotation); group.add(cloud); objects.get(d.id).cloud = cloud;
   // Atmosphere rim removed: previous shader drew a thick, artificial blue border.
 }
 if(d.id === 'venus'){
   const atm = loadTexture('2k_venus_atmosphere.jpg');
   const vCloud = new THREE.Mesh(new THREE.SphereGeometry(visualRadius*1.014,96,72),new THREE.MeshStandardMaterial({map:atm, transparent:true, opacity:.16, roughness:1, depthWrite:false}));
   group.add(vCloud); objects.get(d.id).cloud = vCloud;
 }
 if(d.id === 'jupiter'){
   // A subtle, textured dust ring. Jupiter's real ring is extremely faint;
   // displayed contrast is enhanced for educational visibility.
   const geometry = new THREE.RingGeometry(visualRadius*1.32, visualRadius*1.93, 256);
   const uv=geometry.attributes.uv, pos=geometry.attributes.position;
   for(let i=0;i<uv.count;i++){
     const r=Math.hypot(pos.getX(i),pos.getY(i));
     uv.setXY(i,(r-visualRadius*1.32)/(visualRadius*.61),.5);
   }
   const jRing = new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({
     map:loadTexture('jupiter_ring_dust.png'),transparent:true,
     opacity:.8,side:THREE.DoubleSide,depthWrite:false,color:0xffffff
   }));
   jRing.rotation.x=-Math.PI/2+.06;
   group.add(jRing);
 }
 if(d.id === 'uranus' || d.id === 'neptune'){
   const isUranus = d.id === 'uranus';
   const inner = isUranus ? 1.38 : 1.36;
   const outer = isUranus ? 2.15 : 2.08;
   const ringGeometry = new THREE.RingGeometry(visualRadius*inner,visualRadius*outer,512,1);
   const uv=ringGeometry.attributes.uv, pos=ringGeometry.attributes.position;
   for(let i=0;i<uv.count;i++){
     const x=pos.getX(i),y=pos.getY(i);
     const rr=Math.hypot(x,y)/visualRadius;
     const angle=(Math.atan2(y,x)/(2*Math.PI)+1)%1;
     uv.setXY(i,(rr-inner)/(outer-inner),angle);
   }
   const ringTex=loadTexture(isUranus?'uranus_rings.png':'neptune_rings.png');
   const ringMat=new THREE.MeshBasicMaterial({map:ringTex,side:THREE.DoubleSide,transparent:true,opacity:1,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
   const ring=new THREE.Mesh(ringGeometry,ringMat);
   ring.rotation.x=-Math.PI/2+.31;
   if(isUranus){
      const tilt=new THREE.Group();tilt.rotation.z=1.71;tilt.add(ring);group.add(tilt);
   }else{
      ring.rotation.z=.19;group.add(ring);
   }
   objects.get(d.id).ring=ring;
 }
 if(d.id === 'saturn'){
   const ringTexture = loadTexture('2k_saturn_ring_alpha.png', {optional:true});
   const geometry = new THREE.RingGeometry(visualRadius*1.24, visualRadius*2.46, 256);
   const uv=geometry.attributes.uv, pos=geometry.attributes.position;
   for(let i=0;i<uv.count;i++){ const rad=Math.hypot(pos.getX(i), pos.getY(i)); uv.setXY(i, (rad-visualRadius*1.24)/(visualRadius*1.22), .5); }
   const ring = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({map:ringTexture, color:0xffffff, transparent:true, side:THREE.DoubleSide, opacity:.85, depthWrite:false}));
   ring.rotation.x = -Math.PI/2 + .23; ring.rotation.y = .22; group.add(ring); objects.get(d.id).ring = ring;
 }
 if(d.id === 'sun'){
   const glow = new THREE.Sprite(new THREE.SpriteMaterial({map:createGlow(), color:0xffffff, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, opacity:1}));
   glow.scale.set(9.5,9.5,1); glow.material.opacity=.52; group.add(glow); objects.get(d.id).glow=glow;
 }
}


// Educational 3D reconstructions: not official engineering CAD models.
const missionData={
 voyager:{name:'Voyager 2',subtitle:'Межпланетный исследователь / NASA',destination:'neptune',cover:'neptune',facts:[['Запуск','20 августа 1977'],['Юпитер','1979'],['Сатурн','1981'],['Уран / Нептун','1986 / 1989']],paragraphs:[
 'Voyager 2 отправился в путь в 1977 году, когда редкое расположение внешних планет позволило использовать их гравитацию для последовательных перелётов. Аппарат не должен был садиться на поверхность: его задачей было пролетать рядом, фотографировать планеты и измерять свойства их атмосфер, магнитных полей и спутников.',
 'После Юпитера и Сатурна маршрут продолжился к Урану и Нептуну. До сих пор Voyager 2 остаётся единственным аппаратом, посетившим обе эти планеты с близкого расстояния. Его наблюдения раскрыли особенности колец Урана, необычную атмосферу Нептуна и разнообразие ледяных спутников.',
 'На иллюстрации можно рассмотреть характерную параболическую антенну, корпус научных приборов и длинные выносные конструкции. После пролётов планет аппарат продолжил путь за пределы гелиосферы и в 2018 году вышел в межзвёздное пространство.'
 ]},
 cassini:{name:'Cassini',subtitle:'Орбитальная станция Сатурна / NASA · ESA · ASI',destination:'saturn',cover:'saturn',facts:[['Запуск','15 октября 1997'],['Прибытие','2004'],['Посадка Huygens','2005'],['Завершение','15 сентября 2017']],paragraphs:[
 'Cassini–Huygens стала одной из наиболее масштабных экспедиций к внешним планетам. Станция стартовала в 1997 году и после сложного перелёта достигла Сатурна в 2004-м, чтобы изучать не только саму планету, но и её кольца, магнитосферу и многочисленные спутники.',
 'В январе 2005 года европейский зонд Huygens спустился через плотную атмосферу Титана и передал изображения его поверхности. Cassini также обнаружила свидетельства водяных выбросов на Энцеладе — важную подсказку о существовании жидкой воды под ледяной оболочкой спутника.',
 'На протяжении тринадцати лет работы у Сатурна аппарат наблюдал смену сезонов и проходил сквозь сложную систему колец. В 2017 году миссию завершили управляемым входом в атмосферу планеты, чтобы не подвергать потенциально пригодные для жизни спутники риску загрязнения.'
 ]},
 perseverance:{name:'Perseverance',subtitle:'Марсоход / программа Mars 2020',destination:'mars',cover:'mars',facts:[['Запуск','30 июля 2020'],['Посадка','18 февраля 2021'],['Место','Кратер Езеро'],['Задача','Исследование пород']],paragraphs:[
 'Perseverance — шестиколёсная исследовательская лаборатория, прибывшая на Марс в феврале 2021 года. Местом посадки выбрали кратер Езеро: по геологическим данным, в далёком прошлом здесь находилось озеро с речной дельтой, где могли сохраняться следы древней среды, пригодной для жизни.',
 'Марсоход изучает состав и структуру пород с помощью камер, спектрометров и других приборов. Он способен отбирать небольшие образцы грунта и заключать их в герметичные трубки для возможного изучения в земных лабораториях в рамках будущих миссий.',
 'Вместе с Perseverance на Марс доставили вертолёт Ingenuity, который выполнил первые управляемые полёты аппарата с двигателем на другой планете. Иллюстрация показывает общую конструкцию марсохода: шестиколёсную платформу, научную мачту и роботизированный манипулятор.'
 ]}
};
Object.assign(missionData,newMissions);
let missionId=null;

setupAdditions(scene,objects);
setupSpace(scene,objects);
const moon = objects.get('moon');
moon.group.position.x = 4.0;
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let selected = null, motion = true, speed = 1, fly = null, trackedAnchor=null;
let clickStart = null;

function worldPosition(id){ const v = new THREE.Vector3(); objects.get(id).mesh.getWorldPosition(v); return v; }
const starts={mercury:2.3,venus:3.8,earth:5.4,mars:.3,jupiter:1.9,saturn:4.8,uranus:3.2,neptune:5.8};
for(const [id,a] of Object.entries(starts)){ const o=objects.get(id); o.angle=a; o.pivot.rotation.y=a; }


// Editorial mission gallery: no second WebGL renderer, no spacecraft meshes.
function chooseMission(id){
 const data=missionData[id]; if(!data)return;
 closeStage(); leaveJourney();
 $('missionRoute').hidden=!hasRoute(id);$('missionModel').hidden=!hasModel(id);
 closeHistory();
 missionId=id; selected=null; trackedAnchor=null; fly=null;
 document.body.classList.remove('focus');document.body.classList.add('mission');
 $('details').classList.add('hidden');
 $('missionPanel').classList.remove('hidden');
 $('missionRail').classList.remove('hidden');
 $('missionViewport').classList.remove('hidden');
 $('missionPhoto').src='./assets/missions/'+id+'.jpg?v=37';
 $('missionPhoto').style.objectPosition=data.position||'';
 $('missionPhoto').alt='Кинематографическая иллюстрация миссии '+data.name;
 for(const btn of document.querySelectorAll('[data-mission]'))btn.classList.toggle('active',btn.dataset.mission===id);
 $('missionName').textContent=data.name;
 $('missionSubtitle').textContent=data.subtitle;
 $('missionIndex').textContent=String(Object.keys(missionData).indexOf(id)+1).padStart(2,'0')+' / '+String(Object.keys(missionData).length).padStart(2,'0')+' — КОСМИЧЕСКИЕ МИССИИ';
 $('missionCover').style.backgroundImage=`url('./assets/missions/${id}.jpg?v=37')`;
 $('missionCopy').replaceChildren(...data.paragraphs.map(t=>{const p=document.createElement('p');p.textContent=t;return p;}));
 $('missionFacts').replaceChildren(...data.facts.map(([k,v])=>{const d=document.createElement('div');const a=document.createElement('span');a.textContent=k;const b=document.createElement('strong');b.textContent=v;d.append(a,b);return d;}));
 $('missionDestination').textContent='ИССЛЕДОВАТЬ '+(data.label||entries.find(e=>e.id===data.destination).name.toUpperCase())+'  ↗';
 $('missionScroll').scrollTop=0;
}
function closeMissions(){
 if(!missionId)return;
 missionId=null;document.body.classList.remove('mission');
 $('missionPanel').classList.add('hidden');$('missionRail').classList.add('hidden');$('missionViewport').classList.add('hidden');
 controls.minDistance=2;controls.maxDistance=330;
}
$('missionsButton').onclick=()=>chooseMission(missionId||'voyager');
$('missionClose').onclick=()=>overview();
for(const b of document.querySelectorAll('[data-mission]'))b.onclick=()=>chooseMission(b.dataset.mission);
$('missionDestination').onclick=()=>select(missionData[missionId].destination);

function setMotion(on){ motion=on; $('toggleMotion').textContent = motion ? 'Ⅱ' : '▶'; if(on)clearDate(); }
function flyTo(target){ setEditorialFraming(true); fly={start:camera.position.clone(),target,fromTarget:controls.target.clone(),toTarget:new THREE.Vector3(),time:0,duration:2}; }
setupJourney({objects,scene,missions:missionData,select,overview,setMotion,flyTo});
$('missionRoute').onclick=()=>startRoute(missionId);
$('missionModel').onclick=()=>openStage('craft',missionId);
setupStage({renderer,controls,scene,objects,overview,mainCamera:camera,sky:starSphere});
setupHistory();
setupSkyLayers({scene,objects,orbits,sky:starSphere,milky:[starSphere,starOverlay],lookTo});
setupInterface({renderer,objects,missions:missionData,select,overview,chooseMission,ambient,sunlight});
$('brand').onclick=()=>overview();
$('historyButton').onclick=()=>{ if(historyOpen()) return; overview(); openHistory(); };
$('historyClose').onclick=()=>overview();
setupSound($('soundButton'));
setupLanguage();

function select(id){
 closeStage(); leaveJourney();
 closeMissions(); closeHistory();
 const o = objects.get(id); if(!o) return; selected = id; clearConstellation(); revealBody(id); document.body.classList.add('focus');
 document.querySelectorAll('.planet-btn').forEach(b=>b.classList.toggle('active', b.dataset.id===id));
 $('detailTitle').textContent = o.d.name;
 $('detailTitle').classList.toggle('long', o.d.name.length>10);
 const labels = o.d.labels || ['Диаметр','Год','Расстояние','Температура'];
 $('detailType').textContent = knowledge[id].type;
 const story = $('editorialStory');
 story.replaceChildren();
 for(const paragraph of editorialArticles[id]){
  const p=document.createElement('p');p.textContent=paragraph;story.appendChild(p);
 }
 $('detailStats').innerHTML = `<div><div class="meta">${labels[0]}</div><b>${o.d.diameter}</b></div><div><div class="meta">${labels[1]}</div><b>${o.d.period}</b></div><div><div class="meta">${labels[2]}</div><b>${o.d.distance}</b></div><div><div class="meta">${labels[3]}</div><b>${o.d.temp}</b></div>`;
 $('detailVisual').style.backgroundImage=`url('./assets/editorial/${o.d.cover||id}.jpg?v=37')`;
 $('detailScroll').scrollTop=0;
 renderFacts($('cardFacts'),id,o.d);
 const related=relatedBodies(id,objects);
 $('moons').replaceChildren();
 const actions=[];
 if(id==='moon'||id==='earth')actions.push(['Показать затмение',startEclipse]);
 if(canLand(id))actions.push(['Приземлиться ↗',()=>openStage('landing',id)]);
 if(id==='sun')actions.push(['Жизнь Солнца ↗',()=>openStage('sunlife')]);
 if(related.items.length||actions.length){
  const title=document.createElement('div');title.className='meta';title.textContent=related.items.length?related.title:'Посмотреть';
  const row=document.createElement('div');
  for(const item of related.items){const b=document.createElement('button');b.textContent=item.name;b.onclick=()=>select(item.id);row.append(b);}
  for(const [text,run] of actions){const b=document.createElement('button');b.textContent=text;b.onclick=run;row.append(b);}
  $('moons').append(title,row);
 }
 controls.minDistance=o.d.visual?Math.min(2,o.visualRadius*2.4):2;
 $('details').classList.remove('hidden');
 
 sharpen(id,textureCache);
 prepareBody(id,objects);
 const at = worldPosition(id);
 const distance = id==='saturn' ? 19 : o.d.view ? o.d.view : o.d.parent ? o.visualRadius*6.4 : o.visualRadius * 5.1 + 2.5;
 // View from a lit oblique hemisphere. All planets are oriented consistently.
 const sunward=at.clone().negate().normalize();
 if(sunward.lengthSq()<.01) sunward.set(0,0,1);
 const tangent=new THREE.Vector3(-sunward.z,0,sunward.x).normalize();
 const dir=sunward.clone().multiplyScalar(.78).addScaledVector(tangent,.66).add(new THREE.Vector3(0,.27,0)).normalize();
 satelliteView(dir,objects,id);
 const relativeOffset=dir.multiplyScalar(distance);
 // Camera looks to the LEFT of the planet: sphere sits in right-side editorial area.
 const destination=at.clone().add(relativeOffset);
 // OrbitControls always uses the true center of the sphere.
 // Camera projection shifts the framed object right, without shifting the orbit center.
 setEditorialFraming(true);
 fly={start:camera.position.clone(),target:destination,relativeOffset,fromTarget:controls.target.clone(),toTarget:at.clone(),time:0,duration:1.75};
 trackedAnchor=null;
}
function overview(){
 closeStage(); leaveJourney();
 closeMissions(); closeHistory(); clearConstellation(); controls.minDistance=2;
 selected = null; trackedAnchor=null; document.body.classList.remove('focus');
 setEditorialFraming(false);
 
 fly = { start: camera.position.clone(), target: OVERVIEW_CAMERA.clone(), fromTarget: controls.target.clone(), toTarget: new THREE.Vector3(0,0,0), time: 0, duration: 2.0 };
 document.querySelectorAll('.planet-btn').forEach(b=>b.classList.remove('active'));
 $('details').classList.add('hidden');
}

// Поворачивает камеру к точке неба: Солнце остаётся чуть ниже середины кадра.
function lookTo(dir){
 overview();
 const up=new THREE.Vector3(0,1,0).addScaledVector(dir,-dir.y).normalize();
 fly.target=dir.clone().addScaledVector(up,-.2).normalize().multiplyScalar(-150);
}

for(const d of entries){
 if(d.dwarf || d.minor || d.parent && d.id!=='iss') continue; // спутники и далёкие миры открываются из карточек
 const btn = document.createElement('button'); btn.className='planet-btn'; btn.dataset.id = d.id; btn.innerHTML=`<span>${d.name}</span><i></i>`;
 btn.addEventListener('click', ()=>select(d.id)); $('planetNav').appendChild(btn);
}
{ // дальний космос открывается из того же списка
 const btn=document.createElement('button');btn.className='planet-btn';btn.innerHTML='<span>За пределами ↗</span><i></i>';
 btn.onclick=()=>{ overview(); openHistory('beyond'); };$('planetNav').appendChild(btn);
}
// Labels keep small terrestrial planets discoverable in the full-system overview.
for(const d of entries){
 if(d.id==='moon' || d.parent) continue;
 const el=document.createElement('button');
 el.className='orbital-label';
 el.textContent=d.name;
 el.title='Перейти: '+d.name;
 el.addEventListener('click',()=>select(d.id));
 $('planetLabels').appendChild(el);
 overviewLabels.set(d.id,el);
}
$('primaryCta').onclick = ()=> select('earth');

$('overview').onclick = overview;
$('closeDetails').onclick = overview;
window.addEventListener('keydown', e=>{ if(e.key==='Escape' && (selected||missionId||historyOpen()||stageOpen())) overview(); });
function step(delta){ const n = selected ? Math.max(0, entries.findIndex(o=>o.id===selected)) : 2; select(entries[(n+delta+entries.length)%entries.length].id); }
$('previous').onclick = ()=>step(-1);
$('next').onclick = ()=>step(1);
$('toggleMotion').onclick = ()=>setMotion(!motion);
$('speed').oninput = e=> speed = Number(e.target.value);

renderer.domElement.addEventListener('pointerdown', e=>{ clickStart=[e.clientX,e.clientY]; });
renderer.domElement.addEventListener('pointerup', e=>{
 if(stageOpen()) return;
 if(clickStart && Math.hypot(e.clientX-clickStart[0], e.clientY-clickStart[1])>6) return;
 const rect = renderer.domElement.getBoundingClientRect();
 pointer.set((e.clientX/rect.width)*2-1, -(e.clientY/rect.height)*2+1);
 raycaster.setFromCamera(pointer,camera);
 const hits = raycaster.intersectObjects([...objects.values()].filter(o=>o.pivot.visible).map(o=>o.mesh), false);
 if(hits.length){ const match=[...objects].find(([id,o])=>o.mesh===hits[0].object); if(match) select(match[0]); }
 else if(!selected && holeHit(raycaster)) openStage('blackhole');
});

// Клик во время перелёта к объекту не обрывает его на полпути.
controls.addEventListener('start', ()=>{ if(fly && !selected) fly=null; });
window.addEventListener('resize', ()=>{ camera.aspect=innerWidth/innerHeight; setEditorialFraming(!!selected||document.body.classList.contains('route')); renderer.setSize(innerWidth,innerHeight); composer.setSize(innerWidth,innerHeight); });

const clock = new THREE.Clock(); const temp = new THREE.Vector3(); const lightDir = new THREE.Vector3();
function tick(){
 requestAnimationFrame(tick);
 const dt = Math.min(clock.getDelta(), .05);
 if(stageOpen() && stageOpen()!=='ship'){ stageFrame(dt); return; }
 if(missionId || historyOpen()) return; // сцена закрыта фотографией, рисовать её незачем
 if(motion){
  for(const [id,o] of objects){
   if(id !== 'moon' && o.d.orbit && !orbitsHeld()) o.pivot.rotation.y += dt * o.d.speed * .065 * speed;
   o.mesh.rotation.y += dt * (id==='sun' ? .035 : .11) * speed;
   if(o.nightLights) o.nightLights.rotation.copy(o.mesh.rotation);
   if(o.cloud) o.cloud.rotation.y += dt * (id==='earth' ? .118 : .11) * speed;
  }
  const earth = objects.get('earth');
  moon.pivot.position.copy(earth.group.getWorldPosition(temp));
  moon.pivot.rotation.y += dt * .2 * speed;
 }

 updateJourney(dt);
 updateAdditions(objects, motion ? dt*speed : 0, selected);
 updateSpace(motion ? dt*speed : 0);

 // Every surface receives light from the Sun; no artificial self-illumination.
 for(const [id,o] of objects){
  if(o.nightLights){
   lightDir.copy(worldPosition(id)).multiplyScalar(-1).normalize();
   o.nightLights.material.uniforms.lightDirection.value.copy(lightDir);
  }
 }
 if(stageOpen()==='ship'){ stageFrame(dt); composer.render(); return; }
 // Camera follows the selected moving object both during flight and afterwards.
 const currentAnchor = selected ? worldPosition(selected) : null;
 if(fly){
   fly.time += dt;
   const t=Math.min(1,fly.time/fly.duration);
   const ease=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
   const targetNow=selected ? currentAnchor : new THREE.Vector3(0,0,0);
   const destination=selected ? targetNow.clone().add(fly.relativeOffset) : fly.target;
   const center=selected ? targetNow : fly.toTarget;
   camera.position.lerpVectors(fly.start,destination,ease);
   // small cinematic arc, vanishing at each endpoint
   camera.position.y += Math.sin(Math.PI*t)*Math.min(5,fly.start.distanceTo(destination)*.06);
   controls.target.lerpVectors(fly.fromTarget,center,ease);
   if(t===1){
     fly=null;trackedAnchor=selected?currentAnchor.clone():null;
     
   }
 }else if(selected && currentAnchor){
   if(trackedAnchor){
    const displacement=currentAnchor.clone().sub(trackedAnchor);
    camera.position.add(displacement);
    controls.target.add(displacement);
   }
   trackedAnchor=currentAnchor.clone();
 }else trackedAnchor=null;
 controls.update();
 updateSky(motion ? dt*speed : 0, camera, overviewLabels, !selected && !missionId);
 composer.render();
}

overview();
tick();
window.__odysseyReady = true;
setTimeout(()=>{ $('progress').style.width='100%'; }, 250);
setTimeout(()=>{ $('loading').classList.add('done'); }, 1000);

