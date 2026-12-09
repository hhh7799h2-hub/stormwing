const DIFFICULTIES=[
  {name:'이지', multiplier:1,   shotSpeed:1,    hull:1,    bossHull:1,    bossInterval:1},
  {name:'미들', multiplier:1.5, shotSpeed:1.11, hull:1.22, bossHull:1.55, bossInterval:.94},
  {name:'하드', multiplier:2,   shotSpeed:1.20, hull:1.60, bossHull:2,    bossInterval:.86},
  {name:'헬',   multiplier:3,   shotSpeed:1.25, hull:1.75, bossHull:3,    bossInterval:.62}
];
export const difficultyAt=stage=>DIFFICULTIES[Math.floor(stage/3)];

// Airspaces retain their formations. Spacing accounts for how many guns each brings on screen.
const airspaces=[
  {wave:2.20, flank:4.1, fan:4, tier:2, velocity:1.00, bossBeat:.86},
  {wave:1.83, flank:3.45,fan:4, tier:7, velocity:1.12, bossBeat:.67},
  {wave:1.62, flank:2.68,fan:5, tier:9, velocity:1.15, bossBeat:.62},
  {wave:1.57, flank:2.38,fan:5, tier:10,velocity:1.17, bossBeat:.61},
  {wave:1.67, flank:2.80,fan:5, tier:11,velocity:1.18, bossBeat:.60},
  {wave:1.67, flank:2.85,fan:5, tier:12,velocity:1.19, bossBeat:.59},
  {wave:1.78, flank:2.85,fan:5, tier:13,velocity:1.21, bossBeat:.58},
  {wave:1.89, flank:2.98,fan:6, tier:14,velocity:1.23, bossBeat:.57},
  {wave:1.42, flank:2.18,fan:6, tier:15,velocity:1.28, bossBeat:.61},
  {wave:1.25, flank:2.08,fan:6, tier:16,velocity:1.26, bossBeat:.75}
];
export const PRESSURE=airspaces.map((area,stage)=>{
  const difficulty=difficultyAt(stage);
  // Split the attack budget between new formations and shots from each surviving gun.
  const interval=1/Math.sqrt(difficulty.multiplier);
  const bossInterval=interval*difficulty.bossInterval;
  return {...area,interval,bossInterval,wave:area.wave*interval,flank:area.flank*interval,
    velocity:area.velocity*difficulty.shotSpeed,bossBeat:area.bossBeat*bossInterval};
});

// Flanking aircraft commit to a bearing before the muzzle lights finish closing.
// Their second fan leaves a gap on that bearing. Either flank can be shot down.
export function queueFlanks(g){
  const pass=g.flankPass++,dir=pass%2===0?1:-1;
  const edge=[28,67,43,85][pass%4];
  g.queueEnemy('wing',dir>0?edge:320-edge,0,'flank',dir);
  if(g.stage!==0)g.queueEnemy('wing',dir>0?320-edge:edge,g.stage>=8?1.05:.64,'flank',-dir);
}

export function moveFlank(g,e,dt){
  e.y+=dt*(e.t<1.05?96:e.t<3.12?20:-115);
  e.x=e.origin+e.dir*(Math.sin(Math.min(e.t,3.3)*1.27)*23);
  if(e.y<-34&&e.t>3){e.dead=true;return;}
  const beat=e.salvo||0;
  if(beat>=(g.stage>=8?2:3))return;
  const left=1.26+beat*.93-e.t;
  if(left>.48)return;
  if(e.bearing===undefined)e.bearing=Math.atan2(g.hero.y-e.y,g.hero.x-e.x);
  e.tell=Math.min(1,1-left/.48);
  if(left>0)return;
  const plan=PRESSURE[g.stage],count=plan.fan;
  for(let k=0;k<count;k++){
    let offset=(k-(count-1)/2)*.185;
    if(beat===1)offset+=(offset===0?e.dir:Math.sign(offset))*.095;
    const s=g.hostile(e.x,e.y+7,e.bearing+offset,83+plan.tier*2.8+beat*7);
    if(s)s.kind='signal';
  }
  e.salvo=beat+1;e.bearing=undefined;e.tell=0;
}

// Beginning over Hạ Long, beacons at the edges also signal off-screen salvos.
// Their fixed arcs leave passages even when the player's guns clear the escorts early.
export function advanceBeacons(g,dt){
  if(g.phase!=='wave'||g.stage<4||g.freeze>0||g.field)return;
  if(g.stage>=8&&(g.recovery>0||g.lances.length||g.enemies.some(e=>e.kind==='radial'&&e.charge>0))){
    g.beacons=[];g.nextBeacon=Math.max(g.nextBeacon,g.stageTime+1.1);return;
  }
  if(g.stageTime>=g.nextBeacon){
    const pass=g.beaconPass++,dir=pass%2?-1:1;
    for(const side of (g.stage===7?[dir,-dir]:[dir])){
      const y=58+((pass+(side<0?1:0))%3)*28;
      g.beacons.push({side,y,age:side===dir?0:-.52,beat:0});
    }
    g.nextBeacon=g.stageTime+8.7-(g.stage-4)*.52;
  }
  for(const port of g.beacons){
    port.age+=dt;
    if(port.beat>1||port.age<.88+port.beat*.64)continue;
    const x=port.side>0?1:319,angle=Math.atan2(315-port.y,159*port.side);
    for(const offset of [-.41,-.22,.08,.27,.46]){
      const shot=g.hostile(x,port.y,angle+port.side*(offset+(port.beat?.10:0)),97+g.stage*3);
      if(shot)shot.kind='signal';
    }
    port.beat++;
  }
  g.beacons=g.beacons.filter(p=>p.age<1.72);
}
