/* Главный экран: пиксельная планета. Ручки деформируют её, кнопки-слои добавляют на неё детали */
const [INK, PLUM, DARK, ROSE, PINK, PALE] = ["#1C0829", "#40096C", "#230438", "#7014B9", "#DAC4EB", "#DAC4EB"];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fft = new Tone.FFT(32);
master.connect(fft);
const $ = id => document.getElementById(id).getContext("2d");
const [space, spectrum, scope, radar, orb] = ["space", "spectrum", "scope", "radar", "orb"].map($);
const lamps = Array.from({ length: 30 }, () => document.getElementById("lamps").appendChild(document.createElement("i")));
const rect = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const loud = v => Math.min(v.meter.getValue() * 4, 1);
function disc(g, cx, cy, r, c) {
  for (let y = -Math.floor(r); y <= r; y++) { const w = Math.sqrt(r * r - y * y); rect(g, cx - w, cy + y, w * 2, 1, c); }
}

const W = 240, H = 135;
const back = document.createElement("canvas"), ball = document.createElement("canvas");
paintSky(back, W, H);
ball.width = W; ball.height = H;
const ballCtx = ball.getContext("2d");

function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi;
  const p = (a, b) => rnd((a & 63) + (b & 63) * 57);
  return (p(xi, yi) * (1 - u) + p(xi + 1, yi) * u) * (1 - v) + (p(xi, yi + 1) * (1 - u) + p(xi + 1, yi + 1) * u) * v;
}
const LAND = Float32Array.from({ length: 65536 }, (_, i) => noise((i % 256) / 16, (i >> 8) / 8) * 0.65 + noise((i % 256) / 4, (i >> 8) / 3) * 0.35);

/* палитры от тени к свету */
const SKINS = {
  rock: [[64, 9, 108], [112, 20, 185], [112, 20, 185], [202, 169, 229], [202, 169, 229]],
  sea: [[35, 4, 56], [112, 20, 185], [112, 20, 185], [112, 20, 185], [202, 169, 229]],
  grass: [[64, 9, 108], [112, 20, 185], [112, 20, 185], [202, 169, 229], [202, 169, 229]],
  metal: [[35, 4, 56], [112, 20, 185], [112, 20, 185], [202, 169, 229], [218, 196, 235]],
  star: [[112, 20, 185], [202, 169, 229], [202, 169, 229], [218, 196, 235], [218, 196, 235]]
};

let time = 0, boomAt = -1e9;   // boomAt задаёт boom.js
const BOOM_MS = 3500;
let powered = false, born = 0;
const shape = { v1: "sawtooth", v2: "sine" };
const bumps = [], on = new Set();      // on — включённые слои
function pulse(index) { powered = true; bumps.push({ index, life: 1 }); }
const knob = key => { const s = sliders[key]; return (s.value - s.min) / (s.max - s.min); };
const contour = {
  sine: () => 1,
  triangle: t => 1 / (0.82 + 0.2 * (Math.abs(Math.cos(t)) + Math.abs(Math.sin(t)))),
  sawtooth: t => 0.96 + (((t * 11) / 6.283 + 11) % 1) * 0.09,
  square: t => Math.min(1.15, 0.9 / Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t))))
};
const starShape = t => { const k = Math.abs(((((t + 1.5708) * 5) / 6.2832) % 1 + 1) % 1 - 0.5) * 2; return 0.55 + 0.75 * k * k; };

