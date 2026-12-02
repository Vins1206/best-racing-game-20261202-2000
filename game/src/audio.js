// Sound, synthesized live with WebAudio: no audio files, no network.
// An engine hum that follows speed, a skid hiss, countdown beeps, a
// checkpoint chime and a finish fanfare. Silent until the first gesture.

export function createAudio() {
  let context = null;
  let engineOsc = null;
  let engineGain = null;
  let skidSource = null;
  let skidGain = null;
  let muted = false;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
      engineOsc = context.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 60;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 700;
      engineGain = context.createGain();
      engineGain.gain.value = 0;
      engineOsc.connect(filter).connect(engineGain).connect(context.destination);
      engineOsc.start();
      // Looping noise for skids.
      const length = context.sampleRate;
      const buffer = context.createBuffer(1, length, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
      skidSource = context.createBufferSource();
      skidSource.buffer = buffer;
      skidSource.loop = true;
      const skidFilter = context.createBiquadFilter();
      skidFilter.type = 'bandpass';
      skidFilter.frequency.value = 900;
      skidGain = context.createGain();
      skidGain.gain.value = 0;
      skidSource.connect(skidFilter).connect(skidGain).connect(context.destination);
      skidSource.start();
      return true;
    } catch {
      return false;
    }
  }

  function unlock() {
    if (ensure() && context.state === 'suspended') context.resume();
  }

  function beep(frequency, seconds, when, volume) {
    if (!context || muted) return;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = 'sine';
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, context.currentTime + when);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + when + seconds);
    osc.connect(gain).connect(context.destination);
    osc.start(context.currentTime + when);
    osc.stop(context.currentTime + when + seconds + 0.02);
  }

  function engine(speedRatio, drifting, offTrack) {
    if (!context || muted) return;
    const target = 0.045 + speedRatio * 0.05;
    engineGain.gain.setTargetAtTime(target, context.currentTime, 0.08);
    engineOsc.frequency.setTargetAtTime(55 + speedRatio * 190, context.currentTime, 0.06);
    skidGain.gain.setTargetAtTime(drifting || offTrack ? 0.05 : 0, context.currentTime, 0.05);
  }

  function engineOff() {
    if (!context) return;
    engineGain.gain.setTargetAtTime(0, context.currentTime, 0.05);
    skidGain.gain.setTargetAtTime(0, context.currentTime, 0.05);
  }

  function countdown(final) {
    unlock();
    if (final) beep(880, 0.5, 0, 0.25);
    else beep(440, 0.18, 0, 0.2);
  }

  function checkpoint() {
    unlock();
    beep(660, 0.12, 0, 0.15);
    beep(990, 0.2, 0.1, 0.15);
  }

  function scrape() {
    unlock();
    beep(180, 0.08, 0, 0.12);
  }

  function fanfare() {
    unlock();
    [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.35, i * 0.13, 0.2));
  }

  function toggleMute() {
    muted = !muted;
    if (muted) engineOff();
    return muted;
  }

  function isMuted() {
    return muted;
  }

  return { unlock, engine, engineOff, countdown, checkpoint, scrape, fanfare, toggleMute, isMuted };
}
