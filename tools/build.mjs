// Собирает odyssey.js из src. Запуск из папки проекта: bun tools/build.mjs
// С ключом --assets заново упаковывает текстуры и модели из assets в data.
import {mkdirSync,writeFileSync,readFileSync,readdirSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
const root=resolve(import.meta.dir,'..');
const out=await Bun.build({entrypoints:[root+'/src/app.js'],format:'iife',define:{'import.meta.url':'document.baseURI'},minify:{whitespace:true,syntax:true},plugins:[{name:'site',setup(b){
 b.onResolve({filter:/^three$/},()=>({path:root+'/vendor/three/three.module.js'}));
 b.onResolve({filter:/^three\/addons\//},a=>({path:root+'/vendor/three/addons/'+a.path.slice(13)}));
 b.onResolve({filter:/\?v=\d+$/},a=>({path:resolve(dirname(a.importer),a.path.split('?')[0])}));
}}]});
if(!out.success){console.error(...out.logs);process.exit(1);}
writeFileSync(root+'/odyssey.js',(await out.outputs[0].text()).replaceAll('</script','<\\/script'));
if(process.argv.includes('--assets')){
 const type={jpg:'image/jpeg',png:'image/png',glb:'model/gltf-binary',js:'text/javascript',wasm:'application/wasm'};
 const list=d=>existsSync(root+'/'+d)?readdirSync(root+'/'+d).filter(f=>/\.(jpg|png|glb)$/.test(f)).map(f=>d+'/'+f):[];
 const names=[...list('assets'),...list('assets/surface'),...list('assets/models'),'assets/deep/milkyway.jpg','assets/deep/andromeda.jpg',
  'vendor/three/addons/libs/draco/draco_decoder.wasm','vendor/three/addons/libs/draco/draco_wasm_wrapper.js'];
 for(const n of names){const to=root+'/data/'+n+'.js';mkdirSync(dirname(to),{recursive:true});
  writeFileSync(to,`ODYSSEY_FILE(${JSON.stringify(n)},${JSON.stringify(type[n.split('.').pop()])},"${readFileSync(root+'/'+n).toString('base64')}");\n`);}
 console.log(names.length,'файлов в data');
}
