// One continuous braid follows the same centerline as the weapon's hit test.
// Reusing the sample buffer keeps a long, multi-target ribbon inexpensive to animate.
const samples=[];
const step=3.5;
const tau=Math.PI*2;
const px=n=>Math.round(n*2)/2;

function put(index,x,y,distance){
  const s=samples[index]||(samples[index]={});
  s.x=x;s.y=y;s.distance=distance;
}

function spool(points){
  let count=1,total=0,next=step;
  put(0,points[0].x,points[0].y,0);
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
    if(!length)continue;
    const end=total+length;
    while(next<end){
      const f=(next-total)/length;
      put(count++,a.x+f*dx,a.y+f*dy,next);
      next+=step;
    }
    total=end;
  }
  if(total>0){
    const end=points[points.length-1];
    put(count++,end.x,end.y,total);
  }
  return count;
}

function twist(count,level,time){
  const length=samples[count-1].distance;
  const pitch=30-level*.64;
  for(let i=0;i<count;i++){
    const s=samples[i],before=samples[Math.max(0,i-1)],after=samples[Math.min(count-1,i+1)];
    const tx=after.x-before.x,ty=after.y-before.y,len=Math.hypot(tx,ty)||1;
    const nx=-ty/len,ny=tx/len;
    const taper=Math.min(1,s.distance/13,(length-s.distance)/11);
    const slowWave=Math.sin(s.distance*.063-time*3.8)*(.58+level*.052)*taper;
    s.cx=s.x+nx*slowWave;s.cy=s.y+ny*slowWave;
    const phase=tau*s.distance/pitch-time*6.7;
    const radius=(.99+level*.121)*(.45+.55*taper);
    const strand=Math.sin(phase)*radius;
    s.ox=nx*strand;s.oy=ny*strand;
    s.face=Math.cos(phase)>=0?1:-1;
  }
}

function strand(c,count,side,width,color){
  c.beginPath();c.lineWidth=width;c.strokeStyle=color;
  for(let i=0;i<count;i++){
    const p=samples[i],x=px(p.cx+side*p.ox),y=px(p.cy+side*p.oy);
    if(i===0)c.moveTo(x,y);else c.lineTo(x,y);
  }
  c.stroke();
}

function sheath(c,count,rank){
  c.beginPath();
  c.moveTo(px(samples[0].cx),px(samples[0].cy));
  for(let i=2;i<count-1;i+=2)c.lineTo(px(samples[i].cx),px(samples[i].cy));
  const last=samples[count-1];
  c.lineTo(px(last.cx),px(last.cy));
  c.strokeStyle='#48295f';c.lineWidth=4.25+rank*.225;c.stroke();
  c.strokeStyle='#7542a4';c.lineWidth=2.5+rank*.222;c.stroke();
  if(rank>=4){
    c.strokeStyle=rank<10?'#a560cd':'#cb7ce4';c.lineWidth=.8+rank*.045;c.stroke();
  }
}

function light(c,count,level,time){
  // The brighter thread passes over one side, disappears behind the coil, then
  // emerges on the other. Leave a break at each silhouette rather than joining them.
  let previous=0;
  c.beginPath();c.strokeStyle=level<6?'#e5bbff':'#efcaff';c.lineWidth=level<10?1.13:1.55;
  for(let i=0;i<count;i++){
    const p=samples[i],x=px(p.cx+p.face*p.ox),y=px(p.cy+p.face*p.oy);
    if(p.face!==previous)c.moveTo(x,y);else c.lineTo(x,y);
    previous=p.face;
  }
  c.stroke();
  const spacing=96-level*3.1,travel=time*73;
  let glint=Math.floor(-travel/spacing);
  for(let i=1;i<count-1;i++){
    const p=samples[i],band=Math.floor((p.distance-travel)/spacing);
    if(band===glint)continue;
    glint=band;
    const x=Math.round(p.cx+p.face*p.ox),y=Math.round(p.cy+p.face*p.oy);
    c.fillStyle='#eedcff';c.fillRect(x-1,y,3,1);
    if(level>=6)c.fillRect(x,y-1,1,3);
    if(level>=12){c.fillStyle='#bf83eb';c.fillRect(x+2,y-2,1,1);}
  }
}

function tip(c,sample,hasLock,level){
  const x=Math.round(sample.x),y=Math.round(sample.y);
  c.fillStyle='#552b7a';c.fillRect(x-2,y-1,5,3);c.fillRect(x-1,y-2,3,5);
  c.fillStyle=hasLock?'#dfa1ff':'#bb8aef';
  c.fillRect(x-1,y-2,3,4);c.fillRect(x-2,y-1,5,2);
  c.fillStyle='#f3dfff';c.fillRect(x,y-1,1,2);
  if(hasLock&&level>=8){c.fillStyle='#d6a7f5';c.fillRect(x-4,y,1,1);c.fillRect(x+4,y,1,1);}
}

function contactKnots(c,beam,reduced){
  if(!beam.contacts?.length||beam.pulse>.2)return;
  const gap=reduced?3:2+Math.round(Math.max(0,beam.pulse||0)*16);
  c.fillStyle=reduced||beam.pulse>.1?'#bc9bdd':'#efceff';
  for(const hit of beam.contacts){
    const x=Math.round(hit.x),y=Math.round(hit.y);
    c.fillRect(x-gap-2,y-1,2,1);c.fillRect(x+gap+1,y,2,1);
    c.fillRect(x-1,y-gap-1,1,2);c.fillRect(x+1,y+gap,1,2);
  }
}

export function drawPlasmaWhip(c,beam,level,clock,reduced=false){
  if(!beam?.points||beam.points.length<2)return;
  const count=spool(beam.points);
  if(count<2)return;
  const rank=Math.min(15,Math.max(1,level)),time=reduced?0:clock;
  twist(count,rank,time);
  c.save();c.lineJoin='round';c.lineCap='round';
  sheath(c,count,rank);
  strand(c,count,-1,1.29+rank*.057,'#a276d8');
  strand(c,count,1,1.31+rank*.058,'#c086eb');
  light(c,count,rank,time);
  tip(c,samples[count-1],Boolean(beam.locks?.length),rank);
  contactKnots(c,beam,reduced);
  c.restore();
}
