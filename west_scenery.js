// Each motion is attached to a point on the painted, vertically looping terrain.
const tileHeight=1280;

function pixel(c,x,y,w,h,color){
  c.fillStyle=color;
  c.fillRect(Math.round(x),Math.round(y),w,h);
}

function thread(c,points,color){
  c.fillStyle=color;
  for(let i=1;i<points.length;i++){
    const [ax,ay]=points[i-1], [bx,by]=points[i];
    const steps=Math.ceil(Math.max(Math.abs(bx-ax),Math.abs(by-ay)));
    for(let j=0;j<=steps;j++){
      const t=steps?j/steps:0;
      c.fillRect(Math.round(ax+(bx-ax)*t),Math.round(ay+(by-ay)*t),1,1);
    }
  }
}

function kiteFlyer(c,foot,t){
  const x=Math.round(65+Math.sin(t*.83)*6),y=Math.round(foot-43+Math.sin(t*1.13)*3);
  thread(c,[[82,foot-5],[80,foot-10],[77,foot-16],[x+3,y+11],[x,y+4]],'#a69b79');
  const rows=['...a...','..aab..','.aaabb.','aaacbbb','.aacbb.','..acb..','...c...','...c...'];
  const ink={a:'#c58a73',b:'#6d9289',c:'#cfb48c'};
  rows.forEach((row,dy)=>{
    for(let dx=0;dx<row.length;dx++)if(ink[row[dx]])pixel(c,x+dx-3,y+dy-3,1,1,ink[row[dx]]);
  });
  const flick=Math.round(Math.sin(t*2.2)*2);
  thread(c,[[x,y+5],[x+2,y+8],[x+1+flick,y+10],[x+1+flick,y+13]],'#9b8c70');
  pixel(c,x+flick,y+10,4,1,'#bb8a72');
  pixel(c,81,foot-6,3,4,'#8d686b');pixel(c,81,foot-8,2,2,'#bd936f');
  pixel(c,82,foot-9,2,1,'#726a58');pixel(c,80,foot-5,2,1,'#9d795f');
  pixel(c,81,foot-2,1,2,'#75695a');pixel(c,83,foot-2,1,2,'#75695a');
}

function regatta(c,y,t,x,phase){
  const tide=t*.55+phase;
  const dx=Math.round(x+6*Math.sin(tide)),dy=Math.round(y+2*Math.sin(tide*.8));
  // A standing costumed oarsman in the stern and a masked guest in the saloon.
  const hull=['..........................a','.........................aa','.......................aaa.',
    '...................aaabbc..','..............aaabbbccc....','.........aaabbbccc.........',
    '...aaaabbbccc..............','..abbbccc..................','aaacc......................'];
  const colors={a:'#bcc0a2',b:'#876e69',c:'#405956'};
  hull.forEach((row,j)=>{
    for(let i=0;i<row.length;i++)if(colors[row[i]])pixel(c,dx+i,dy+j,1,1,colors[row[i]]);
  });
  for(const [i,j,coat] of [[16,1,'#99727b'],[9,4,'#83928a']]){
    pixel(c,dx+i,dy+j-3,2,2,'#c9ad87');pixel(c,dx+i-1,dy+j-4,4,1,'#91755e');
    pixel(c,dx+i-1,dy+j-1,3,4,coat);
  }
  pixel(c,dx+8,dy+4,3,1,'#c5b293');
  const swing=Math.round(Math.sin(t*2.3+phase)*3);
  thread(c,[[dx+8,dy+4],[dx+2+swing,dy+7],[dx-2+swing,dy+12]],'#a49b7f');
  if(swing<1)pixel(c,dx-6+swing,dy+13,6,1,'#72948b');
}

function rescueWind(c,top,t){
  const flap=Math.round(2*Math.sin(t*2.5));
  thread(c,[[52,top+10],[53,top+7],[57,top+7]],'#8b9490');
  for(let i=0;i<7;i++){
    const dy=Math.round(flap*i/7+Math.sin(t*3+i*.55)*.7);
    pixel(c,55+i,top+7+dy,1,i<3?3:2,i%3<2?'#ad7264':'#bab4a2');
  }
  for(let i=0;i<5;i++){
    const u=(t*.36+i/5)%1;
    const cx=18+u*10+2*Math.sin(5*u),cy=top-2-u*12;
    pixel(c,cx,cy,2+Math.round(u*3),1,u>.65?'#708489':'#899799');
  }
}

function surfacingSeal(c,x,y,t,phase){
  const beat=(t*.17+phase)%1;
  if(beat<.58){
    const turn=Math.sin(Math.PI*beat/.58),head=Math.round(turn*5);
    pixel(c,x-4,y-head,6,4,'#657682');pixel(c,x-2,y-head-1,4,1,'#849397');
    pixel(c,x+1,y-head,1,1,'#435964');pixel(c,x+2,y-head+2,3,1,'#a3a8a1');
  }
  const spread=Math.round(2+beat*7);
  pixel(c,x-spread-3,y+3,3,1,'#62838c');pixel(c,x+spread,y+2,4,1,'#66898e');
}

function movingCab(c,x,y,t,phase){
  const lane=(t*5+phase)%132;
  let px=Math.round(x+lane-27);
  // The street facade and passenger stand hide both ends of this short block.
  const rows=['........xxx........','......xyyyyx.......','.....xbcbccyx......',
    '..xxxcccxbccyxx....','.yyyyyyyyyyyyyyxx.','yyybybyyyyybybyyyx.',
    'xxyyyyyyyyyyyyyyyy.','..xzzx......xzzx...'];
  const ink={x:'#867c61',y:'#c5a35d',c:'#809197',b:'#62727a',z:'#48575d'};
  rows.forEach((row,dy)=>{
    for(let i=0;i<row.length;i++){
      if(px+i<x+1||px+i>x+92)continue;
      const color=ink[row[i]];
      if(color)pixel(c,px+i,y+dy-Math.floor((px+i-x)/14),1,1,color);
    }
  });
}

export function drawWesternLife(c,g,reduced=false){
  const stage=g.stage;
  if(stage!==5&&stage!==7&&stage!==8&&stage!==9)return;
  const clock=reduced?0:g.clock;
  const offset=Math.floor(g.scroll)%tileHeight;
  function visit(world,callback){
    let y=(world+offset)%tileHeight;
    if(y>tileHeight-56)y-=tileHeight;
    if(y>=-54&&y<475)callback(y);
  }
  if(stage===5){
    visit(1191,y=>kiteFlyer(c,y,clock));
  }else if(stage===7){
    visit(1170,y=>regatta(c,y,clock,73,0));
    visit(644,y=>regatta(c,y,clock,199,2));
    visit(414,y=>regatta(c,y,clock,59,4));
  }else if(stage===8){
    visit(973,y=>rescueWind(c,y,clock));
    visit(1119,y=>surfacingSeal(c,241,y,clock,.14));
    visit(596,y=>surfacingSeal(c,95,y,clock,.42));
  }else if(!g.orbit||g.orbitTime<2.7){
    visit(1215,y=>movingCab(c,221,y,clock,41));
    visit(391,y=>movingCab(c,235,y,clock,10));
  }
}
