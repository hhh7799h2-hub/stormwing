// World coordinates match the two granite approach roads in the looping Neva map.
const BRIDGES = [1092, 466];
const YARD = 1280;
const HEIGHT = 420;
const round = Math.round;

function smooth(a, b, n) {
  const t = Math.max(0, Math.min(1, (n-a)/(b-a)));
  return t*t*(3-2*t);
}

function block(c, x, y, w, h, color) {
  c.fillStyle=color;
  c.fillRect(round(x),round(y),w,h);
}

// Deliberately stepped raster edges keep the steel lattice in the map's pixel grid.
function beam(c, x1, y1, x2, y2, color, thickness=1) {
  const ax=round(x1), ay=round(y1), bx=round(x2), by=round(y2);
  const dx=bx-ax,dy=by-ay,sx=Math.sign(dx),sy=Math.sign(dy);
  c.fillStyle=color;
  if(ay===by) {
    c.fillRect(Math.min(ax,bx),ay,Math.abs(dx)+1,thickness);
  }else if(Math.abs(dx)>=Math.abs(dy)){
    let start=ax,row=ay;
    for(let i=1;i<=Math.abs(dx);i++){
      const x=ax+sx*i,y=round(ay+dy*i/Math.abs(dx));
      if(y!==row){
        c.fillRect(Math.min(start,x-sx),row,Math.abs(x-start),thickness);
        start=x;row=y;
      }
    }
    c.fillRect(Math.min(start,bx),row,Math.abs(bx-start)+1,thickness);
  }else{
    let start=ay,col=ax;
    for(let i=1;i<=Math.abs(dy);i++){
      const x=round(ax+dx*i/Math.abs(dy)),y=ay+sy*i;
      if(x!==col){
        c.fillRect(col,Math.min(start,y-sy),1,Math.abs(y-start)+thickness-1);
        start=y;col=x;
      }
    }
    c.fillRect(col,Math.min(start,by),1,Math.abs(by-start)+thickness);
  }
}

function polygon(c, points, color) {
  c.fillStyle=color;
  c.beginPath();
  c.moveTo(round(points[0][0]),round(points[0][1]));
  for(let i=1;i<points.length;i++) c.lineTo(round(points[i][0]),round(points[i][1]));
  c.closePath();
  c.fill();
}

function lamp(c,x,y,lit) {
  block(c,x,y-6,1,7,'#55596b');
  block(c,x-1,y-8,3,2,'#747181');
  block(c,x,y-7,1,2,lit?'#dfb999':'#c3a899');
}

function riverTram(c,x,y,clock) {
  // Seen from the stern: a low double-decker with amber saloon windows and
  // a red boot stripe. Its wake trails downstream as it passes the bridge.
  x=round(x); y=round(y);
  const wakeColors=['#77809a','#8d8fa5','#a29bad'];
  for(let k=0;k<5;k++){
    const step=(Math.floor(clock*5)+k*5)%25;
    const spread=6+step*.26;
    const color=wakeColors[Math.max(0,2-Math.floor(step/9))];
    beam(c,x-spread-2,y+12+step,x-spread+1,y+13+step,color);
    beam(c,x+spread-1,y+13+step,x+spread+2,y+12+step,color);
  }
  polygon(c,[[x-6,y-10],[x,y-19],[x+6,y-11],[x+8,y+13],[x+5,y+16],[x-5,y+16],[x-7,y+13]],'#464f68');
  polygon(c,[[x-7,y-11],[x-1,y-20],[x+2,y-18],[x+7,y-10],[x+7,y+12],[x+4,y+14],[x-5,y+14],[x-8,y+11]],'#b07f8d');
  polygon(c,[[x-6,y-11],[x-1,y-19],[x+1,y-17],[x+6,y-10],[x+6,y+10],[x+4,y+12],[x-4,y+12],[x-7,y+9]],'#c0b2a8');
  polygon(c,[[x-4,y-8],[x,y-13],[x+4,y-8],[x+4,y+7],[x-4,y+8]],'#798c95');
  block(c,x-3,y-8,6,14,'#cbbfae');
  block(c,x-2,y-5,4,6,'#9aa5a4');
  block(c,x-1,y-3,2,4,'#b67f83');
  block(c,x-1,y-3,2,1,'#62687b');
  for(let sy=0;sy<4;sy++){
    block(c,x-5,y-6+sy*4,1,2,'#747c8f');
    block(c,x+4,y-6+sy*4,2,2,'#dabc9f');
  }
  beam(c,x-5,y+10,x+4,y+10,'#7c8790');
  block(c,x,y-15,1,2,'#e1c1a1');
}

