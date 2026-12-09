// All anchors use the same 320 × 1280 coordinate system as the painted landscapes.
const TILE = 1280;
const SCREEN = 420;

function onShore(ctx, scroll, x, y, reach, paint) {
  const screenY = (Math.floor(scroll) + y) % TILE;
  const origin = screenY > TILE - reach ? screenY - TILE : screenY;
  if (origin < -reach || origin > SCREEN + reach) return;
  ctx.save();
  ctx.translate(x, origin);
  paint();
  ctx.restore();
}

function rect(ctx, color, x, y, w = 1, h = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

function line(ctx, color, x1, y1, x2, y2) {
  // Integer raster strokes match the physical pixel scale of the painted texture.
  let x = Math.round(x1), y = Math.round(y1);
  const ex = Math.round(x2), ey = Math.round(y2);
  const dx = Math.abs(ex - x), dy = -Math.abs(ey - y);
  const ax = x < ex ? 1 : -1, ay = y < ey ? 1 : -1;
  let error = dx + dy;
  ctx.fillStyle = color;
  for (;;) {
    ctx.fillRect(x, y, 1, 1);
    if (x === ex && y === ey) break;
    const twice = error * 2;
    if (twice >= dy) { error += dy; x += ax; }
    if (twice <= dx) { error += dx; y += ay; }
  }
}

function shape(ctx, color, points) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  for (let i=2; i<points.length; i+=2) ctx.lineTo(points[i], points[i+1]);
  ctx.closePath();
  ctx.fill();
}

function steam(ctx, time, color) {
  for (let k=0; k<2; k++) {
    const fraction = (time * .52 + k * .51) % 1;
    const rise = Math.round(fraction * 8);
    const x = k * 3 + Math.round(Math.sin(fraction * 5.7 + k));
    rect(ctx, color, x, -rise, 1, 2);
    if (rise > 2) rect(ctx, color, x + 1, -rise - 1);
  }
}

function cycle(ctx, time, direction, paint) {
  ctx.scale(direction, 1);
  // A jacket, bent knee and an alternating crank give the little rider a readable gait.
  for (const x of [-5, 4]) {
    rect(ctx,'#566b65',x,-2,4,4);
    rect(ctx,'#566b65',x+1,-3,2,6);
    rect(ctx,'#a5b09a',x+1,-1,2,2);
  }
  line(ctx, '#679879', -4,0,-1,-5);
  line(ctx, '#679879', -4,0,1,0);
  line(ctx, '#9ab58c', -1,-4,1,0);
  line(ctx, '#679879', 1,0,4,-4);
  line(ctx, '#5d7466', 6,0,3,-6);
  rect(ctx, '#586c62', 3,-6,3);
  const kick = Math.sin(time*8) >= 0 ? 1 : -1;
  line(ctx, '#596d65', -2,-5,kick,-3);
  line(ctx, '#596d65', kick,-3,kick+1,-1);
  rect(ctx, '#586b65', kick,-1,3);
  rect(ctx, paint,-3,-8,4,4);
  rect(ctx, paint,-2,-9,4);
  line(ctx,'#bd9d7e',1,-8,3,-6);
  rect(ctx,'#c8ac87',0,-11,3,3);
  rect(ctx,'#748c81',-1,-12,4,2);
  rect(ctx,'#b3b8a1',0,-12,3);
}

function bikeLane(ctx, scroll, time, x, y, span, slope, shirt, phase) {
  const a=time*.29+phase;
  const travel=Math.round(span*(.5-.5*Math.cos(a)));
  onShore(ctx,scroll,x+travel,y+Math.round(travel*slope),15,
    ()=>cycle(ctx,time+phase,Math.sin(a)>=0?1:-1,shirt));
}

function drum(ctx, t) {
  // The left stick contacts the front skin as the right one rises for the next beat.
  const left = Math.cos(t*5.4), right = Math.cos(t*5.4+2.9);
  line(ctx, '#cead83', 49,31, 45+Math.round(3*left), 27+Math.round(6*left));
  line(ctx, '#d9bb8d', 60,30, 56+Math.round(2*right), 24+Math.round(5*right));
  rect(ctx, '#dfbd90', 45+Math.round(3*left),27+Math.round(6*left),2);
}

function carpBanner(ctx,t) {
  rect(ctx,'#89785f',0,-13,2,17);
  rect(ctx,'#cfb487',0,-14,2);
  const shift=Math.round(Math.sin(t*2)*1.3);
  line(ctx,'#918572',1,-12,5,-10);
  shape(ctx,'#a67667',[4,-10,11,-12,18,-10+shift,23,-12+shift,22,-8+shift,24,-6+shift,17,-7+shift,11,-6,5,-7]);
  rect(ctx,'#d0a988',4,-10,2,3);
  rect(ctx,'#605f55',7,-10);
  rect(ctx,'#bd9580',11,-9,2);rect(ctx,'#c49a84',14,-8,2);
  const small=-Math.round(Math.cos(t*2)*1.3);
  line(ctx,'#918572',1,-7,4,-5);
  shape(ctx,'#7c9692',[3,-5,9,-7,14,-5+small,18,-6+small,17,-3+small,18,-2+small,13,-3+small,8,-2,4,-3]);
  rect(ctx,'#c3b79c',4,-5,2,2);rect(ctx,'#586c69',7,-5);
}

