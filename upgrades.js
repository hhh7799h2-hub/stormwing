// Exactly fourteen scheduled cells across a run. A later departure starts
// with the cells from the airspaces it skips.
export const POWER_TIMES=[
  [6.4], [6.8], [4.4,16.3], [7.2], [4.8,18.4],
  [7.0], [5.4,21.4], [8.1], [3.7,17.0], [7.7]
];
export const MAX_POWER=15;
export const SHIELD_TIMES=[[],[],[],[],[],[],[],[],[5.35,14.6,28.7],[7.65,17.85,36.65]];
export function departurePower(stage){
  return POWER_TIMES.slice(0,stage).reduce((level,cells)=>level+cells.length,1);
}

// Every step adds a firing bank, follow-up shot, or physical weapon effect.
// The label is derived from the same configuration used for collisions.
const changes=['base','bank','echo','core','bank','echo','bank','core','echo','bank','core','bank','echo','bank','core'];
const profiles=[];
let bank=0,echo=0,core=0;
for(const [index,change] of changes.entries()){
  if(change==='bank')bank++;
  if(change==='echo')echo++;
  if(change==='core')core++;
  profiles.push({level:index+1,change,bank,echo,core});
}
export function upgradeAt(power){
  return profiles[Math.max(0,Math.min(MAX_POWER-1,(Math.trunc(power)||1)-1))];
}
export const whipRange=p=>302+25*p.bank;
export const whipLocks=p=>1+Math.ceil(p.bank/2);
export const whipHz=p=>7+p.echo*1.5;
export const blastRadius=p=>p.core?14+(p.core-1)*7:0;
export const arcReach=p=>72+p.core*21;
export function upgradeLabel(weapon,level){
  const p=upgradeAt(level);
  if(weapon==='whip'){
    if(p.change==='core')return '전류 띠 '+p.core+'단 확장';
    if(p.change==='echo')return '초당 '+whipHz(p)+'회 방전';
    return '포착 '+whipLocks(p)+'기 · 사거리 '+whipRange(p);
  }
  if(p.change==='echo')return {spread:'후속 확산탄 ',laser:'후속 광선 ',homing:'후속 미사일 ',arc:'후속 전격탄 '}[weapon]+p.echo+'발';
  if(p.change==='core')return {spread:'중심탄 '+(1+p.core)+'기 관통',laser:'빔 폭 '+(4+2*p.core)+'픽셀',
    homing:'폭발 반경 '+blastRadius(p)+'픽셀',arc:'도약 거리 '+arcReach(p)+'픽셀'}[weapon];
  return {spread:(3+2*p.bank)+'열 부채꼴',laser:(1+p.bank)+'줄 관통광선',homing:(2+p.bank)+'발 동시 추적',
    arc:(1+Math.floor(p.bank/2))+'갈래 · '+(2+p.bank)+'기 연쇄'}[weapon];
}
