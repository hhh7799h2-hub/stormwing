export const STAGES = [
  {country:'대한민국',city:'서울',name:'서울 한강',code:'KR',landmark:'한강 철교 아래 라면 매점과 자전거길',boss:'카이트',pattern:'fan',color:'#b8d989',length:24,fieldTimes:[],speed:40,armor:148,r:32,waves:[0,1,2,5,3,0,4,6]},
  {country:'북한',city:'평양',name:'평양 대동강',code:'KP',landmark:'대동강변 열병식 광장과 류경호텔',boss:'나이트모스',pattern:'pincer',color:'#e2a89d',length:25,fieldTimes:[],speed:42,armor:345,r:33,waves:[5,0,3,7,2,1,5,4]},
  {country:'일본',city:'하코네',name:'하코네 아시호',code:'JP',landmark:'아시호 도리이와 마쓰리의 북 연주',boss:'니들',pattern:'needle',color:'#f1b2bc',length:26,fieldTimes:[],speed:41,armor:465,r:29,waves:[3,1,6,5,0,7,3,2]},
  {country:'중국',city:'상하이',name:'상하이 황푸강',code:'CN',landmark:'와이탄의 야경과 황푸강 야간 유람선',boss:'나이트헤론',pattern:'sweep',color:'#c3a2ec',length:28,fieldTimes:[14.5],speed:44,armor:525,r:36,waves:[6,5,1,3,7,2,5,0]},
  {country:'베트남',city:'하롱베이',name:'하롱베이',code:'VN',landmark:'석회암 섬 사이로 열린 수상시장',boss:'만타',pattern:'tide',color:'#85d1b0',length:29,fieldTimes:[],speed:42,armor:600,r:39,waves:[2,3,5,0,6,4,7,1]},
  {country:'인도',city:'아그라',name:'아그라',code:'IN',landmark:'타지마할 건너 꽃시장과 강가에 뜬 연',boss:'헬릭스',pattern:'helix',color:'#e5bc8b',length:31,fieldTimes:[16],speed:43,armor:680,r:34,waves:[0,6,7,3,5,2,4,1]},
  {country:'러시아',city:'상트페테르부르크',name:'백야의 네바강',code:'RU',landmark:'백야의 도개교와 네바강 유람선',boss:'백야의 쌍성',pattern:'bridge',color:'#c2b5e6',length:32,fieldTimes:[18],speed:45,armor:785,r:34,waves:[7,2,0,5,3,6,4,1]},
  {country:'이탈리아',city:'베네치아',name:'베네치아 대운하',code:'IT',landmark:'리알토 다리의 가면 축제와 곤돌라',boss:'트라이던트',pattern:'trident',color:'#e7ad86',length:33,fieldTimes:[19.5],speed:44,armor:895,r:37,waves:[5,3,6,2,7,1,0,4]},
  {country:'아이슬란드',city:'요쿨살론',name:'요쿨살론 빙하호',code:'IS',landmark:'오로라 아래 빨간 구조소와 물범',boss:'프리즘',pattern:'prism',color:'#9bd8f2',length:35,fieldTimes:[11.8,25.5],speed:43,armor:1320,r:36,waves:[3,7,4,0,5,6,2,1]},
  {country:'미국',city:'뉴욕',name:'뉴욕 항구',code:'US',landmark:'자유의 여신상과 주황색 뉴욕 페리',boss:'이클립스',pattern:'eclipse',color:'#efbc76',length:45,fieldTimes:[13,32],speed:46,armor:1175,r:40,waves:[6,4,0,7,2,5,3,1]}
];
export const WEAPONS = {
  spread:{key:'V',name:'확산포',english:'VULCAN',color:'#ffc875',desc:'부채꼴 탄을 3열에서 15열까지 펼칩니다. 굵은 중심탄은 적을 관통해요.'},
  laser:{key:'L',name:'관통 레이저',english:'LANCE',color:'#79e8f7',desc:'겹친 적을 한 번에 꿰뚫습니다. 강화하면 빔이 굵어지고 최대 7줄로 늘어요.'},
  homing:{key:'H',name:'유도 미사일',english:'HOMING',color:'#abd980',desc:'좌우의 적을 추적합니다. 폭발 반경이 넓어지며 최대 8발에 후속 4발이 붙어요.'},
  arc:{key:'A',name:'연쇄 전격포',english:'ARC',color:'#b5c2ff',desc:'명중하면 번개가 이웃 적으로 옮겨갑니다. 최대 8기를 이어요.'},
  whip:{key:'W',name:'플라즈마 채찍',english:'PLASMA WHIP',color:'#dba6ff',desc:'기체에서 뻗은 보라색 전류가 적을 붙잡습니다. 줄에 스치는 적도 계속 피해를 받아요.'}
};
export const PAYLOADS = {
  shock:{name:'충격파탄',english:'NOVA',color:'#ffcc7d',desc:'화면의 적탄을 지우고 보스에도 즉시 피해를 줍니다.'},
  frost:{name:'빙결탄',english:'CRYO',color:'#92eff5',desc:'3초간 적과 탄막을 얼립니다. 얼어 있는 적탄을 통과할 수 있습니다.'},
  seeker:{name:'군집 추적탄',english:'SWARM',color:'#ffc390',desc:'추적탄 6발이 차례로 날아가 표적 주변에서 폭발합니다.'}
};
export const weaponKeys=Object.keys(WEAPONS);
export const payloadKeys=Object.keys(PAYLOADS);
export const stageNumber=index=>String(index+1).padStart(2,'0');
export function departureStage(search,saved){
  const value=new URLSearchParams(search).get('stage');
  if(value&&/^(0?[1-9]|10)$/.test(value))return Number(value)-1;
  return Math.max(0,Math.min(STAGES.length-1,Math.trunc(Number(saved))||0));
}
export const kitKey=(table,key,fallback)=>Object.hasOwn(table,key)?key:fallback;