function approach(c,outer,hinge,roadY) {
  const sign=Math.sign(hinge-outer);
  const y1=roadY(outer),y2=roadY(hinge);
  polygon(c,[[outer,y1-2],[hinge,y2-2],[hinge,y2+6],[outer,y1+6]],'#656173');
  polygon(c,[[outer,y1-4],[hinge,y2-4],[hinge,y2+3],[outer,y1+3]],'#a5959b');
  beam(c,outer,y1-4,hinge,y2-4,'#c0a9a5');
  beam(c,outer,y1+2,hinge,y2+2,'#797884',2);
  for(let x=outer+sign*6;Math.abs(hinge-x)>5&&Math.sign(hinge-x)===sign;x+=sign*9){
    const y=roadY(x);
    block(c,x,y-5,1,3,'#7d7885');
    if(Math.abs(x-outer)%27===15)lamp(c,x,y-3,true);
  }
  const p=hinge;
  polygon(c,[[p-6,y2+2],[p+6,y2+1],[p+5,y2+8],[p+1,y2+11],[p-4,y2+9]],'#686575');
  beam(c,p-4,y2+7,p+4,y2+6,'#ad9699');
}

function leaf(c,hinge,end,roadY,opening) {
  const side=Math.sign(end-hinge);
  const len=Math.abs(end-hinge);
  const angle=opening*1.115;
  const dx=side*len*Math.cos(angle);
  const lift=len*Math.sin(angle)*.83;
  const startY=roadY(hinge)-1;
  const dy=roadY(hinge+dx)-roadY(hinge)-lift;
  const kin=t=>[hinge+dx*t,startY+dy*t];
  const [tipX,tipY]=kin(1);
  // Muted, offset silhouette makes the raised span visibly separate from water.
  const shx=2+opening*9, shy=5+opening*10;
  polygon(c,[[hinge+2,startY+5],[tipX+shx,tipY+shy],[tipX+shx,tipY+shy+4],[hinge+2,startY+9]],'#525970');
  polygon(c,[[hinge,startY-3],[tipX,tipY-3],[tipX,tipY+2],[hinge,startY+5]],'#706d80');
  polygon(c,[[hinge,startY-3],[tipX,tipY-3],[tipX,tipY],[hinge,startY+2]],'#a2939c');
  beam(c,hinge,startY-4,tipX,tipY-4,'#c2aaab');
  beam(c,hinge,startY+3,tipX,tipY+1,'#666678',2);
  const trussColor='#7e7a8c';
  for(let i=0;i<7;i++) {
    const [sx,sy]=kin(i/7),[ex,ey]=kin((i+1)/7);
    const trussH=5+(1-i/7)*3;
    beam(c,sx,sy-4,sx,sy-trussH,trussColor);
    beam(c,sx,sy-trussH,ex,ey-4,'#85818f');
    beam(c,sx,sy-trussH,ex,ey-5-(1-(i+1)/7)*3,'#8b8593');
    if(i%2===0)block(c,sx,sy-2,1,1,'#d0adb1');
  }
  block(c,hinge-1,startY,3,3,'#676b7b');
  block(c,hinge,startY+1,1,1,'#beaaa4');
  block(c,tipX,tipY-4,1,1,'#dcab95');
}

export function drawNeva(c,g,reduced=false) {
  if(g.stage!==6)return;
  const offset=Math.floor(g.scroll),clock=reduced?0:g.clock;
  for(const [index,anchor] of BRIDGES.entries()) {
    let y=(anchor+offset)%YARD;
    if(y>YARD-90)y-=YARD;
    if(y<-90||y>HEIGHT+90)continue;
    const center=index===0?159:164;
    const leftHinge=index===0?98:101;
    const rightHinge=index===0?220:227;
    const roadY=x=>round(y-(x-center)*.116);
    // Sync the opening with the ship and camera travel so the opening can be
    // witnessed on the first crossing, even after a late-stage departure.
    const passage=g.mode==='title'?110+(1-Math.cos(clock*.55))*125:y;
    const opening=reduced?.7:smooth(129,224,passage)*(1-smooth(299,405,passage));
    const relative=reduced?-17:Math.max(-99,Math.min(104,(238-passage)*.73));
    const shipX=center+round(Math.sin((relative+5)*.021)*3);
    riverTram(c,shipX,y+relative,clock);
    approach(c,2,leftHinge,roadY);
    approach(c,318,rightHinge,roadY);
    // Stand lamps on either hinge. These are background lights below the rails.
    lamp(c,leftHinge-5,roadY(leftHinge)-3,opening>.4);
    lamp(c,rightHinge+5,roadY(rightHinge)-4,opening>.4);
    leaf(c,rightHinge,center,roadY,opening);
    leaf(c,leftHinge,center,roadY,opening);
  }
}