/* маленькие спрайты: буква — цвет точки */
const INKS = { k: "#1C0829", w: "#DAC4EB", g: "#CAA9E5", b: "#7014B9", p: "#CAA9E5", o: "#7014B9", y: "#DAC4EB", r: "#7014B9", t: "#CAA9E5" };
Object.assign(SKINS, { sea: [[28, 8, 41], [35, 4, 56], [64, 9, 108], [112, 20, 185], [202, 169, 229]], grass: [[64, 9, 108], [112, 20, 185], [202, 169, 229], [202, 169, 229], [218, 196, 235]], river: [[202, 169, 229], [202, 169, 229], [218, 196, 235], [218, 196, 235], [218, 196, 235]], moon: [[35, 4, 56], [64, 9, 108], [112, 20, 185], [202, 169, 229], [218, 196, 235]] });
const SPRITES = {
  skull: ["..wwwwwww..", ".wwwwwwwww.", "wwkkwwwkkww", "wwkkwwwkkww", "wwwwwkwwwww", ".wwwwwwwww.", "..wkwkwkw.."],
  dino: [["......ggg.", "......gkgg", "......ggg.", "g....gg...", "gg..gggg..", ".gggggg...", "..gg.g....", "..g...g..."],
         ["......ggg.", "......gkgg", "......ggg.", "g....gg...", "gg..gggg..", ".gggggg...", "...ggg....", "...g.g...."]],
  tree: ["...w...", "...g...", "..gwg..", "..ggg..", ".gggwg.", ".wgggg.", "gggwggg", "...k..."],
  saucer: ["....tttt....", "...twwttt...", "..gggggggg..", "gygggyggggyg", "..gggggggg..", "...k....k..."],
  satellite: ["bbb..w..bbb", "bkb.ggg.bkb", "bbbggggbbbb", "bkb.ggg.bkb", "bbb..r..bbb"],
  cat: [["o......o....", "oo....oo....", "oooooooo...o", "okooooko...o", "ooopoooo..o.", ".oooooooooo.", "..oooooooo..", "..o.o..o.o.."],
        ["....o......o", "....oo....oo", "o...oooooooo", "o...okooooko", ".o..ooopoooo", ".oooooooooo.", "..oooooooo..", ".o..o..o..o."]],
  digger: [["..yy....", ".yyyy...", "..pp...g", "..bbb.gg", ".bbbbo.g", "..bb.o..", "..k.k...", ".kk.kk.."],
           ["..yy....", ".yyyy...", "..pp....", "..bbb...", ".bbbbooo", "..bb...g", "..kk..gg", ".kkk...g"]]
};
function sprite(rows, x, y, scale = 1) {
  rows.forEach((row, j) => [...row].forEach((c, i) => {
    if (INKS[c]) rect(space, x + (i - row.length / 2) * scale, y + (j - rows.length / 2) * scale, scale, scale, INKS[c]);
  }));
}
function ringHalf(cx, cy, R, from) {
  for (let t = from; t < from + 3.14; t += 0.012)
    for (let k = 0; k < 9; k += 2)
      rect(space, cx + Math.cos(t) * (R * 1.4 + k), cy + Math.sin(t) * (R * 0.34 + k / 4), 1, 1, k % 4 ? "#CAA9E5" : "#CAA9E5");
}