function riverFerry(ctx,t) {
  const drift=Math.sin(t*.21-.75);
  const x=Math.round(147+29*drift), y=Math.round(-7*drift);
  const heading=Math.cos(t*.21-.75)>=0?1:-1;
  ctx.translate(x,y);
  ctx.scale(heading,1);
  // Three reflected bands sit under a low, two-deck river cruiser.
  for(let i=0;i<4;i++) {
    const wobble=Math.round(Math.sin(t*2+i));
    rect(ctx,i%2?'#68717b':'#536676',-14+i*5+wobble,6+(i%2),5);
  }
  line(ctx,'#72818b',-19,6,-28,9);
  line(ctx,'#627584',-20,3,-30,3);
  shape(ctx,'#3d4f61',[-18,-1,19,-2,20,0,16,4,9,6,-13,6,-18,3]);
  shape(ctx,'#9e8f83',[-18,-2,16,-3,20,-2,16,1,-14,3,-19,1]);
  rect(ctx,'#c3a78b',-15,0,28);
  shape(ctx,'#818788',[-14,-6,12,-7,15,-5,16,-2,-15,-1]);
  rect(ctx,'#bbaa91',-13,-6,25);
  for(let i=0;i<6;i++) rect(ctx,i%2?'#c3ac8b':'#d3bf97',-12+i*4,-4,2,2);
  rect(ctx,'#687780',-11,-9,18,3);rect(ctx,'#c3b198',-12,-9,21);
  for(const n of [-9,-5,-1,3]) rect(ctx,'#a9b9a9',n,-8,2);
  rect(ctx,'#8e7d77',-8,-12,3,3);rect(ctx,'#c49d87',-8,-12,3);
  rect(ctx,'#acaa9a',5,-12,1,3);rect(ctx,'#9b6b71',2,-12,3);
}

function coracle(ctx, t, phase, shirt) {
  ctx.translate(Math.round(Math.sin(t*.54+phase)*4),Math.round(Math.cos(t*.68+phase)*2));
  const sweep = Math.sin(t*2.1+phase);
  const px = 9+Math.round(sweep*2), py = 1+Math.round(sweep*4);
  line(ctx,'#79a295',-9,3,-5,5);
  line(ctx,'#78a092',-5,6,2,6);
  line(ctx,'#75a393',6,5,9,3);
  shape(ctx,'#7b8068',[-8,-1,-6,-4,-2,-5,4,-5,8,-3,9,0,6,3,2,5,-3,4,-7,2]);
  shape(ctx,'#c0ab7d',[-8,-1,-6,-3,-1,-4,4,-4,7,-2,7,0,5,2,-2,3,-6,2]);
  shape(ctx,'#927f60',[-5,-1,-3,-2,3,-2,5,-1,5,1,2,2,-3,1]);
  rect(ctx,'#c1a47a',-4,2,2);rect(ctx,'#ad9975',0,3,2);
  rect(ctx,shirt,-1,-4,4,4);rect(ctx,'#b79975',1,-7,2,3);
  shape(ctx,'#d0b889',[-4,-6,0,-10,2,-10,6,-6,3,-5,-1,-5]);
  rect(ctx,'#dac091',-2,-7,3);
  line(ctx,'#ae9670',2,-2,px,py);
  line(ctx,'#a38a66',px-1,py,px+1,py+1);
  if (sweep>.25) rect(ctx,'#8aa99a',px+2,py+2,3);
}

export function drawEasternLife(ctx, g, reduced=false) {
  const t = reduced ? 0 : g.clock;
  const s = g.scroll;
  switch (g.stage) {
    case 0:
      bikeLane(ctx,s,t,234,1122,69,.058,'#9b756a',1.36);
      bikeLane(ctx,s,t,10,730,69,-.055,'#73888f',2.45);
      onShore(ctx,s,231,1106,13,()=>steam(ctx,t,'#c9c5a7'));
      break;
    case 2:
      onShore(ctx,s,220,1045,63,()=>drum(ctx,t));
      onShore(ctx,s,307,427,18,()=>carpBanner(ctx,t));
      break;
    case 3:
      onShore(ctx,s,0,1082,25,()=>riverFerry(ctx,t));
      onShore(ctx,s,250,807,13,()=>steam(ctx,t,'#a09a92'));
      break;
    case 4:
      onShore(ctx,s,117,1186,16,()=>coracle(ctx,t,0,'#ad8370'));
      onShore(ctx,s,204,749,16,()=>coracle(ctx,t,.9,'#80908e'));
      onShore(ctx,s,98,385,16,()=>coracle(ctx,t,2.4,'#95956c'));
      break;
  }
}
