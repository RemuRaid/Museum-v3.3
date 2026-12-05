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
  let outdoor=false;
  return {
    setOutdoor(value:boolean) {
      if(value===outdoor)return;
      outdoor=value;
      outdoors.gain.setTargetAtTime(value?.83:.035,ctx.currentTime,.65);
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
