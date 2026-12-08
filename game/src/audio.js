export function createAudio() {
  let context;
  let muted = false;

  function unlock() {
    if (muted || !window.AudioContext) return;
    context ??= new AudioContext();
    if (context.state === 'suspended') void context.resume().catch(() => {});
  }

  function tone(frequency, end, duration, volume, offset = 0) {
    const at = context.currentTime + offset;
    const osc = context.createOscillator();
    osc.frequency.setValueAtTime(frequency, at);
    osc.frequency.exponentialRampToValueAtTime(end, at + duration);
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(.001, at + duration);
    osc.connect(gain).connect(context.destination);
    osc.start(at);
    osc.stop(at + duration);
  }

  function crowd() {
    const frames = Math.ceil(context.sampleRate * 1.35);
    const buffer = context.createBuffer(1, frames, context.sampleRate);
    const wave = buffer.getChannelData(0);
    for (let i = 0; i < frames; i += 1) wave[i] = Math.random() * 2 - 1;
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 620;
    filter.Q.value = .55;
    const at = context.currentTime;
    const volume = context.createGain();
    volume.gain.setValueAtTime(.001, at);
    volume.gain.linearRampToValueAtTime(.35, at + .13);
    volume.gain.exponentialRampToValueAtTime(.001, at + 1.34);
    source.connect(filter).connect(volume).connect(context.destination);
    source.start();
  }

  function play(event) {
    if (muted || context?.state !== 'running') return;
    if (event === 'shot') tone(160, 51, .19, .33);
    if (event === 'pass') tone(220, 89, .12, .19);
    if (event === 'save' || event === 'tackle') tone(104, 55, .11, .20);
    if (event === 'start' || event === 'fulltime') tone(1700, 2460, .24, .09);
    if (event === 'goal') {
      crowd();
      [392, 494, 587, 784].forEach((note, i) => tone(note, note, .4, .11, i * .085));
    }
  }

  return {
    unlock, play,
    toggle() {
      muted = !muted;
      unlock();
      return !muted;
    },
  };
}
