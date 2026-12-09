import {DIVE_COVER,DIVE_MARK,FLEET_TILE,radialCount} from './fleets.js';
const TAU=Math.PI*2,round=Math.round;

function frame(c,sheet,slot,x,y){
  c.drawImage(sheet,slot*56,0,56,56,x-28,y-28,56,56);
}

export function drawOrbit(c,a,g,reduced){
  if(!g.orbit)return;
  const t=g.orbitTime,blend=Math.min(1,t/2.65);
  const top=round(177-76*(1-Math.exp(-t/32))+(reduced?0:5*Math.sin(t*.11)));
  c.save();c.globalAlpha=blend*blend*(3-2*blend);
  c.drawImage(a['earth-orbit'],0,top,320,420,0,0,320,420);
  if(!reduced&&blend<1){
    c.strokeStyle='rgba(161,221,247,.65)';c.lineWidth=1;
    for(let j=0;j<19;j++){
      const x=(j*47+13)%320,y=(j*79+t*163)%458-28;
      c.beginPath();c.moveTo(x,y);c.lineTo(x+(x-160)*.016,y+Math.sin(blend*Math.PI)*17);c.stroke();
    }
  }
  c.restore();
}

export function drawDiveGuides(c,g){
  for(const e of g.enemies){
    if(e.dead||!e.dive||e.t>=DIVE_MARK)continue;
    const d=e.dive;
    c.save();c.globalAlpha=Math.min(.9,(DIVE_MARK-e.t)*4);c.strokeStyle='#493343';c.lineWidth=3;c.setLineDash([6,8]);
    c.beginPath();c.moveTo(e.x+12*d.dx,e.y+12*d.dy);c.lineTo(d.endX,d.endY);c.stroke();
    c.strokeStyle=g.freeze>0?'#9febfc':'#ffab94';c.lineWidth=1;c.stroke();
    c.setLineDash([]);c.fillStyle=g.freeze>0?'#9febfc':'#ffd4a6';
    for(let j=0;j<3;j++){
      const t=.23+j*.24,x=round(e.x+(d.endX-e.x)*t),y=round(e.y+(d.endY-e.y)*t);
      c.fillRect(x-3,y-2,1,3);c.fillRect(x-1,y,3,1);
    }
    c.restore();
  }
}

