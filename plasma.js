import {DIVE_COVER} from './fleets.js';
import {upgradeAt,whipHz,whipLocks,whipRange} from './upgrades.js';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const valid=e=>e&&!e.dead&&e.hp>0&&!e.shield&&e.y>=0&&e.y<423&&!(e.style==='dive'&&e.t<DIVE_COVER);

function locksFor(g,beam,profile,targets){
  const result=[],limit=whipLocks(profile);
  let anchor=g.hero;
  for(let i=0;i<limit;i++){
    const reach=i===0?whipRange(profile):84+profile.bank*9;
    const fits=t=>valid(t)&&!result.includes(t)&&t.y<g.hero.y+15&&distance(anchor,t)<=reach;
    let pick=beam.locks[i];
    if(!fits(pick)||i>0&&result[i-1]!==beam.locks[i-1]){
      let best=Infinity;pick=null;
      for(const t of targets){
        if(!fits(t))continue;
        const cost=distance(anchor,t)+Math.abs(anchor.x-t.x)*(i===0?.63:.1);
        if(cost<best){best=cost;pick=t;}
      }
    }
    if(!pick)break;
    result.push(pick);anchor=pick;
  }
  return result;
}

// The muzzle stays attached to the ship. The rest of the cable trails changing
// anchors and bows into turns. These same segments are the collision geometry.
function layCable(g,b,p,dt){
  const muzzle={x:g.hero.x,y:g.hero.y-13},pins=b.pins;
  const destinations=b.locks.length?b.locks:[{x:muzzle.x-g.hero.bank*18,y:Math.max(-12,muzzle.y-whipRange(p))}];
  const points=[muzzle];
  const ease=1-Math.exp(-dt*12);
  for(let i=0;i<destinations.length;i++){
    const start=points[points.length-1],dest=destinations[i];
    const end=pins[i]||(pins[i]={x:start.x,y:start.y});
    end.x+=(dest.x-end.x)*ease;end.y+=(dest.y-end.y)*ease;
    const dx=end.x-start.x,dy=end.y-start.y,length=Math.max(1,Math.hypot(dx,dy));
    const nx=-dy/length,ny=dx/length;
    const bend=i===0?-dx*.35-g.hero.bank*Math.min(length*.3,42):Math.sin(i*2+b.time*4)*Math.min(length*.15,13);
    const steps=Math.max(2,Math.ceil(length/10));
    for(let j=1;j<=steps;j++){
      const t=j/steps,envelope=Math.sin(t*Math.PI);
      const bow=envelope*(bend*(1-t)+Math.sin(b.time*5.5-t*7+i)*2.7);
      points.push({x:start.x+dx*t+nx*bow,y:start.y+dy*t+ny*bow});
    }
  }
  pins.length=destinations.length;b.points=points;
}
function touches(points,t,width){
  const rx=t.r+width,ry=(t.ry||t.r)+width;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],ax=(a.x-t.x)/rx,ay=(a.y-t.y)/ry;
    const dx=(b.x-a.x)/rx,dy=(b.y-a.y)/ry;
    const u=Math.max(0,Math.min(1,-(ax*dx+ay*dy)/(dx*dx+dy*dy||1)));
    if((ax+dx*u)**2+(ay+dy*u)**2<=1)return true;
  }
  return false;
}

export function advanceWhip(g,dt){
  if(g.weapon!=='whip'||(g.phase!=='wave'&&g.phase!=='boss')){
    g.whip=null;return;
  }
  const b=g.whip||(g.whip={points:[],pins:[],locks:[],contacts:[],nextHit:new WeakMap(),time:0,pulse:1});
  const p=upgradeAt(g.power),targets=g.boss?[...g.enemies,g.boss]:g.enemies;
  b.time+=dt;b.pulse=Math.min(1,b.pulse+dt);
  b.locks=locksFor(g,b,p,targets);
  layCable(g,b,p,dt);
  const contacts=[],width=2.4+p.core*1.28;
  for(const t of targets){
    if(!valid(t)||(b.nextHit.get(t)||0)>b.time||!touches(b.points,t,width))continue;
    b.nextHit.set(t,b.time+1/whipHz(p)-1e-6);
    contacts.push({x:t.x,y:t.y});
    const damage=3.25+(p.level-1)*.73+p.core*.57;
    if(t===g.boss)g.hitBoss(damage);else g.hitEnemy(t,damage);
    if(g.phase!=='wave'&&g.phase!=='boss'){g.whip=null;return;}
  }
  if(contacts.length){b.contacts=contacts;b.pulse=0;}
  else if(b.pulse>.16)b.contacts=[];
}
