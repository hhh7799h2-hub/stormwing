import {STAGES,WEAPONS,PAYLOADS,weaponKeys,payloadKeys,kitKey} from './campaign.js';
import {fireWeapon,fireSupport,advanceGunEcho,moveFriendlyShots,launchPayload,advancePayloads} from './ordnance.js';
import {fireBarrage} from './barrages.js';
import {SPECIALS,specialAt,bombCapacity,beginField,advanceField,advanceLances,specialVolley} from './challenges.js';
import {ORBIT_ENTRY,DIVE_COVER,queueSignature,enterOrbit,scheduleSpecials,queueOrbitalFlight,orbitalEscorts,advanceDive,advanceLauncher,splitMissile} from './fleets.js';
import {queueFormation,signalFormation,moveFormationEnemy,rebound} from './formations.js';
import {PRESSURE,difficultyAt,queueFlanks,moveFlank,advanceBeacons} from './pressure.js';
import {MAX_POWER,POWER_TIMES,SHIELD_TIMES,departurePower,upgradeLabel} from './upgrades.js';
import {advanceWhip} from './plasma.js';
export {STAGES};
export const WIDTH=320, HEIGHT=420;
export const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const squareDistance = (a, b) => (a.x-b.x)**2 + (a.y-b.y)**2;
const bodies = {
  scout:{hp:2,growth:.31,r:9,points:120},wing:{hp:3,growth:.44,r:11,points:190},
  gunner:{hp:8,growth:1.53,r:14,points:430},ace:{hp:4,growth:.72,r:10,points:270},
  signature:{hp:5,growth:.82,r:12,points:350},
  plated:{hp:25,growth:4.25,r:19,points:940},radial:{hp:13,growth:2.22,r:16,points:710}
};