function planet(a, b, samples) {
  const g = space;
  if (!powered) { rect(g, 0, 0, W, H, "#1C0829"); return rect(g, 119, 67, time % 20 < 10 ? 3 : 0, 3, ROSE); }
  born = Math.min(1, born + 0.008 + (1 - knob("v1Атака")) * 0.012);
  g.globalAlpha = 1 - (knob("v1Затухание") + knob("v2Затухание")) * 0.38;   // след
  g.drawImage(back, 0, 0);
  g.globalAlpha = 1;

  const cx = 120 + (knob("v1Канал") + knob("v2Канал") - 1) * 40, cy = 68;
  const R = 30 + knob("v1Громкость") * 16 + a * 7 + Math.sin(time / 4) * knob("v2Тремоло") * 6;
  const dirt = knob("v1Перегруз"), mod = knob("v2Модуляция"), lobes = 3 + Math.round(mod * 8);
  const edge = t => {
    let r = R * (on.has("star") ? starShape(t) : contour[shape.v1](t)) + Math.sin(t * lobes + time / 9) * mod * 8;
    r += samples[Math.floor((t + 3.15) * 10) % 64] * 30 + (rnd(Math.floor(t * 24) + Math.floor(time / 3)) - 0.5) * dirt * 12;
    for (const p of bumps) { const d = Math.cos(t - p.index * 0.83); if (d > 0.8) r += (d - 0.8) * 50 * p.life; }
    return r;
  };
  const radius = Array.from({ length: 721 }, (_, i) => edge((i / 720) * 6.2832 - 3.1416));
  const reverb = knob("v2Реверб"), echo = knob("v1Эхо"), chorus = knob("v2Хорус") * 4;
  for (let i = 0; i < reverb * 500; i++) {
    const t = rnd(i) * 6.283, d = R + 4 + rnd(i + 7) * reverb * 22;
    rect(g, cx + Math.cos(t) * d, cy + Math.sin(t) * d, 1, 1, "#7014B9");
  }
  if (echo > 0.03)
    for (let e = 1; e <= 1 + Math.round(knob("v1Повторы") * 3); e++)
      for (let t = -3.14; t < 3.14; t += 0.05)
        rect(g, cx + Math.cos(t) * edge(t) + e * echo * 26, cy + Math.sin(t) * edge(t), 1, 1, "#7014B9");
  if (on.has("ring")) ringHalf(cx, cy, R, 3.14);

  const img = ballCtx.createImageData(W, H);
  const q = 1 + Math.round((1 - knob("v1Фильтр")) * 4), spin = Math.floor(time / 2);
  const stripes = { sine: 0, triangle: 1, sawtooth: 2, square: 3 }[shape.v2];
  for (let py = 0; py < H; py++)
    for (let px = 0; px < W; px++) {
      const x = px - (px % q), y = py - (py % q);
      const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy);
      const r = radius[Math.round(((Math.atan2(dy, dx) + 3.1416) / 6.2832) * 720)];
      if (rnd(px * 91 + py * 7) > born) continue;
      if (d >= r) {
        if (chorus && d < r + chorus && (px + py) % 2) img.data.set([218, 196, 235, 255], (py * W + px) * 4);
        continue;
      }
      const nz = Math.sqrt(Math.max(0, 1 - (d * d) / (r * r)));
      const u = Math.floor((Math.atan2(dx / r, nz) + 3.2) * 40) + spin, v = Math.floor((dy / r + 1) * 64);
      const tilt = [0, u >> 1, (u & 15) * 2, (u >> 4 & 1) * 12][stripes];
      const n = LAND[(u & 255) + ((v + tilt) & 255) * 256];
      let skin = SKINS.rock;
      let lit = nz * 0.45 + ((dx - dy) / r) * 0.35 + (n - 0.5) * 0.9 + 0.2;
      if (on.has("earth")) { skin = n > 0.52 ? SKINS.grass : SKINS.sea; if (Math.abs(dy) > r * 0.82) skin = SKINS.metal; }
      if (on.has("grass") && LAND[((u + 90) & 255) + (v & 255) * 256] > 0.55) skin = SKINS.grass;
      if (on.has("rivers") && Math.abs(LAND[(u & 255) + ((v + 77) & 255) * 256] - 0.5) < 0.025) skin = SKINS.river;
      if (on.has("moon")) { skin = SKINS.moon; if (LAND[(u & 255) + ((v + 40) & 255) * 256] > 0.56) lit -= 0.25; }
      if (on.has("craters") || on.has("moon")) {
        const cu = ((u % 46) + 46) % 46 - 23, cv = (v % 34) - 17, c = Math.hypot(cu, cv * 1.3) - (5 + (Math.floor(u / 46) + Math.floor(v / 34) & 3) * 2);
        if (c < 0) lit -= 0.35; else if (c < 2) lit += 0.3;
      }
      if (on.has("station")) { skin = SKINS.metal; const hex = (v >> 3) & 1; lit = lit * 0.4 + 0.35 + rnd(((u + hex * 6) / 12 | 0) + (v >> 3) * 97) * 0.3; if ((v & 7) === 0 || (u + hex * 6) % 12 === 0) lit -= 0.35; }
      if (on.has("star")) { skin = SKINS.star; lit += 0.35; }
      const s = Math.max(0, Math.min(0.999, lit)) * 4, k = Math.floor(s);
      let color = skin[Math.min(4, k + (s - k > BAYER8[(px % 8) + (py % 8) * 8] ? 1 : 0))];
      if (on.has("station") && rnd((u >> 1) * 31 + (v >> 1)) > 0.97) color = [218, 196, 235];
      img.data.set([...color, 255], (py * W + px) * 4);
    }
  ballCtx.putImageData(img, 0, 0);
  g.drawImage(ball, 0, 0);

  const top = t => [cx + Math.cos(t) * (edge(t) + 4), cy + Math.sin(t) * (edge(t) + 4)];
  const orbit = (speed, rx, ry, phase = 0) => [cx + Math.cos(time / speed + phase) * rx, cy + Math.sin(time / speed + phase) * ry];
  const step = Math.floor(time / 4) % 2;
  if (on.has("ring")) ringHalf(cx, cy, R, 0);
  if (on.has("grass")) for (let t = -3.1; t < 0; t += 0.07) { const [x, y] = top(t); rect(g, x, y + 2 - (rnd(t * 99) * 3), 1, 4, "#CAA9E5"); }
  if (on.has("volcano")) [-2.3, -1.2, 0.5].forEach((t, i) => {
    const x = cx + Math.cos(t) * R * 0.85, y = cy + Math.sin(t) * R * 0.85;
    for (let h = 0; h < 10; h++) rect(g, x - 9 + h * 0.75, y - h, 18 - h * 1.5, 1, h > 7 ? "#CAA9E5" : "#7014B9");
    for (let k = 0; k < 14; k++) { const f = (time / 20 + rnd(k + i * 20)) % 1; rect(g, x + (rnd(k) - 0.5) * 22 * f, y - 10 - f * 24 + f * f * 14, 2, 2, k % 2 ? "#CAA9E5" : "#DAC4EB"); }
  });
  if (on.has("station")) [-2.5, -1.57, -0.6, 2.4].forEach(t => { for (let k = 0; k < 11; k++) rect(g, cx + Math.cos(t) * (R + k), cy + Math.sin(t) * (R + k), 2, 2, k > 8 ? "#7014B9" : "#CAA9E5"); });
  if (on.has("saucer")) sprite(SPRITES.saucer, ...orbit(11, R + 30, 20), 2);
  if (on.has("satellite")) sprite(SPRITES.satellite, ...orbit(-16, R + 20, R * 0.8), 2);
  if (on.has("moons")) [0, 3.14].forEach((p, i) => { const [x, y] = orbit(24, R + 26, R * 0.7, p); disc(g, x, y, 7 - i * 2, "#7014B9"); disc(g, x + 1, y - 1, 4 - i, "#7014B9"); });
  disc(g, ...orbit(8 + knob("v2Атака") * 40, R * 1.5, R * 0.5, 1.6), 1 + Math.round(knob("v2Громкость") * 3 + b * 4), "#CAA9E5");
  if (on.has("cat")) { const [x, y] = top(-1.57 + Math.sin(time / 6) * 0.12); sprite(SPRITES.cat[step], x, y - 8 - step * 3, 2); }
  if (on.has("digger")) { const [x, y] = top(-1.57 + Math.sin(time / 50) * 1.1); sprite(SPRITES.digger[step], x, y - 6, 2); }
  if (on.has("meteor")) {
    const f = (time / 35) % 1, x = cx + R * 0.5 + (1 - f) * 80, y = cy - R * 0.6 - (1 - f) * 60;
    for (let k = 0; k < 16; k++) disc(g, x + k * 2.4, y - k * 1.8, Math.max(1, 5 - k / 3), k < 3 ? "#DAC4EB" : "#CAA9E5");
    if (f > 0.9) disc(g, cx + R * 0.5, cy - R * 0.6, (f - 0.9) * 120, "#DAC4EB");
  }
  if (on.has("skull")) sprite(SPRITES.skull, cx, cy + Math.sin(time / 8) * 2, Math.max(2, Math.floor(R / 9)));
  if (on.has("trees")) [-2.6, -2.05, -1.1, -0.55].forEach((t, i) => { const [x, y] = top(t); sprite(SPRITES.tree, x, y - 4, 2); rect(g, x - 4 + ((i + Math.floor(time / 4)) % 4) * 2, y - 2, 2, 2, "#DAC4EB"); });
  if (on.has("dino")) { const [x, y] = top(-3.14 + (time / 45) % 3.14); sprite(SPRITES.dino[step], x, y - 6, 2); }
  bumps.forEach(p => p.life -= 0.03);
  while (bumps.length && bumps[0].life <= 0) bumps.shift();
}

