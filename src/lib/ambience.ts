// A sparse, original wind-chime score synthesized in the browser.
export function ambience() {
  const ctx = new AudioContext(),
    bus = ctx.createGain();
  bus.gain.value = 0.08;
  bus.connect(ctx.destination);
  const score = [220, 329.63, 440, 293.66, 392, 261.63, 329.63, 196];
  let note = 0;
  function chime() {
    const now = ctx.currentTime,
      f = score[note++ % score.length];
    for (const ratio of [1, 2.001]) {
      const o = ctx.createOscillator(),
        g = ctx.createGain();
      o.frequency.value = f * ratio;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.26 / ratio, now + 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 5);
      o.connect(g);
      g.connect(bus);
      o.start();
      o.stop(now + 5.1);
    }
  }
  chime();
  const timer = window.setInterval(chime, 3300);
  return {
    mute(value: boolean) {
      bus.gain.setTargetAtTime(value ? 0 : 0.08, ctx.currentTime, 0.12);
    },
    close() {
      clearInterval(timer);
      void ctx.close();
    },
  };
}
