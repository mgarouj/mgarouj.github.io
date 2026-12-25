// A strip of net that the mouse drags behind it. It opens up as it ages, then falls apart into loose knots.
const LIFE = 0.62, STEP = 13, LANES = 5;

export function createTrail(canvas) {
  const c = canvas.getContext('2d'), rows = [], bits = [];
  let W = 1, H = 1, dpr = 1, head = null, last = null, flip = 0, blank = true;
  const resize = () => { dpr = Math.min(devicePixelRatio || 1, 2); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * dpr; canvas.height = H * dpr; blank = true; };
  new ResizeObserver(resize).observe(canvas); resize();

  const loose = (x, y, push, up = 0) => { const a = Math.random() * Math.PI * 2, v = push * (0.3 + Math.random() * 0.7); if (bits.length < 90) bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, age: 0, life: 0.45 + Math.random() * 0.5, size: 0.9 + Math.random() * 1.5 }); };
  const burst = (x, y, n = 14, push = 260) => { for (let i = 0; i < n; i++) loose(x, y, push); };

  // to: the pointer in page pixels, or null when there is nothing to follow. light: true over the red panel.
  function update(dt, to, light) {
    dt = Math.min(dt, 0.05);
    if (!to) head = last = null;
    else if (!head) { head = { ...to }; last = { ...to }; }
    else {
      const k = 1 - Math.exp(-dt * 26); head.x += (to.x - head.x) * k; head.y += (to.y - head.y) * k;
      let dx = head.x - last.x, dy = head.y - last.y, far = Math.hypot(dx, dy); const pace = far / Math.max(dt, 0.004);
      while (far >= STEP) {
        dx /= far; dy /= far; last.x += dx * STEP; last.y += dy * STEP;
        rows.push({ x: last.x, y: last.y, nx: -dy, ny: dx, age: 0, odd: (flip ^= 1), wide: Math.min(1, 0.45 + pace / 2200) });
        if (pace > 700 && Math.random() < 0.22) loose(last.x, last.y, 60);
        dx = head.x - last.x; dy = head.y - last.y; far = Math.hypot(dx, dy);
      }
    }
    for (const r of rows) r.age += dt; while (rows.length && rows[0].age > LIFE) rows.shift();
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.age += dt; if (b.age > b.life) { bits.splice(i, 1); continue; } b.vx *= 1 - dt * 3; b.vy += (150 - b.vy * 2) * dt; b.x += b.vx * dt; b.y += b.vy * dt; }

    if (!rows.length && !bits.length) { if (!blank) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height); blank = true; } return; }
    blank = false; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.lineCap = 'round';
    const tone = (t) => (light ? `255,${238 - t * 40},${232 - t * 40}` : `255,${Math.round(205 - t * 175)},${Math.round(198 - t * 160)}`);
    const at = (r, lane) => { const t = r.age / LIFE, w = (2 + 26 * Math.sqrt(t)) * r.wide * (lane / (LANES - 1) * 2 - 1); return [r.x + r.nx * w, r.y + r.ny * w + t * t * 14]; };
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1], b = rows[i], t = b.age / LIFE, fade = (1 - t) ** 1.3;
      if (Math.hypot(b.x - a.x, b.y - a.y) > STEP * 2.5) continue; // the pointer left and came back
      c.strokeStyle = `rgba(${tone(Math.min(1, t * 2.4))},${fade})`; c.lineWidth = 1.5 - t * 0.6; c.beginPath();
      for (let k = 0; k < LANES; k++) if ((k + a.odd) % 2 === 0) for (const n of [k - 1, k + 1]) if (n >= 0 && n < LANES) { c.moveTo(...at(a, k)); c.lineTo(...at(b, n)); }
      c.stroke();
      c.fillStyle = `rgba(${tone(Math.min(1, t * 1.6))},${fade})`;
      for (let k = 0; k < LANES; k++) if ((k + b.odd) % 2 === 0) { const [x, y] = at(b, k); c.fillRect(x - 1, y - 1, 2, 2); }
    }
    for (const b of bits) { const t = b.age / b.life; c.fillStyle = `rgba(${tone(t)},${1 - t})`; c.beginPath(); c.arc(b.x, b.y, b.size * (1 - t * 0.5), 0, 7); c.fill(); }
  }
  return { update, burst, count: () => rows.length + bits.length };
}