function explosion(p) {
  const g = space;
  g.save(); g.scale(1.25, 1.25);
  blast(g, p);
  g.restore();
}
function blast(g, p) {
  const grow = Math.min(p * 2.2, 1);
  if (p < 0.08 && !calm) return rect(g, 0, 0, 192, 108, PALE);
  const top = 82 - grow * 50;
  for (let i = 0; i < 4; i++) rect(g, 96 - (60 + i * 14) * grow, 84 + i * 2, (120 + i * 28) * grow, 1, i % 2 ? PINK : ROSE); // ударная волна
  for (let y = top; y < 86; y += 2) {
    const w = 5 + Math.max(0, y - 68) * 0.8 + rnd(y + Math.floor(time)) * 4;
    rect(g, 96 - w, y, w * 2, 2, ROSE); rect(g, 96 - w / 2, y, w, 2, PINK);
  }
  const R = 8 + grow * 16;
  [[-1, 4], [1, 4], [-0.5, -5], [0.5, -5], [0, 0]].forEach(([dx, dy]) => disc(g, 96 + dx * R, top + dy * grow, R * 0.75, ROSE));
  [[-0.8, 2], [0.8, 2], [0, -5]].forEach(([dx, dy]) => disc(g, 96 + dx * R, top + dy, R * 0.55, PINK));
  disc(g, 96, top, R * 0.45, PALE);
  for (let i = 0; i < 90; i++) {
    const angle = rnd(i) * 6.28, d = p * (30 + rnd(i + 5) * 90);
    rect(g, 96 + Math.cos(angle) * d, top + Math.sin(angle) * d * 0.7 + p * p * 30, 2, 2, i % 3 ? PINK : PALE);
  }
}

