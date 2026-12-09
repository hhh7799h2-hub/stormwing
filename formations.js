// Each airspace trades a few ordinary waves for a recurring local formation.
const DOWN=Math.PI/2;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));

export const FORMATIONS=[
  {name:'한강 단열 비행',tip:'일렬로 오는 정찰기 옆으로',waves:[1,5],send:column},
  {name:'열병식 교대 출격',tip:'첫 대열이 지나면 반대쪽을 보세요',waves:[1,4,7],send:parade},
  {name:'교차 급강하',tip:'점선 옆으로 비키면 반대편에서 두 번째 기체가 옵니다',waves:[1,5,8],send:crossDive},
  {name:'황푸강 이동 관문',tip:'초록 표식을 따라 빈 통로로',waves:[1,4,8],send:riverGate},
  {name:'하롱 장갑 호위대',tip:'장갑기를 격파하면 호위기가 흩어져요',waves:[2,7],send:convoy},
  {name:'회전 부채탄',tip:'두 부채가 돌아오는 방향을 보세요',waves:[1,5,9],send:turningFan},
  {name:'네바 도개교 협공',tip:'중앙을 비우고 벌어지는 두 날개 사이로',waves:[1,5,9],send:drawbridge},
  {name:'수상기 추월전',tip:'선두 뒤에서 더 빠른 기체가 추월해요',waves:[1,5,9,13],send:regatta},
  {name:'빙벽 반사탄',tip:'마름모 탄은 화면 끝에서 한 번 튕겨요',waves:[1,5,8,12],send:iceWings},
  {name:'성층권 돌파',tip:'뉴욕 요격대를 지나면 저궤도 우주편대',waves:[1,5],send:upperAir}
];

export function queueFormation(g,n){
  const plan=FORMATIONS[g.stage],pass=plan.waves.indexOf(n);
  if(pass<0)return false;
  const side=pass%2?-1:1;
  plan.send(g,side,pass);
  signalFormation(g,side);
  return true;
}
export function signalFormation(g,side){
  g.formationCue={left:2.25,side};
  g.emit('districtCall',g.stage);
}

function column(g,side){
  const x=side>0?102:219;
  for(let i=0;i<4;i++)g.queueEnemy(i===3?'wing':'scout',x,i*.41,'column',side,i===3);
}
function parade(g,side,pass){
  for(const flank of [side,-side]){
    const wait=flank===side?0:1.03;
    const count=pass===0?2:3;
    for(let i=0;i<count;i++){
      const fromEdge=39+i*28;
      g.queueEnemy(i===0?'signature':'wing',flank>0?fromEdge:320-fromEdge,wait+i*.14,'parade',flank,i===0);
    }
  }
}
function crossDive(g,side){
  g.queueEnemy('signature',side>0?47:273,0,'dive',side,true);
  g.queueEnemy('signature',side>0?273:47,.92,'dive',-side,true);
  for(const flank of [-1,1])g.queueEnemy('wing',160+flank*63,flank===side?.25:.66,'diveCover',-flank);
}
function riverGate(g,side){
  for(let i=0;i<7;i++)g.queueEnemy(i===3?'ace':'wing',31+43*i,0,'riverGate',side,i===3,i);
}
function convoy(g,side,pass){
  // These wings meet the armored transport scheduled separately at 3.7 / 16.1s.
  const x=pass===0?79:233;
  for(const flank of [-1,1])g.queueEnemy('wing',x+flank*37,flank===side?.14:.36,'guard',flank);
}
function turningFan(g,side){
  for(const flank of [-1,1])g.queueEnemy('signature',160+flank*69,flank===side?0:.42,'turningFan',-flank,true);
}
function drawbridge(g,side){
  for(const dir of [side,-side]){
    for(let i=0;i<2;i++){
      const edge=43+i*18;
      g.queueEnemy(i?'ace':'signature',dir>0?edge:320-edge,(dir===side?0:.14)+i*.34,'bridgeWing',dir,!i);
    }
  }
}
function regatta(g,side){
  for(const flank of [side,-side]){
    const start=flank===side?0:1.35,x=flank>0?67:253;
    g.queueEnemy('signature',x,start,'regatta',flank,true,0);
    g.queueEnemy('ace',x,start+.77,'regatta',flank,false,1);
  }
}
function iceWings(g,side){
  for(const flank of [-1,1]){
    g.queueEnemy('ace',160+flank*88,flank===side?0:.36,'iceWing',flank,true);
    g.queueEnemy('wing',160+flank*60,1.02+(flank===side?0:.24),'iceWing',flank,false);
  }
}
function upperAir(g,side){
  for(let i=-2;i<=2;i++)g.queueEnemy(i===0?'signature':'ace',160+i*28,Math.abs(i)*.21,'upperAir',side,i===0,i);
}

