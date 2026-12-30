/* BOOM: взрыв и кошачье «мяу». Голос кота — пила через две форманты, которые плавно идут «м-и-а-у» */
const catOut = new Tone.Volume(8).connect(limiter);
const mouth = new Tone.Filter({ type: "bandpass", frequency: 500, Q: 4 }).connect(catOut);
const nose = new Tone.Filter({ type: "bandpass", frequency: 1500, Q: 6 }).connect(catOut);
const purr = new Tone.Vibrato({ frequency: 7, depth: 0.12 });
purr.fan(mouth, nose);
const kitten = new Tone.Synth({ oscillator: { type: "sawtooth" }, envelope: { attack: 0.09, decay: 0.2, sustain: 0.8, release: 0.3 } }).connect(purr);

function path(param, t, points) {
  param.setValueAtTime(points[0][1], t);
  points.slice(1).forEach(([at, value]) => param.exponentialRampToValueAtTime(value, t + at));
}
function meow(t) {
  kitten.triggerAttack(520, t);
  path(kitten.frequency, t, [[0, 520], [0.18, 780], [0.45, 720], [0.85, 430]]);
  path(mouth.frequency, t, [[0, 350], [0.15, 550], [0.4, 1150], [0.85, 450]]);
  path(nose.frequency, t, [[0, 1100], [0.18, 2800], [0.45, 1700], [0.85, 900]]);
  kitten.triggerRelease(t + 0.65);
}
document.getElementById("boom").onclick = async () => {
  await Tone.start();
  const now = Tone.now() + 0.02;
  if (performance.now() - boomAt < BOOM_MS) return;
  boomAt = performance.now();
  powered = true;
  meow(now);
  meow(now + 1.15);
};
