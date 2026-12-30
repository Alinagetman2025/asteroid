const limiter = new Tone.Limiter(-2).toDestination();
const lofi = new Tone.Chebyshev({ order: 12, wet: 0 }).connect(limiter);
const vibrato = new Tone.Vibrato({ frequency: 6, depth: 0.35, wet: 0 }).connect(
  lofi,
);
const master = new Tone.Compressor(-18, 3).connect(vibrato);
const wave = new Tone.Waveform(64);
master.connect(wave);

function makeVoice(synth, effects, pan) {
  const panner = new Tone.Panner(pan);
  const out = new Tone.Volume(-10);
  const meter = new Tone.Meter({ normalRange: true, smoothing: 0.8 });
  synth.chain(...effects, panner, out, master);
  out.connect(meter);
  return { synth, panner, out, meter };
}

const fx = {
  filter: new Tone.Filter(1800, "lowpass"),
  dist: new Tone.Distortion(0.2),
  delay: new Tone.FeedbackDelay({ delayTime: 0.28, feedback: 0.35, wet: 0.25 }),
  chorus: new Tone.Chorus({ frequency: 2, depth: 0.6, wet: 0.5 }).start(),
  tremolo: new Tone.Tremolo({ frequency: 5, depth: 0.3 }).start(),
  reverb: new Tone.Freeverb({ roomSize: 0.8, wet: 0.35 }),
};

const voices = {
  v1: makeVoice(
    new Tone.PolySynth(Tone.Synth, { oscillator: { type: "sawtooth" } }),
    [fx.filter, fx.dist, fx.delay],
    -0.7,
  ),
  v2: makeVoice(
    new Tone.PolySynth(Tone.FMSynth, { oscillator: { type: "sine" } }),
    [fx.chorus, fx.tremolo, fx.reverb],
    0.7,
  ),
};

const low = (note) => Tone.Frequency(note).transpose(-12).toNote();
function noteOn(note, time) {
  voices.v1.synth.triggerAttack(low(note), time);
  voices.v2.synth.triggerAttack(note, time);
}
function noteOff(note, time) {
  voices.v1.synth.triggerRelease(low(note), time);
  voices.v2.synth.triggerRelease(note, time);
}

const autopilot = new Tone.Sequence(
  (time, note) => {
    noteOn(note, time);
    noteOff(note, time + 0.2);
  },
  ["C4", "G4", "D#4", "A#4", "C5", "G4", "F4", "D#4"],
  "8n",
);
