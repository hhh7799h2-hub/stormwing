const DOWN=Math.PI/2,TAU=Math.PI*2;
export const SPECIALS={
  mid:{name:'브레이크워터',role:'중간보스',sprite:'boss-breakwater',armor:1020,r:49,ry:24,thresholds:[.54],supply:1,color:'#ffd47c'},
  final:{name:'엄브라 크라운',role:'최종보스',sprite:'boss-umbra',armor:2680,r:62,ry:32,thresholds:[.68,.32],supply:2,color:'#efafff'}
};
export const specialAt=stage=>stage===4?'mid':stage===9?'final':null;
export const bombCapacity=rank=>rank>=2?4:3;

export function beginField(g,bossField=false) {
  if(g.field)return;
  const late=g.stage>=8;
  const limit=late?4.25:bossField?3.6:(4.2-g.stage*.075);
  const gap=Math.max(45,Math.min(275,g.hero.x));
  g.field={time:0,limit,shotIn:.42,volley:0,bossField,gap};
  if(late)g.enemyShots=g.enemyShots.filter(s=>Math.abs(s.x-gap)>47);
  g.lances=[];g.beacons=[];
  if(g.bombs===0)g.courier('reserve');
  g.emit('raidAlarm');
}

// All three payloads disrupt the emitters. Hull damage alone cannot open a boss shield.
export function breakField(g) {
  if(!g.field&&!g.boss?.shield)return;
  const wasShield=g.field?.bossField||g.boss?.shield;
  g.field=null;
  g.enemyShots=g.enemyShots.filter(s=>!s.field);
  if(g.stage>=8)g.recovery=.85;
  if(wasShield&&g.boss){
    g.boss.shield=false;g.boss.cool=g.encounter==='final'?1.5:1;
    if(g.encounter==='final')g.courier('shield');
  }
  g.effects.push({kind:'breach',x:g.hero.x,y:g.hero.y,life:.46,max:.46});
  g.message={text:wasShield?'차폐막 파괴 · 코어 노출':'봉쇄 탄막 돌파',color:'#a7ffe3',life:1.45};
  g.emit('breach');
}

export function advanceField(g,dt){
  const f=g.field;if(!f)return;
  f.time+=dt;f.shotIn-=dt;
  if(f.shotIn<=0 && f.time<f.limit-.3){
    f.shotIn=.53;f.volley++;
    const step=g.stage>=7?21:26,late=g.stage>=8;
    const gap=late?f.gap+Math.sin((f.volley-1)*.52)*21:(f.volley*37+g.stage*17)%260+30;
    for(let x=6+(f.volley%2)*step/2;x<320;x+=step){
      if(Math.abs(x-gap)<(late?40:25))continue;
      const shot=g.hostile(x,13,DOWN+Math.sin(f.volley*.52)*.08,83+g.stage*4,false,true);
      if(shot)shot.field=true;
    }
  }
  if(f.time<f.limit)return;
  g.field=null;g.enemyShots=g.enemyShots.filter(s=>!s.field);
  g.effects.push({kind:'collapse',x:g.hero.x,y:g.hero.y,life:.52,max:.52});
  g.loseLife();
  if(g.mode!=='play')return;
  if(f.bossField && g.boss?.shield){
    g.boss.retryField=1.65;
    g.message={text:'차폐막 유지 · 다음 봉쇄에 폭탄 사용',color:'#ffd390',life:1.65};
  }else g.message={text:g.hero.shield>0?'실드로 봉쇄 돌파':'봉쇄 종료',color:'#ffcb9f',life:1.25};
}

export function advanceLances(g,dt){
  if(g.freeze>0)return;
  for(const l of g.lances){
    l.age+=dt;
    if(l.age>=l.warn && l.age<l.warn+l.hold && Math.abs(g.hero.x-l.x)<l.width/2+2 && g.hero.y>60)g.loseLife();
    if(g.mode!=='play')break;
  }
  g.lances=g.lances.filter(l=>l.age<l.warn+l.hold);
}
const clampLane=x=>Math.max(16,Math.min(304,x));
export function specialVolley(g,b){
  const n=b.count,level=b.phaseLevel;
  const x=b.x,y=b.y+15;
  const aim=Math.atan2(g.hero.y-y,g.hero.x-x);
  const fan=(ox,angle,count,gap,speed,big=false)=>{
    for(let i=0;i<count;i++)g.hostile(ox,y,angle+(i-(count-1)/2)*gap,speed,big);
  };
  const circle=(count,spin,speed)=>{
    for(let j=0;j<count;j++)g.hostile(x,y,spin+j*TAU/count,speed);
  };
  function lance(at,width,warn){
    g.lances.push({x:clampLane(at),width,warn,hold:.42,age:0});
  }
  if(g.encounter==='mid'){
    if(n%4===1)lance(g.hero.x,level===1?21:27,1.06);
    for(const s of [-1,1])fan(x+s*34,DOWN+s*(.30*Math.cos(n*.84)-.12),level===1?4:5,.15,84+level*11);
    if(n%3===0)fan(x,aim,level===1?3:5,.16,126,true);
    if(level===2&&n%3===2){
      for(const side of [-1,1])fan(x+side*31,aim+side*.24,3,.13,119);
    }
    if(level===2&&n%4===0)lance(320-g.hero.x,23,.97);
    return level===1?.91:.73;
  }
  if(n%4===1){
    lance(g.hero.x,20+2*level,level===3?1.18:1.30);
    if(level>=2)lance(g.hero.x+(g.hero.x<160?1:-1)*(83+level*6),22,1.34);
    return 1.33;
  }
  if(n%3===0)circle(8+level*2,n*.29,64+level*5);
  if(n%3!==0){
    for(const s of [-1,1])fan(x+s*38,DOWN+s*.24+Math.sin(n*.7)*.27,3+level,.162,88+level*8);
  }else fan(x,aim,3+2*(level-1),.155,120+level*6,true);
  if(level>=2&&n%3===2){
    // These cross the primary arcs lower in the field; sidestepping the sight line buys room.
    for(const side of [-1,1]){
      const ox=x+side*51, sight=Math.atan2(g.hero.y-y,g.hero.x-ox);
      fan(ox,sight+side*.13,level===3?4:3,.13,level===3?147:128,true);
    }
  }
  return [0,.83,.68,.55][level];
}
