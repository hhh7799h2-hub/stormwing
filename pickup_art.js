// One line of 24×24 transparent sprites, in the same order as tools/pickup_art.py.
const TILE = 24;
const LAST_FRAME = 16;
const weapons = {spread:1, laser:2, homing:3, arc:4, whip:5, plasma:5};
const payloads = {shock:8, frost:9, seeker:10};

export function pickupFrame(kind,option) {
  switch (kind) {
    case 'power': return 0;
    case 'weapon': return Object.hasOwn(weapons,option) ? weapons[option] : 1;
    case 'shield': return 6;
    case 'bomb':
    case 'reserve': return 7;
    case 'payload': return Object.hasOwn(payloads,option) ? payloads[option] : 8;
    case 'warhead': return Number(option)>=2 ? 12 : 11;
    case 'rack': return Number(option)>=2 ? 14 : 13;
    case 'repair': return 15;
    case 'medal': return 16;
    default: return 0;
  }
}

export function drawPickupGlyph(ctx,atlas,kind,option,x,y,clock=0) {
  const frame=pickupFrame(kind,option);
  const lift=clock ? Math.round(.65*Math.sin(clock*2.5+frame*.62)) : 0;
  ctx.drawImage(atlas,frame*TILE,0,TILE,TILE,Math.round(x)-12,Math.round(y)-12+lift,TILE,TILE);
}

export function stylePickupGlyph(element,kind,option) {
  element.classList.add('pickup-glyph');
  element.dataset.pickup=kind;
  element.style.setProperty('--pickup-at',pickupFrame(kind,option)*100/LAST_FRAME+'%');
}
