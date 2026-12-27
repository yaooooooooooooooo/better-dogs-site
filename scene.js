// The island in the hero: a small isometric scene drawn on a canvas.
// x runs down-right, y runs down-left, z is up. 1 unit is 1 block.
{
  const canvas = document.getElementById("scene");
  const ctx = canvas.getContext("2d");
  const said = document.getElementById("said");
  const buttons = [...document.querySelectorAll("[data-do]")];
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const SIZE = 11; // island width in blocks
  const WATER = -0.3; // height of the pond's surface

  let W = 0, H = 0, T = 30, ox = 0, oy = 0; // canvas size, tile half-width, origin

  // ---------- Drawing ----------
  const P = (x, y, z) => [ox + (x - y) * T, oy + (x + y) * T * 0.5 - z * T * 1.15];

  const shade = (hex, f) => {
    const n = parseInt(hex.slice(1), 16);
    const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.min(255, Math.round(v * f)));
    return `rgb(${c})`;
  };

  function face(points, color) {
    ctx.beginPath();
    for (const p of points) ctx.lineTo(...P(...p));
    ctx.closePath();
    ctx.fillStyle = ctx.strokeStyle = color;
    ctx.lineWidth = 0.7; // hides hairline seams between neighbours
    ctx.fill();
    ctx.stroke();
  }

  // Light comes from the left, so the left face is brighter than the right one.
  function box(x, y, z, w, d, h, color) {
    const X = x + w, Y = y + d, Z = z + h;
    face([[x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]], shade(color, 0.86));
    face([[X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z]], shade(color, 0.64));
    face([[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]], shade(color, 1.06));
  }

  function shadow(x, y, r, z = 0) {
    const [sx, sy] = P(x, y, z);
    ctx.fillStyle = "rgba(42,18,48,.25)";
    ctx.beginPath();
    ctx.ellipse(sx, sy, r * T * 1.4, r * T * 0.7, 0, 0, 7);
    ctx.fill();
  }

  const isPond = (x, y) => x >= 7 && y >= 4 && y <= 8 && !(x === 7 && (y === 4 || y === 8));
  // Same "random" value for a tile every time.
  const noise = (x, y) => Math.abs(Math.sin(x * 12.9 + y * 78.2) * 43758) % 1;

  function backdrop() {
    const wide = W > 1080;
    const sx = wide ? W * 0.86 : W * 0.8, sy = H * (wide ? 0.24 : 0.16), r = T * 2.1;
    ctx.fillStyle = "rgba(255,240,200,.35)";
    ctx.beginPath(); ctx.arc(sx, sy, r * 1.5, 0, 7); ctx.fill();
    ctx.fillStyle = "#fff0c8";
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, 7); ctx.fill();
    // Stepped hills, far then near.
    [["#fbb08a", 0.66, 34, 2], ["#f0957a", 0.8, 26, 5]].forEach(([color, base, step, seed]) => {
      ctx.fillStyle = color;
      const w = T * 1.6;
      for (let i = 0; i * w < W; i++) {
        const h = Math.round((Math.sin(i * 0.33 + seed) + Math.sin(i * 0.71 + seed * 2)) * 2) * step * 0.6;
        ctx.fillRect(i * w, H * base - h, w + 1, H);
      }
    });
  }

  function ground() {
    // Earth under the island, narrowing as it goes down.
    [[2, -3.4, "#7a4a3c"], [1, -2.4, "#8d5744"], [0, -1.4, "#a3684c"]].forEach(([inset, z, c]) =>
      box(inset, inset, z, SIZE - inset * 2, SIZE - inset * 2, 1.05, c));
    box(0, 0, -0.35, SIZE, SIZE, 0.35, "#7fae4d");
    for (let x = 0; x < SIZE; x++) for (let y = 0; y < SIZE; y++) {
      if (isPond(x, y)) continue;
      const path = x === 3 && y >= 4 && y <= 9;
      const color = shade(path ? "#dcae78" : "#8abb55", 0.95 + noise(x, y) * 0.12);
      face([[x, y, 0], [x + 1, y, 0], [x + 1, y + 1, 0], [x, y + 1, 0]], color);
    }
    // Pond: banks first, then the surface, open at the island's right edge.
    for (let x = 0; x < SIZE; x++) for (let y = 0; y < SIZE; y++) {
      if (!isPond(x, y)) continue;
      if (!isPond(x, y - 1)) face([[x, y, WATER], [x + 1, y, WATER], [x + 1, y, 0], [x, y, 0]], "#a3684c");
      if (!isPond(x - 1, y)) face([[x, y, WATER], [x, y + 1, WATER], [x, y + 1, 0], [x, y, 0]], "#875240");
    }
    for (let x = 0; x < SIZE; x++) for (let y = 0; y < SIZE; y++) {
      if (!isPond(x, y)) continue;
      const w = WATER;
      face([[x, y, w], [x + 1, y, w], [x + 1, y + 1, w], [x, y + 1, w]], shade("#54b0c6", 0.96 + noise(y, x) * 0.12));
    }
    // Water spilling off the edge.
    face([[SIZE, 4, WATER], [SIZE, 9, WATER], [SIZE, 9, -2.6], [SIZE, 4, -2.6]], "#3f93ab");
    for (const y of [4.6, 5.9, 7.4, 8.2])
      face([[SIZE, y, WATER], [SIZE, y + 0.22, WATER], [SIZE, y + 0.22, -2.6], [SIZE, y, -2.6]], "#8fd2dd");
    // Flowers.
    [[1.3, 8.5, "#cf2a24"], [5.6, 9.6, "#fff0c8"], [8.5, 9.6, "#cf2a24"], [6.4, 2.4, "#fff0c8"], [0.6, 6.4, "#fff0c8"], [9.4, 3.3, "#cf2a24"]]
      .forEach(([x, y, c]) => { box(x, y, 0, 0.08, 0.08, 0.2, "#5d8c36"); box(x - 0.05, y - 0.05, 0.2, 0.18, 0.18, 0.14, c); });
  }

  function cabin() {
    box(1, 0.8, 0, 4, 3, 0.3, "#8c7f86");
    box(1.1, 0.9, 0.3, 3.8, 2.8, 2, "#c98f5f");
    for (const z of [0.8, 1.3, 1.8]) { // plank lines
      face([[1.1, 3.7, z], [4.9, 3.7, z], [4.9, 3.7, z + 0.05], [1.1, 3.7, z + 0.05]], "#94643f");
      face([[4.9, 0.9, z], [4.9, 3.7, z], [4.9, 3.7, z + 0.05], [4.9, 0.9, z + 0.05]], "#6d4730");
    }
    face([[3, 3.7, 0.3], [3.9, 3.7, 0.3], [3.9, 3.7, 1.9], [3, 3.7, 1.9]], "#6b3428"); // door
    face([[3.68, 3.7, 1], [3.8, 3.7, 1], [3.8, 3.7, 1.14], [3.68, 3.7, 1.14]], "#ffd257");
    face([[1.55, 3.7, 1], [2.45, 3.7, 1], [2.45, 3.7, 1.8], [1.55, 3.7, 1.8]], "#ffe08a"); // windows
    face([[4.9, 1.7, 1], [4.9, 2.9, 1], [4.9, 2.9, 1.8], [4.9, 1.7, 1.8]], "#f6c765");
    face([[1.97, 3.7, 1], [2.04, 3.7, 1], [2.04, 3.7, 1.8], [1.97, 3.7, 1.8]], "#94643f");
    face([[4.9, 2.26, 1], [4.9, 2.34, 1], [4.9, 2.34, 1.8], [4.9, 2.26, 1.8]], "#6d4730");
    for (let i = 0; i < 4; i++) box(0.8, 0.5 + i * 0.45, 2.3 + i * 0.42, 4.4, 3.6 - i * 0.9, 0.42, i % 2 ? "#b8483a" : "#a93d33");
    box(1.5, 1.3, 3, 0.6, 0.6, 1.5, "#8c7f86");
  }

  function tree() {
    shadow(8.6, 1.7, 1.2);
    box(8.35, 1.35, 0, 0.6, 0.6, 1.7, "#8a5a3e");
    box(7.4, 0.4, 1.6, 2.5, 2.5, 1, "#5f9440");
    box(7.8, 0.8, 2.6, 1.7, 1.7, 0.8, "#6ea34a");
    box(8.2, 1.2, 3.4, 0.9, 0.9, 0.5, "#7fb457");
  }

  function chest() {
    shadow(1.6, 5.4, 0.55);
    box(1.1, 5, 0, 0.95, 0.8, 0.5, "#a8683a");
    box(1.05, 4.95, 0.5, 1.05, 0.9, 0.28, "#bd7a45");
    box(1.48, 5.82, 0.36, 0.18, 0.07, 0.26, "#ffd257");
  }

  // Boxes given as [forward, side, up, length, width, height, colour] around a point, turned to face `dir`.
  function figure(e, parts, k) {
    const z0 = e.z + (e.moving ? Math.abs(Math.sin(e.walked * 7)) * 0.1 : 0);
    const swimming = isPond(Math.floor(e.x), Math.floor(e.y));
    if (!swimming) shadow(e.x, e.y, 0.3 * k);
    const [fx, fy] = e.dir;
    const placed = parts.map(([u, v, z, l, w, h, c]) => {
      const cx = e.x + (u * fx - v * fy) * k, cy = e.y + (u * fy + v * fx) * k;
      const sx = (fx ? l : w) * k, sy = (fx ? w : l) * k;
      return [cx - sx / 2, cy - sy / 2, z0 + z * k, sx, sy, h * k, c];
    }).sort((a, b) => a[0] + a[3] / 2 + a[1] + a[4] / 2 + a[2] + a[5] / 2 - (b[0] + b[3] / 2 + b[1] + b[4] / 2 + b[2] + b[5] / 2));
    if (swimming) {
      const [sx, sy] = P(e.x, e.y, WATER);
      ctx.strokeStyle = "rgba(255,255,255,.75)";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(sx, sy, T * 0.95, T * 0.47, 0, 0, 7); ctx.stroke();
    }
    for (const b of placed) {
      if (swimming && b[2] < WATER) { // hide whatever is under the surface
        b[5] -= WATER - b[2]; b[2] = WATER;
        if (b[5] <= 0) continue;
      }
      box(...b);
    }
  }

  function dogParts(d) {
    const [fur, back, ear] = d.colors, ink = "#3a1b3f", wag = d.moving ? Math.sin(d.walked * 14) * 0.1 : 0;
    const head = [
      [0.6, 0, 0.62, 0.36, 0.46, 0.3, fur], [0.58, 0, 0.92, 0.36, 0.46, 0.12, back],
      [0.52, 0.15, 1.04, 0.12, 0.13, 0.15, ear], [0.52, -0.15, 1.04, 0.12, 0.13, 0.15, ear],
      [0.86, 0, 0.63, 0.2, 0.22, 0.17, "#fffaf4"], [0.97, 0, 0.72, 0.05, 0.12, 0.09, ink],
      [0.79, 0.14, 0.82, 0.03, 0.08, 0.1, ink], [0.79, -0.14, 0.82, 0.03, 0.08, 0.1, ink],
      [0.4, 0, 0.5, 0.1, 0.42, 0.34, "#cf2a24"],
    ];
    if (d.sit) return [...head,
      [-0.22, 0, 0.02, 0.5, 0.46, 0.38, back], [0.12, 0, 0.26, 0.42, 0.4, 0.46, fur],
      [0.24, 0.13, 0, 0.14, 0.14, 0.3, fur], [0.24, -0.13, 0, 0.14, 0.14, 0.3, fur],
      [-0.56, 0.1, 0.04, 0.3, 0.12, 0.12, back]];
    return [...head,
      [-0.12, 0, 0.38, 0.72, 0.38, 0.2, fur], [-0.12, 0, 0.58, 0.72, 0.38, 0.16, back], [0.27, 0, 0.36, 0.2, 0.44, 0.42, fur],
      [0.25, 0.13, 0, 0.14, 0.14, 0.38, fur], [0.25, -0.13, 0, 0.14, 0.14, 0.38, fur],
      [-0.38, 0.13, 0, 0.14, 0.14, 0.38, fur], [-0.38, -0.13, 0, 0.14, 0.14, 0.38, fur],
      [-0.58, wag, 0.6, 0.26, 0.12, 0.13, back]];
  }

  const ownerParts = () => {
    const coat = "#2f7f86", skin = "#c98a62", ink = "#3a1b3f";
    return [
      [0, 0.13, 0, 0.24, 0.24, 0.6, "#4a2a52"], [0, -0.13, 0, 0.24, 0.24, 0.6, "#4a2a52"],
      [0, 0, 0.6, 0.28, 0.5, 0.65, coat], [0, 0.34, 0.62, 0.22, 0.17, 0.6, coat], [0, -0.34, 0.62, 0.22, 0.17, 0.6, coat],
      [0, 0, 1.25, 0.4, 0.42, 0.34, skin], [0.21, 0.1, 1.4, 0.03, 0.07, 0.09, ink], [0.21, -0.1, 1.4, 0.03, 0.07, 0.09, ink],
      [0, 0, 1.59, 0.72, 0.72, 0.07, "#ffd257"], [0, 0, 1.66, 0.42, 0.42, 0.18, "#ffd257"],
    ];
  };

  function homeRing() {
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const [x, y] = P(HOME[0] + Math.cos(a) * 1.75, HOME[1] + Math.sin(a) * 1.75, 0.12);
      ctx.fillStyle = "#fff";
      ctx.fillRect(x - T * 0.06, y - T * 0.06, T * 0.13, T * 0.13);
    }
  }

  function drawPuff(p) {
    const age = (performance.now() - p.at) / 600;
    if (age > 1) return;
    ctx.fillStyle = `rgba(255,255,255,${0.9 * (1 - age)})`;
    for (let i = 0; i < 7; i++) {
      const [x, y] = P(p.x + Math.cos(i * 2.4) * (0.2 + age * 0.7), p.y + Math.sin(i * 2.4) * (0.2 + age * 0.7), 0.4 + (i % 3) * 0.3 + age * 0.4);
      const s = T * (0.5 - age * 0.2);
      ctx.fillRect(x - s / 2, y - s / 2, s, s);
    }
  }

  // ---------- State ----------
  const HOME = [5.6, 6.1];
  const DROPS = [[1.6, 9.8, "#cf2a24"], [6.4, 9.2, "#ffd257"], [6.5, 3.4, "#fffaf4"]];
  const start = (x, y, dir, extra) => ({ x, y, z: 0, dir, walked: 0, moving: false, ...extra });
  const owner = start(3.6, 8.2, [1, 0]);
  const biscuit = start(4.9, 8.3, [1, 0], { sit: false, colors: ["#f3ebe2", "#bd865a", "#96633f"] });
  const mochi = start(9.3, 2.9, [0, 1], { sit: true, colors: ["#8a7480", "#5b4653", "#463440"] });
  let drops = [], ring = false, puffs = [], still = null, frame = 0, last = 0, turn = 0;
  const walkers = new Map(); // figure -> { path, speed, done }

  // ---------- Loop: runs only while something moves ----------
  function render() {
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(still, 0, 0, W, H);
    if (ring) homeRing();
    [
      { key: 5.5, draw: cabin }, { key: 10.2, draw: tree }, { key: 7, draw: chest },
      ...drops.map(([x, y, c]) => ({ key: x + y, draw: () => { shadow(x, y, 0.16); box(x - 0.15, y - 0.15, 0.16, 0.3, 0.3, 0.3, c); } })),
      ...[owner, biscuit, mochi].map((e) => ({ key: e.x + e.y, draw: () => e === owner ? figure(e, ownerParts(), 1.15) : figure(e, dogParts(e), 1.3) })),
    ].sort((a, b) => a.key - b.key).forEach((o) => o.draw());
    puffs.forEach(drawPuff);
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    for (const [e, w] of [...walkers]) {
      const [tx, ty] = w.path[0], dx = tx - e.x, dy = ty - e.y, dist = Math.hypot(dx, dy), step = w.speed * dt;
      if (dist > 0.01) e.dir = Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
      const s = Math.min(1, step / (dist || 1));
      e.x += dx * s; e.y += dy * s; e.walked += step;
      e.z = isPond(Math.floor(e.x), Math.floor(e.y)) ? -0.75 : 0;
      if (s === 1) { w.path.shift(); if (!w.path.length) { walkers.delete(e); e.moving = false; w.done(); } }
    }
    puffs = puffs.filter((p) => now - p.at < 600);
    render();
    frame = walkers.size || puffs.length ? requestAnimationFrame(tick) : 0;
  }
  function wake() {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function go(e, path, speed = 4) {
    e.sit = false;
    if (calm.matches) { // no motion: land on the last point at once
      [e.x, e.y] = path.at(-1);
      e.z = isPond(Math.floor(e.x), Math.floor(e.y)) ? -0.75 : 0;
      wake();
      return Promise.resolve();
    }
    e.moving = true;
    return new Promise((done) => { walkers.set(e, { path: [...path], speed, done }); wake(); });
  }
  const puff = (e) => { if (!calm.matches) puffs.push({ x: e.x, y: e.y, at: performance.now() }); wake(); };
  const say = (text) => { said.textContent = text; };

  // ---------- Commands. The messages match the ones in the game. ----------
  const SPOT = [3.6, 8.2], BESIDE = [4.9, 8.3];
  // Each step checks `live()`, so pressing another button drops the old command.
  const commands = {
    async stay() {
      puff(biscuit);
      [biscuit.x, biscuit.y] = HOME;
      Object.assign(biscuit, { z: 0, dir: [0, 1], sit: true });
      puff(biscuit);
      ring = true;
      say("Biscuit is heading home");
    },
    async fetch(live) {
      drops = DROPS.map((d) => [...d]);
      say("Biscuit is fetching");
      for (const d of [...drops]) {
        await go(biscuit, [[d[0], d[1]]], 5.5);
        if (!live()) return;
        drops = drops.filter((o) => o !== d);
      }
      await go(biscuit, [[5.6, 6], BESIDE], 5.5);
      if (!live()) return;
      drops = DROPS.map(([, , c], i) => [3.2 + i * 0.6, 9.3 + (i % 2) * 0.35, c]);
      biscuit.dir = [1, 0];
      say("Biscuit brought back 3 items");
      wake();
    },
    async whistle(live) {
      say("2 dogs are coming");
      await Promise.all([
        go(biscuit, [BESIDE], 5),
        go(mochi, mochi.y > 9 ? [[4.6, 10]] : [[6.4, 3.4], [6.2, 6], [5.8, 10], [4.6, 10]], 5),
      ]);
      if (!live()) return;
      biscuit.dir = [1, 0]; mochi.dir = [1, 0];
      wake();
    },
    async swim(live) {
      say("Biscuit is following you");
      await Promise.all([
        go(owner, [[6.3, 6.4], [8, 5.3], [9.2, 5.3]], 2.6),
        go(biscuit, [[6.2, 7.6], [8, 7.3], [9.3, 7.3]], 2.6),
      ]);
      if (!live()) return;
      biscuit.dir = [0, 1]; owner.dir = [0, 1];
      say("Biscuit is swimming with you");
      wake();
    },
  };

  buttons.forEach((b) => b.addEventListener("click", async () => {
    const mine = ++turn, name = b.dataset.do;
    buttons.forEach((o) => o.setAttribute("aria-pressed", o === b));
    walkers.clear();
    for (const e of [owner, biscuit, mochi]) e.moving = false;
    drops = [];
    ring = false;
    if (name !== "swim" && owner.z < 0) { // climb out of the pond first
      biscuit.sit = false;
      go(owner, [[6.3, 7.4], SPOT], 4.5);
    }
    await commands[name](() => mine === turn);
  }));

  // ---------- Size ----------
  function resize() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    W = canvas.clientWidth; H = canvas.clientHeight;
    if (!W || !H) return;
    const wide = innerWidth > 1080;
    T = wide ? Math.min(W * 0.029, H * 0.056, 46) : Math.min(W / 23, H / 20);
    ox = wide ? W - Math.max(W * 0.05, (W - 1360) / 2) - SIZE * T : W / 2;
    oy = wide ? H * 0.5 - T * 3.4 : H * 0.5 - T * 3.4;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // The backdrop and ground never change, so paint them once and reuse the picture.
    ctx.clearRect(0, 0, W, H);
    backdrop();
    ground();
    still = document.createElement("canvas");
    still.width = canvas.width; still.height = canvas.height;
    still.getContext("2d").drawImage(canvas, 0, 0);
    render();
  }
  const sizes = new ResizeObserver(resize);
  sizes.observe(canvas);
  document.getElementById("try").hidden = false;
}
