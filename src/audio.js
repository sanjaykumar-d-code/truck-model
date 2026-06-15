// Web Audio API Synthesizer for ApexAxle cinematic sounds
export class SoundFX {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.noiseBuffer = null;
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineLfo = null;
    this.engineLfoGain = null;
    this.engineGain = null;
    this.engineFilter = null;
    this.isEngineRunning = false;
  }

  init() {
    if (this.ctx) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioContextClass();
    
    // Master volume control
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.6, this.ctx.currentTime);
    this.masterGain.connect(this.ctx.destination);

    // Create a shared white noise buffer for whooshes, air release, and tires
    this.noiseBuffer = this.createNoiseBuffer();
  }

  createNoiseBuffer() {
    const bufferSize = this.ctx.sampleRate * 2; // 2 seconds
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  // A helper to create waveshaper distortion curves
  makeDistortionCurve(amount) {
    const k = typeof amount === 'number' ? amount : 50;
    const n_samples = 44100;
    const curve = new Float32Array(n_samples);
    const deg = Math.PI / 180;
    for (let i = 0; i < n_samples; ++i) {
      const x = (i * 2) / n_samples - 1;
      curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }

  startEngine() {
    if (!this.ctx || this.isEngineRunning) return;
    
    const now = this.ctx.currentTime;
    
    // Oscillators for sub-bass combustion sound
    this.engineOsc1 = this.ctx.createOscillator();
    this.engineOsc1.type = 'triangle';
    this.engineOsc1.frequency.setValueAtTime(14, now); // Sub-bass fundamental

    this.engineOsc2 = this.ctx.createOscillator();
    this.engineOsc2.type = 'sawtooth';
    this.engineOsc2.frequency.setValueAtTime(28, now); // First octave / harmonic grit

    // Distortion node to add combustion dirtiness
    const distortion = this.ctx.createWaveShaper();
    distortion.curve = this.makeDistortionCurve(80);
    distortion.oversample = '4x';

    // Lowpass filter to muffle the combustion and make it feel enclosed
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.setValueAtTime(90, now);
    this.engineFilter.Q.setValueAtTime(2.0, now);

    // Low-frequency oscillator (LFO) to simulate individual engine cylinder strokes (revs/idle pulsing)
    this.engineLfo = this.ctx.createOscillator();
    this.engineLfo.type = 'sine';
    this.engineLfo.frequency.setValueAtTime(8, now); // 8 Hz idle pulse

    this.engineLfoGain = this.ctx.createGain();
    this.engineLfoGain.gain.setValueAtTime(4, now); // Modulates pitch by 4 Hz

    // Connect LFO to pitch
    this.engineLfo.connect(this.engineLfoGain);
    this.engineLfoGain.connect(this.engineOsc1.frequency);
    this.engineLfoGain.connect(this.engineOsc2.frequency);

    // Engine volume node
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.setValueAtTime(0, now); // Start silent, fade in
    this.engineGain.gain.linearRampToValueAtTime(0.5, now + 1.2); // Start ramp

    // Wire up the engine synthesiser
    this.engineOsc1.connect(distortion);
    this.engineOsc2.connect(distortion);
    distortion.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);

    // Start everything
    this.engineOsc1.start(now);
    this.engineOsc2.start(now);
    this.engineLfo.start(now);
    
    this.isEngineRunning = true;
  }

  setEngineSpeed(speed, rampTime = 0.1) {
    if (!this.isEngineRunning || !this.ctx) return;
    const now = this.ctx.currentTime;
    
    // Scale frequency based on speed multiplier
    const baseFreq1 = 14 * speed;
    const baseFreq2 = 28 * speed;
    const lfoFreq = 8 * speed;

    this.engineOsc1.frequency.exponentialRampToValueAtTime(baseFreq1, now + rampTime);
    this.engineOsc2.frequency.exponentialRampToValueAtTime(baseFreq2, now + rampTime);
    this.engineLfo.frequency.linearRampToValueAtTime(lfoFreq, now + rampTime);
    
    // Filter opens up as engine revs
    const filterFreq = 90 + (speed - 1) * 80;
    this.engineFilter.frequency.exponentialRampToValueAtTime(filterFreq, now + rampTime);

    // Engine volume slightly increases with speed
    const vol = 0.5 + (speed - 1.0) * 0.25;
    this.engineGain.gain.linearRampToValueAtTime(vol, now + rampTime);
  }

  stopEngine() {
    if (!this.isEngineRunning || !this.ctx) return;
    const now = this.ctx.currentTime;
    
    this.engineGain.gain.linearRampToValueAtTime(0, now + 0.5);
    setTimeout(() => {
      try {
        this.engineOsc1.stop();
        this.engineOsc2.stop();
        this.engineLfo.stop();
      } catch (e) {}
      this.isEngineRunning = false;
    }, 500);
  }

  // Click sound for the headlights relay
  playClick() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    
    // Mechanical contact sound (high frequency oscillator + transient noise)
    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2500, now);
    osc.frequency.exponentialRampToValueAtTime(800, now + 0.01);
    
    gainNode.gain.setValueAtTime(0.15, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.012);
    
    osc.connect(gainNode);
    gainNode.connect(this.masterGain);
    
    osc.start(now);
    osc.stop(now + 0.015);

    // Hum/buzz of the bulbs starting
    const buzzOsc = this.ctx.createOscillator();
    const buzzGain = this.ctx.createGain();
    buzzOsc.type = 'sawtooth';
    buzzOsc.frequency.setValueAtTime(120, now); // low mains hum
    
    buzzGain.gain.setValueAtTime(0.06, now);
    buzzGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    const buzzFilter = this.ctx.createBiquadFilter();
    buzzFilter.type = 'lowpass';
    buzzFilter.frequency.setValueAtTime(400, now);

    buzzOsc.connect(buzzFilter);
    buzzFilter.connect(buzzGain);
    buzzGain.connect(this.masterGain);
    buzzOsc.start(now);
    buzzOsc.stop(now + 0.35);
  }

  // Camera flying whoosh sound
  playWhoosh(duration = 1.0) {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(1.5, now);
    
    // Sweep the filter frequency to create a dynamic rushing sound
    filter.frequency.setValueAtTime(150, now);
    filter.frequency.exponentialRampToValueAtTime(1400, now + duration * 0.4);
    filter.frequency.exponentialRampToValueAtTime(250, now + duration);

    const gainNode = this.ctx.createGain();
    gainNode.gain.setValueAtTime(0.001, now);
    gainNode.gain.linearRampToValueAtTime(0.25, now + duration * 0.3);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noiseSource.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.masterGain);

    noiseSource.start(now);
    noiseSource.stop(now + duration);
  }

  // Metallic slide/chink when bearing or shaft aligns
  playClang(intensity = 1.0) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // We combine three sine wave oscillators tuned to non-harmonic metallic ratios
    const freqs = [385, 521, 740, 1130];
    const gains = [0.2, 0.12, 0.08, 0.05];
    const decay = 0.35 * intensity;

    const impactGain = this.ctx.createGain();
    impactGain.gain.setValueAtTime(0.001, now);
    impactGain.gain.linearRampToValueAtTime(intensity * 0.4, now + 0.005);
    impactGain.gain.exponentialRampToValueAtTime(0.001, now + decay);

    // Slight delay / reverberation using a feedback loop
    const delay = this.ctx.createDelay();
    delay.delayTime.setValueAtTime(0.06, now);
    const feedback = this.ctx.createGain();
    feedback.gain.setValueAtTime(0.25, now);

    delay.connect(feedback);
    feedback.connect(delay);
    impactGain.connect(delay);
    delay.connect(this.masterGain);

    freqs.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      // Damp the high frequencies faster
      const oscGain = this.ctx.createGain();
      oscGain.gain.setValueAtTime(gains[idx], now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + decay * (1.0 - idx * 0.15));

      osc.connect(oscGain);
      oscGain.connect(impactGain);
      
      osc.start(now);
      osc.stop(now + decay + 0.1);
    });

    impactGain.connect(this.masterGain);
  }

  // Metallic return springs locking in
  playSpringStretch() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = 'triangle';
    // Frequency modulations simulate a metal spring vibration stretching
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.linearRampToValueAtTime(450, now + 0.15);
    osc.frequency.exponentialRampToValueAtTime(100, now + 0.35);

    gainNode.gain.setValueAtTime(0.001, now);
    gainNode.gain.linearRampToValueAtTime(0.08, now + 0.05);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    const bandpass = this.ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(350, now);
    bandpass.Q.setValueAtTime(3, now);

    osc.connect(bandpass);
    bandpass.connect(gainNode);
    gainNode.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.4);

    // Double clang at the end
    setTimeout(() => this.playClang(0.45), 200);
  }

  // Air brake release / pneumatic hiss
  playAirBrake() {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(6000, now);
    filter.frequency.exponentialRampToValueAtTime(1800, now + 0.7);

    const gainNode = this.ctx.createGain();
    gainNode.gain.setValueAtTime(0.001, now);
    gainNode.gain.linearRampToValueAtTime(0.35, now + 0.05);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.75);

    source.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.masterGain);

    source.start(now);
    source.stop(now + 0.8);
  }

  // Impact wrench sound (whir-whir-clack!)
  playImpactWrench() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    
    // Piston motor spin whir
    const whirOsc = this.ctx.createOscillator();
    whirOsc.type = 'sawtooth';
    whirOsc.frequency.setValueAtTime(180, now);
    whirOsc.frequency.linearRampToValueAtTime(450, now + 0.12);
    
    const whirGain = this.ctx.createGain();
    whirGain.gain.setValueAtTime(0.08, now);
    whirGain.gain.linearRampToValueAtTime(0.001, now + 0.12);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(800, now);

    whirOsc.connect(filter);
    filter.connect(whirGain);
    whirGain.connect(this.masterGain);
    
    whirOsc.start(now);
    whirOsc.stop(now + 0.15);

    // Metallic torque impact
    setTimeout(() => {
      this.playClang(0.9);
      // High pitch ring
      const ringOsc = this.ctx.createOscillator();
      const ringGain = this.ctx.createGain();
      ringOsc.type = 'sine';
      ringOsc.frequency.setValueAtTime(1600, this.ctx.currentTime);
      ringGain.gain.setValueAtTime(0.12, this.ctx.currentTime);
      ringGain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);
      ringOsc.connect(ringGain);
      ringGain.connect(this.masterGain);
      ringOsc.start();
      ringOsc.stop(this.ctx.currentTime + 0.25);
    }, 110);
  }

  // Tire screech / skid when driving off
  playTyreScreech() {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer;

    const bandpass = this.ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(950, now);
    bandpass.Q.setValueAtTime(4, now);

    // Friction pitch sweep
    const frictionOsc = this.ctx.createOscillator();
    frictionOsc.type = 'triangle';
    frictionOsc.frequency.setValueAtTime(850, now);
    frictionOsc.frequency.linearRampToValueAtTime(750, now + 0.8);

    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(0.001, now);
    oscGain.gain.linearRampToValueAtTime(0.06, now + 0.1);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);

    frictionOsc.connect(oscGain);
    oscGain.connect(this.masterGain);

    const gainNode = this.ctx.createGain();
    gainNode.gain.setValueAtTime(0.001, now);
    gainNode.gain.linearRampToValueAtTime(0.12, now + 0.05);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.95);

    source.connect(bandpass);
    bandpass.connect(gainNode);
    gainNode.connect(this.masterGain);

    source.start(now);
    source.stop(now + 1.0);

    frictionOsc.start(now);
    frictionOsc.stop(now + 1.0);
  }
}
