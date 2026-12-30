/* Интерфейс: пульты, джойстик, клавиши. Ручки описаны данными:
   [подпись, мин, макс, старт, шаг, действие] */
const controls = {
  v1: [
    ["Громкость", -36, 0, -10, 1, (x) => (voices.v1.out.volume.value = x)],
    ["Канал", -1, 1, -0.7, 0.1, (x) => (voices.v1.panner.pan.value = x)],
    [
      "Атака",
      0.01,
      1,
      0.02,
      0.01,
      (x) => voices.v1.synth.set({ envelope: { attack: x } }),
    ],
    [
      "Затухание",
      0.05,
      3,
      0.8,
      0.05,
      (x) => voices.v1.synth.set({ envelope: { release: x } }),
    ],
    ["Фильтр", 200, 6000, 1800, 10, (x) => (fx.filter.frequency.value = x)],
    ["Перегруз", 0, 1, 0.2, 0.01, (x) => (fx.dist.distortion = x)],
    ["Эхо", 0, 0.8, 0.25, 0.01, (x) => (fx.delay.wet.value = x)],
    ["Повторы", 0, 0.8, 0.35, 0.01, (x) => (fx.delay.feedback.value = x)],
  ],
  v2: [
    ["Громкость", -36, 0, -10, 1, (x) => (voices.v2.out.volume.value = x)],
    ["Канал", -1, 1, 0.7, 0.1, (x) => (voices.v2.panner.pan.value = x)],
    [
      "Атака",
      0.01,
      1,
      0.1,
      0.01,
      (x) => voices.v2.synth.set({ envelope: { attack: x } }),
    ],
    [
      "Затухание",
      0.05,
      3,
      1.2,
      0.05,
      (x) => voices.v2.synth.set({ envelope: { release: x } }),
    ],
    [
      "Модуляция",
      0,
      30,
      8,
      1,
      (x) => voices.v2.synth.set({ modulationIndex: x }),
    ],
    ["Хорус", 0, 1, 0.5, 0.01, (x) => (fx.chorus.wet.value = x)],
    ["Тремоло", 0, 1, 0.3, 0.01, (x) => (fx.tremolo.depth.value = x)],
    ["Реверб", 0, 0.9, 0.35, 0.01, (x) => (fx.reverb.wet.value = x)],
  ],
};
const waves = {
  sine: "Синус",
  triangle: "Треуг.",
  sawtooth: "Пила",
  square: "Квадрат",
};
const sliders = {};

for (const [id, list] of Object.entries(controls)) {
  const panel = document.getElementById(id);
  const row = panel.appendChild(document.createElement("div"));
  row.className = "waves";
  for (const [type, name] of Object.entries(waves)) {
    const btn = row.appendChild(document.createElement("button"));
    btn.textContent = name;
    btn.setAttribute(
      "aria-pressed",
      type === (id === "v1" ? "sawtooth" : "sine"),
    );
    btn.onclick = () => {
      voices[id].synth.set({ oscillator: { type } });
      shape[id] = type;
      pulse(Object.keys(waves).indexOf(type) * 3);
      [...row.children].forEach((b) =>
        b.setAttribute("aria-pressed", b === btn),
      );
    };
  }
  for (const [name, min, max, value, step, apply] of list) {
    const label = panel.appendChild(document.createElement("label"));
    label.textContent = name;
    const input = label.appendChild(document.createElement("input"));
    Object.assign(input, { type: "range", min, max, step, value });
    input.oninput = () => apply(Number(input.value));
    input.oninput();
    sliders[id + name] = input;
  }
}

