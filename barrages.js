const DOWN=Math.PI/2,TAU=Math.PI*2;

// Patterns share emitters. The opening angle and the gaps in each volley stay readable.
export function fireBarrage(game,b,pattern) {
  const n=b.count,hero=game.hero,hot=b.hp<b.max*.47;
  const from=(x,y,angle,speed,large=false)=>game.hostile(x,y,angle,speed,large);
  const aimed=(x,y)=>Math.atan2(hero.y-y,hero.x-x);
  function fan(x,y,angle,count,gap,speed,large=false) {
    for(let i=0;i<count;i++)from(x,y,angle+(i-(count-1)/2)*gap,speed,large);
  }
  function ring(x,y,count,rotation,speed) {
    for(let i=0;i<count;i++)from(x,y,rotation+TAU*i/count,speed);
  }
  const x=b.x,y=b.y+12,aim=aimed(x,y),s=n%2===0?1:-1;
  switch(pattern) {
    case 'fan':
      fan(x,y,DOWN+Math.sin(n*.7)*.20,5,.24,66);
      if(n%3===0)from(x,y,aim,88,true);
      return 1.27;
    case 'pincer':
      for(const d of [-1,1])fan(x+d*28,y,DOWN+d*(s*.18-.13),4,.20,91);
      if(n%2===0)fan(x,y,aim,3,.22,109,true);
      return 1.18;
    case 'needle':
      if(n%4===0){fan(x,y,DOWN,9,.18,89);return .99;}
      fan(x+s*16,y,aim,3,.16,119);
      if(n%3===0)fan(x-s*20,y,DOWN+s*.24,3,.21,97);
      return .42;
    case 'sweep':
      fan(x+s*20,y,DOWN+s*.20+(n%5-2)*.20,5,.17,79);
      if(n%4===0)ring(x,y,10,n*.17,57);
      return .88;
    case 'tide':
      for(let i=-3;i<=3;i++){
        if(i===(n%5)-2)continue;
        from(x+i*10,y+Math.abs(i)*2,DOWN+i*.135,63+Math.abs(i)*4,true);
      }
      if(n%2===0)fan(x,y,aim,3,.27,85);
      return 1.30;
    case 'helix':
      ring(x,y,9,n*.31,67);
      if(n%4===0)fan(x,y+4,aim,3,.22,99,true);
      return .67;
    case 'bridge': {
      const opening=[.16,.34,.52,.34][(n-1)%4];
      for(const side of [-1,1])fan(x+side*29,y,DOWN+side*opening,4,.14,91);
      if(n%4===3)fan(x,y,aim,5,.18,113,true);
      return .86;
    }
    case 'trident':
      for(const d of [-1,0,1])fan(x+d*23,y,DOWN+d*.31+Math.sin(n*.8)*.22,hot?3:2,.16,83);
      return hot?.87:1.05;
    case 'prism':
      ring(x,y,12,n*.29,67);
      fan(x+s*22,y,aimed(x+s*22,y),hot?5:3,.18,hot?110:102,true);
      if(hot&&n%3===0)fan(x-s*22,y,aimed(x-s*22,y)-s*.22,3,.18,98);
      return hot?.73:.94;
    case 'eclipse':
      if(!hot){
        for(const d of [-1,1])fan(x+d*28,y,DOWN+d*.24+Math.sin(n*.8)*.22,4,.18,82);
        if(n%3===0)fan(x,y,aim,3,.17,103,true);
        return 1.00;
      }
      ring(x,y,11,n*.255,68);
      if(n%2===0)fan(x+s*19,y+4,aim,4,.17,100,true);
      return .78;
  }
}
