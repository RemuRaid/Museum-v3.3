/** Soft, locally synthesized music and outdoor ambience. */
export function ambience() {
  const ctx = new AudioContext();
  const master = ctx.createGain();
  const outdoors = ctx.createGain();
  master.gain.value = .48;
  outdoors.gain.value = .035;
  outdoors.connect(master);
  master.connect(ctx.destination);
  void ctx.resume().catch(() => {});

  const chords = [[130.81,196,246.94,329.63],[110,164.81,261.63,329.63],
    [87.31,130.81,220,261.63],[98,146.83,196,293.66]];
  let chord = 0;
  function playChord() {
    const now = ctx.currentTime;
    for (const [index, frequency] of chords[chord].entries()) {
      const voice = ctx.createOscillator(), envelope = ctx.createGain();
      const start = now + index * .24;
      voice.type = index === 0 ? "sine" : "triangle";
      voice.frequency.value = frequency;
      envelope.gain.setValueAtTime(.0001,start);
      envelope.gain.linearRampToValueAtTime(index === 0 ? .028 : .013,start+2.1);
      envelope.gain.exponentialRampToValueAtTime(.0001,start+10.5);
      voice.connect(envelope).connect(master);
      voice.start(start);
      voice.stop(start+10.55);
    }
    chord = (chord+1)%chords.length;
  }

  const wind = ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
  const samples = wind.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  const breeze = ctx.createBufferSource(), low = ctx.createBiquadFilter(), air = ctx.createGain();
  breeze.buffer=wind; breeze.loop=true;
  low.type="lowpass";low.frequency.value=370;
  air.gain.value=.09;
  breeze.connect(low).connect(air).connect(outdoors);
  breeze.start();
  const chatter=ctx.createBufferSource(), voices=ctx.createBiquadFilter();
  const café=ctx.createGain(), cadence=ctx.createOscillator(), modulation=ctx.createGain();
  chatter.buffer=wind;chatter.loop=true;
  voices.type="bandpass";voices.frequency.value=550;voices.Q.value=.7;
  café.gain.value=0;
  const murmur=ctx.createGain();murmur.gain.value=.45;
  cadence.frequency.value=1.27;modulation.gain.value=.29;
  cadence.connect(modulation).connect(murmur.gain);
  chatter.connect(voices).connect(murmur).connect(café).connect(master);
  cadence.start();chatter.start();

  function effect(kind:"door"|"page"|"step"){
    const now=ctx.currentTime;
    const noise=ctx.createBufferSource(), filter=ctx.createBiquadFilter(), envelope=ctx.createGain();
    noise.buffer=wind;
    filter.type="bandpass";
    filter.frequency.value=kind==="page"?1800:kind==="door"?380:190;
    filter.Q.value=kind==="door"?1.4:.65;
    const length=kind==="door"?.63:kind==="page"?.17:.085;
    envelope.gain.setValueAtTime(.0001,now);
    envelope.gain.linearRampToValueAtTime(kind==="door"?.2:kind==="page"?.07:.034,now+.015);
    envelope.gain.exponentialRampToValueAtTime(.0001,now+length);
    noise.connect(filter).connect(envelope).connect(master);
    noise.start(now,Math.random());
    noise.stop(now+length+.02);
  }

  let birdTimer:number;
  function birds() {
    const now=ctx.currentTime, count=2+Math.floor(Math.random()*3);
    const base=1350+Math.random()*870;
    for(let i=0;i<count;i++){
      const time=now+i*(.16+Math.random()*.045), length=.11+Math.random()*.08;
      const whistle=ctx.createOscillator(), envelope=ctx.createGain();
      whistle.frequency.setValueAtTime(base*.8,time);
      whistle.frequency.exponentialRampToValueAtTime(base*(1.22+i*.08),time+length*.43);
      whistle.frequency.exponentialRampToValueAtTime(base*.87,time+length);
      envelope.gain.setValueAtTime(.0001,time);
      envelope.gain.exponentialRampToValueAtTime(.065,time+length*.32);
      envelope.gain.exponentialRampToValueAtTime(.0001,time+length);
      whistle.connect(envelope).connect(outdoors);
      whistle.start(time);whistle.stop(time+length+.02);
    }
    birdTimer=window.setTimeout(birds,4400+Math.random()*7000);
  }

  playChord();
  const musicTimer=window.setInterval(playChord,8500);
  birdTimer=window.setTimeout(birds,1300);
  let outdoor=false, caféPresence=0, night=false;
  function caféVolume(){
    café.gain.setTargetAtTime(caféPresence * (night ? .069 : .055),ctx.currentTime,.7);
  }
  return {
    effect,
    setCafé(place:string) {
      const presence=place==="Café Sol"?1:place==="Entrance Hall"&&night?.19:0;
      if(presence===caféPresence)return;
      caféPresence=presence;
      caféVolume();
    },
    setNight(value:boolean) {
      night=value;
      caféVolume();
      outdoors.gain.setTargetAtTime(outdoor?(night?.46:.83):.035,ctx.currentTime,.65);
    },
    setOutdoor(value:boolean) {
      if(value===outdoor)return;
      outdoor=value;
      outdoors.gain.setTargetAtTime(value?(night?.46:.83):.035,ctx.currentTime,.65);
    },
    mute(value:boolean) {
      master.gain.setTargetAtTime(value?0:.48,ctx.currentTime,.12);
    },
    close() {
      clearInterval(musicTimer);clearTimeout(birdTimer);
      void ctx.close();
    },
  };
}