/* Джойстик двигает те же ручки, что и пульты */
const stick = document.getElementById("stick");
const pos = { x: 0.5, y: 0.5 };
function setSlider(key, share) {
  const s = sliders[key];
  s.value = Number(s.min) + share * (s.max - s.min);
  s.oninput();
}
function steer(x, y) {
  pos.x = Math.max(0, Math.min(1, x));
  pos.y = Math.max(0, Math.min(1, y));
  stick.firstElementChild.style.left = pos.x * 100 + "%";
  stick.firstElementChild.style.top = pos.y * 100 + "%";
  setSlider("v1Фильтр", pos.x);
  setSlider("v1Эхо", 1 - pos.y);
  setSlider("v2Реверб", 1 - pos.y);
}
function drag(e) {
  const r = stick.getBoundingClientRect();
  steer((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
}
stick.onpointerdown = (e) => {
  stick.setPointerCapture(e.pointerId);
  drag(e);
};
stick.onpointermove = (e) => {
  if (stick.hasPointerCapture(e.pointerId)) drag(e);
};
stick.onkeydown = (e) => {
  const d = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
  }[e.key];
  if (!d) return;
  e.preventDefault();
  steer(pos.x + d[0] * 0.07, pos.y + d[1] * 0.07);
};

/* 24 клавиши: 13 нот и 11 разных инструментов, у каждой свой значок (8 байт = 8×8 точек) */
const byId = (id) => document.getElementById(id);
const fxBus = new Tone.Volume(-10).connect(master);
const to = (node) => node.connect(fxBus);
const drum = to(new Tone.MembraneSynth()),
  bass = to(new Tone.MonoSynth({ oscillator: { type: "square" } }));
const snare = to(
  new Tone.NoiseSynth({ envelope: { attack: 0.001, decay: 0.2, sustain: 0 } }),
);
const hat = to(
  new Tone.NoiseSynth({
    noise: { type: "white" },
    envelope: { attack: 0.001, decay: 0.04, sustain: 0 },
  }),
);
const metal = to(new Tone.MetalSynth({ volume: -12 })),
  pluck = to(new Tone.PluckSynth({ resonance: 0.96 }));
const chime = to(new Tone.PolySynth(Tone.AMSynth)),
  beep = to(new Tone.Synth({ oscillator: { type: "square" } }));
const sweep = (from, end, len) => (t) => {
  beep.triggerAttackRelease(from, len, t);
  beep.frequency.exponentialRampToValueAtTime(end, t + len);
};
const hits = [
  ["Q", "Бочка", (t) => drum.triggerAttackRelease("C1", "8n", t)],
  ["R", "Снейр", (t) => snare.triggerAttackRelease("16n", t)],
  ["I", "Хэт", (t) => hat.triggerAttackRelease("32n", t)],
  ["O", "Лазер", sweep(1800, 120, 0.25)],
  ["P", "Пузырь", sweep(200, 1100, 0.09)],
  ["L", "Сирена", sweep(500, 1000, 0.6)],
  ["M", "Бас", (t) => bass.triggerAttackRelease("A1", "4n", t)],
  [";", "Струна", (t) => pluck.triggerAttack("E4", t)],
  ["'", "Тарелка", (t) => metal.triggerAttackRelease(250, "8n", t)],
  [
    "[",
    "Колокол",
    (t) => chime.triggerAttackRelease(["C5", "E5", "G5"], "4n", t),
  ],
  [
    "]",
    "Монетка",
    (t) => {
      beep.triggerAttackRelease("B5", "32n", t);
      beep.triggerAttackRelease("E6", "16n", t + 0.08);
    },
  ],
];
const notes = [
  ["A", "C4"],
  ["W", "C#4"],
  ["S", "D4"],
  ["E", "D#4"],
  ["D", "E4"],
  ["F", "F4"],
  ["T", "F#4"],
  ["G", "G4"],
  ["Y", "G#4"],
  ["H", "A4"],
  ["U", "A#4"],
  ["J", "B4"],
  ["K", "C5"],
];
const ICONS =
  "66ffff7e3c180000 1818ff7e3c664200 1e1a1a1878f87000 3c70e0e0e0703c00 183c7e7e3c7e5a00 81c3ff99ffff7e00 7effdbffff5a0000 3c7effff7e3c1800 00183c7eff66a500 183cdb7edb3c1800 0c183078183060c0 99423cbdbd3c4299 ff81ff81ff817e00 183c3c3c7eff1800 101838387c7c3800 1818187eff3c1800 3c66c38181663c00 0099dbffffff0000 3c7eabffffffdb00 3c7effff1818183c 60909f9f65650000 003c429999423c00 00387cfeff7e0000 0071fbff7b310000".split(
    " ",
  );
const pixels = (hex) =>
  `<svg viewBox="0 0 8 8" shape-rendering="crispEdges">${hex
    .match(/../g)
    .map((byte, y) =>
      [...parseInt(byte, 16).toString(2).padStart(8, "0")]
        .map((bit, x) => (bit === "1" ? `<path d="M${x} ${y}h1v1h-1z"/>` : ""))
        .join(""),
    )
    .join("")}</svg>`;

/* уведомления в правом нижнем углу */
function say(text) {
  const box = byId("toasts"),
    note = box.appendChild(document.createElement("div"));
  note.textContent = text;
  while (box.children.length > 3) box.firstElementChild.remove();
  setTimeout(() => note.remove(), 3500);
}

const held = new Set(),
  buttons = {},
  toggles = {},
  playing = {},
  latched = new Set();
let octave = 0,
  hold = false,
  arp = false,
  arpStep = 0,
  looper = null,
  loopPart = null;
const arpLoop = new Tone.Loop((time) => {
  const list = Object.values(playing);
  if (!list.length) return;
  const i = arpStep++;
  const note = Tone.Frequency(list[i % list.length])
    .transpose([0, 4, 7, 12][i % 4])
    .toNote();
  noteOn(note, time);
  noteOff(note, time + 0.1);
}, "16n");

async function press(key, down, fromLoop) {
  const { note, hit, el, index } = buttons[key];
  if (hold && !down && !fromLoop) {
    latched.add(key);
    return;
  }
  if (down === held.has(key)) return;
  down ? held.add(key) : held.delete(key);
  el.setAttribute("aria-pressed", down);
  await Tone.start();
  if (looper && !fromLoop)
    looper.events.push({ time: Tone.now() - looper.start, key, down });
  if (down) pulse(index);
  if (hit) {
    if (down) hit(Tone.now());
  } else if (down) {
    playing[key] = Tone.Frequency(note)
      .transpose(octave * 12)
      .toNote();
    if (!arp) noteOn(playing[key]);
  } else {
    if (playing[key]) noteOff(playing[key]);
    delete playing[key];
  }
}
[
  ...notes.map(([k, note]) => [k, { note, name: note }]),
  ...hits.map(([k, name, hit]) => [k, { name, hit }]),
].forEach(([key, data], i) => {
  const el = byId("keys").appendChild(document.createElement("button"));
  el.className = data.hit
    ? "hit s" + (i % 3)
    : data.note.includes("#")
      ? "sharp"
      : "tone";
  el.title = data.name;
  el.innerHTML = pixels(ICONS[i]) + `<small>${data.name} · ${key}</small>`;
  buttons[key] = { el, index: i, ...data };
  el.onpointerdown = () => press(key, true);
  el.onpointerup =
    el.onpointerleave =
    el.onpointercancel =
      () => press(key, false);
});

/* слои планеты: звук идёт, пока кнопка включена */
function setLayer(layer, el, active) {
  if (active === on.has(layer.id)) return;
  active ? on.add(layer.id) : on.delete(layer.id);
  active ? layer.loop.start() : layer.loop.stop();
  el.setAttribute("aria-pressed", active);
}
const LAYER_ICONS =
  "003c42ffff423c00 241800183c7effff 3c66dbffdb7e663c 00183c7eff5a0000 00a5e7ffe7a50000 0c18306030180c06 0000009252dbffff 0060f0f0660f0f06 81c3ffdbffe77e00 3c7e181c3a583c24 3c729ffbfd4f4e3c 03070e3c7efffe7c 3c7edb8100ffff3c 1818ffff7e3c6642 7effdbdbff7e5a00 0e0f0c8ffefc6848 3c78f0f0f0f87c3c 18183c3c7e7eff18".split(
    " ",
  );
const offAll = [];
layers.forEach((layer, i) => {
  const el = byId("pads").appendChild(document.createElement("button"));
  el.innerHTML =
    pixels(LAYER_ICONS[i]) + `<small>${String(i + 1).padStart(2, "0")}</small>`;
  el.title = `${layer.name} (клавиша ${layer.key})`;
  el.setAttribute("aria-label", el.title);
  el.setAttribute("aria-pressed", false);
  offAll.push(() => setLayer(layer, el, false));
  toggles[layer.key] = el.onclick = async () => {
    await Tone.start();
    Tone.Transport.start();
    setLayer(layer, el, !on.has(layer.id));
    pulse(i);
    say(`${layer.name}: ${on.has(layer.id) ? "включено" : "выключено"}`);
  };
});

/* продвинутые кнопки */
function proButton(text, action) {
  const el = byId("pro").appendChild(document.createElement("button"));
  el.textContent = text;
  el.onclick = async () => {
    await Tone.start();
    action(el);
  };
  return el;
}
const flag = (el, value) => el.setAttribute("aria-pressed", value);
function dropLatched() {
  latched.forEach((key) => press(key, false, true));
  latched.clear();
}
const holdBtn = proButton("HOLD", (el) => {
  hold = !hold;
  flag(el, hold);
  if (!hold) dropLatched();
});
const arpBtn = proButton("ARP", (el) => {
  [...held].forEach((key) => press(key, false, true));
  arp = !arp;
  flag(el, arp);
  Tone.Transport.start();
  arp ? arpLoop.start() : arpLoop.stop();
});
proButton("OCT −", () => say("Октава: " + (octave = Math.max(-2, octave - 1))));
proButton("OCT +", () => say("Октава: " + (octave = Math.min(2, octave + 1))));
proButton("VIBRATO", (el) => {
  vibrato.wet.value = vibrato.wet.value ? 0 : 1;
  flag(el, !!vibrato.wet.value);
});
proButton("LO-FI", (el) => {
  lofi.wet.value = lofi.wet.value ? 0 : 0.5;
  flag(el, !!lofi.wet.value);
});
function stopLoop() {
  looper = null;
  if (loopPart) loopPart.dispose();
  loopPart = null;
  loopBtn.textContent = "● REC";
  flag(loopBtn, false);
}
const loopBtn = proButton("● REC", (el) => {
  if (loopPart) {
    stopLoop();
    return say("Петля стёрта");
  }
  if (!looper) {
    looper = { start: Tone.now(), events: [] };
    el.textContent = "■ LOOP";
    flag(el, true);
    return say("Запись: играйте на клавишах");
  }
  const length = Tone.now() - looper.start,
    events = looper.events;
  looper = null;
  Tone.Transport.start();
  loopPart = new Tone.Part((time, e) => press(e.key, e.down, true), events);
  Object.assign(loopPart, { loop: true, loopEnd: length });
  loopPart.start();
  el.textContent = "✕ LOOP";
  say("Петля играет по кругу");
});
proButton("RANDOM", () => {
  for (const [key, s] of Object.entries(sliders)) {
    if (/Громкость|Канал/.test(key)) continue;
    s.value = Number(s.min) + Math.random() * (s.max - s.min) * 0.8;
    s.oninput();
  }
  document
    .querySelectorAll(".waves")
    .forEach((row) => row.children[Math.floor(Math.random() * 4)].click());
  say("Новый случайный тембр");
});
const bpm = byId("pro").appendChild(document.createElement("label"));
bpm.textContent = "ТЕМП 120";
const bpmInput = bpm.appendChild(document.createElement("input"));
Object.assign(bpmInput, { type: "range", min: 60, max: 180, value: 120 });
bpmInput.oninput = () => {
  Tone.Transport.bpm.value = Number(bpmInput.value);
  bpm.firstChild.textContent = "ТЕМП " + bpmInput.value;
};

/* верхние кнопки, карта, боковые фейдеры */
/* метка на карте, точка в точку с эскиза: y, x, ширина */
const PIN = [
  [0, 7, 5],
  [1, 5, 2],
  [1, 12, 2],
  [2, 4, 1],
  [2, 14, 1],
  [3, 3, 1],
  [3, 8, 3],
  [3, 15, 1],
  [4, 3, 1],
  [4, 7, 4],
  [4, 12, 1],
  [4, 15, 1],
  [5, 3, 1],
  [5, 6, 7],
  [5, 15, 1],
  [6, 3, 1],
  [6, 6, 7],
  [6, 15, 1],
  [7, 3, 1],
  [7, 6, 7],
  [7, 15, 1],
  [8, 3, 1],
  [8, 7, 5],
  [8, 15, 1],
  [9, 4, 1],
  [9, 8, 3],
  [9, 14, 1],
  [10, 4, 1],
  [10, 14, 1],
  [11, 4, 1],
  [11, 14, 1],
  [12, 5, 1],
  [12, 13, 1],
  [13, 5, 1],
  [13, 13, 1],
  [14, 6, 1],
  [14, 12, 1],
  [15, 3, 3],
  [15, 6, 1],
  [15, 12, 1],
  [15, 13, 3],
  [16, 1, 3],
  [16, 7, 1],
  [16, 11, 1],
  [16, 15, 3],
  [17, 0, 1],
  [17, 8, 1],
  [17, 10, 1],
  [17, 18, 1],
  [18, 0, 1],
  [18, 9, 1],
  [18, 18, 1],
  [19, 1, 2],
  [19, 16, 2],
  [20, 3, 13],
];
byId("map").innerHTML =
  `<svg viewBox="0 0 19 21" shape-rendering="crispEdges">${PIN.map(([y, x, w]) => `<rect x="${x}" y="${y}" width="${w}" height="1"/>`).join("")}</svg>`;
byId("map").onclick = () => {
  mapMode = !mapMode;
  powered = true;
  flag(byId("map"), mapMode);
  say(mapMode ? "Открыта карта галактики" : "Карта закрыта");
};
/* звук космоса: ветер из коричневого шума, низкий гул и редкие «звёзды» */
const sky_ = new Tone.Volume(-6).connect(master);
const hall_ = new Tone.Freeverb({ roomSize: 0.92, wet: 0.7 }).connect(sky_);
const windFilter = new Tone.AutoFilter({
  frequency: 0.08,
  baseFrequency: 120,
  octaves: 4,
})
  .connect(hall_)
  .start();
const wind = new Tone.Noise({
  type: "brown",
  volume: -18,
  fadeIn: 2,
  fadeOut: 1.5,
}).connect(windFilter);
const hum = [55, 82.7].map((freq) =>
  new Tone.Oscillator({ frequency: freq, type: "sine", volume: -20 }).connect(
    hall_,
  ),
);
const twinkle = new Tone.Synth({
  volume: -22,
  envelope: { attack: 0.01, decay: 1.2, sustain: 0 },
}).connect(hall_);
const twinkles = new Tone.Loop((time) => {
  if (Math.random() < 0.6)
    twinkle.triggerAttackRelease(
      ["E6", "B6", "F#6", "A6"][Math.floor(Math.random() * 4)],
      "8n",
      time,
    );
}, "2n");
function ambient(active) {
  const sources = [wind, ...hum];
  if (active === (byId("ambient").getAttribute("aria-pressed") === "true"))
    return;
  sources.forEach((node) => (active ? node.start() : node.stop()));
  active ? twinkles.start() : twinkles.stop();
  flag(byId("ambient"), active);
}
byId("ambient").onclick = async () => {
  await Tone.start();
  Tone.Transport.start();
  powered = true;
  const active = byId("ambient").getAttribute("aria-pressed") !== "true";
  ambient(active);
  say(active ? "Звук космоса включён" : "Звук космоса выключен");
};
const letters = [
  "Давай покорять космос! ♡",
  "На твоей планете сегодня праздник, с новым годом 2027! ✧",
  "Как продвигаются поиски? ",
  "С наступающим! ✦",
];
let letter = 0;
byId("sms").onclick = () => say("✉ " + letters[letter++ % letters.length]);
/* запись звука: первое нажатие на ⤓ начинает, второе останавливает и сохраняет файл */
const recorder = new Tone.Recorder();
limiter.connect(recorder);
async function saveFile(filename, data) {
  if (globalThis.claude) {
    // в артефакте: окно подтверждения
    const downloads = await claude.use("downloads");
    if (!downloads) return say("Скачивание здесь недоступно");
    try {
      await downloads.save({ filename, data });
      say("Файл сохранён");
    } catch (error) {
      say(
        error.code === "declined"
          ? "Сохранение отменено"
          : "Не получилось сохранить файл",
      );
    }
  } else {
    // обычный сайт или папка из архива
    const url = URL.createObjectURL(data);
    Object.assign(document.createElement("a"), {
      download: filename,
      href: url,
    }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
}
let recording = false,
  busy = false;
byId("save").onclick = async () => {
  if (busy) return;
  busy = true;
  await Tone.start();
  if (!recording) {
    recorder.start();
    recording = true;
    byId("save").textContent = "■";
    say("Идёт запись звука. Нажмите ■, чтобы сохранить");
  } else {
    const blob = await recorder.stop();
    recording = false;
    byId("save").textContent = "⤓";
    await saveFile(
      "space-synth." + (blob.type.includes("mp4") ? "m4a" : "webm"),
      blob,
    );
  }
  busy = false;
};
byId("play").onclick = async () => {
  await Tone.start();
  powered = true;
  Tone.Transport.start();
  autopilot.start();
};
byId("stop").onclick = () => {
  autopilot.stop();
  ambient(false);
  offAll.forEach((off) => off());
  stopLoop();
  hold = false;
  flag(holdBtn, false);
  latched.clear();
  arp = false;
  flag(arpBtn, false);
  arpLoop.stop();
  [...held].forEach((key) => press(key, false, true));
};
for (const [id, voice] of [
  ["volL", "v1"],
  ["volR", "v2"],
])
  byId(id).oninput = (e) => {
    sliders[voice + "Громкость"].value = e.target.value;
    sliders[voice + "Громкость"].oninput();
  };

const codes = {
  Comma: ",",
  Period: ".",
  Semicolon: ";",
  Quote: "'",
  BracketLeft: "[",
  BracketRight: "]",
};
const keyName = (e) => codes[e.code] || e.code.replace(/Key|Digit/, "");
addEventListener("keydown", (e) => {
  const key = keyName(e);
  if (e.repeat || e.ctrlKey || e.metaKey) return;
  if (toggles[key]) toggles[key]();
  else if (buttons[key]) press(key, true);
});
addEventListener("keyup", (e) => {
  if (buttons[keyName(e)]) press(keyName(e), false);
});
addEventListener("blur", () => [...held].forEach((key) => press(key, false)));
requestAnimationFrame(draw);
