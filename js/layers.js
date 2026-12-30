/* 14 звуковых слоёв. Нечётные идут в цепочку левого голоса, чётные — правого,
   поэтому ручки пультов влияют и на них. */
function layer(key, id, name, Synth, options, interval, notes, length = "8n") {
  const synth = new Synth({ volume: -14, ...options });
  synth.connect(layers.length % 2 ? fx.chorus : fx.filter);
  let step = 0;
  const loop = new Tone.Loop(time => {
    const note = notes[step++ % notes.length];
    note === null ? synth.triggerAttackRelease(length, time) : synth.triggerAttackRelease(note, length, time);
  }, interval);
  layers.push({ key, id, name, loop });
}
const layers = [];
const wave_ = type => ({ oscillator: { type } });
layer("1", "ring", "Кольцо", Tone.Synth, wave_("sine"), "4n", ["E5", "B5", "G5", "D6"]);
layer("2", "volcano", "Вулканы", Tone.NoiseSynth, { noise: { type: "brown" } }, "2n", [null], "4n");
layer("3", "craters", "Кратеры", Tone.MembraneSynth, {}, "4n", ["C2", "C2", "G1"]);
layer("4", "saucer", "Тарелка", Tone.FMSynth, { modulationIndex: 30, harmonicity: 1.5 }, "8n", ["A4", "E5", "A5", "E5"]);
layer("5", "satellite", "Спутник", Tone.Synth, wave_("square"), "2n", ["B5"], "32n");
layer("6", "rivers", "Реки", Tone.Synth, wave_("triangle"), "8t", ["C5", "E5", "G5", "A5", "G5", "E5"]);
layer("7", "grass", "Трава", Tone.NoiseSynth, { noise: { type: "pink" }, volume: -22 }, "8n", [null], "32n");
layer("8", "moons", "2 луны", Tone.AMSynth, {}, "4n.", ["G3", "D4"]);
layer("9", "cat", "Котик", Tone.Synth, wave_("square"), "8n", ["C5", "E5", "G5", "E5", "A5", "G5"], "16n");
layer("0", "digger", "Старатель", Tone.MetalSynth, { volume: -24 }, "4n", ["C4"], "32n");
layer("Z", "earth", "Земля", Tone.AMSynth, {}, "1n", ["C3", "F3", "G3"], "2n");
layer("X", "meteor", "Метеорит", Tone.MembraneSynth, { pitchDecay: 0.6, octaves: 6 }, "1n", ["C1"], "4n");
layer("C", "station", "Станция", Tone.FMSynth, { modulationIndex: 12 }, "4n", ["C2", "C2", "C#2"]);
layer("V", "star", "Звезда", Tone.Synth, wave_("sine"), "8n", ["C6", "G5", "E6", "B5"]);
layer("B", "skull", "Череп", Tone.FMSynth, { harmonicity: 0.5 }, "2n", ["D2", "G#2"], "4n");
layer("N", "dino", "Динозавр", Tone.MembraneSynth, { octaves: 3 }, "8n", ["E1", "E1", "G1"]);
layer(",", "moon", "Луна", Tone.AMSynth, {}, "1n", ["A4", "E4"], "2n");
layer(".", "trees", "Ёлки", Tone.Synth, wave_("triangle"), "8n", ["E5", "E5", "E5", "E5", "E5", "E5", "E5", "G5", "C5", "D5", "E5"], "16n");