// Wind-ups belong to the aircraft, so destroying it also cancels its next volley.
function salvo(e,first,spacing,count,enabled=true){
  const index=e.salvo||0;
  if(index>=count){e.tell=0;return -1;}
  const until=first+spacing*index-e.t;
  e.tell=enabled&&until<.53?clamp(1-until/.53,0,1):0;
  if(until>0)return -1;
  e.salvo=index+1;e.tell=0;
  return enabled?index:-1;
}
function spread(g,e,center,offsets,speed,kind){
  for(const offset of offsets){
    const s=g.hostile(e.x,e.y+6,center+offset,speed);
    if(s&&kind)s.kind=kind;
  }
}
function patrol(e,dt,exit){
  e.y+=dt*(e.t<1.22?76:e.t<exit?14:78);
}
function moveColumn(g,e,dt){
  e.y+=dt*66;
  if(salvo(e,1.22,1.93,2)>=0)spread(g,e,DOWN,[0],71);
}
function moveParade(g,e,dt){
  patrol(e,dt,3.27);
  e.x=e.origin+e.dir*(Math.min(e.t,1.35)*12+Math.max(0,e.t-3.27)*35);
  e.angle=-e.dir*(e.t>3.27?.21:.075);
  if(salvo(e,1.36,.68,e.kind==='signature'?3:2)<0)return;
  const targetX=e.dir>0?220:100;
  const aim=Math.atan2(323-e.y,targetX-e.x);
  spread(g,e,aim,e.kind==='signature'?[-.26,-.13,0,.13,.26]:[-.14,.14],99,'signal');
}
function moveDiveCover(g,e,dt){
  e.y+=dt*68;e.x=e.origin+e.dir*16*Math.sin(e.t*1.54);
  if(salvo(e,1.10,.93,4)>=0)spread(g,e,Math.atan2(g.hero.y-e.y,g.hero.x-e.x),[-.34,-.17,0,.17,.34],106);
}
function moveGate(g,e,dt){
  patrol(e,dt,4.62);
  const beat=e.salvo||0;
  const firstOpen=e.dir>0?1+beat:4-beat;
  e.openLane=beat<3&&e.offset>=firstOpen&&e.offset<=firstOpen+1;
  if(salvo(e,1.48,.86,3,!e.openLane)<0)return;
  for(const dx of [-5,5]){const s=g.hostile(e.x+dx,e.y+6,DOWN,111+beat*6);if(s)s.kind='signal';}
}
function moveGuard(g,e,dt){
  if(!e.released){
    const plate=g.enemies.find(a=>a.kind==='plated'&&!a.dead&&(e.guardId===undefined?Math.abs(a.x-e.origin)<85:a.id===e.guardId));
    if(plate){
      e.guardId=plate.id;
      e.x+=(plate.x+e.dir*36-e.x)*Math.min(1,3.2*dt);
      e.y+=(plate.y-21-e.y)*Math.min(1,3.8*dt);
      if(salvo(e,1.5,1.25,4)>=0)spread(g,e,Math.atan2(g.hero.y-e.y,g.hero.x-e.x),[-.14,.14],98);
      return;
    }
    if(e.guardId===undefined&&e.t<1.35){e.y+=57*dt;return;}
    e.released=true;e.tell=0;
  }
  e.x+=e.dir*99*dt;e.y+=45*dt;e.angle=-e.dir*.65;
}
function moveFan(g,e,dt){
  patrol(e,dt,4.05);
  e.x=e.origin+e.dir*22*Math.sin(e.t*1.38);
  const beat=salvo(e,1.35,.65,4);
  if(beat>=0)spread(g,e,DOWN+e.dir*(beat-1.5)*.27,[-.34,-.17,0,.17,.34],97+beat*4);
}
function moveBridgeWing(g,e,dt){
  const swing=Math.min(1,e.t/3.16)*Math.PI;
  e.x=e.origin+e.dir*80*Math.sin(swing);
  e.y+=dt*(e.t<3.16?56:94);
  e.angle=e.t<3.16?-e.dir*.61*Math.cos(swing):0;
  const beat=salvo(e,1.26,.91,3);
  if(beat>=0)spread(g,e,DOWN-e.dir*(.21+beat*.10),[-.30,-.12,.12,.30],106+beat*5,'signal');
}
function moveRacer(g,e,dt){
  e.y+=dt*(e.offset?151:83);
  const bend=clamp((e.y+23)/440,0,1)*Math.PI;
  e.x=e.origin+e.dir*68*Math.sin(bend);e.angle=-Math.atan(e.dir*.485*Math.cos(bend));
  if(salvo(e,1.12,1.38,e.offset?1:2)>=0)spread(g,e,DOWN+e.dir*.12,[-.15,.15],116);
}
function moveIceWing(g,e,dt){
  patrol(e,dt,3.62);e.x=e.origin-e.dir*12*Math.sin(e.t*1.6);
  const beat=salvo(e,1.24,.88,3);
  if(beat<0)return;
  for(const angle of [.75,1.03]){
    const s=g.hostile(e.x,e.y+6,DOWN-e.dir*angle,126+beat*5);
    if(s){s.kind='ricochet';s.bounced=false;}
  }
}
function moveUpperAir(g,e,dt){
  e.y+=dt*(97-3*Math.abs(e.offset));
  e.x=e.origin+e.offset*Math.min(19,e.t*7)+e.dir*Math.sin(e.t*1.4)*14;
  if(salvo(e,1.17,.92,3)>=0)spread(g,e,DOWN-e.offset*.14,[-.15,.15],122);
}

const movement={column:moveColumn,parade:moveParade,diveCover:moveDiveCover,riverGate:moveGate,guard:moveGuard,
  turningFan:moveFan,bridgeWing:moveBridgeWing,regatta:moveRacer,iceWing:moveIceWing,upperAir:moveUpperAir};
export function moveFormationEnemy(g,e,dt){
  const act=movement[e.style];if(!act)return false;
  act(g,e,dt);
  if(e.x<-35||e.x>355||e.y>448)e.dead=true;
  return true;
}

export function rebound(g,s){
  if(s.bounced||!(s.x<5&&s.vx<0||s.x>315&&s.vx>0))return;
  const wall=s.vx<0?5:315;
  s.x=2*wall-s.x;s.vx=-s.vx*.84;s.vy*=.84;s.bounced=true;
  g.effects.push({kind:'split',x:wall,y:s.y,life:.19,max:.19});
}
