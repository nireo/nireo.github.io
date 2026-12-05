// Draws the contour map under the nav: lines of equal height over a generated landscape,
// one dot wide with every fifth line heavier, painted in the text colour so it follows
// light and dark mode. Each page names its own seed (data-seed), so each page has its own
// map, and it is the same map on every visit. Redraws when resized or the theme changes.
(() => {
  const PX = 2;        // CSS pixels per dot
  const SCALE = 1.3;   // landscape features per canvas height
  const LEVELS = 11;   // contour interval: height (0..1) times this, one line per whole number

  const hash = (x, y, s) => {
    let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
  const noise = (x, y, s) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x, y, s, oct) => {
    let t = 0, a = .5, n = 0;
    for (let i = 0; i < oct; i++) { t += a * noise(x, y, s + i * 17); n += a; x *= 2; y *= 2; a *= .5; }
    return t / n;
  };
  const seedOf = str => {
    let h = 2166136261;
    for (const ch of str || '') h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    return (h >>> 0) % 997;
  };

  // Height at (u, v) in noise units, warped so the hills bend instead of sitting on a grid.
  function height(u, v, sd) {
    u += sd * .61; v += sd * .37;
    const w = fbm(u * .8 + 5, v * .8 + 1, sd + 7, 3);
    return fbm(u + 1.6 * w, v - 1.2 * w, sd, 3);
  }

  function draw(c) {
    const cw = c.clientWidth;
    if (!cw) return;
    const st = getComputedStyle(c), ink = st.color, ar = parseFloat(st.aspectRatio) || 5;
    const w = Math.round(cw / PX), h = Math.round(w / ar), key = w + 'x' + h + ink;
    if (c._k === key) return;
    c._k = key; c.width = w; c.height = h;

    // Heights on a grid one dot larger on every side, for the slope at the edges.
    const sd = seedOf(c.dataset.seed), F = SCALE / h, W2 = w + 2, k = new Float32Array(W2 * (h + 2));
    for (let y = 0; y < h + 2; y++) for (let x = 0; x < W2; x++) k[y * W2 + x] = height((x - .5) * F, (y - .5) * F, sd) * LEVELS;

    const m = ink.match(/[\d.]+/g).map(Number), ctx = c.getContext('2d'), img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y + 1) * W2 + x + 1, z = k[i];
      const g = Math.hypot(k[i + 1] - k[i - 1], k[i + W2] - k[i - W2]) / 2 + 1e-4;   // levels per dot
      const f = z - Math.floor(z), dist = Math.min(f, 1 - f) / g;                       // dots to the nearest line
      const major = Math.round(z) % 5 === 0;
      // Where the ground is steep, lines bunch up: keep only the heavy ones there.
      const on = major ? dist < .9 : dist < .5 && g < .45;
      if (on) img.data.set([m[0], m[1], m[2], 255], (y * w + x) * 4);
    }
    ctx.putImageData(img, 0, 0);
  }

  const cs = [...document.querySelectorAll('canvas.topo')];
  const all = () => cs.forEach(draw);
  const ro = new ResizeObserver(es => es.forEach(e => draw(e.target)));
  cs.forEach(c => ro.observe(c));
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', all);
  all();
})();
