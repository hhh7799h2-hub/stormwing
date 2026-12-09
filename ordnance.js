import {breakField} from './challenges.js';
import {DIVE_COVER} from './fleets.js';
import {upgradeAt,blastRadius,arcReach} from './upgrades.js';
const UP=-Math.PI/2;
const dist2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
const active=t=>t&&!t.dead&&t.hp>0&&t.y>-9&&!(t.style==='dive'&&t.t<DIVE_COVER);
const allTargets=g=>g.boss?[...g.enemies,g.boss]:g.enemies;
const closest=(targets,point)=>targets.reduce((best,t)=>!best||dist2(t,point)<dist2(best,point)?t:best,null);
function enemyInFront(g,p,side=0) {
  const choices=allTargets(g).filter(t=>active(t)&&t.y<p.y+18);
  const onSide=side?choices.filter(t=>(t.x-p.x)*side>3):choices;
  return closest(onSide.length?onSide:choices,p);
}
function steer(p,t,dt,turn,speed) {
  const wanted=Math.atan2(t.y-p.y,t.x-p.x);
  const diff=Math.atan2(Math.sin(wanted-p.angle),Math.cos(wanted-p.angle));
  p.angle+=Math.max(-turn*dt,Math.min(turn*dt,diff));
  p.vx=Math.cos(p.angle)*speed;p.vy=Math.sin(p.angle)*speed;
}
function remember(p,limit=4) {
  p.trail.unshift({x:p.x,y:p.y});
  if(p.trail.length>limit)p.trail.pop();
}
const shot=(kind,x,y,angle,speed,damage)=>({
  kind,x,y,angle,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,damage,age:0,dead:false
});

export function fireSupport(g,dt){
  if(!g.missileRank)return;
  g.supportClock-=dt;
  if(g.supportClock>0)return;
  const rank=g.missileRank,h=g.hero;
  g.supportClock=rank===1?.83:.73;
  const offsets=rank===1?[-1,1]:[-1.45,-.65,.65,1.45];
  for(const offset of offsets){
    const m=shot('escort',h.x+offset*11,h.y+2,UP+offset*.47,228,rank===1?4.2:5.9);
    m.side=Math.sign(offset);m.rank=rank;m.trail=[];m.target=enemyInFront(g,m,m.side);
    g.shots.push(m);
  }
}

const periods={spread:.177,laser:.195,homing:.31,arc:.226,whip:.29};
function fireBank(g,p,followUp=false){
  const h=g.hero,w=g.weapon;
  const primary={spread:3+2*p.bank,laser:1+p.bank,homing:2+p.bank,arc:1+Math.floor(p.bank/2)};
  const count=followUp?p.echo:primary[w];
  const early=Math.min(5,p.level-1),late=Math.max(0,p.level-6);
  for(let i=0;i<count;i++){
    const j=i-(count-1)/2,edge=Math.abs(j),scale=followUp?.68:1;
    let s;
    if(w==='spread'){
      const angle=UP+j*Math.min(.14,1.12/Math.max(1,count-1));
      s=shot(w,h.x+j*2.4,h.y-14+edge*1.3,angle,337,(1.10+early*.80+late*.19)*scale/(1+edge*.065));
      if(edge<1&&p.core){
        s.core=p.core;s.width=2+p.core*.63;s.struck=new Set();s.pierces=1+p.core;
      }
    }else if(w==='laser'){
      s=shot(w,h.x+j*8,h.y-14+edge*1.7,UP,476,(2.75+early*.99+late*.46)*scale/(1+edge*.30));
      s.width=2+p.core;s.struck=new Set();
    }else if(w==='homing'){
      const side=Math.sign(j);
      s=shot(w,h.x+j*4.1,h.y-6,UP+side*.27+j*.17,220,(2.10+early*.69+late*.33)*scale/(1+edge*.1));
      s.side=side;s.trail=[];s.blast=blastRadius(p);s.target=enemyInFront(g,s,side);
    }else if(w==='arc'){
      s=shot(w,h.x+j*9,h.y-12,UP,318,(2.6+early*1.25+late*.76)*scale/(1+edge*.10));
      s.links=1+p.bank;s.reach=arcReach(p);s.core=p.core;s.width=2+p.core*.68;
    }else return;
    s.echo=followUp;g.shots.push(s);
  }
}
export function fireWeapon(g){
  if(g.weapon!=='whip'){
    const p=upgradeAt(g.power);
    fireBank(g,p);
    if(p.echo)g.gunEcho={weapon:g.weapon,profile:p,left:periods[g.weapon]*.48};
  }
  return periods[g.weapon];
}
export function advanceGunEcho(g,dt){
  const echo=g.gunEcho;
  if(!echo)return;
  if(echo.weapon!==g.weapon||!['wave','boss'].includes(g.phase)){g.gunEcho=null;return;}
  echo.left-=dt;
  if(echo.left<=0){g.gunEcho=null;fireBank(g,echo.profile,true);}
}