export class Flight {
  constructor(onEvent=()=>{}, random=Math.random) {
    this.emit=onEvent;
    this.random=random;
    this.reset();
    this.mode='title';
  }
  reset(stage=0,weapon='spread',payload='shock') {
    this.mode='play';
    this.stage=clamp(Math.trunc(Number(stage))||0,0,STAGES.length-1);
    this.startStage=this.stage;
    this.weapon=kitKey(WEAPONS,weapon,'spread');
    this.payload=kitKey(PAYLOADS,payload,'shock');
    this.score=0;
    this.lives=3;
    this.bombs=3;
    this.power=departurePower(this.stage);
    this.missileRank=0;this.bombRank=0;
    this.clock=0;
    this.kills=0;
    this.serial=0;
    this.hero={x:160,y:340,bank:0,grace:1.65,shield:0,fire:0.1};
    this.prepareStage();
  }
  prepareStage() {
    this.stageTime=0;
    // A worn-down squad gets more time between formations on the Hell approach.
    // Snapshot on entry so taking a hit during the battle never changes its tempo.
    this.arrivalDelay=this.stage===9?(3-this.lives)*.70:0;
    this.phase='wave';
    this.phaseTime=0;
    this.nextWave=0.65;
    this.nextFlank=this.stage===0?4.4:2.5;this.flankPass=0;
    this.nextBeacon=5.75;this.beaconPass=0;this.beacons=[];
    this.cellIndex=0;this.shieldIndex=0;this.recovery=0;
    this.whip=null;this.gunEcho=null;
    this.wave=0;this.platedIndex=0;this.radialIndex=0;
    this.formationCue=null;
    this.orbit=false;this.orbitTime=0;this.orbitWave=0;
    this.scroll=320;
    this.nextSupply=1.95;
    this.encounter='sector';this.checkpoint=null;this.field=null;this.fieldIndex=0;this.lances=[];
    this.supportClock=.4;this.specialCrate=false;
    this.supplyCount=0;
    this.enemies=[];
    this.enemyShots=[];
    this.shots=[];
    this.items=[];
    this.pending=[];
    this.particles=[];
    this.popups=[];
    this.bombLock=0;
    this.freeze=0;
    this.seekers=[];
    this.salvos=[];
    this.effects=[];
    this.message=null;
    this.shake=0;
    this.boss=null;
  }
  arrivalSpacing(){
    return 1+this.arrivalDelay*Math.max(0,1-this.stageTime/90);
  }
  start(stage=0,weapon=this.weapon,payload=this.payload) {
    this.reset(stage,weapon,payload);
    this.emit('start');
  }
  retry() {
    const saved=this.checkpoint;
    if(!saved){this.start(this.stage,this.weapon,this.payload);return;}
    this.reset(this.stage,saved.weapon,saved.payload);
    this.startStage=saved.startStage;this.score=saved.score;this.kills=saved.kills;
    this.power=Math.min(MAX_POWER,saved.power);this.missileRank=saved.missileRank;this.bombRank=saved.bombRank;
    this.bombs=2;
    this.emit('start');this.startIntercept(saved.encounter,saved);
  }
  pause() {
    if(this.mode!=='play') return;
    this.mode='pause';
    this.emit('pause');
  }
  resume() {
    if(this.mode!=='pause') return;
    this.mode='play';
    this.emit('resume');
  }
  attract(stage=0,weapon=this.weapon,payload=this.payload) {
    this.reset(stage,weapon,payload);
    this.mode='title';
    this.emit('title');
  }
  step(dt, input={}) {
    if(this.mode==='title') {
      this.clock+=dt;
      this.scroll=320+Math.sin(this.clock*.16)*12;
      return;
    }
    if(this.mode!=='play') return;
    this.clock+=dt;
    this.phaseTime+=dt;
    this.stageTime+=dt;
    if(this.orbit)this.orbitTime+=dt;
    const level=STAGES[this.stage];
    this.scroll+=dt*level.speed*(this.phase==='boss'?0.6:1);
    this.shake=Math.max(0,this.shake-dt);
    this.bombLock=Math.max(0,this.bombLock-dt);
    this.freeze=Math.max(0,this.freeze-dt);
    this.recovery=Math.max(0,this.recovery-dt);
    this.hero.shield=Math.max(0,this.hero.shield-dt);
    if(this.message)this.message.life-=dt;
    if(this.formationCue&&this.freeze<=0)this.formationCue.left-=dt;
    for(const fx of this.effects)fx.life-=dt;
    this.effects=this.effects.filter(fx=>fx.life>0);
    this.moveHero(dt,input);
    if(this.phase==='wave') {
      if(this.stageTime>=level.length) this.startWarning();
      else {
        if(this.stage===9&&!this.orbit&&this.stageTime>=ORBIT_ENTRY)enterOrbit(this);
        scheduleSpecials(this);
        const pressure=PRESSURE[this.stage];
        const spacing=this.arrivalSpacing();
        if(this.stageTime>=this.nextFlank){
          if(this.stage<8||(!this.field&&!this.lances.length&&this.recovery<=0))queueFlanks(this);
          this.nextFlank+=pressure.flank*spacing;
        }
        if(this.stageTime>=this.nextWave) {
          this.queueWave();
          this.nextWave+=(pressure.wave+((this.orbit?.07:0)-(this.wave%3)*.065)*pressure.interval)*spacing;
        }
        if(this.stageTime>=level.fieldTimes[this.fieldIndex] && !this.field){
          this.fieldIndex++;beginField(this);
        }
        while(this.pending.length && this.pending[0].at<=this.stageTime) this.spawn(this.pending.shift());
        if(this.stageTime>=POWER_TIMES[this.stage][this.cellIndex]){
          this.cellIndex++;
          if(this.stage<=1)this.courier('power');
          else this.drop('power',clamp(this.hero.x,28,292),-6);
        }
        if(this.stageTime>=SHIELD_TIMES[this.stage][this.shieldIndex]){
          this.shieldIndex++;
          this.courier('shield');
        }
        if(this.stageTime>=this.nextSupply) {
          this.supply();
          this.supplyCount++;
          this.nextSupply+=[5.6,5.8,6.1,7.2][(this.supplyCount-1)%4];
        }
      }
    } else if(this.phase==='warning' && this.phaseTime>=2.1) this.spawnBoss();
    else if(this.phase==='intercept' && this.phaseTime>=3.25) this.spawnBoss();
    else if(this.phase==='clear' && this.phaseTime>=2.6) {
      if(this.stage===STAGES.length-1) {
        this.mode='won';
        this.emit('won');
      } else {
        this.stage++;
        this.bombs=Math.min(bombCapacity(this.bombRank),this.bombs+1);
        this.prepareStage();
        this.hero.grace=1.4;
        this.emit('stage');
      }
      return;
    }
    this.moveItems(dt);
    advanceField(this,dt);
    if(this.mode!=='play')return;
    advanceBeacons(this,dt);
    advanceLances(this,dt);
    if(this.mode!=='play')return;
    if(this.freeze<=0){this.moveEnemies(dt);this.moveBoss(dt);}
    if(this.phase==='boss'&&this.encounter!=='sector'&&!this.specialCrate&&this.boss?.phaseLevel>=2&&!this.boss.shield&&!this.field){
      this.specialCrate=true;this.courier('reserve');this.emit('eliteSupply');
    }
    advancePayloads(this,dt);
    moveFriendlyShots(this,dt);
    advanceWhip(this,dt);
    this.moveHostileShots(dt);
    if(this.mode!=='play')return;
    for(const p of this.particles) {p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.exp(-dt*2);p.vy+=dt*20;p.life-=dt;}
    this.particles=this.particles.filter(p=>p.life>0);
    for(const p of this.popups) {p.life-=dt;p.y-=dt*17;}
    this.popups=this.popups.filter(p=>p.life>0);
  }
  moveHero(dt, input) {
    const h=this.hero;
    const old=h.x;
    if(input.target) {
      const dx=input.target.x-h.x,dy=input.target.y-h.y;
      const ratio=Math.min(1,dt*720/Math.max(1,Math.hypot(dx,dy)));
      h.x+=dx*ratio;h.y+=dy*ratio;
    } else {
      const dx=input.dx||0,dy=input.dy||0;
      const v=(input.focus?86:174)*dt/(Math.hypot(dx,dy)||1);
      h.x+=dx*v;h.y+=dy*v;
    }
    h.x=clamp(h.x,14,WIDTH-14);h.y=clamp(h.y,25,HEIGHT-18);
    const bank=clamp((h.x-old)/Math.max(dt,0.001)/165,-1,1);
    h.bank+=(bank-h.bank)*Math.min(1,dt*10);
    h.grace=Math.max(0,h.grace-dt);
    h.fire-=dt;
    advanceGunEcho(this,dt);
    if(this.phase==='wave'||this.phase==='boss')fireSupport(this,dt);
    if(h.fire<=0 && this.phase!=='clear' && this.phase!=='intercept') {
      h.fire+=fireWeapon(this);
      this.emit('fire',this.weapon);
    }
    if(this.phase==='clear'||this.phase==='intercept') h.fire=0;
  }
  queueEnemy(kind,x,delay,style='glide',dir=1,featured=false,offset=0){
    const plan={kind,x,at:this.stageTime+delay,style,dir,featured,offset,fleet:this.orbit?'orbit':this.stage+1};
    const index=this.pending.findIndex(other=>other.at>plan.at);
    if(index===-1)this.pending.push(plan);else this.pending.splice(index,0,plan);
  }
  queueWave() {
    const n=this.wave++, order=STAGES[this.stage].waves, type=order[n%order.length];
    if(this.orbit){queueOrbitalFlight(this);return;}
    if(n===0){
      queueSignature(this,true);
      if(this.stage===1)signalFormation(this,1);
      return;
    }
    if(queueFormation(this,n))return;
    if(n%5===4)queueSignature(this,false);
    const tx=[157,80,238,127,188,100][(n+this.stage)%6];
    const push=(...args)=>this.queueEnemy(...args);
    if(type===0) {
      for(let j=-2;j<=2;j++) push(j===0 && n>0?'ace':'scout',tx+j*25,.09*Math.abs(j),'glide',n%2?1:-1,j===0,j*.22);
    } else if(type===1) {
      const dir=(n+this.stage)%2?1:-1;
      for(let j=0;j<4;j++) push(j===2?'wing':'scout',dir===1?24:296,j*.32,'sweep',dir,false,j*.2);
    } else if(type===2) {
      push('gunner',tx,0,'heavy',1,true);
      push('wing',tx-45,.2,'glide',-1);push('wing',tx+45,.2,'glide',1);
    } else if(type===3) {
      for(let j=0;j<3;j++) {
        push('scout',32+j*9,j*.27,'arc',1);push('scout',288-j*9,j*.27,'arc',-1);
      }
    } else if(type===4) {
      for(let j=-1;j<=1;j++) push(j===0?'gunner':'ace',clamp(tx+j*44,20,300),Math.abs(j)*.27,j===0?'heavy':'glide',j||1,j===0);
    } else if(type===5) {
      const dir=(n+this.stage)%2===1?-1:1;
      for(let j=0;j<5;j++)push(j===4?'ace':'wing',dir===1?38:282,.25*j,'sweep',dir,false,j*.18);
    } else if(type===6) {
      for(const side of [-1,1])for(let j=0;j<3;j++)push(j===1?'wing':'scout',160+side*(66+j*13),j*.24,'weave',-side,j===1,j*.18);
    } else {
      for(let j=0;j<4;j++)push(j===3?'ace':'wing',clamp(tx-42+j*28,22,298),j*.19,'hook',j%2?-1:1,j===3,j*.32);
    }
    if(this.stage>=1 && (n%3===1 || (this.stage>=7&&n%3===0))){
      const side=n%2?1:-1;
      push('ace',side>0?18:302,.44,'weave',side,false,0);
      if(this.stage>=6)push('wing',side>0?293:27,.58,'hook',-side,false,.4);
    }
  }
  spawn(plan) {
    const body=bodies[plan.kind];
    const fleet=plan.fleet??(this.orbit?'orbit':this.stage+1);
    const pressure=PRESSURE[this.stage];
    const baseHp=body.hp+Math.floor(pressure.tier*body.growth)+(fleet==='orbit'?(plan.kind==='plated'?15:2):0);
    const hp=Math.round(baseHp*difficultyAt(this.stage).hull);
    const e={...plan,fleet,y:-23,x:plan.x,origin:plan.x,t:0,id:this.serial++,angle:0,
      hp,maxHp:hp,r:body.r,points:body.points,cool:(.96-pressure.tier*.015+this.random()*.47)*pressure.interval*this.arrivalSpacing(),hit:0,dead:false};
    if(plan.kind==='radial'){
      Object.assign(e,{salvos:this.stage<4?1:2,volley:0,charge:0,chargeSpan:this.stage<4?1.06:.79,reload:1.03,trace:0});
    }
    if(plan.kind==='plated')e.cracked=false;
    this.enemies.push(e);
  }
  moveEnemies(dt) {
    const pressure=PRESSURE[this.stage],tier=pressure.tier,speed=1+tier*.039;
    const interval=pressure.interval*this.arrivalSpacing();
    for(const e of this.enemies) {
      if(e.dead)continue;
      e.t+=dt;e.hit=Math.max(0,e.hit-dt);
      if(e.style==='dive'){advanceDive(this,e,dt);if(e.y>HEIGHT+26)e.dead=true;continue;}
      if(e.style==='flank'){moveFlank(this,e,dt);continue;}
      if(e.kind==='radial'){advanceLauncher(this,e,dt);continue;}
      if(moveFormationEnemy(this,e,dt))continue;
      if(e.style==='starCross'){
        e.x=e.origin+e.dir*(e.t*47+22*Math.sin(e.t*1.8+(e.offset||0)));e.y+=dt*83;
      }else if(e.style==='starFan'){
        e.x=e.origin+(e.offset||0)*Math.min(38,e.t*14)+Math.sin(e.t*2.05)*10;e.y+=dt*(e.kind==='signature'?91:82);
      }else if(e.kind==='plated'){
        e.x=clamp(e.origin+Math.sin(e.t*.93)*21,24,296);
        e.y+=dt*(e.t<1.55?77:e.t<6.4?13:69);
      }else if(e.style==='sweep') {
        e.x=e.origin+e.dir*(e.t*33+21*Math.sin(e.t*1.75));
        e.y+=49*speed*dt;
      } else if(e.style==='arc') {
        e.x=e.origin+e.dir*38*(1-Math.cos(e.t*1.4));
        e.y+=63*speed*dt;
      } else if(e.style==='weave'){
        e.x=e.origin+e.dir*(34+32*Math.sin(e.t*1.65-1.35+(e.offset||0)));
        e.y+=dt*56*speed;
      } else if(e.style==='hook'){
        e.x=e.origin+e.dir*31*Math.sin(Math.min(3.6,e.t)*1.26);
        e.y+=dt*(e.t>2&&e.t<3.1?18:63)*speed;
      } else if(e.style==='heavy') {
        e.x=clamp(e.origin+Math.sin(e.t*1.2)*22,18,302);
        e.y+=dt*(e.t<1.25?70:e.t<5.4?13:60)*speed;
      } else {
        e.x=clamp(e.origin+e.dir*Math.sin(e.t*1.65+(e.offset||0))*17,12,308);
        e.y+=dt*(e.kind==='ace'?65:54)*speed;
      }
      e.cool-=dt;
      if(e.cool<=0 && e.y>14 && e.y<this.hero.y-36 && this.phase!=='clear' && this.phase!=='warning') {
        const heavy=e.kind==='gunner'||e.kind==='plated';
        e.cool=((heavy?1.66:2.20)-tier*.05+this.random()*.36+(this.stage===0?.27:0))*interval;
        const aim=Math.atan2(this.hero.y-e.y,this.hero.x-e.x);
        const velocity=68+tier*3.6;
        let angles=[0];
        if(this.stage===0&&heavy)angles=e.cracked?[0]:[-.18,.18];
        else if(e.kind==='plated')angles=e.cracked?[-.17,.17]:[-.31,0,.31];
        else if(e.kind==='gunner')angles=tier>=7?[-.44,-.22,0,.22,.44]:[-.27,0,.27];
        else if(e.kind==='ace'||e.kind==='signature')angles=tier>=7?[-.20,0,.20]:[-.12,.12];
        for(const a of angles)this.hostile(e.x,e.y+8,aim+a,velocity+(e.fleet==='orbit'?14:e.kind==='ace'?8:0));
      }
      if(Math.abs(e.x-160)>194 || e.y>HEIGHT+22)e.dead=true;
    }
  }
  hostile(x,y,angle,speed,large=false,fieldShot=false) {
    if(this.stage>=8&&!fieldShot&&(this.field||this.recovery>0))return null;
    if(this.enemyShots.length>=180+this.stage*13)return null;
    const v=speed*PRESSURE[this.stage].velocity;
    const shot={x,y,vx:Math.cos(angle)*v,vy:Math.sin(angle)*v,r:large?4:3,large,dead:false};
    this.enemyShots.push(shot);return shot;
  }
  startWarning() {
    this.phase='warning';this.phaseTime=0;
    this.whip=null;this.gunEcho=null;
    this.pending=[];this.enemies=[];this.enemyShots=[];this.field=null;this.lances=[];this.beacons=[];
    this.emit('warning');
  }
  startIntercept(encounter,saved=null){
    this.encounter=encounter;this.phase='intercept';this.phaseTime=0;
    if(encounter==='final')enterOrbit(this,false);
    this.checkpoint=saved||{encounter,startStage:this.startStage,score:this.score,kills:this.kills,
      power:this.power,weapon:this.weapon,payload:this.payload,missileRank:this.missileRank,bombRank:this.bombRank};
    this.boss=null;this.field=null;this.lances=[];this.beacons=[];this.enemies=[];this.enemyShots=[];
    this.shots=[];this.whip=null;this.gunEcho=null;this.seekers=[];this.salvos=[];this.freeze=0;this.items=[];this.bombLock=0;
    this.hero.grace=Math.max(this.hero.grace,1.5);
    const rank=SPECIALS[encounter].supply;
    this.courier('rack',rank,-1);this.courier('warhead',rank,1,.44);
    if(this.lives===1)this.courier('repair',null,0,.9);
    this.emit('eliteWarning',encounter);
  }
  spawnBoss() {
    this.phase='boss';this.phaseTime=0;
    this.enemies=[];this.enemyShots=[];
    const spec=SPECIALS[this.encounter]||STAGES[this.stage];
    const hp=Math.round(spec.armor*difficultyAt(this.stage).bossHull);
    this.boss={id:this.serial++,x:160,y:-44,t:0,hp,max:hp,cool:2.2,count:0,r:spec.r,ry:spec.ry||21,
      name:this.encounter==='sector'?spec.boss:spec.name,sprite:spec.sprite||'boss-'+(this.stage+1),phaseLevel:1,shield:false,retryField:0,hit:0,angry:false,escortsSent:0,escortTime:7};
    this.emit('boss');
  }
  moveBoss(dt) {
    const b=this.boss;
    if(!b)return;
    b.t+=dt;b.hit=Math.max(0,b.hit-dt);
    const stage=STAGES[this.stage];
    const elite=this.encounter!=='sector';
    b.y=Math.min(75,b.y+dt*56);
    if(b.y>=75){
      const lateral=elite?Math.sin((b.t-2.1)*(.62+.08*b.phaseLevel))*(this.encounter==='mid'?72:58):Math.sin((b.t-2.1)*(.65+this.stage*.048))*(65+(this.stage%4)*7);
      b.x+=(160+lateral-b.x)*Math.min(1,dt*3.4);
    }
    if(b.shield){
      if(!this.field){b.retryField-=dt;if(b.retryField<=0)beginField(this,true);}
      return;
    }
    orbitalEscorts(this,b);
    b.cool-=dt;
    if(b.cool>0||b.y<35)return;
    b.count++;
    const pressure=PRESSURE[this.stage];
    if(elite){
      b.cool=specialVolley(this,b)*(this.encounter==='mid'?.80:1.14)*pressure.bossInterval*this.arrivalSpacing();
      if(this.encounter==='final'){
        // A faster gun beat must still leave the marked lane visible through the laser sweep.
        for(const lance of this.lances)b.cool=Math.max(b.cool,lance.warn+lance.hold-lance.age);
      }
    }else b.cool=fireBarrage(this,b,stage.pattern)*pressure.bossBeat*this.arrivalSpacing();
  }