function chargeRing(c,g,e){
  const progress=1-e.charge/e.chargeSpan;
  const r=round(27-10*progress),n=radialCount(g.stage,e.fleet==='orbit');
  const angle0=Math.PI/2+Math.PI/n+(e.volley%2)*Math.PI/n+(e.dir<0?.11:0);
  c.fillStyle=g.freeze>0?'#a3f2ff':'#ffe09c';
  for(let j=0;j<n;j++){
    const a=angle0+j*TAU/n;
    c.fillRect(round(e.x+Math.cos(a)*r)-1,round(e.y+Math.sin(a)*r)-1,3,2);
  }
  c.strokeStyle=g.freeze>0?'#70bfdf':'#edab62';c.lineWidth=1;
  c.beginPath();c.arc(round(e.x),round(e.y),6+progress*2,-Math.PI/2,-Math.PI/2+progress*TAU);c.stroke();
}
export function drawFleet(c,a,g,e){
  const key='fleet-'+e.fleet,slot=FLEET_TILE[e.kind];
  const x=round(e.x),y=round(e.y);
  c.save();c.translate(x,y);if(e.angle)c.rotate(e.angle);
  if(e.style==='dive'&&e.t<DIVE_COVER){
    c.fillStyle='#dde5de';c.fillRect(-10,-18,1,12);c.fillRect(9,-21,1,14);
    c.fillStyle='#eef2cf';c.fillRect(-4,-30,2,13);c.fillRect(3,-25,2,10);
  }
  if(e.style==='regatta'){
    const tail=e.offset?37:21;
    c.strokeStyle=e.offset?'#d7f1d5':'#86aaad';c.lineWidth=1;
    for(const sign of [-1,1]){
      c.beginPath();c.moveTo(sign*7,-11);c.lineTo(sign*9,-tail+6);c.lineTo(sign*10,-tail);c.stroke();
    }
  }
  c.globalAlpha=.30;frame(c,a[key+'-shadow'],slot,4,6);
  c.globalAlpha=1;frame(c,a[key],slot,0,0);
  if(e.hit>.028){c.globalAlpha=.56;frame(c,a[key+'-flash'],slot,0,0);c.globalAlpha=1;}
  if(e.kind==='plated'){
    if(e.cracked){
      c.strokeStyle='#ffca79';c.lineWidth=2;
      c.beginPath();c.moveTo(-7,-6);c.lineTo(-4,-2);c.lineTo(-6,1);c.lineTo(-1,4);c.stroke();
      c.fillStyle='#fff0b1';c.fillRect(-6,-2,2,2);
    }
    const bar=26,yBar=-19;
    c.fillStyle='#182731';c.fillRect(-14,yBar-1,28,5);
    c.fillStyle=e.cracked?'#ffb16f':'#d1e8da';c.fillRect(-13,yBar,Math.ceil(bar*e.hp/e.maxHp),3);
    c.fillStyle='#42555a';c.fillRect(-1,yBar,1,3);
  }
  c.restore();
  if(e.tell>0){
    const span=round(7-4*e.tell);
    c.fillStyle='#4b3441';c.fillRect(x-span-3,y+9,4,4);c.fillRect(x+span,y+9,4,4);
    c.fillStyle=g.freeze>0?'#b6f7ff':'#ffe9a5';c.fillRect(x-span-2,y+10,2,2);c.fillRect(x+span+1,y+10,2,2);
  }else if(e.openLane){
    c.strokeStyle='#1b3842';c.lineWidth=3;c.beginPath();c.moveTo(x-4,y+16);c.lineTo(x,y+19);c.lineTo(x+4,y+16);c.stroke();
    c.strokeStyle='#a7ffc7';c.lineWidth=1;c.stroke();
  }
  if(e.charge>0)chargeRing(c,g,e);
  if(e.trace>0){
    c.strokeStyle='#ffe2a9';c.lineWidth=1;c.globalAlpha=Math.min(1,e.trace*5);
    c.beginPath();c.arc(x,y,8+(.22-e.trace)*33,0,TAU);c.stroke();c.globalAlpha=1;
  }
}

export function drawIceShot(c,s,frozen){
  const x=round(s.x),y=round(s.y),dir=Math.sign(s.vx);
  c.strokeStyle=s.bounced?'#a479a4':'#7392c4';c.lineWidth=2;
  c.beginPath();c.moveTo(x-4*dir,y-4);c.lineTo(x-7*dir,y-8);c.stroke();
  c.beginPath();c.moveTo(x,y-6);c.lineTo(x+5,y);c.lineTo(x,y+6);c.lineTo(x-5,y);c.closePath();
  c.fillStyle='#512e4c';c.fill();
  c.beginPath();c.moveTo(x,y-4);c.lineTo(x+3,y);c.lineTo(x,y+4);c.lineTo(x-3,y);c.closePath();
  c.fillStyle=frozen?'#9de8fc':s.bounced?'#ff92b3':'#efb6ff';c.fill();
  c.fillStyle='#fff8dc';c.fillRect(x-1,y-2,2,4);c.lineWidth=1;
}

export function drawHostileMissile(c,s,ice){
  const shard=s.kind==='shard',gold=s.fuse!=null;
  c.save();c.translate(round(s.x),round(s.y));c.rotate(s.angle);
  if(shard){
    c.fillStyle='#593247';c.fillRect(-4,-2,8,4);
    c.fillStyle=ice?'#bcf3ff':'#ffd88e';c.fillRect(-3,-1,6,2);c.fillRect(1,-2,2,4);
  }else{
    c.fillStyle='#482c43';c.fillRect(-6,-2,12,5);c.fillRect(-3,-4,4,9);
    c.fillStyle=ice?'#72c8df':gold?'#ffa943':'#ff788a';c.fillRect(-3,-2,7,5);c.fillRect(-3,-3,2,7);
    c.fillStyle=ice?'#e9fdff':'#fff4c7';c.fillRect(2,-1,4,3);
    c.fillStyle=ice?'#a3efff':'#ffb36a';c.fillRect(-7,0,4,1);
    if(gold){c.fillStyle='#fff2ac';c.fillRect(-2,-2,2,1);c.fillRect(-2,2,2,1);}
  }
  c.restore();
}