function damage(g,t,amount) {
  if(!active(t))return;
  if(t===g.boss){g.hitBoss(amount);return;}
  g.hitEnemy(t,amount);
}
function contact(p,t,g) {
  if(t===g.boss){
    const dx=(p.x-t.x)/(t.r+(p.width||1));
    const dy=(p.y-t.y)/(t.ry||21);
    return dx*dx+dy*dy<1;
  }
  return dist2(p,t)<(t.r+(p.width||2))**2;
}
function arcChain(g,bolt,target) {
  const visited=new Set([target]);
  const path=[{x:bolt.x,y:bolt.y+12},{x:target.x,y:target.y}];
  let last=target;
  damage(g,target,bolt.damage);
  for(let i=0;i<bolt.links&&g.phase!=='clear';i++){
    const next=closest(allTargets(g).filter(t=>active(t)&&!visited.has(t)),last);
    if(!next||dist2(last,next)>bolt.reach**2)break;
    path.push({x:next.x,y:next.y});visited.add(next);last=next;
    damage(g,next,bolt.damage*Math.pow(.78,i+1));
  }
  g.effects.push({kind:'arc',path,life:.19,max:.19});
}
export function moveFriendlyShots(g,dt) {
  for(const p of g.shots){
    p.age+=dt;
    if(p.kind==='homing'||p.kind==='escort'){
      remember(p,p.kind==='escort'?7:4);
      if(!active(p.target)||p.target.y>p.y+30)p.target=enemyInFront(g,p,p.side);
      if(p.target)steer(p,p.target,dt,p.kind==='escort'?5.2:4.0,p.kind==='escort'?272:225);
      else {p.angle+=(UP-p.angle)*Math.min(1,dt*3.8);p.vx=Math.cos(p.angle)*218;p.vy=Math.sin(p.angle)*218;}
    }
    p.x+=p.vx*dt;p.y+=p.vy*dt;
    if(p.y<-18||p.y>435||p.x<-18||p.x>338||p.age>2.25){p.dead=true;continue;}
    for(const target of allTargets(g)){
      if(!active(target)||!contact(p,target,g)||p.struck?.has(target.id))continue;
      if(p.kind==='arc')arcChain(g,p,target);
      else damage(g,target,p.damage);
      if(p.kind==='escort'){
        g.effects.push({kind:'spark',x:p.x,y:p.y,color:'#9cffee',life:.18,max:.18});
        for(const other of g.enemies)if(other!==target&&active(other)&&dist2(other,p)<(23+p.rank*5)**2)damage(g,other,p.damage*.55);
      }
      if(p.kind==='homing'&&p.blast){
        for(const other of g.enemies)if(other!==target&&active(other)&&dist2(other,p)<(p.blast+other.r*.4)**2)damage(g,other,p.damage*.52);
        g.effects.push({kind:'impactRing',x:p.x,y:p.y,r:p.blast,life:.15,max:.15});
      }
      if(p.pierces){
        p.struck.add(target.id);
        if(p.struck.size>=p.pierces){p.dead=true;break;}
      }else if(p.kind==='laser'){
        p.struck.add(target.id);
        g.effects.push({kind:'spark',x:p.x,y:p.y,color:'#b9ffff',life:.10,max:.10});
      }else{
        if(p.kind==='homing')g.effects.push({kind:'spark',x:p.x,y:p.y,color:'#e2ed9c',life:.14,max:.14});
        p.dead=true;break;
      }
      if(g.phase==='clear')break;
    }
    if(g.phase==='clear')break;
  }
  g.shots=g.shots.filter(p=>!p.dead);
  g.enemies=g.enemies.filter(e=>!e.dead);
}