  hitBoss(damage) {
    const b=this.boss;if(!b||b.shield||b.y<0)return;
    const elite=SPECIALS[this.encounter];
    const threshold=elite?.thresholds[b.phaseLevel-1];
    if(threshold!==undefined && b.hp-damage<=b.max*threshold){
      b.hp=b.max*threshold;b.phaseLevel++;b.shield=true;b.count=0;b.angry=true;
      this.enemyShots=[];this.freeze=0;beginField(this,true);
      this.emit('enrage');return;
    }
    b.hp-=damage;b.hit=.07;
    if(b.hp>0){
      if(!elite&&this.stage>=8&&b.hp<=b.max*.56&&!b.shieldSent){
        b.shieldSent=true;this.courier('shield');
      }
      if(!elite&&this.stage===STAGES.length-1&&!b.angry&&b.hp<b.max*.47){
        b.angry=true;b.cool=1.15;
        this.message={text:'이클립스 · 코어 개방',color:'#ffac76',life:1.8};
        this.emit('enrage');
      }
      return;
    }
    for(const [dx,dy] of [[-22,0],[16,-7],[0,14],[0,0]])this.explode(b.x+dx,b.y+dy,22);
    this.score+=elite?(this.encounter==='final'?50000:18000):2500*(this.stage+1);this.kills++;
    const next=this.encounter==='sector'&&specialAt(this.stage);
    if(next){this.shake=.42;this.startIntercept(next);return;}
    for(const pos of [-22,0,22])this.drop('medal',b.x+pos,b.y+9);
    this.field=null;this.lances=[];
    if(this.encounter==='mid'&&this.lives<3)this.courier('repair');
    this.phase='clear';this.phaseTime=0;this.shake=.44;
    this.boss=null;this.enemies=[];this.enemyShots=[];this.shots=[];this.whip=null;this.gunEcho=null;this.seekers=[];this.salvos=[];this.freeze=0;
    this.emit('clear');
  }
  hitEnemy(e,amount){
    if(e.dead||e.hp<=0||(e.style==='dive'&&e.t<DIVE_COVER))return;
    if(e.kind==='plated'){
      // Spend the part of the hit that breaks the plate first. A strong single hit
      // can still carry through to the exposed hull.
      const threshold=e.maxHp*.47;
      const onPlate=e.cracked?0:Math.min(amount,Math.max(0,e.hp-threshold)/.78);
      e.hp-=onPlate*.78;
      if(!e.cracked&&e.hp<=threshold+.001){
        e.cracked=true;
        this.effects.push({kind:'plateBreak',x:e.x,y:e.y,life:.36,max:.36});
        this.emit('armorCrack');
      }
      e.hp-=(amount-onPlate)*(e.cracked?1.22:1);
    }else e.hp-=amount;
    e.hit=.08;
    if(e.hp<=0)this.destroy(e);
  }
  destroy(e) {
    if(e.dead)return;
    e.dead=true;this.kills++;this.score+=e.points;
    this.explode(e.x,e.y,e.kind==='plated'?24:e.kind==='radial'||e.kind==='gunner'?17:10);
    if(e.kind==='plated')this.drop(this.bombs<=1?'bomb':'medal',e.x,e.y);
    else if(e.featured)this.drop('medal',e.x,e.y);
    this.emit('pop');
  }
  moveHostileShots(dt) {
    if(this.freeze>0||this.phase==='clear')return;
    const h=this.hero;
    let struck=false;
    for(let i=0,initial=this.enemyShots.length;i<initial;i++){
      const s=this.enemyShots[i];
      s.x+=s.vx*dt;s.y+=s.vy*dt;
      if(s.kind==='ricochet')rebound(this,s);
      if(s.y>HEIGHT+9||s.y<-12||s.x<-9||s.x>WIDTH+9){s.dead=true;continue;}
      if(h.shield>0&&squareDistance(s,h)<(s.r+14)**2){s.dead=true;continue;}
      if(h.grace<=0 && squareDistance(s,h)<(s.r+3.2)**2){s.dead=true;struck=true;continue;}
      if(s.kind==='ringMissile'){
        s.age+=dt;
        if(s.fuse!==null&&s.age>=s.fuse){
          s.dead=true;splitMissile(this,s);
        }
      }
    }
    this.enemyShots=this.enemyShots.filter(s=>!s.dead);
    if(h.grace<=0 && !struck) {
      struck=this.enemies.some(e=>!e.dead&&squareDistance(e,h)<(e.r+2)**2);
      if(this.boss)struck ||= ((h.x-this.boss.x)/(this.boss.r-2))**2+((h.y-this.boss.y)/this.boss.ry)**2<1;
    }
    if(struck)this.loseLife();
  }
  loseLife() {
    if(this.hero.grace>0||this.hero.shield>0||this.mode!=='play')return;
    const h=this.hero;
    this.explode(h.x,h.y,32);this.shake=.32;
    this.lives--;this.emit('hit');
    if(this.lives<=0) {
      this.mode='over';this.emit('over');return;
    }
    this.enemyShots=this.enemyShots.filter(s=>squareDistance(s,h)>100**2);
    h.grace=2.5;
    this.gunEcho=null;this.whip=null;
    this.bombs=Math.min(bombCapacity(this.bombRank),Math.max(1,this.bombs));
  }
  drop(kind,x,y,option=null,group=null) {
    this.items.push({kind,option,group,x,y,startX:x,t:0,dead:false});
  }
  courier(kind,option=null,side=0,delay=0){
    const x=clamp(this.hero.x+side*68,20,300);
    this.items.push({kind,option,group:null,x,y:23,startX:x,t:-delay,dead:false,guided:true});
  }
  supply(){
    const n=this.supplyCount%4;
    const x=clamp(this.hero.x,70,250);
    if(this.supplyCount===0&&this.stage===this.startStage&&this.stage>=5&&this.missileRank===0){
      this.courier('rack',1,-1);this.courier('warhead',1,1,.35);
    }
    if(n===0||n===3){
      const others=weaponKeys.filter(key=>key!==this.weapon);
      const order=this.stage===0&&this.supplyCount===0&&this.weapon!=='whip'
        ?others.indexOf('whip'):(this.stage+this.supplyCount)%others.length;
      const group=this.serial++;
      this.drop('weapon',x-44,-9,others[order],group);
      this.drop('weapon',x+44,-9,others[(order+1)%others.length],group);
    }else if(n===1){
      if(this.bombs<=1)this.drop('bomb',clamp(this.hero.x,22,298),-8);
    }
    else{
      const others=payloadKeys.filter(key=>key!==this.payload);
      this.drop('payload',clamp(320-x,44,276),-8,others[this.stage%others.length]);
    }
  }
  moveItems(dt) {
    for(const item of this.items) {
      if(item.dead)continue;
      item.t+=dt;
      if(item.t<0)continue;
      if(item.guided){
        const dx=this.hero.x-item.x,dy=this.hero.y-item.y;
        const travel=Math.min(1,dt*(185+item.t*230)/Math.max(1,Math.hypot(dx,dy)));
        item.x+=dx*travel;item.y+=dy*travel;
      }else{
        item.y+=dt*(item.kind==='medal'?50:67);
        item.x=item.startX+Math.sin(item.t*2.25)*9;
      }
      const dist=squareDistance(this.hero,item);
      const pickupRadius=item.kind==='power'?35:item.kind==='weapon'?15:21;
      if(dist<pickupRadius**2||(item.guided&&item.t>1.72)) {
        item.dead=true;
        let label;
        if(item.kind==='rack'){
          this.missileRank=Math.max(this.missileRank,item.option);
          label=this.missileRank===2?'M · IV':'M · II';
          this.message={text:this.missileRank===2?'4연장 추격 미사일 장착':'쌍발 추격 미사일 장착',color:'#a2f5ed',life:1.8};
        }else if(item.kind==='warhead'){
          this.bombRank=Math.max(this.bombRank,item.option);
          this.bombs=Math.min(bombCapacity(this.bombRank),this.bombs+1);label='B+';
          this.message={text:this.bombRank===2?'특수폭탄 III · 장전':'특수폭탄 II · 장전',color:'#ffd08f',life:1.8};
        }else if(item.kind==='reserve'){
          this.bombs=Math.min(bombCapacity(this.bombRank),this.bombs+1);label='BOMB +1';
        }else if(item.kind==='repair'){
          this.lives=Math.min(3,this.lives+1);label='1UP';
        }else if(item.kind==='shield'){
          this.hero.shield=3;label='SHIELD';
        }else if(item.kind==='power') {
          this.power=Math.min(MAX_POWER,this.power+1);this.score+=150;
          label='P '+this.power;
          this.message={text:'Lv.'+this.power+' · '+upgradeLabel(this.weapon,this.power),color:'#ffe29a',life:2.1,upgrade:true};
        } else if(item.kind==='weapon'){
          this.weapon=item.option;
          this.score+=100;label=WEAPONS[this.weapon].english;
          if(item.group!==null)for(const mate of this.items)if(mate.group===item.group)mate.dead=true;
          this.message={text:WEAPONS[this.weapon].name+' 장착',color:WEAPONS[this.weapon].color,life:1.35};
        } else if(item.kind==='payload'){
          this.payload=item.option;this.bombs=Math.min(bombCapacity(this.bombRank),this.bombs+1);this.score+=100;
          label=PAYLOADS[this.payload].english;
          this.message={text:PAYLOADS[this.payload].name+' 장전',color:PAYLOADS[this.payload].color,life:1.35};
        } else if(item.kind==='bomb'){
          const full=this.bombs>=bombCapacity(this.bombRank);
          this.bombs=Math.min(bombCapacity(this.bombRank),this.bombs+1);this.score+=full?400:100;
          label=full?'+400':'BOMB +1';
        } else {this.score+=350;label='+350';}
        this.popups.push({x:item.x,y:item.y-10,label,life:.80});this.emit(item.kind==='shield'?'shield':item.guided&&item.kind!=='power'?'eliteSupply':'pickup',item.kind);
      }
    }
    this.items=this.items.filter(i=>!i.dead&&i.y<HEIGHT+12);
  }
  bomb() {return launchPayload(this);}
  explode(x,y,count) {
    const palette=['#ffefa4','#ffd068','#ff9453','#e65f43','#b97a54','#68838a'];
    for(let j=0;j<count;j++) {
      const angle=this.random()*Math.PI*2, speed=10+this.random()*79;
      const life=.17+this.random()*.37;
      this.particles.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
        size:2+Math.floor(this.random()*3),life,max:life,color:palette[Math.floor(this.random()*palette.length)]});
    }
  }
}
