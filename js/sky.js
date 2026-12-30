/* Космос: галактика, дуга соседней планеты и звёзды точками. Один рисунок на фон страницы и экран */
const BAYER8 = Array.from({ length: 64 }, (_, i) => {
  const x = i % 8, y = i >> 3;
  let v = 0;
  for (let b = 0; b < 3; b++) v = v * 4 + ((((x ^ y) >> b) & 1) * 2 + ((y >> b) & 1));
  return (v + 0.5) / 64;
});
const rnd = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

function paintSky(canvas, W, H) {
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext("2d"), img = g.createImageData(W, H);
  const ramp = [[28, 8, 41], [64, 9, 108], [112, 20, 185], [218, 196, 235]];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const dx = x / W - 0.7, dy = (y / H - 0.42) * (H / W);
      const u = dx * 0.93 + dy * 0.36, v = (dy * 0.93 - dx * 0.36) * 2.3, d = Math.hypot(u, v);
      let l = Math.max(0, 1 - d * 3) * (0.8 + 0.45 * Math.sin(Math.atan2(v, u) * 2 + d * 34));
      const arc = Math.hypot(x / W - 0.02, (y / H - 1.75) * 1.2) - 1.02;
      if (arc < 0) l = Math.max(0, 1 + arc * 14);
      if (rnd(x * 13 + y * 911) > 0.995) l = 1;
      const s = Math.min(1, l) * 3, k = Math.floor(s);
      img.data.set([...ramp[Math.min(3, k + (s - k > BAYER8[(x % 8) + (y % 8) * 8] ? 1 : 0))], 255], (y * W + x) * 4);
    }
  g.putImageData(img, 0, 0);
}
const sky = document.createElement("canvas");
sky.id = "sky";
document.body.prepend(sky);
const paintPage = () => paintSky(sky, Math.ceil(innerWidth / 3), Math.ceil(innerHeight / 3));
addEventListener("resize", paintPage);
paintPage();