function monitors(a, b, samples) {
  [spectrum, scope, radar, orb].forEach(g => rect(g, 0, 0, 80, 44, INK));
  fft.getValue().forEach((db, i) => { const h = Math.max(1, (db + 100) * 0.5); rect(spectrum, 8 + i * 2, 44 - h, 2, h, ROSE); rect(spectrum, 8 + i * 2, 44 - h, 2, 2, PINK); });
  samples.forEach((s, i) => { rect(scope, 8 + i, 22 + s * 60, 1, 2, PALE); rect(scope, 8 + i, 22 - s * 40, 1, 1, ROSE); });
  disc(radar, 40, 30, 26, DARK); rect(radar, 10, 22, 60, 1, ROSE); rect(radar, 40, 0, 1, 44, ROSE);
  disc(radar, 40 + voices.v1.panner.pan.value * 24, 13, 2 + a * 5, PINK);
  disc(radar, 40 + voices.v2.panner.pan.value * 24, 31, 2 + b * 5, PALE);
  lamps.forEach((el, i) => el.style.background = Math.abs(i - 14.5) < (a + b) * 12 ? PINK : DARK);
}

let mapMode = false;
function starMap() {
  const g = space;
  rect(g, 0, 0, W, H, "#1C0829");
  for (let x = 0; x < W; x += 20) rect(g, x, 0, 1, H, "#40096C");
  for (let y = 7; y < H; y += 20) rect(g, 0, y, W, 1, "#40096C");
  for (let i = 0; i < 120; i++) rect(g, rnd(i) * W, rnd(i + 300) * H, 1, 1, "#CAA9E5");
  [24, 42, 60].forEach((r, i) => {
    for (let t = 0; t < 6.28; t += 0.05) rect(g, 120 + Math.cos(t) * r * 1.7, 67 + Math.sin(t) * r, 1, 1, "#7014B9");
    const a = time / (40 + i * 30) + i * 2;
    disc(g, 120 + Math.cos(a) * r * 1.7, 67 + Math.sin(a) * r, 3 + i, "#CAA9E5");
  });
  disc(g, 120, 67, 9, "#DAC4EB");
  if (time % 20 < 12) { g.strokeStyle = "#DAC4EB"; g.strokeRect(107.5, 54.5, 25, 25); }
  g.fillStyle = "#DAC4EB"; g.font = '8px "Tiny5", monospace';
  g.fillText("КАРТА ГАЛАКТИКИ", 6, 12);
  g.fillText("ВЫ ЗДЕСЬ", 137, 60);
  g.fillText("СЛОЁВ НА ПЛАНЕТЕ: " + on.size, 6, 128);
}

function draw() {
  const a = loud(voices.v1), b = loud(voices.v2), samples = wave.getValue();
  time += calm ? 0.05 : 0.25 + (a + b);
  planet(a, b, samples);
  const p = (performance.now() - boomAt) / BOOM_MS;
  if (p < 1) explosion(p);
  if (mapMode) starMap();
  monitors(a, b, samples);
  requestAnimationFrame(draw);
}