export function launchPayload(g) {
  if(g.mode!=='play'||!['wave','boss'].includes(g.phase)||g.bombs<=0||g.bombLock>0)return false;
  const kind=g.payload,h=g.hero,rank=g.bombRank;
  breakField(g);g.lances=[];g.beacons=[];
  g.bombs--;g.bombLock=kind==='frost'?1.05:.78;
  g.hero.grace=Math.max(g.hero.grace,kind==='seeker'?1.55:1.10);
  if(kind==='shock'){
    g.shake=.22;g.enemyShots=[];
    g.effects.push({kind:'shock',x:h.x,y:h.y,life:.88,max:.88,rank});
    for(const e of g.enemies)if(active(e)){
      if(e.kind==='plated')g.hitEnemy(e,[31,53,80][rank]);
      else g.destroy(e);
    }
    g.enemies=g.enemies.filter(e=>!e.dead);
    if(g.boss?.y>0)g.hitBoss([27,49,76][rank]);
  }else if(kind==='frost'){
    g.freeze=[3,3.5,4.0][rank];
    g.effects.push({kind:'frost',x:h.x,y:h.y,life:.8,max:.8,rank});
    for(const e of g.enemies)damage(g,e,4.6+rank*3.4);
    if(g.boss?.y>0)g.hitBoss([12,25,41][rank]);
  }else{
    g.enemyShots=g.enemyShots.filter(s=>dist2(s,h)>(65+14*rank)**2);
    const total=6+2*rank;
    g.salvos.push({left:total,total,rank,timer:0});
  }
  g.emit('bomb',kind);
  return true;
}
function launchSeeker(g,index,rank){
  const h=g.hero,side=index%2?-1:1;
  const scored=allTargets(g).filter(active).sort((a,b)=>a.x-b.x);
  const tgt=scored.length?scored[index%scored.length]:null;
  g.seekers.push({x:h.x+side*7,y:h.y-5,angle:UP+side*.62,vx:0,vy:-150,tgt,
    dest:{x:tgt?tgt.x:[54,255,104,212,144,177][index%6],y:tgt?tgt.y:76+(index%3)*32},
    age:0,rank,trail:[],dead:false});
}
function detonate(g,m){
  m.dead=true;
  g.effects.push({kind:'burst',x:m.x,y:m.y,life:.30,max:.30,rank:m.rank});
  g.explode(m.x,m.y,11);
  g.enemyShots=g.enemyShots.filter(s=>dist2(s,m)>(47+m.rank*8)**2);
  for(const t of allTargets(g)){
    if(active(t)&&dist2(t,m)<(43+m.rank*8+(t.r||10)*.55)**2)damage(g,t,t===g.boss?7+m.rank*1.6:10+m.rank*3);
  }
  g.emit('burst');
}
export function advancePayloads(g,dt){
  for(const volley of g.salvos){
    volley.timer-=dt;
    if(volley.timer<=0 && volley.left>0){launchSeeker(g,volley.total-volley.left,volley.rank);volley.left--;volley.timer+=.115;}
  }
  g.salvos=g.salvos.filter(v=>v.left>0);
  for(const m of g.seekers){
    if(g.phase==='clear')break;
    m.age+=dt;remember(m,8);
    if(m.tgt&&!active(m.tgt))m.tgt=enemyInFront(g,m);
    if(m.tgt)m.dest={x:m.tgt.x,y:m.tgt.y};
    steer(m,m.dest,dt,7.5,238+Math.min(150,m.age*215));
    m.x+=m.vx*dt;m.y+=m.vy*dt;
    if(dist2(m,m.dest)<13**2||m.age>=1.55)detonate(g,m);
  }
  g.seekers=g.seekers.filter(m=>!m.dead);
}
