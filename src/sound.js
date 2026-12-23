// Космический эмбиент. Звук синтезируется в браузере, аудиофайлы не нужны.
let ctx=null,master=null,on=false,timer=null;

function build(){
 ctx=new AudioContext();
 master=ctx.createGain();master.gain.value=0;
 const limiter=ctx.createDynamicsCompressor();master.connect(limiter).connect(ctx.destination);

 // Реверберация большого пустого пространства
 const length=ctx.sampleRate*6,impulse=ctx.createBuffer(2,length,ctx.sampleRate);
 for(let c=0;c<2;c++){const d=impulse.getChannelData(c);for(let i=0;i<length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/length,3);}
 const reverb=ctx.createConvolver();reverb.buffer=impulse;reverb.connect(master);

 // Низкий тянущийся аккорд
 const pad=ctx.createBiquadFilter();pad.type='lowpass';pad.frequency.value=420;
 pad.connect(master);pad.connect(reverb);
 [55,82.41,110,164.81,220].forEach((f,i)=>{
  for(const detune of [-5,5]){
   const o=ctx.createOscillator(),g=ctx.createGain(),lfo=ctx.createOscillator(),depth=ctx.createGain();
   o.type=i<2?'triangle':'sine';o.frequency.value=f;o.detune.value=detune;
   const level=.085/(1+i*.45);g.gain.value=level;
   lfo.frequency.value=.03+i*.013+(detune>0?.007:0);depth.gain.value=level*.6;
   lfo.connect(depth).connect(g.gain);o.connect(g).connect(pad);o.start();lfo.start();
  }
 });

 // Мягкий шум
 const noise=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate),n=noise.getChannelData(0);
 let last=0;for(let i=0;i<n.length;i++){last=(last+.02*(Math.random()*2-1))/1.02;n[i]=last*3;}
 const src=ctx.createBufferSource();src.buffer=noise;src.loop=true;
 const wind=ctx.createBiquadFilter();wind.type='bandpass';wind.frequency.value=300;wind.Q.value=.6;
 const wg=ctx.createGain();wg.gain.value=.05;src.connect(wind).connect(wg).connect(master);src.start();

 build.reverb=reverb;
}
// Редкие далёкие ноты
function bell(){
 const notes=[440,493.88,659.25,739.99,880,987.77],t=ctx.currentTime;
 const o=ctx.createOscillator(),g=ctx.createGain();
 o.frequency.value=notes[Math.floor(Math.random()*notes.length)];
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.035,t+.6);g.gain.exponentialRampToValueAtTime(.0001,t+5);
 o.connect(g).connect(build.reverb);o.start(t);o.stop(t+5.1);
 timer=setTimeout(bell,4000+Math.random()*6000);
}
export function setupSound(button){
 button.onclick=async()=>{
  if(!ctx)build();
  on=!on;
  button.classList.toggle('on',on);button.setAttribute('aria-pressed',on);
  button.title=on?'Выключить звук':'Включить звук';
  await ctx.resume();
  const t=ctx.currentTime;
  master.gain.cancelScheduledValues(t);master.gain.setValueAtTime(master.gain.value,t);
  master.gain.linearRampToValueAtTime(on?.8:0,t+(on?2.5:.8));
  clearTimeout(timer);if(on)timer=setTimeout(bell,2500);
 };
}
