import {Flight,STAGES,WIDTH,HEIGHT,clamp} from './engine.js';
import {loadArt,loadZone,zoneReady,renderGame,renderRadar} from './render.js?v=2';
import {ChipAudio} from './audio.js';
import {WEAPONS,PAYLOADS,stageNumber,kitKey,departureStage} from './campaign.js';
import {SPECIALS} from './challenges.js';
import {FORMATIONS} from './formations.js';
import {preparePlanner} from './planning.js';
import {difficultyAt} from './pressure.js';

const el=id=>document.getElementById(id);
function stored(key, fallback) { try {return localStorage.getItem(key)??fallback;} catch{return fallback;} }
function save(key,value){try{localStorage.setItem(key,String(value));}catch{}}
let record=Math.max(0,Number(stored('stormwing.best.v1',0))||0);
const audio=new ChipAudio(stored('stormwing.sound.v1','on')==='on');
const prefs={
  stage:departureStage(window.location.search,stored('stormwing.depart.v2',0)),
  weapon:kitKey(WEAPONS,new URLSearchParams(location.search).get('weapon')||stored('stormwing.weapon.v2','spread'),'spread'),
  payload:kitKey(PAYLOADS,stored('stormwing.payload.v2','shock'),'shock')
};
const keys=new Set();
let touch=null,settlingTarget=null,images=null,helpPaused=false,helpReturn=null,previousTime=0,accum=0,radarTime=0;
const game=new Flight(onEvent);
game.reset(prefs.stage,prefs.weapon,prefs.payload);game.mode='title';
let waitingStage=-1,prepResume=false,prepReturn=null,lastArea='';
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const radarVisible=window.matchMedia('(min-width:761px) and (pointer:fine), (min-width:1001px), (min-width:761px) and (max-height:640px)');
const canvas=el('game'),well=el('well'),dialog=el('help-dialog');
const start=el('start'),pause=el('pause'),bomb=el('bomb'),prepDialog=el('prep-dialog');
const slotNodes=STAGES.map(()=>{const slot=document.createElement('i');el('route-slots').append(slot);return slot;});
const displayPlanner=preparePlanner(applyLoadout,closePlanner);
const statusText={title:'READY',play:'FLYING',pause:'PAUSED',over:'DOWN',won:'CLEAR'};
const format=n=>String(Math.max(0,Math.floor(n))).padStart(7,'0');
const announce=text=>{el('announce').textContent=text;};
const textValue=(id,text)=>{const node=el(id);if(node.textContent!==text)node.textContent=text;};
function scoreDigits(node,n) {
  const txt=format(n);if(node.dataset.n===txt)return;node.dataset.n=txt;
  const zeros=txt.match(/^0+(?=\d)/)?.[0]||'';
  const dim=document.createElement('span');dim.className='lead-zero';dim.textContent=zeros;
  node.replaceChildren(dim,document.createTextNode(txt.slice(zeros.length)));
}
function resource(id,n,label){
  const node=el(id);if(node.dataset.n===String(n))return;
  node.dataset.n=n;node.replaceChildren();
  for(let i=0;i<3;i++){const seg=document.createElement('i');seg.className=i<n?'on':'off';node.append(seg);}
  node.setAttribute('aria-label',label+' '+n);
}
function clearInput() {
  keys.clear();
  if(touch&&well.hasPointerCapture?.(touch.id))well.releasePointerCapture(touch.id);
  touch=null;settlingTarget=null;
}
function saveRecord(){if(game.score>record){record=game.score;save('stormwing.best.v1',record);}}
function updateSound(){
  el('sound').setAttribute('aria-pressed',String(audio.enabled));
  el('sound').setAttribute('aria-label',audio.enabled?'사운드 끄기':'사운드 켜기');
  textValue('sound-text',audio.enabled?'사운드 켜짐':'사운드 꺼짐');
}
function showState(){
  const state=game.mode;document.body.dataset.mode=state;
  el('title-screen').hidden=state!=='title';
  const modal=['pause','over','won'].includes(state);el('state-screen').hidden=!modal;
  if(modal){
    const cfg={
      pause:['PAUSED','일시정지','준비되면 비행을 계속하세요.','계속하기'],
      over:['GAME OVER',game.checkpoint?SPECIALS[game.encounter].name+' 교전 종료':STAGES[game.stage].city+'에서 작전 종료','점수 '+game.score.toLocaleString('ko-KR')+'  ·  격추 '+game.kills+'기',game.checkpoint?SPECIALS[game.encounter].role+' 재도전':'이 구역 재도전'],
      won:['WORLD CLEAR',game.startStage===0?'10개국 완주!':'엄브라 크라운 격파!','최종보스 격파  ·  '+STAGES[game.startStage].city+' 출발\n격추 '+game.kills+'기\n최종 점수 '+game.score.toLocaleString('ko-KR'),'서울에서 다시 출격']
    }[state];
    textValue('state-kicker',cfg[0]);textValue('state-title',cfg[1]);textValue('state-detail',cfg[2]);
    el('state-primary').querySelector('span').textContent=cfg[3];
  }
  const canPause=state==='play'||state==='pause';
  pause.disabled=!canPause;pause.classList.toggle('resume',state==='pause');
  textValue('pause-text',state==='pause'?'계속하기':'일시정지');
  updateHud();
}
function updateHud(){
  scoreDigits(el('score'),game.score);scoreDigits(el('best'),Math.max(game.score,record));
  const zone=STAGES[game.stage],gun=WEAPONS[game.weapon],payload=PAYLOADS[game.payload];
  const elite=SPECIALS[game.encounter],suffix=['',' II',' III'][game.bombRank],payloadName=payload.name+suffix;
  const rack=game.missileRank===2?'4연장':game.missileRank===1?'쌍발':'';
  el('rack-row').hidden=!rack;el('mini-rack').hidden=!rack;
  textValue('rack-label',rack+' 추격탄');textValue('mini-rack',game.missileRank===2?'M×4':'M×2');
  textValue('mini-score',format(game.score));textValue('mini-lives','×'+game.lives);textValue('mini-power','Lv.'+game.power);
  textValue('mini-weapon',gun.name);textValue('weapon-name',gun.name);el('weapon-name').style.color=gun.color;el('mini-weapon').style.color=gun.color;
  resource('lives',game.lives,'남은 기체');
  textValue('power','LV.'+String(game.power).padStart(2,'0'));
  textValue('bomb-count','×'+game.bombs);textValue('bomb-name',payloadName);
  if(el('bomb-icon').dataset.kind!==game.payload){el('bomb-icon').src='./art/payload-'+game.payload+'.png';el('bomb-icon').dataset.kind=game.payload;}
  const ready=zoneReady(images,game.stage);
  start.disabled=!ready;
  const inSortie=game.mode==='play'||game.mode==='pause';
  el('kit-button').disabled=!ready||(!inSortie&&game.mode!=='title');
  bomb.disabled=game.mode!=='play'||!['wave','boss'].includes(game.phase)||game.bombs<=0||game.bombLock>0||!ready;
  bomb.setAttribute('aria-label',payloadName+' 사용, 남은 폭탄 '+game.bombs+'개');
  textValue('stage-name',game.orbit?'미국 · 지구 저궤도':zone.country+' · '+zone.name);textValue('stage-index',stageNumber(game.stage)+' / 10');
  el('plan-title').disabled=!images;
  el('side-route').disabled=!images||game.mode!=='title';
  const areaKey=game.orbit?'orbit':zone.code;
  if(lastArea!==areaKey){
    lastArea=areaKey;document.body.style.setProperty('--zone',game.orbit?'#9eddec':zone.color);
    const difficulty=difficultyAt(game.stage),label=el('stage-difficulty');
    label.textContent=difficulty.name;label.dataset.band=difficulty.name;
    label.title='난이도 '+difficulty.name+' · '+difficulty.multiplier+'배';
    el('route-thumb').src=game.orbit?'./art/earth-orbit.png':'./art/route-'+(game.stage+1)+'.png';
    textValue('route-city',game.orbit?'지구 저궤도':zone.name);
    textValue('route-code',(game.orbit?'LEO':zone.code)+' · '+stageNumber(game.stage)+' / 10');
    el('route-slots').setAttribute('aria-label','10개 구역 중 '+(game.stage+1)+'번째, '+zone.country+' · '+difficulty.name);
  }
  slotNodes.forEach((node,i)=>{
    node.classList.toggle('current',i===game.stage&&game.mode!=='won');
    node.classList.toggle('done',(i>=game.startStage&&i<game.stage)||(game.mode==='won'&&i>=game.startStage));
  });
  const inFlight=game.mode==='play';
  const status=inFlight?(game.field?'LOCK':{wave:'FLYING',warning:'ALERT',intercept:'INCOMING',boss:elite?'DUEL':'BOSS',clear:'CLEAR'}[game.phase]):statusText[game.mode];
  textValue('status-text',status);
  el('status-tag').classList.toggle('alert',inFlight&&(game.field||['warning','intercept','boss'].includes(game.phase)));
  el('boss-hud').hidden=!game.boss||!inFlight;
  if(game.boss){
    const b=game.boss;
    textValue('boss-name',elite?elite.role+' · '+b.name:b.name);
    textValue('boss-phase',elite?'P'+b.phaseLevel+'/'+(elite.thresholds.length+1):'');
    el('boss-hud').classList.toggle('shielded',b.shield);
    el('boss-fill').style.transform='scaleX('+Math.max(0,b.hp/b.max)+')';
    const track=el('boss-track');
    if(track.dataset.encounter!==game.encounter){
      track.dataset.encounter=game.encounter;
      const cuts=(elite?.thresholds||[]).slice().sort((a,b)=>a-b).map(fraction=>{
        const left=(fraction*100-.4)+'%',right=(fraction*100+.5)+'%';
        return 'transparent '+left+',#192730 '+left+' '+right+',transparent '+right;
      });
      track.style.setProperty('--cuts',cuts.length?'linear-gradient(90deg,'+cuts.join(',')+')':'none');
      track.style.setProperty('--core',elite?.color||'#efa16b');
    }
  }
  const shield=game.hero.shield;
  el('player-shield').hidden=!inFlight||shield<=0;
  if(shield>0)textValue('shield-time',(Math.ceil(shield*10)/10).toFixed(1)+'초');
  const field=inFlight&&game.field;
  el('pressure').hidden=!field;bomb.classList.toggle('breach-ready',Boolean(field));
  if(field){
    textValue('pressure-title',field.bossField?'차폐막 봉쇄 · 폭탄 사용':'전면 봉쇄 · 폭탄 사용');
    textValue('pressure-count',Math.max(0,field.limit-field.time).toFixed(1)+'초');
    el('pressure-bar').style.transform='scaleX('+Math.max(0,1-field.time/field.limit)+')';
  }
  let banner=null;
  if(inFlight){
    if(game.phase==='wave'&&game.stageTime<1.65)banner=[stageNumber(game.stage)+'  '+zone.city,FORMATIONS[game.stage].name];
    if(game.phase==='wave'&&game.orbit&&game.orbitTime<2.1)banner=['저궤도 진입','우주편대 접근'];
    if(game.phase==='warning')banner=['WARNING',STAGES[game.stage].boss+' 접근'];
    if(game.phase==='intercept')banner=[elite.role+' 출현',elite.name+'  /  특수 보급 접근'];
    if(game.phase==='clear'){
      const next=STAGES[game.stage+1];
      banner=next?['STAGE CLEAR','다음 '+next.city+' · '+FORMATIONS[game.stage+1].name]:['FINAL CLEAR',elite.name+' 격파'];
    }
  }
  let note=null;
  if(inFlight&&!field){
    if(game.message?.upgrade&&game.message.life>0)note=game.message;
    else if(game.freeze>0)note={text:'빙결 '+game.freeze.toFixed(1)+'초',color:'#a8eff6'};
    else if(game.phase==='wave'&&game.formationCue?.left>0){
      const cue=game.formationCue,formation=FORMATIONS[game.stage];
      const tip=game.stage===1?(cue.side>0?'왼쪽 대열 → 오른쪽 대열':'오른쪽 대열 → 왼쪽 대열'):formation.tip;
      note={text:tip,color:zone.color};
    }else if(game.message?.life>0)note=game.message;
  }
  el('field-note').hidden=!note;
  if(note){textValue('field-note',note.text);el('field-note').style.color=note.color;}
  el('notice').hidden=!banner;if(banner){textValue('notice-main',banner[0]);textValue('notice-sub',banner[1]);el('notice').classList.toggle('warning',game.phase==='warning'||game.phase==='intercept');el('notice').classList.toggle('elite-notice',game.phase==='intercept');}
}
function onEvent(type,variant){
  audio.event(type,variant);
  if(['over','won','clear','pause','hit'].includes(type))saveRecord();
  if(['start','stage','title','pause','resume','over','won'].includes(type)) {
    if(type!=='stage')clearInput();
    if(images&&['stage','start','title'].includes(type))ensureZone();
    showState();accum=0;
    if(type==='start'||type==='resume'){well.focus({preventScroll:true});}
    if(['pause','over','won'].includes(type)&&!dialog.open&&!prepDialog.open)el('state-primary').focus({preventScroll:true});
    if(type==='title')start.focus({preventScroll:true});
  }
  if(type==='eliteWarning')announce(SPECIALS[variant].role+' '+SPECIALS[variant].name+' 접근. 강화 보급 도착.');
  if(type==='districtCall')announce(FORMATIONS[game.stage].name+'. '+FORMATIONS[game.stage].tip);
  if(type==='orbit')announce('뉴욕 상공 통과. 지구 저궤도에 우주편대가 접근합니다.');
  if(type==='raidAlarm')announce('봉쇄 카운트다운. 폭탄을 사용하세요.');
  if(type==='breach')announce('봉쇄 해제.');
  if(type==='warning')announce('보스 접근. '+STAGES[game.stage].boss);
  if(type==='clear')announce('스테이지 클리어');
  if(type==='over'||type==='won')announce(el('state-title').textContent+' '+el('state-detail').textContent);
}
function ensureZone(){
  if(!images)return;
  const stage=game.stage;
  if(zoneReady(images,stage)){
    waitingStage=-1;el('zone-loading').hidden=true;
    if(stage<STAGES.length-1)loadZone(images,stage+1).catch(()=>{});
    return;
  }
  if(waitingStage===stage)return;
  waitingStage=stage;el('zone-loading').hidden=false;el('retry-zone').hidden=true;
  textValue('zone-loading-text',STAGES[stage].name+' 불러오는 중…');
  loadZone(images,stage).then(()=>{
    if(game.stage!==stage)return;
    waitingStage=-1;el('zone-loading').hidden=true;previousTime=0;accum=0;updateHud();
    if(stage<STAGES.length-1)loadZone(images,stage+1).catch(()=>{});
  }).catch(()=>{
    if(game.stage!==stage)return;
    waitingStage=-1;textValue('zone-loading-text','이 구역을 불러오지 못했어요.');el('retry-zone').hidden=false;
  });
}
function begin(){
  if(!images)return;
  const stage=game.mode==='won'?0:game.stage;
  audio.unlock();if(game.mode==='over')game.retry();else game.start(stage,game.weapon,game.payload);
}
function resume(){if(dialog.open||prepDialog.open)return;audio.unlock();game.resume();}
function openPlanner(section){
  if(prepDialog.open||dialog.open||!images)return;
  prepReturn=document.activeElement;prepResume=game.mode==='play';
  if(prepResume)game.pause();
  clearInput();displayPlanner({stage:game.stage,weapon:game.weapon,payload:game.payload,power:game.power},section,game.mode==='title');
}
function applyLoadout(selected){
  if(game.mode==='title') {
    prefs.stage=selected.stage;save('stormwing.depart.v2',prefs.stage);
    game.attract(selected.stage,selected.weapon,selected.payload);
  }else{game.weapon=selected.weapon;game.payload=selected.payload;if(game.weapon!=='whip')game.whip=null;}
  prefs.weapon=selected.weapon;prefs.payload=selected.payload;
  save('stormwing.weapon.v2',prefs.weapon);save('stormwing.payload.v2',prefs.payload);
  updateHud();
}
function closePlanner(){
  if(prepResume&&game.mode==='pause'&&!document.hidden)resume();
  else if(prepReturn?.isConnected)prepReturn.focus({preventScroll:true});
  prepResume=false;prepReturn=null;
}
function togglePause(){if(game.mode==='play')game.pause();else if(game.mode==='pause')resume();}
function toggleSound(){audio.setEnabled(!audio.enabled);save('stormwing.sound.v1',audio.enabled?'on':'off');updateSound();}
function openHelp(){
  if(dialog.open||prepDialog.open)return;helpReturn=document.activeElement;helpPaused=game.mode==='play';
  if(helpPaused)game.pause();clearInput();dialog.showModal();el('help-ok').focus({preventScroll:true});
}
function closeHelp(){if(dialog.open)dialog.close();}
dialog.addEventListener('close',()=>{
  if(helpPaused&&game.mode==='pause'&&!document.hidden)resume();
  else if(helpReturn?.isConnected)helpReturn.focus({preventScroll:true});
  helpPaused=false;helpReturn=null;
});
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeHelp();}});
el('plan-title').onclick=()=>openPlanner('route');el('side-route').onclick=()=>openPlanner('route');el('kit-button').onclick=()=>openPlanner('kit');
el('retry-zone').onclick=()=>ensureZone();
el('help').onclick=openHelp;el('close-help').onclick=closeHelp;el('help-ok').onclick=closeHelp;
el('sound').onclick=toggleSound;start.onclick=begin;pause.onclick=togglePause;bomb.onclick=()=>game.bomb();
el('state-primary').onclick=()=>game.mode==='pause'?resume():begin();
el('to-title').onclick=()=>{saveRecord();game.attract(prefs.stage,prefs.weapon,prefs.payload);};el('reload').onclick=()=>location.reload();

