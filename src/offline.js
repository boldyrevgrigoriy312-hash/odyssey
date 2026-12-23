// Сайт открывается прямо с диска, без сервера. Браузер не отдаёт 3D-сцене
// картинки и модели из обычных файлов, поэтому они лежат в папке data как скрипты.
import * as THREE from 'three';

const waiting=new Map();
window.ODYSSEY_FILE=(name,type,base64)=>{const w=waiting.get(name);if(w)w.done(`data:${type};base64,${base64}`);};
const nameOf=url=>{const m=/(?:^|\/)((?:assets|vendor)\/[^?#]+)/.exec(url);return m&&!/^(blob|data):/.test(url)?m[1]:null;};
export function packed(url){
 const name=nameOf(url);
 if(!name)return null;
 let w=waiting.get(name);
 if(!w){
  w={};waiting.set(name,w);
  w.promise=new Promise((done,fail)=>{
   const tag=document.createElement('script');
   w.done=done;tag.src=`./data/${name}.js`;
   tag.onload=()=>{tag.remove();waiting.delete(name);fail(new Error('пустой файл '+name));};
   tag.onerror=()=>{tag.remove();waiting.delete(name);fail(new Error('нет файла data/'+name+'.js'));};
   document.head.append(tag);
  });
 }
 return w.promise;
}
const loadImage=THREE.ImageLoader.prototype.load,loadFile=THREE.FileLoader.prototype.load;
THREE.ImageLoader.prototype.load=function(url,onLoad,onProgress,onError){
 const data=packed(url);if(!data)return loadImage.call(this,url,onLoad,onProgress,onError);
 const image=new Image();
 data.then(src=>{image.onload=()=>onLoad?.(image);image.onerror=e=>onError?.(e);image.src=src;},e=>onError?.(e));
 return image;
};
THREE.FileLoader.prototype.load=function(url,onLoad,onProgress,onError){
 const data=packed((this.path||'')+url);if(!data)return loadFile.call(this,url,onLoad,onProgress,onError);
 data.then(src=>fetch(src)).then(r=>this.responseType==='arraybuffer'?r.arrayBuffer():r.text()).then(r=>onLoad?.(r)).catch(e=>onError?.(e));
};
