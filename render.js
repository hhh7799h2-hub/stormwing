import {WIDTH as W,HEIGHT as H} from './engine.js';
import {drawOrbit,drawDiveGuides,drawFleet,drawHostileMissile,drawIceShot} from './fleet_render.js';
import {WEAPONS,PAYLOADS} from './campaign.js';
import {SPECIALS,specialAt} from './challenges.js';
import {drawPickupGlyph} from './pickup_art.js';
import {drawPlasmaWhip} from './whip_render.js';
import {drawNeva} from './neva_scenery.js';
import {drawEasternLife} from './east_scenery.js';
import {drawWesternLife} from './west_scenery.js';

async function imageAsset(name){
  return new Promise((resolve,reject)=>{
    const img=new Image();
    img.onload=()=>resolve(img);img.onerror=()=>reject(new Error(name));
    img.src=new URL('./art/'+name+'.png?v=2',import.meta.url);
  });
}
function tint(art,key){
  const img=art[key];
  for(const [suffix,color] of [['shadow','#172936'],['flash','#fff4cc']]){
    const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
    const ctx=c.getContext('2d');ctx.drawImage(img,0,0);ctx.globalCompositeOperation='source-in';ctx.fillStyle=color;ctx.fillRect(0,0,c.width,c.height);
    art[key+'-'+suffix]=c;
  }
}
const zoneLoads=new Map();
export const zoneReady=(a,stage)=>{
  const special=SPECIALS[specialAt(stage)];
  return Boolean(a?.['boss-'+(stage+1)]&&a['terrain-'+(stage+1)]&&a['fleet-'+(stage+1)]&&(!special||a[special.sprite])&&(stage!==9||(a['earth-orbit']&&a['fleet-orbit'])));
};
export function loadZone(art,stage){
  if(zoneReady(art,stage))return Promise.resolve();
  if(zoneLoads.has(stage))return zoneLoads.get(stage);
  const bg='terrain-'+(stage+1),boss='boss-'+(stage+1);
  const extra=SPECIALS[specialAt(stage)]?.sprite;
  const files=[bg,boss,'fleet-'+(stage+1)];
  if(extra)files.push(extra);
  if(stage===9)files.push('earth-orbit','fleet-orbit');
  const job=Promise.all(files.map(imageAsset)).then(images=>{
    files.forEach((key,i)=>{art[key]=images[i];if(key!==bg&&key!=='earth-orbit')tint(art,key);});
  }).finally(()=>zoneLoads.delete(stage));
  zoneLoads.set(stage,job);
  return job;
}
export async function loadArt(){
  const art={};
  const ships=['falcon-large','player'];
  const misc=['payload-shock','payload-frost','payload-seeker','livery-hangar','livery-player','pickups'];
  await Promise.all([loadZone(art,0),...[...ships,...misc].map(async n=>{art[n]=await imageAsset(n);})]);
  for(const n of ships)tint(art,n);
  return art;
}
const rounded=Math.round;
function polygon(ctx,points,color) {
  ctx.beginPath();ctx.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
  ctx.closePath();ctx.fillStyle=color;ctx.fill();
}
function sprite(ctx, art, key, x,y, flip=false) {
  const img=art[key];const px=rounded(x-img.width/2),py=rounded(y-img.height/2);
  if(flip) {ctx.save();ctx.translate(Math.round(x),0);ctx.scale(-1,1);ctx.drawImage(img,-Math.floor(img.width/2),py);ctx.restore();}
  else ctx.drawImage(img,px,py);
}
function exhaust(ctx,x,y,t,small=false) {
  const n=small?1:2;const length=(small?4:8)+Math.floor((Math.sin(t*36)+1)*n);
  polygon(ctx,[x-n-1,y,x+n+1,y,x+n,y+length-2,x,y+length+2,x-n,y+length-2],'#e87848');
  ctx.fillStyle='#ffd074';ctx.fillRect(x-n,y,n*2+1,length-2);
  ctx.fillStyle='#fff4b1';ctx.fillRect(x,y,1,Math.max(1,length-4));
}
// World-space centers of the platoons painted into the Pyongyang riverbanks.
const paradeRanks=[[245,1123,7,4],[24,904,4,3],[74,904,4,3],[242,604,8,2],[56,394,5,2],[35,103,6,2]];
function march(c,offset,clock){
  const beat=Math.floor(clock*138/60);
  for(const [firstX,firstY,columns,rows] of paradeRanks){
    for(let row=0;row<rows;row++){
      const y=(firstY+row*12+offset)%1280;
      if(y>H)continue;
      const foot=(row+beat)%2?1:-2;
      for(let i=0;i<columns;i++){
        const x=firstX+i*9;
        c.fillStyle='#909585';c.fillRect(x-2,y+2,5,2);
        c.fillStyle='#4c554d';c.fillRect(x-2,y+1,2,2);c.fillRect(x+1,y+1,2,2);
        c.fillStyle='#3e4945';c.fillRect(x+foot,y+3,2,1);
      }
    }
  }
}
function localeMotion(c,g,reduced){
  const clock=reduced?0:g.clock,offset=Math.floor(g.scroll);
  const screenY=worldY=>(worldY+offset)%1280;
  if(g.stage===0){
    for(const anchor of [366,1271]){
      const lineY=screenY(anchor);
      if(lineY>H+58)continue;
      const phase=(clock*10+81+(anchor===366?130:0))%410;
      const head=29+Math.min(phase,410-phase);
      for(let car=0;car<4;car++){
        const x=Math.round(head+car*14),y=Math.round(lineY-.17*(x-24)-4);
        polygon(c,[x,y-6,x+11,y-8,x+13,y-6,x+13,y,x,y+2],'#445e5b');
        polygon(c,[x,y-6,x+11,y-8,x+12,y-7,x+1,y-5],'#d6d6ba');
        polygon(c,[x,y-4,x+12,y-6,x+12,y-2,x,y],'#bcc8b5');
        c.fillStyle='#62ad72';c.fillRect(x+1,y-1,6,2);c.fillRect(x+7,y-2,6,2);
        c.fillStyle='#506b71';for(const j of [2,5,8])c.fillRect(x+j,y-4-Math.floor(j/5),2,2);
      }
    }
  }else if(g.stage===1){
    const on=reduced||clock%1.1<.76;
    if(!reduced)march(c,offset,clock);
    for(const [x,anchor] of [[304,1063],[80,333]]){
      const y=screenY(anchor);if(y>=H)continue;
      c.fillStyle=on?'#e38c75':'#7b5557';c.fillRect(x,y,2,1);
    }
  }else if(g.stage===2){
    c.fillStyle='#e7b4c3';
    for(let j=0;j<11;j++){
      const side=j%2?1:-1;
      const x=Math.round((side<0?20:292)+Math.sin(clock*.46+j*1.9)*15+side*(j%4)*3);
      const y=Math.round((j*73+clock*(10+j%4)+offset*.34)%H);
      c.fillRect(x,y,2,1);
    }
  }else if(g.stage===3){
    const y=screenY(1190),lights=Math.floor(clock*2)%9;
    c.fillStyle='#ffbbd6';
    for(const [dy,width] of [[-38,12],[-95,8]])if(y+dy>=0&&y+dy<H)c.fillRect(256-width+lights*2,y+dy,2,1);
  }else if(g.stage===6){
    drawNeva(c,g,reduced);
  }else if(g.stage===9){
    const y=screenY(997);
    if(y<H){c.fillStyle=Math.cos(clock*4)>.15?'#ffe4a3':'#edcb80';c.fillRect(64,y-2,2,4);}
  }
}
function paintAttract(ctx,a,t,reduced,stage) {
  const time=reduced?0:t;
  const cx=157+Math.sin(time*.40)*5, cy=239+Math.cos(time*.52)*3;
  const ang=.46+Math.sin(time*.38)*.025;
  // A pair of distant wingmen gives the title screen a moving formation.
  for(const [x,y,sz] of [[262,154,.68],[53,294,.61]]) {
    ctx.save();ctx.translate(x+Math.sin(time*.7+x)*4,y+Math.sin(time*.55+y)*4);ctx.rotate(ang+.04);
    ctx.scale(sz,sz);
    ctx.globalAlpha=.22;ctx.drawImage(a['player-shadow'],-10,-9);ctx.globalAlpha=1;
    exhaust(ctx,-3,14,t,true);exhaust(ctx,3,14,t+.2,true);
    ctx.drawImage(a['livery-player'],stage*35,0,35,35,-17,-17,35,35);ctx.restore();
  }
  ctx.save();ctx.translate(rounded(cx),rounded(cy));ctx.rotate(ang);
  // Wingtip condensation and two tapering exhaust trails.
  for(const side of [-1,1]) {
    const x=side*73;
    polygon(ctx,[x-1,28,x+1,28,x+2,80,x+side*4,129,x+side*2,111,x-1,70],'rgba(209,230,214,.28)');
    ctx.save();
    ctx.translate(side*16,64);
    const grad=ctx.createLinearGradient(0,0,0,175);
    grad.addColorStop(0,'rgba(249,205,137,.74)');grad.addColorStop(.2,'rgba(218,210,163,.53)');
    grad.addColorStop(.72,'rgba(157,193,177,.17)');grad.addColorStop(1,'rgba(150,182,178,0)');
    polygon(ctx,[-2,0,2,0,8,86,17,175,-14,175,-6,84],grad);
    const pulse=reduced?0:Math.floor((Math.sin(t*10)+1)*3);
    polygon(ctx,[-3,0,2,0,3,12,0,28+pulse,-3,13],'#eb7041');
    polygon(ctx,[-2,0,2,0,1,12,0,20+pulse,-2,9],'#ffd17b');
    ctx.fillStyle='#fff1a8';ctx.fillRect(-1,0,2,9);
    ctx.restore();
  }
  ctx.globalAlpha=.30;ctx.drawImage(a['falcon-large-shadow'],-66,-65);ctx.globalAlpha=1;
  ctx.drawImage(a['livery-hangar'],stage*165,0,165,161,-82,-80,165,161);ctx.restore();
}
function trail(c,pts,x,y,color,width){
  if(!pts.length)return;
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);
  for(const pt of pts)c.lineTo(rounded(pt.x),rounded(pt.y));
  c.stroke();
}
function missile(c,p,big){
  const x=rounded(p.x),y=rounded(p.y);
  const escort=p.kind==='escort';
  trail(c,p.trail,x,y,escort?'rgba(108,237,224,.70)':big?'rgba(249,177,94,.65)':'rgba(184,217,141,.56)',big||escort?3:2);
  c.save();c.translate(x,y);c.rotate(p.angle+Math.PI/2);
  c.fillStyle=big?'#61363b':'#324442';c.fillRect(-3,-3,6,9);
  c.fillStyle=escort?'#88f0d7':big?'#ffbf6f':'#a8ca80';c.fillRect(-2,-4,4,7);
  c.fillStyle='#fff3d3';c.fillRect(-1,-6,2,5);
  c.fillStyle=big?'#f17847':'#e6aa68';c.fillRect(-1,4,2,big?6:3);c.restore();
}
function projectile(c,p){
  const x=rounded(p.x),y=rounded(p.y);
  if(p.kind==='homing'||p.kind==='escort'){missile(c,p,false);return;}
  if(p.kind==='laser'){
    const w=p.width;const length=Math.min(34,4+p.age*465);
    c.fillStyle='#276581';c.fillRect(x-w-1,y,2*w+2,length);
    c.fillStyle=p.echo?'#afe3df':'#67e2fb';c.fillRect(x-w,y-2,2*w,length-2);
    c.fillStyle='#efffff';c.fillRect(x-1,y-3,2,length-3);return;
  }
  if(p.kind==='arc'){
    c.strokeStyle=p.echo?'#a9acdf':'#6d7fb1';c.lineWidth=4+(p.core||0)*.6;c.beginPath();c.moveTo(x,y+6);c.lineTo(x-2,y+2);c.lineTo(x+2,y-2);c.lineTo(x,y-7);c.stroke();
    c.strokeStyle='#eee0ff';c.lineWidth=1.6;c.stroke();return;
  }
  c.save();c.translate(x,y);c.rotate(p.angle+Math.PI/2);
  const w=p.core?2+p.core:2,length=p.core?8+p.core:5;
  c.fillStyle='#775242';c.fillRect(-w,-length,w*2,length*2);
  c.fillStyle=p.echo?'#f4e9a3':'#ffc879';c.fillRect(1-w,-length-1,2*w-2,length+3);
  c.fillStyle='#fff7c7';c.fillRect(-1,-6,2,4);c.restore();
}
function paintEffects(c,g,reduced){
  for(const fx of g.effects){
    const k=1-fx.life/fx.max;
    c.save();c.globalAlpha=Math.min(1,fx.life/fx.max*2);
    if(fx.kind==='impactRing'){
      c.strokeStyle='#c6ec91';c.lineWidth=1;c.beginPath();c.arc(rounded(fx.x),rounded(fx.y),3+fx.r*k,0,Math.PI*2);c.stroke();
    }else if(fx.kind==='arc'){
      const path=fx.path;c.beginPath();c.moveTo(path[0].x,path[0].y);
      for(let i=1;i<path.length;i++){
        const a=path[i-1],b=path[i],dx=b.x-a.x,dy=b.y-a.y,len=Math.max(1,Math.hypot(dx,dy));
        const steps=Math.max(2,Math.ceil(len/11));
        for(let j=1;j<steps;j++){
          const wiggle=(j%2?1:-1)*(2+(i+j)%3);
          c.lineTo(a.x+dx*j/steps-dy/len*wiggle,a.y+dy*j/steps+dx/len*wiggle);
        }c.lineTo(b.x,b.y);
      }
      c.strokeStyle='#985fc3';c.lineWidth=4;c.stroke();c.strokeStyle='#f8dcff';c.lineWidth=1.4;c.stroke();
    }else if(fx.kind==='spark'){
      const n=2+k*6;c.strokeStyle=fx.color;c.lineWidth=1;c.beginPath();c.moveTo(fx.x-n,fx.y);c.lineTo(fx.x+n,fx.y);c.moveTo(fx.x,fx.y-n);c.lineTo(fx.x,fx.y+n);c.stroke();
    }else if(fx.kind==='split'||fx.kind==='plateBreak'){
      const plate=fx.kind==='plateBreak',count=plate?6:5,n=3+k*(plate?19:8);
      c.fillStyle=plate?'#b9d7d5':'#ffe4a3';
      for(let j=0;j<count;j++){
        const ang=j*2*Math.PI/count+.18;
        c.fillRect(rounded(fx.x+Math.cos(ang)*n),rounded(fx.y+Math.sin(ang)*n),plate?4:2,2);
      }
    }else if(fx.kind==='burst'){
      const n=3+k*(43+(fx.rank||0)*8);c.strokeStyle='#ffe9a3';c.lineWidth=3*(1-k)+1;c.beginPath();c.arc(fx.x,fx.y,n,0,Math.PI*2);c.stroke();
      c.strokeStyle='#ef9860';c.beginPath();c.arc(fx.x,fx.y,n*.66,0,Math.PI*2);c.stroke();
    }else if(fx.kind==='breach'||fx.kind==='collapse'){
      const success=fx.kind==='breach';
      c.strokeStyle=success?'#a2ffe4':'#ff898b';c.lineWidth=2;
      for(let j=0;j<12;j++){
        const angle=j*Math.PI/6,rad=22+k*160,len=8+(1-k)*12;
        c.beginPath();c.moveTo(fx.x+Math.cos(angle)*rad,fx.y+Math.sin(angle)*rad);
        c.lineTo(fx.x+Math.cos(angle)*(rad+len),fx.y+Math.sin(angle)*(rad+len));c.stroke();
      }
    }else{
      const n=4+k*515;
      c.strokeStyle=fx.kind==='frost'?'#a5f3ef':'#ffd081';c.lineWidth=reduced?2:3+7*(1-k);
      c.beginPath();c.arc(fx.x,fx.y,n,0,Math.PI*2);c.stroke();
      c.strokeStyle=fx.kind==='frost'?'#75bfdd':'#ff9c59';c.lineWidth=2+(fx.rank||0);c.beginPath();c.arc(fx.x,fx.y,n*.87,0,Math.PI*2);c.stroke();
    }
    c.restore();
  }
}
function paintDanger(c,g,reduced){
  for(const l of g.lances){
    const hot=l.age>=l.warn,w=l.width,x=Math.round(l.x),y=61;
    c.fillStyle=hot?'rgba(255,130,121,.60)':'rgba(253,132,120,.13)';
    c.fillRect(x-w/2,y,w,H-y);c.fillStyle=hot?'#fff0c0':'#ef9e82';
    if(hot){c.fillRect(x-2,y,4,H-y);c.fillRect(x-w/2,y,2,H-y);c.fillRect(x+w/2-2,y,2,H-y);}
    else {
      for(let j=y+Math.round(l.age*32)%12;j<H;j+=12){c.fillRect(x-w/2,j,1,6);c.fillRect(x+w/2,j,1,6);}
      const aim=Math.max(1,Math.round((1-l.age/l.warn)*w*.44));
      for(let j=y+14;j<H;j+=50){
        polygon(c,[x-aim-4,j,x-aim,j+3,x-aim-4,j+6],'#ffc59d');
        polygon(c,[x+aim+4,j,x+aim,j+3,x+aim+4,j+6],'#ffc59d');
      }
    }
  }
  const f=g.field;if(!f)return;
  const ratio=Math.min(1,f.time/f.limit);
  const y=Math.round(17+ratio*(H-38));
  c.fillStyle='rgba(112,30,55,.075)';c.fillRect(0,0,W,H);
  c.fillStyle='#4a344b';c.fillRect(0,0,5,H);c.fillRect(W-5,0,5,H);
  c.fillStyle='#ff977a';
  for(let j=6;j<H;j+=19){
    c.fillRect(1,j,3,5);c.fillRect(W-4,j,3,5);
  }
  c.fillStyle='rgba(255,129,132,.42)';c.fillRect(5,y,W-10,1);
  const shift=reduced?0:Math.round(g.clock*24)%16;
  c.fillStyle='#ef9c8b';
  for(let x=shift-16;x<W;x+=16)c.fillRect(x,y,5,1);
  for(const x of [4,W-4])polygon(c,[x,y-5,x+(x<10?7:-7),y,x,y+5],'#ffddab');
}
export function renderGame(canvas,a,g,reduced=false) {
  const ctx=canvas.getContext('2d',{alpha:false});
  ctx.imageSmoothingEnabled=false;ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;
  const tile=a['terrain-'+(g.stage+1)];
  const offset=Math.trunc(g.scroll)%tile.height;
  ctx.drawImage(tile,0,offset-tile.height);ctx.drawImage(tile,0,offset);
  localeMotion(ctx,g,reduced);
  drawEasternLife(ctx,g,reduced);
  drawWesternLife(ctx,g,reduced);
  if(g.mode==='title') {paintAttract(ctx,a,g.clock,reduced,g.stage);return;}
  drawOrbit(ctx,a,g,reduced);
  ctx.save();
  if(g.shake>0&&!reduced) {
    const amp=Math.min(2.2,g.shake*10);
    ctx.translate(rounded(Math.cos(g.clock*121)*amp),rounded(Math.sin(g.clock*93)*amp));
  }
  paintDanger(ctx,g,reduced);
  for(const p of g.beacons){
    if(p.age<0)continue;
    const x=p.side>0?0:W-1,side=p.side,y=p.y;
    ctx.fillStyle='#34434b';ctx.fillRect(x-(side<0?4:0),y-7,5,15);
    const gap=2+Math.max(0,Math.ceil((.88-p.age)*7));
    ctx.fillStyle=g.freeze>0?'#9febfc':p.beat?'#ffe0a3':'#ffb18c';
    ctx.fillRect(x+side*3,y-1,2,3);
    for(const d of [-1,1])ctx.fillRect(x+side*(gap+2),y+d*gap,2,2);
  }
  drawDiveGuides(ctx,g);
  for(const e of g.enemies)if(!e.dead)drawFleet(ctx,a,g,e);
  if(g.boss) {
    const b=g.boss,key=b.sprite;
    ctx.globalAlpha=.30;sprite(ctx,a,key+'-shadow',b.x+9,b.y+12);ctx.globalAlpha=1;
    sprite(ctx,a,key,b.x,b.y);
    if(b.shield){
      ctx.strokeStyle='#efb8ff';ctx.lineWidth=2;ctx.setLineDash([7,5]);
      ctx.beginPath();ctx.ellipse(b.x,b.y,b.r+12,b.ry+9,0,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
    }else if(g.encounter!=='sector'){
      const colors=g.encounter==='mid'?['#ffe19a','#fff1c7']:['#f7a9ff','#fff0ff'];
      const cores=g.encounter==='mid'?[0]:[-43,0,43];
      for(const dx of cores){
        const glow=reduced?2:2+Math.round(Math.cos(g.clock*3+dx*.04));
        ctx.fillStyle=colors[0];ctx.fillRect(rounded(b.x+dx)-glow,rounded(b.y)-(dx?10:2),glow*2+1,3);
        ctx.fillStyle=colors[1];ctx.fillRect(rounded(b.x+dx),rounded(b.y)-(dx?10:2),1,3);
      }
    }
    if(!b.shield&&b.cool<.28&&g.freeze<=0){
      const size=2+Math.round((.28-b.cool)*8);
      ctx.fillStyle=b.angry?'#ff9d79':'#ffe397';ctx.fillRect(rounded(b.x)-size,rounded(b.y),size*2,2);ctx.fillRect(rounded(b.x)-1,rounded(b.y)-size+1,2,size*2);
    }
    if(b.hit>.03){ctx.globalAlpha=.38;sprite(ctx,a,key+'-flash',b.x,b.y);ctx.globalAlpha=1;}
  }
  if(g.freeze>0){
    ctx.fillStyle=g.freeze>.40?'rgba(96,217,243,.13)':'rgba(96,217,243,.07)';ctx.fillRect(0,0,W,H);
    for(const e of g.enemies){ctx.strokeStyle='#b2ebef';ctx.lineWidth=1;ctx.strokeRect(rounded(e.x)-e.r,rounded(e.y)-e.r,e.r*2,e.r*2);}
  }
  for(const shot of g.shots)projectile(ctx,shot);
  if(g.weapon==='whip')drawPlasmaWhip(ctx,g.whip,g.power,g.clock,reduced);
  for(const m of g.seekers)missile(ctx,m,true);
  paintEffects(ctx,g,reduced);
  if(g.lives>0) {
    const h=g.hero,x=rounded(h.x),y=rounded(h.y);
    ctx.globalAlpha=.26;sprite(ctx,a,'player-shadow',x+5,y+7);ctx.globalAlpha=1;
    ctx.save();ctx.translate(x,y);ctx.scale(1-Math.abs(h.bank)*.13,1);
    if(h.grace>0&&!reduced)ctx.globalAlpha=.86+.14*Math.cos(h.grace*14);
    exhaust(ctx,-4,13,g.clock);exhaust(ctx,4,13,g.clock+.12);
    if(g.power>=4){
      for(const side of [-1,1]){
        const reach=g.power>=8?19:16;
        ctx.fillStyle='#203441';ctx.fillRect(side*reach-2,0,5,12);
        ctx.fillStyle='#92aaa9';ctx.fillRect(side*reach-1,-1,3,10);
        ctx.fillStyle=WEAPONS[g.weapon].color;ctx.fillRect(side*reach-1,-2,3,3);
        if(g.power>=8){ctx.fillStyle='#c1bc9d';ctx.fillRect(side*16-2,5,5,3);}
      }
    }
    ctx.drawImage(a['livery-player'],g.stage*35,0,35,35,-17,-17,35,35);ctx.restore();
    if(h.shield>0){
      const fraction=Math.min(1,h.shield/3);
      ctx.strokeStyle='#173e5e';ctx.lineWidth=3;
      ctx.beginPath();ctx.ellipse(x,y,19,21,0,0,Math.PI*2);ctx.stroke();
      ctx.strokeStyle='#96ecff';ctx.lineWidth=1.5;
      ctx.beginPath();ctx.ellipse(x,y,19,21,0,-Math.PI/2,-Math.PI/2+2*Math.PI*fraction);ctx.stroke();
      ctx.fillStyle='rgba(96,198,244,.11)';ctx.fill();
    }else if(h.grace>.18) {
      ctx.strokeStyle='rgba(171,237,225,.66)';ctx.lineWidth=1;ctx.setLineDash([4,4]);
      ctx.beginPath();ctx.arc(x,y,19,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
    }
    ctx.fillStyle='#244e5a';ctx.fillRect(x-2,y-1,5,4);ctx.fillStyle='#b6ffeb';ctx.fillRect(x-1,y,3,2);
  }
  for(const item of g.items)if(item.t>=0)drawPickupGlyph(ctx,a.pickups,item.kind,item.option,item.x,item.y,reduced?0:g.clock);
  for(const p of g.particles) {
    const sz=Math.max(1,Math.round(p.size*Math.min(1,p.life/p.max*1.5)));
    ctx.fillStyle=p.color;ctx.fillRect(rounded(p.x),rounded(p.y),sz,sz);
  }
  for(const s of g.enemyShots) {
    if(s.kind==='ringMissile'||s.kind==='shard'){drawHostileMissile(ctx,s,g.freeze>0);continue;}
    if(s.kind==='ricochet'){drawIceShot(ctx,s,g.freeze>0);continue;}
    const x=rounded(s.x),y=rounded(s.y),r=s.large?4:3;
    ctx.fillStyle='#6b334a';ctx.fillRect(x-r-1,y-2,2*r+3,5);ctx.fillRect(x-2,y-r-1,5,2*r+3);
    ctx.fillStyle=g.freeze>0?'#67b3d2':s.field?'#f273bd':s.kind==='signal'?'#ff9e72':s.large?'#ec8053':'#f88491';ctx.fillRect(x-r,y-2,2*r+1,5);ctx.fillRect(x-2,y-r,5,2*r+1);
    ctx.fillStyle=g.freeze>0?'#d4fcff':s.large?'#fff1a0':'#ffe2bc';ctx.fillRect(x-1,y-1,3,3);
  }
  for(const p of g.popups) {
    ctx.textAlign='center';ctx.font='bold 9px monospace';ctx.fillStyle='#253441';ctx.fillText(p.label,p.x+1,p.y+1);
    ctx.fillStyle='#ffe39b';ctx.fillText(p.label,p.x,p.y);
  }
  ctx.restore();
}
export function renderRadar(canvas,g,reduced=false) {
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,cx=w/2,cy=h/2,r=Math.min(w,h)/2-8;
  c.clearRect(0,0,w,h);c.fillStyle='#111d1b';c.fillRect(0,0,w,h);
  for(let x=8;x<w;x+=12)for(let y=6;y<h;y+=12){c.fillStyle='#2a3a32';c.fillRect(x,y,1,1);}
  c.save();c.translate(cx,cy);c.lineWidth=1;
  for(const ratio of [.32,.64,1]){c.beginPath();c.strokeStyle=ratio===1?'#49644b':'#364e3a';c.arc(0,0,r*ratio,0,Math.PI*2);c.stroke();}
  c.strokeStyle='#3e5540';c.beginPath();c.moveTo(-r-4,0);c.lineTo(r+4,0);c.moveTo(0,-r-4);c.lineTo(0,r+4);c.stroke();
  for(let i=0;i<36;i++){const a=i*Math.PI/18,len=i%3===0?4:2;c.strokeStyle=i%3===0?'#63765a':'#3b5241';c.beginPath();c.moveTo(Math.cos(a)*(r-len),Math.sin(a)*(r-len));c.lineTo(Math.cos(a)*r,Math.sin(a)*r);c.stroke();}
  const rotation=reduced?-.7:g.clock*.92-.9;
  for(let i=0;i<14;i++){
    c.fillStyle='rgba(138,200,115,'+(.006+.0048*i)+')';
    c.beginPath();c.moveTo(0,0);c.arc(0,0,r-1,rotation-(14-i)*.040,rotation-(13-i)*.040);c.closePath();c.fill();
  }
  c.strokeStyle='rgba(160,221,134,.74)';c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(rotation)*(r-1),Math.sin(rotation)*(r-1));c.stroke();
  const dot=(x,y,player=false,boss=false)=>{
    const px=(x-W/2)/(W/2)*r*.89,py=(y-H/2)/(H/2)*r*.89;
    if(px*px+py*py>(r-3)**2)return;
    c.fillStyle=player?'#e8c374':boss?'#ec9764':'#9bd48a';
    if(player){polygon(c,[px,py-4,px+3,py+3,px,py+1,px-3,py+3],c.fillStyle);}
    else {c.globalAlpha=.13;c.fillRect(Math.round(px)-3,Math.round(py)-3,7,7);c.globalAlpha=1;c.fillRect(Math.round(px)-1,Math.round(py)-1,boss?4:3,boss?4:3);}
  };
  if(g.mode==='title') {
    const phase=reduced?0:g.clock;
    [[104,142],[136,140],[119,119],[226,208],[237,193]].forEach(([x,y])=>dot(x+Math.sin(phase*.5)*3,y+Math.cos(phase*.45)*4));
    dot(156,300,true);
  } else {g.enemies.forEach(e=>dot(e.x,e.y));if(g.boss)dot(g.boss.x,g.boss.y,false,true);if(g.lives>0)dot(g.hero.x,g.hero.y,true);}
  c.restore();
}
