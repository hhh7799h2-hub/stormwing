// Times are measured from arrival in each airspace. Paired launchers first appear over Hạ Long.
export const FLEETS=[
  {name:'한강 태극대',airframe:'부활호형 정찰기',detail:'부활호에서 따온 높은 직선 날개와 쌍꼬리. 흰 날개에 태극의 빨강과 파랑을 둘렀다.',style:'column',armor:[14],radial:[]},
  {name:'대동강 은익대',airframe:'은익 요격기',detail:'인민군 열병식이 한창인 대동강변. 붉은 띠를 두른 은빛 요격기 두 대열이 북소리에 맞춰 교대로 출격한다.',style:'parade',armor:[12.5],radial:[]},
  {name:'아시호 급강하대',airframe:'제로센형 무인 급강하기',detail:'붉은 원을 두른 둥근 날개가 보이면 이미 급강하 중이다. 점선은 기수가 향한 길. 흰 진입광이 꺼지면 격추할 수 있다.',style:'dive',armor:[16.2],radial:[8.8]},
  {name:'황푸강 금익대',airframe:'금익 델타기',detail:'진홍색 삼각 날개의 앞쪽에 작은 보조 날개가 달려 있다. 날개 끝에는 금빛 별이 보인다.',style:'hook',armor:[5.7,19.5],radial:[8,20.6]},
  {name:'하롱 비연대',airframe:'황성 편대기',detail:'꺾인 붉은 날개와 큰 노란 별. 장갑기 곁에서 산개기가 번갈아 점화한다.',style:'weave',armor:[3.7,16.1],radial:[6.1,14.8,18.2]},
  {name:'아그라 삼색대',airframe:'삼색 연익기',detail:'주황·흰색·초록을 두른 가오리형 날개가 부채처럼 펼쳐진다.',style:'turningFan',armor:[7.2,22.1],radial:[5.4,14.4,20.2]},
  {name:'네바 백야대',airframe:'삼색 쌍미익기',detail:'흰색·파랑·빨강의 쌍미익기가 네바강 양쪽에서 만난다. 도개교처럼 날개를 벌리는 순간 안쪽으로 탄이 교차한다.',style:'bridgeWing',armor:[5.1,19.8],radial:[5.7,14.3,18,23.9]},
  {name:'석호 경주대',airframe:'마키 M.C.72형 수상기',detail:'마키 M.C.72 경주 수상기처럼 붉은 동체 아래로 플로트 두 개가 뻗어 있다. 날개는 이탈리아 삼색이다.',style:'regatta',armor:[3.5,15.2,24.5],radial:[4.4,12.3,19.6,23]},
  {name:'빙하 십자대',airframe:'빙호 쌍동기',detail:'푸른 날개 위로 흰 테두리의 붉은 십자가가 이어진다. 양쪽 편대가 빙벽을 향해 마름모 탄을 쏜다.',style:'iceWing',armor:[5,16.3,26.1],radial:[4.2,10.8,17.2,22.8,27.1]},
  {name:'리버티 비행대',airframe:'리버티 요격기',detail:'성조기 도색 요격대를 지나 지구 저궤도에 진입한다. 초승달 모양 우주편대가 두 번째 전선을 지킨다.',style:'upperAir',armor:[5.2,18.9,28.4,37],radial:[6.1,12,19,24,27.4,34.8,38.6]}
];
export const FLEET_TILE={scout:0,wing:1,ace:2,gunner:3,plated:4,radial:5,signature:6};
export const ORBIT_ENTRY=17.8;
export const DIVE_COVER=.43, DIVE_MARK=.76;
const TAU=Math.PI*2;
const bound=(x,min,max)=>Math.max(min,Math.min(max,x));
const signatureStart={dive:53,parade:43,bridgeWing:43,regatta:67,iceWing:244,turningFan:92};

export function queueSignature(g,intro){
  const dir=g.wave%2?1:-1,style=FLEETS[g.stage].style;
  const edge=signatureStart[style];
  const x=edge!==undefined?(dir>0?edge:320-edge):(intro?156:dir>0?103:219);
  g.queueEnemy('signature',x,0,style,dir,true,0);
  if(style==='parade'&&intro){
    g.queueEnemy('wing',x+dir*29,.20,'parade',dir);
    g.queueEnemy('wing',320-x,.90,'parade',-dir);
  }else if(style==='column'&&intro){
    g.queueEnemy('scout',x,.38,'column',dir);
    g.queueEnemy('scout',x,.77,'column',dir);
  }else if(style==='dive'&&!intro){
    g.queueEnemy('signature',320-x,.8,style,-dir,true);
  }else if(intro){
    for(const side of [-1,1])g.queueEnemy('scout',bound(x+side*43,20,300),.28,'glide',side,false,0);
  }
}

export function enterOrbit(g,signal=true){
  if(g.orbit)return;
  g.orbit=true;g.orbitTime=signal?0:7;g.orbitWave=0;
  if(!signal)return;
  g.recovery=1.15;g.beacons=[];g.lances=[];
  g.nextWave=g.stageTime+.68;
  if(g.bombs<=1)g.courier('reserve');
  g.emit('orbit');
}

