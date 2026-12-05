// Draws the helix at the top of each page: two shaded strands with rungs between them,
// dithered to one bit with Atkinson's method and painted in the text colour, so it
// follows light and dark mode. Redraws when the canvas is resized or the theme changes.
(() => {
  const PX = 2;                       // CSS pixels per dot
  const TURNS = 1.5, AMP = .3, R = .13, RUNGS = 8;

  const cl = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };

  // Brightness at (x, y), 0 = ink, 1 = paper.
  function helix(x, y, W, H) {
    const u = x / W, v = y / H, ar = W / H, w = TURNS * 2 * Math.PI, ph = u * w + .6;
    const taper = ss(0, .07, u) * ss(0, .07, 1 - u), r = R * (.25 + .75 * taper);
    const st = [0, 1].map(s => {
      const p = ph + s * Math.PI;
      return { y: .5 + AMP * Math.sin(p), z: Math.cos(p), k: AMP * Math.cos(p) * w / ar };
    });
    const hit = s => { const q = (v - s.y) / Math.sqrt(1 + s.k * s.k); return Math.abs(q) < r ? q / r : null; };
    const shade = (n, front) => {
      const l = cl(Math.sqrt(1 - n * n) * .8 - n * .45);
      return front ? .06 + .72 * l : .42 + .4 * l;
    };
    const back = st[0].z < 0 ? st[0] : st[1], front = back === st[0] ? st[1] : st[0];
    let b = 1, n = hit(back);
    if (n !== null) b = shade(n, false);
    const k = u * TURNS * RUNGS, kf = k - Math.round(k);
    if (taper > .5 && Math.abs(kf) * W / (TURNS * RUNGS) < .5) {   // one dot wide
      const lo = Math.min(st[0].y, st[1].y), hi = Math.max(st[0].y, st[1].y);
      if (v > lo && v < hi) b = .38;
    }
    n = hit(front);
    if (n !== null) b = shade(n, true);
    return b;
  }

  function atkinson(d, W, H) {
    const out = new Uint8Array(W * H), e = Float32Array.from(d);
    const K = [[1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [0, 2]];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, o = e[i] > .5 ? 1 : 0, err = (e[i] - o) / 8;
      out[i] = o;
      for (const [dx, dy] of K) {
        const X = x + dx, Y = y + dy;
        if (X >= 0 && X < W && Y < H) e[Y * W + X] += err;
      }
    }
    return out;
  }

  function draw(c) {
    const cw = c.clientWidth;
    if (!cw) return;
    const ink = getComputedStyle(c).color, ar = parseFloat(getComputedStyle(c).aspectRatio) || 3.6;
    const w = Math.round(cw / PX), h = Math.round(w / ar), key = w + 'x' + h + ink;
    if (c._k === key) return;
    c._k = key; c.width = w; c.height = h;
    const d = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d[y * w + x] = 1 - helix(x + .5, y + .5, w, h);
    const on = atkinson(d, w, h), m = ink.match(/[\d.]+/g).map(Number);
    const ctx = c.getContext('2d'), img = ctx.createImageData(w, h);
    for (let i = 0; i < w * h; i++) if (on[i]) img.data.set([m[0], m[1], m[2], 255], i * 4);
    ctx.putImageData(img, 0, 0);
  }

  const cs = [...document.querySelectorAll('canvas.helix')];
  const all = () => cs.forEach(draw);
  const ro = new ResizeObserver(es => es.forEach(e => draw(e.target)));
  cs.forEach(c => ro.observe(c));
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', all);
  all();
})();
