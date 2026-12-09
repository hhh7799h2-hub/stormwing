import {STAGES,WEAPONS,PAYLOADS,stageNumber} from './campaign.js';
import {SPECIALS,specialAt} from './challenges.js';
import {FLEETS} from './fleets.js';
import {FORMATIONS} from './formations.js';
import {MAX_POWER,departurePower,upgradeLabel} from './upgrades.js';
import {stylePickupGlyph} from './pickup_art.js';
import {difficultyAt} from './pressure.js';
const el=id=>document.getElementById(id);
function element(tag,cls,text){
  const node=document.createElement(tag);
  if(cls)node.className=cls;if(text!==undefined)node.textContent=text;
  return node;
}
function picture(url){const img=new Image();img.alt='';img.src=url;return img;}
export function preparePlanner(onApply,onClosed){
  const dialog=el('prep-dialog');
  const state={stage:0,weapon:'spread',payload:'shock'};
  let chooseRoute=true;
  const mapButtons=[],kitButtons=[];
  function refresh(){
    for(const [i,btn] of mapButtons.entries())btn.setAttribute('aria-pressed',String(i===state.stage));
    for(const {btn,field,key} of kitButtons)btn.setAttribute('aria-pressed',String(state[field]===key));
    const power=chooseRoute?departurePower(state.stage):state.power;
    const weapon=WEAPONS[state.weapon].name,list=el('tier-list');
    el('tier-summary').textContent=weapon+' 강화표 · Lv.'+power+' / '+MAX_POWER;
    list.replaceChildren();
    for(let level=1;level<=MAX_POWER;level++){
      const row=element('li',level===power?'current':'');
      row.append(element('b','','Lv.'+String(level).padStart(2,'0')),element('span','',upgradeLabel(state.weapon,level)));
      list.append(row);
    }
    const area=STAGES[state.stage];
    const difficulty=difficultyAt(state.stage);
    el('chart-code').textContent=area.code+'  ·  '+stageNumber(state.stage)+' / 10  ·  '+difficulty.name+' ×'+difficulty.multiplier;
    el('chart-place').textContent=area.country+' · '+area.city;
    const encounter=SPECIALS[specialAt(state.stage)];
    el('chart-landmark').textContent=encounter?area.landmark+'  /  '+encounter.role+' '+encounter.name:area.landmark;
    el('chart-image').src='./art/route-'+(state.stage+1)+'.png';
    const fleet=FLEETS[state.stage];
    el('chart-aircraft').style.backgroundImage='url("./art/fleet-'+(state.stage+1)+'.png")';
    el('chart-airframe').textContent=fleet.name+' · '+fleet.airframe;
    el('chart-fleet-detail').textContent=fleet.detail;
    const formation=FORMATIONS[state.stage];
    el('chart-pattern').textContent=formation.name;
    el('chart-tip').textContent=formation.tip;
  }
  STAGES.forEach((zone,i)=>{
    const btn=element('button','chart-choice');btn.type='button';btn.style.setProperty('--tone',zone.color);
    const name=difficultyAt(i).name;
    btn.setAttribute('aria-label',stageNumber(i)+' '+zone.country+' '+zone.city+' · '+name);
    const text=element('span');text.append(element('small','',stageNumber(i)+' / '+zone.code+' · '+name),element('b','',zone.country));
    btn.append(picture('./art/route-'+(i+1)+'.png'),text);
    btn.onclick=()=>{state.stage=i;refresh();};mapButtons.push(btn);el('postcards').append(btn);
  });
  for(const [field,options,group] of [['weapon',WEAPONS,'gun-options'],['payload',PAYLOADS,'bomb-options']]){
    for(const [key,item] of Object.entries(options)){
      const btn=element('button','equip-choice');btn.type='button';btn.style.setProperty('--tone',item.color);
      btn.setAttribute('aria-label',item.name);btn.setAttribute('title',item.desc);
      const art=element('span','equip-art');art.setAttribute('aria-hidden','true');
      const glyph=element('i','');stylePickupGlyph(glyph,field==='payload'?'payload':'weapon',key);
      art.append(glyph);
      btn.append(art,element('b','',item.name),element('small','',item.desc));
      btn.onclick=()=>{state[field]=key;refresh();};
      kitButtons.push({btn,field,key});el(group).append(btn);
    }
  }
  function tab(section){
    const route=section==='route';
    el('route-page').hidden=!route;el('kit-page').hidden=route;
    el('tab-route').setAttribute('aria-pressed',String(route));el('tab-kit').setAttribute('aria-pressed',String(!route));
  }
  el('tab-route').onclick=()=>tab('route');el('tab-kit').onclick=()=>tab('kit');
  el('close-prep').onclick=()=>dialog.close();
  el('apply-prep').onclick=()=>{onApply({...state});dialog.close();};
  dialog.addEventListener('close',onClosed);
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
  });
  return (current,section,canTravel)=>{
    chooseRoute=canTravel;
    Object.assign(state,current);
    el('prep-title').textContent=canTravel?'출격 준비':'무장 변경';
    el('tab-route').disabled=!canTravel;
    tab(canTravel?section:'kit');refresh();dialog.showModal();
    (canTravel&&section==='route'?mapButtons[state.stage]:kitButtons.find(option=>option.field==='weapon'&&option.key===state.weapon).btn).focus({preventScroll:true});
  };
}