export function scheduleSpecials(g){
  const plan=FLEETS[g.stage],i=g.platedIndex,j=g.radialIndex;
  if(i<plan.armor.length&&g.stageTime>=plan.armor[i]){
    const x=[79,233,119,198][(g.stage+i)%4];
    g.queueEnemy('plated',x,0,'plated',i%2?1:-1,true);
    g.platedIndex++;
  }
  if(j<plan.radial.length&&g.stageTime>=plan.radial[j]){
    // The first pair appears on opposite sides with staggered ignition.
    const x=(j+g.stage)%2?244:72;
    g.queueEnemy('radial',x,0,'radial',x<160?1:-1,true);
    g.radialIndex++;
  }
}

export function queueOrbitalFlight(g){
  const n=g.orbitWave++,side=n%2?1:-1;
  if(n%3===0){
    for(let d=-2;d<=2;d++){
      g.queueEnemy(d===0?'signature':'scout',160+d*18,Math.abs(d)*.10,'starFan',Math.sign(d)||side,d===0,d);
    }
  }else if(n%3===1){
    for(const flank of [-1,1])for(let k=0;k<2;k++){
      g.queueEnemy(k===0?'ace':'wing',160+flank*(107+19*k),k*.32,'starCross',-flank,false,k*.15);
    }
    if(n%6===4&&!g.field&&!g.lances.length&&!g.enemies.some(e=>e.kind==='radial'&&e.charge>0)){
      const lanes=n<10?[85,235]:[57,161,264];
      g.beacons=[];
      for(const x of lanes)g.lances.push({x,width:n<10?23:25,warn:1.36,hold:.42,age:0});
      g.emit('starWing');
    }
  }else{
    const x=side>0?102:218;
    g.queueEnemy('gunner',x,0,'heavy',side,true);
    for(const flank of [-1,1])g.queueEnemy('wing',x+flank*38,.18,'starFan',flank,false,flank);
  }
}

export function orbitalEscorts(g,b){
  if(!g.orbit||g.field||b.shield||b.y<55)return;
  const final=g.encounter==='final';
  if(final&&b.phaseLevel<3)return;
  if(b.escortsSent>=(final?2:1)||b.t<b.escortTime)return;
  b.escortsSent++;b.escortTime=b.t+(final?6.5:9);
  for(const dir of [-1,1]){
    g.spawn({kind:'wing',x:160-dir*123,dir,style:'starCross',offset:0,fleet:'orbit'});
  }
  g.emit('starWing');
}

export function advanceDive(g,e,dt){
  if(!e.dive){
    const endX=e.dir>0?267:53,endY=450;
    const length=Math.hypot(endX-e.x,endY-e.y);
    e.dive={x:e.x,y:e.y,dx:(endX-e.x)/length,dy:(endY-e.y)/length,endX,endY};
    e.angle=-Math.atan2(e.dive.dx,e.dive.dy);
    g.emit('diveTell');
  }
  const speed=201+Math.min(1,e.t/.60)*115;
  e.x+=e.dive.dx*speed*dt;e.y+=e.dive.dy*speed*dt;
}
export function radialCount(stage,orbital){
  if(orbital)return 14;
  if(stage===2)return 6;
  if(stage===3)return 8;
  return stage>=6?12:10;
}

function releaseRing(g,e){
  const n=radialCount(g.stage,e.fleet==='orbit'),salvo=e.volley++;
  const angle0=Math.PI/2+Math.PI/n+(salvo%2)*Math.PI/n+(e.dir<0?.11:0);
  for(let j=0;j<n;j++){
    const angle=angle0+j*TAU/n;
    const split=g.stage>=4&&j%4===(salvo%3);
    const s=g.hostile(e.x,e.y,angle,57+g.stage*3.6+(salvo%2)*7);
    if(s)Object.assign(s,{kind:'ringMissile',age:0,angle,fuse:split?.94:null});
  }
  e.trace=.22;
  g.emit('ring');
}
export function advanceLauncher(g,e,dt){
  if(e.t<1.5)e.y+=69*dt;
  else if(e.volley>=e.salvos&&e.trace<=0)e.y-=56*dt;
  else e.y+=7*dt;
  e.x=e.origin+e.dir*14*Math.sin(e.t*1.36);
  e.trace=Math.max(0,e.trace-dt);
  if(e.y<-33&&e.t>2){e.dead=true;return;}
  if(e.volley>=e.salvos)return;
  e.reload-=dt;
  if(e.reload>0)return;
  if(e.charge<=0){
    e.charge=e.chargeSpan;g.emit('radialCharge');
    if(g.stage===2&&e.volley===0)g.message={text:'산개기 점화 · 불빛 사이로 회피',color:'#ffe0a2',life:1.55};
  }
  e.charge=Math.max(0,e.charge-dt);
  if(e.charge<=0){releaseRing(g,e);e.reload=g.stage>=7?.63:.88;}
}

export function splitMissile(g,s){
  for(const offset of [-.49,0,.49]){
    const angle=s.angle+offset;
    const child=g.hostile(s.x,s.y,angle,100+g.stage*3.8);
    if(child)Object.assign(child,{kind:'shard',angle});
  }
  g.effects.push({kind:'split',x:s.x,y:s.y,life:.17,max:.17});
}