const moves=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight']);
window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||dialog.open||prepDialog.open)return;
  if(moves.has(e.code)&&game.mode==='play'){e.preventDefault();settlingTarget=null;keys.add(e.code);return;}
  if(e.code==='Enter'){
    if(e.target instanceof HTMLButtonElement)return;
    if(!e.repeat && ['title','won','over','pause'].includes(game.mode)){e.preventDefault();game.mode==='pause'?resume():begin();}
  } else if(e.code==='Escape'||e.code==='KeyP'){
    if(!e.repeat&&['play','pause'].includes(game.mode)){e.preventDefault();togglePause();}
  } else if(e.code==='KeyX'&&game.mode==='play'){
    e.preventDefault();if(!e.repeat)game.bomb();
  }
});
window.addEventListener('keyup',e=>keys.delete(e.code));
function stopWhenHidden(){clearInput();if(game.mode==='play')game.pause();previousTime=0;accum=0;}
window.addEventListener('blur',stopWhenHidden);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopWhenHidden();});
window.addEventListener('pagehide',saveRecord);
well.addEventListener('pointerdown',e=>{
  if(game.mode!=='play'||touch||e.button!==0)return;
  e.preventDefault();const box=well.getBoundingClientRect();
  touch={id:e.pointerId,lastX:e.clientX,lastY:e.clientY,x:game.hero.x,y:game.hero.y,sx:WIDTH/box.width*1.15,sy:HEIGHT/box.height*1.15};
  settlingTarget=null;well.setPointerCapture(e.pointerId);well.focus({preventScroll:true});
});
well.addEventListener('pointermove',e=>{
  if(!touch||touch.id!==e.pointerId)return;
  e.preventDefault();touch.x=clamp(touch.x+(e.clientX-touch.lastX)*touch.sx,14,WIDTH-14);
  touch.y=clamp(touch.y+(e.clientY-touch.lastY)*touch.sy,25,HEIGHT-18);
  touch.lastX=e.clientX;touch.lastY=e.clientY;
});
function endPointer(e){
  if(touch?.id!==e.pointerId)return;
  if(e.type==='pointerup')settlingTarget={
    x:clamp(touch.x+(e.clientX-touch.lastX)*touch.sx,14,WIDTH-14),
    y:clamp(touch.y+(e.clientY-touch.lastY)*touch.sy,25,HEIGHT-18)
  };
  touch=null;
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])well.addEventListener(event,endPointer);
well.addEventListener('contextmenu',e=>e.preventDefault());
function frame(now) {
  const elapsed=previousTime?Math.min((now-previousTime)/1000,.085):0;
  previousTime=now;
  const down=(...codes)=>codes.some(k=>keys.has(k));
  const action={dx:Number(down('ArrowRight','KeyD'))-Number(down('ArrowLeft','KeyA')),
    dy:Number(down('ArrowDown','KeyS'))-Number(down('ArrowUp','KeyW')),
    focus:down('ShiftLeft','ShiftRight'),target:touch||settlingTarget};
  accum+=elapsed;
  while(accum>=1/60){
    accum-=1/60;
    if(zoneReady(images,game.stage)&&(game.mode!=='title'||!reduced))game.step(1/60,action);
  }
  if(settlingTarget&&Math.hypot(game.hero.x-settlingTarget.x,game.hero.y-settlingTarget.y)<.2)settlingTarget=null;
  if(zoneReady(images,game.stage))renderGame(canvas,images,game,reduced);
  radarTime+=elapsed;
  if(radarTime>.08){if(radarVisible.matches)renderRadar(el('radar'),game,reduced);updateHud();radarTime=0;}
  if(zoneReady(images,game.stage))audio.tick(game.stage,game.phase==='boss',game.encounter,game.boss?.phaseLevel||1);
  requestAnimationFrame(frame);
}
updateSound();showState();
loadArt().then(art=>{
  images=art;ensureZone();delete document.body.dataset.loading;updateHud();renderRadar(el('radar'),game,reduced);requestAnimationFrame(frame);
  if(!navigator.connection?.saveData){
    const warm=async()=>{for(let i=1;i<STAGES.length;i++){try{await loadZone(images,i);}catch{}}};
    if('requestIdleCallback' in window)window.requestIdleCallback(warm,{timeout:1500});else setTimeout(warm,300);
  }
}).catch(()=>{el('title-screen').hidden=true;el('load-failed').hidden=false;});
