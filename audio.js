import {TRACKS,BOSS_TRACK,BREAKWATER_TRACK,UMBRA_TRACK,UMBRA_CODA} from './world_music.js';
const HZ=n=>440*2**((n-69)/12);
const leadGain={triangle:.13,square:.041,mutedBrass:.09};
export class ChipAudio {
  constructor(enabled) {this.enabled=enabled;this.context=null;this.running=false;this.step=0;this.next=0;this.lastNoise=-1;this.lastFleetCue=-1;this.nextDistrictCall=0;}
  unlock() {
    if(!this.enabled)return;
    try {
      if(!this.context) {
        const Context=window.AudioContext||window.webkitAudioContext;
        if(!Context)return;
        this.context=new Context();
        // A short harmonic series keeps the brass warm on small speakers.
        this.brassWave=this.context.createPeriodicWave(new Float32Array(7),Float32Array.of(0,1,.58,.23,.30,.13,.06));
        this.master=this.context.createGain();this.master.gain.value=.52;this.master.connect(this.context.destination);
        const n=Math.ceil(this.context.sampleRate*.35);
        this.hiss=this.context.createBuffer(1,n,this.context.sampleRate);
        const data=this.hiss.getChannelData(0);
        for(let i=0;i<n;i++)data[i]=(Math.random()*2-1)*.65;
      }
      if(this.context.state==='suspended')this.context.resume().catch(()=>{});
    } catch {this.context=null;}
  }
  setEnabled(on) {
    this.enabled=on;
    if(on)this.unlock();
    if(this.context&&this.master)this.master.gain.setTargetAtTime(on?.52:0,this.context.currentTime,.015);
    this.next=0;
  }
  tone(freq,sec,shape,amp,at=this.context.currentTime,to=null) {
    const ctx=this.context,osc=ctx.createOscillator(),vol=ctx.createGain();
    if(shape==='mutedBrass')osc.setPeriodicWave(this.brassWave);else osc.type=shape;
    osc.frequency.setValueAtTime(freq,at);
    if(to)osc.frequency.exponentialRampToValueAtTime(Math.max(25,to),at+sec);
    vol.gain.setValueAtTime(.0001,at);vol.gain.exponentialRampToValueAtTime(amp,at+.006);vol.gain.exponentialRampToValueAtTime(.0001,at+sec);
    osc.connect(vol);vol.connect(this.master);osc.start(at);osc.stop(at+sec+.01);
    osc.onended=()=>{osc.disconnect();vol.disconnect();};
  }
  noise(sec,amp,at,low=1800) {
    const ctx=this.context,src=ctx.createBufferSource(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();
    src.buffer=this.hiss;filter.type='lowpass';filter.frequency.setValueAtTime(low,at);filter.frequency.exponentialRampToValueAtTime(150,at+sec);
    gain.gain.setValueAtTime(amp,at);gain.gain.exponentialRampToValueAtTime(.0001,at+sec);
    src.connect(filter);filter.connect(gain);gain.connect(this.master);src.start(at);src.stop(at+sec);
    src.onended=()=>{src.disconnect();filter.disconnect();gain.disconnect();};
  }
  snare(at,level){
    this.noise(.086,.12*level,at,3300);
    this.tone(192,.070,'triangle',.070*level,at,116);
  }
  event(name,variant){
    if(name==='start'||name==='stage'||name==='resume'){this.running=true;this.next=0;if(name!=='resume'){this.step=0;this.nextDistrictCall=0;}}
    if(['pause','over','won','title'].includes(name)){this.running=false;this.next=0;}
    if(!this.enabled||!this.context||this.context.state!=='running')return;
    const t=this.context.currentTime;
    if(name==='fire'){
      if(variant==='laser')this.tone(980,.093,'sine',.063,t,310);
      else if(variant==='homing')this.tone(160,.093,'triangle',.082,t,380);
      else if(variant==='arc')this.tone(705,.062,'square',.025,t,359);
      else if(variant==='whip'){this.tone(173,.24,'triangle',.055,t,293);this.tone(487,.13,'sine',.035,t+.06,329);}
      else this.tone(585,.047,'triangle',.050,t,248);
    }
    else if(name==='pop' && t-this.lastNoise>.075){this.noise(.14,.15,t);this.lastNoise=t;}
    else if(name==='shield'){this.tone(493,.2,'sine',.14,t,740);this.tone(988,.28,'triangle',.085,t+.09);}
    else if(name==='pickup'&&variant==='power'){[72,79,84].forEach((n,i)=>this.tone(HZ(n),.13,'triangle',.14,t+i*.063));}
    else if(name==='pickup') {this.tone(784,.10,'square',.082,t);this.tone(1175,.15,'triangle',.15,t+.068);}
    else if(name==='bomb'&&variant==='frost'){[84,88,91].forEach((n,i)=>this.tone(HZ(n),.30,'sine',.13,t+.07*i));}
    else if(name==='bomb'&&variant==='seeker'){for(let i=0;i<4;i++)this.tone(205+i*40,.14,'triangle',.12,t+.07*i,590);}
    else if(name==='burst'){this.noise(.13,.12,t,2400);}
    else if(name==='diveTell'){this.tone(990,.26,'triangle',.12,t,415);}
    else if(name==='districtCall'){
      if(!this.running||t<this.nextDistrictCall||!Number.isInteger(variant)||!TRACKS[variant])return;
      this.nextDistrictCall=t+1.2;
      if(variant===1){
        this.snare(t,.50);this.snare(t+.18,.87);
      }else{
        const note=TRACKS[variant].root+19;
        this.tone(HZ(note),.075,'triangle',.068,t);
        this.tone(HZ(note+3),.115,'sine',.081,t+.105);
      }
    }
    else if(name==='radialCharge'&&t-this.lastFleetCue>.22){
      this.lastFleetCue=t;this.tone(560,.08,'square',.050,t);this.tone(835,.11,'triangle',.11,t+.12);
    }
    else if(name==='ring'){this.tone(152,.15,'triangle',.10,t,70);}
    else if(name==='armorCrack'){this.noise(.145,.15,t,3100);this.tone(260,.13,'triangle',.11,t,81);}
    else if(name==='starWing'){this.tone(660,.16,'sine',.12,t,1140);}
    else if(name==='orbit'){
      this.noise(.31,.12,t,3600);
      [67,74,79,86].forEach((note,i)=>this.tone(HZ(note),.31,'sine',.13,t+i*.105));
    }
    else if(name==='enrage'){this.tone(196,.32,'sawtooth',.065,t,98);}
    else if(name==='raidAlarm'){
      this.tone(932,.085,'square',.055,t,698);
      this.tone(932,.085,'square',.055,t+.16,698);
      this.tone(740,.16,'triangle',.11,t+.32,554);
    }
    else if(name==='breach'){
      this.noise(.13,.15,t,2700);
      this.tone(175,.18,'triangle',.15,t,55);
      this.tone(659,.15,'sine',.10,t+.055,988);
    }
    else if(name==='eliteSupply'){
      [74,81,86].forEach((note,i)=>this.tone(HZ(note),.115,'triangle',.10,t+i*.067));
    }
    else if(name==='eliteWarning'){
      const note=variant==='final'?47:49;
      this.tone(HZ(note),.28,'sawtooth',.064,t);
      this.tone(HZ(note+6),.26,'triangle',.15,t+.22);
      this.tone(HZ(note+12),.34,'triangle',.11,t+.44,HZ(note+11));
    }
    else if(name==='hit'||name==='bomb'){this.noise(.32,.32,t,3400);this.tone(name==='bomb'?145:240,.30,'sawtooth',.14,t,40);}
    else if(name==='warning'){for(let i=0;i<3;i++)this.tone(392,.15,'square',.08,t+i*.31,490);}
    else if(name==='clear'||name==='won'){[0,4,7,12].forEach((n,i)=>this.tone(HZ(67+n),.18,'triangle',.15,t+i*.11));}
    else if(name==='over'){[57,53,50,45].forEach((n,i)=>this.tone(HZ(n),.25,'triangle',.14,t+i*.13));}
    else if(name==='start') {this.tone(390,.14,'triangle',.12,t,780);}
  }
  tick(stage,boss,encounter='sector',phaseLevel=1) {
    if(!this.enabled||!this.running||!this.context||this.context.state!=='running')return;
    const now=this.context.currentTime;
    if(this.next<now-.1||!this.next)this.next=now+.012;
    let elite=null;
    if(boss&&encounter==='mid')elite=BREAKWATER_TRACK;
    if(boss&&encounter==='final')elite=phaseLevel>=3?UMBRA_CODA:UMBRA_TRACK;
    if(elite&&elite!==this.eliteTrack)this.step=0;
    this.eliteTrack=elite;
    const eclipse=boss&&stage===TRACKS.length-1;
    const tr=elite||(eclipse?BOSS_TRACK:TRACKS[stage]);
    const beat=60/(tr.tempo+(boss&&!elite&&!eclipse?5:0))/2;
    while(this.next<now+.075) {
      const s=this.step++,t=this.next,bar=Math.floor(s/8)%4,chord=tr.root+tr.chords[bar];
      const note=tr.steps[s%32],bass=tr.bass[s%8],drum=tr.accents[s%8];
      const lead=tr.replyWave&&bar%2===1?tr.replyWave:tr.wave;
      if(note!==null)this.tone(HZ(chord+12+note),beat*(tr.noteLength??.83),lead,leadGain[lead],t);
      if(bass!==null)this.tone(HZ(chord-12+bass),beat*.95,'triangle',.16,t);
      if(drum===3)this.tone(94,.11,'sine',.22,t,37);
      if(drum===2)this.noise(.085,.102,t,2500);
      if(drum===1)this.noise(.036,.060,t,4300);
      if(drum===4){this.snare(t,.40);this.snare(t+beat*.20,.76);}
      this.next+=beat;
    }
  }
}
