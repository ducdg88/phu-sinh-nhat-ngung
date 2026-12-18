// Screen-free capture of the site's procedural character, water and weather.
// Run from this folder with Node.js 20+, @napi-rs/canvas and FFmpeg on PATH.
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const fs=require('node:fs');
const path=require('node:path');
const width=1620,height=1080,fps=24;
const index=Number(process.argv[2]||1);
const names=['','bon-mua','cau-ca-va-nau-an','van-phong-mua-dong'];
if(!names[index])throw Error('Select video 1, 2 or 3');
const screen=createCanvas(width,height),paint=screen.getContext('2d');
const weather=createCanvas(width,height);
const els={climate:weather};
const weatherMenu=['sun','rain','auto'].map(value=>({dataset:{weather:value},setAttribute(){}}));
els.sky={querySelectorAll:sel=>sel==='[data-weather]'?weatherMenu:[]};
Object.assign(globalThis,{
  innerWidth:width,innerHeight:height,matchMedia:()=>({matches:false}),
  document:{createElement:()=>createCanvas(2,2),getElementById:k=>els[k]??={setAttribute(){}}},
  window:{devicePixelRatio:1,addEventListener(){}}
});
let seed=81217;
Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
for(const mod of ['camera','resident','wildlife','figure','shore','software'])require('./dist/'+mod+'.js');
const life=window.LakeLife.create(),s=life.s;
window.gardenControls={life,setSeason(){},paint(){}};
require('./dist/climate.js');
window.lakeSky.ready();
const sky=window.lakeSky;
let season=0;
const frameCache=new Map();
async function background(type,angle){
 const id=type+'-'+season+'-'+angle;
 if(!frameCache.has(id)){
   const [water,image,depth]=await Promise.all([loadImage('./dist/views/water-'+season+'.webp'),loadImage('./dist/views/'+id+'.webp'),loadImage('./dist/depth/'+type+angle+'.png')]);
   const canvas=createCanvas(depth.width,depth.height),g=canvas.getContext('2d');
   g.drawImage(depth,0,0);
   const map=g.getImageData(0,0,depth.width,depth.height);
   frameCache.set(id,{image,water,map,id,near:type==='near',frame:angle})
 }
 return frameCache.get(id)
}
const step=1/fps;
const durations=[0,20,24,26],seconds=durations[index];
const audioOffset=[0,4,34,66][index];
const pipe=spawn('ffmpeg',['-nostdin','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',width+'x'+height,'-r',String(fps),'-i','pipe:0','-ss',String(audioOffset),'-i','dist/lotus.mp3','-t',String(seconds),'-c:v','libx264','-threads','2','-pix_fmt','yuv420p','-crf','20','-preset','veryfast','-vf','fade=in:d=0.28,fade=out:st='+(seconds-.45)+':d=0.45','-c:a','aac','-b:a','128k','-af','volume=0.45,afade=in:d=0.55,afade=out:st='+(seconds-1)+':d=1','-movflags','+faststart',path.join('videos',names[index]+'.mp4')],{stdio:['pipe','ignore','inherit']});
const finished=once(pipe,'close');
let frames=0;
const mode=m=>weatherMenu.find(el=>el.dataset.weather===m).onclick();
async function shot(d,kind,j,zoom=1,tilt=0){
  const view=await background(kind,j);
  s.follow=view.near;
  console.log(names[index],frames/fps,'to',frames/fps+d,view.id,s.job,s.stage);
  for(let k=0;k<Math.round(d*fps);k++){
    screen.width=width;
    weather.width=width;
    life.tick(step);sky.draw(s,season,step);
    window.softwarePerson.target({paint,s,view,zoom,tilt,dpr:1});
    paint.drawImage(weather,0,0);
    if(k===Math.round(d*fps*.59)&&process.env.CHECK_DIR){
      fs.writeFileSync(path.join(process.env.CHECK_DIR,'demo-'+index+'-'+(10000+frames)+'.jpg'),screen.toBuffer('image/jpeg',90))
    }
    if(!pipe.stdin.write(Buffer.from(screen.data())))await once(pipe.stdin,'drain');
    frames++;
    if(frames%8===0)global.gc?.();
    if(frames%24===0)console.log(frames,Math.round(process.memoryUsage().rss/1048576),'MiB')
  }
}
async function render(){
  life.choose('fish');
  if(index===1){
    await shot(5,'lake',0);
    season=1;await shot(5,'lake',5);
    season=2;await shot(5,'lake',43);
    season=3;mode('rain');await shot(5,'lake',0)
  }else if(index===2){
    await shot(6,'near',0);
    await shot(4,'lake',0,1.46,-.205);
    life.tick(3.4);
    await shot(5,'near',0);
    life.decide(false);await shot(2,'near',0);
    life.tick(15.85);await shot(3,'near',0);
    life.tick(24);if(s.stage==='catch')life.decide(true);
    if(!s.bag.length)life.tick(4);
    if(!life.choose('cook'))throw Error('Missing catch');
    life.tick(3.08);await shot(4,'near',0)
  }else{
    season=3;life.choose('sleep');life.tick(4.7);
    await shot(9,'lake',0,1.29,.005);
    await shot(6,'near',1);
    mode('rain');await shot(2,'near',1);
    await shot(4,'lake',0,1.54,.169);
    await shot(5,'near',2)
  }
  pipe.stdin.end();const [result]=await finished;
  if(result!==0||frames!==seconds*fps)throw Error('Export incomplete');
  console.log('Verified frame count',frames)
}
render().catch(error=>{console.error(error);pipe.stdin.destroy();process.exitCode=1});
