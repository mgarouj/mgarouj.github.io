import * as THREE from 'three';

// A black spider with a red stripe that walks on the net. All positions are in screen pixels, y up, z towards the viewer.
// Each foot holds a real knot of the net, so the legs move when the net does.
const TILT = 0.5; // we look at the spider a little from behind, so its knees rise up the screen
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rad = Math.PI / 180;
// Per leg pair, front to back: length, angle from straight ahead, how far the foot rests, hip offset along the body
const PAIRS = [[176, 27, 0.7, 9], [130, 63, 0.7, 3], [92, 108, 0.7, -3], [158, 150, 0.7, -8]];
const LEGS = PAIRS.flatMap(([len, a, rest, hip], i) => [-1, 1].map((side) => ({ len, side, hip, pair: i, home: [Math.sin(a * rad) * len * rest * side, Math.cos(a * rad) * len * rest], group: (i + (side > 0 ? 1 : 0)) % 2 })));
// Where it waits when there is no pointer, one place per section: x and y from the top left, then the same for phones
const REST = [[0.64, 0.6, 0.76, 0.36], [0.6, 0.2, 0.72, 0.2], [0.74, 0.42, 0.72, 0.2], [0.27, 0.74, 0.76, 0.22], [0.8, 0.26, 0.72, 0.2], [0.44, 0.74, 0.82, 0.93]];

const vert = /* glsl */`
#ifdef USE_INSTANCING
attribute float tint;
#endif
varying vec3 vN, vP; varying float vTint;
void main(){
  mat4 m=modelMatrix; vTint=0.;
  #ifdef USE_INSTANCING
  m=m*instanceMatrix; vTint=tint;
  #endif
  vec3 s=vec3(dot(m[0].xyz,m[0].xyz),dot(m[1].xyz,m[1].xyz),dot(m[2].xyz,m[2].xyz));
  vN=mat3(m)*(normal/s); vP=position;
  vec4 w=m*vec4(position,1.); w.y+=w.z*${TILT.toFixed(2)}; gl_Position=projectionMatrix*viewMatrix*w;
}`;
const frag = /* glsl */`
precision highp float; varying vec3 vN, vP; varying float vTint; uniform float uPart;
float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
void main(){
  vec3 n=normalize(vN), v=normalize(vec3(0.,-${TILT.toFixed(2)},1.)), l=normalize(vec3(-.5,.62,.75)), h=normalize(l+v);
  float key=max(0.,dot(n,l)), nh=max(0.,dot(n,h)), rim=pow(1.-max(0.,dot(n,v)),2.2);
  vec3 base=mix(vec3(.022,.022,.03),vec3(.2,.085,.045),vTint); float gloss=1.;
  if(uPart>.5&&uPart<1.5){
    float t=vP.y, wob=.05*sin(t*11.)+.03*sin(t*27.+1.);
    float wide=(.17+.09*smoothstep(-.1,.2,t)+wob)*smoothstep(-1.,-.8,t);
    float stripe=smoothstep(.035,-.02,abs(vP.x+.03*sin(t*7.))-wide)*smoothstep(.36,.3,t+wob)*step(0.,vP.z+.35);
    stripe=max(stripe,smoothstep(1.,.7,length(vec2(vP.x/.1,(t-.66)/.15)))*step(0.,vP.z));
    base=mix(base,vec3(.86,.085,.06),stripe); gloss=1.-stripe*.65;
    base*=.86+.28*hash(floor(vP.xy*46.));
  }
  if(uPart>1.5) base=vec3(.75,.7,.68);
  vec3 col=base*(.4+1.15*key)+vec3(.62,.68,.82)*(pow(nh,34.)*.6+pow(nh,7.)*.13)*gloss;
  col+=rim*mix(vec3(.85,.1,.12),vec3(.5,.54,.66),smoothstep(-.35,.45,dot(n.xy,vec2(-.6,.8))))*(uPart<.5?.95:.6);
  gl_FragColor=vec4(col,1.);
}`;

export function createSpider(net) {
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(0, 1, 1, 0, -2000, 2000);
  const mat = (part) => new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: { uPart: { value: part } } });
  const body = new THREE.Group(), ball = new THREE.SphereGeometry(1, 36, 28);
  const add = (part, x, y, z, sx, sy, sz, tip = 0) => { const m = new THREE.Mesh(ball, mat(part)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.x = tip; body.add(m); return m; };
  add(0, 0, 1, 0, 11.5, 14.5, 8.5); add(0, 0, 9, 2, 7.5, 7.5, 6.5);
  const belly = add(1, 0, -36, 7, 24, 26.5, 22, -0.12); add(0, 0, -13, 0, 4, 5, 4);
  [[-2.2, 15.6, 4.4], [2.2, 15.6, 4.4], [-5, 14, 4.6], [5, 14, 4.6]].forEach(([x, y, z]) => add(2, x, y, z, 1.05, 1.05, 1.05));
  body.matrixAutoUpdate = false; scene.add(body);

  const PER = 5, N = LEGS.length * PER + 4;
  const seg = new THREE.LatheGeometry([[0, 0], [0.72, 0], [1, 0.05], [0.98, 0.3], [0.88, 0.7], [0.84, 0.94], [0.66, 1], [0, 1]].map(([x, y]) => new THREE.Vector2(x, y)), 12);
  const tint = new Float32Array(N); LEGS.forEach((_, i) => { tint[i * PER + 3] = 0.75; tint[i * PER + 4] = 0.3; });
  seg.setAttribute('tint', new THREE.InstancedBufferAttribute(tint, 1));
  const limbs = new THREE.InstancedMesh(seg, mat(0), N); limbs.frustumCulled = false; scene.add(limbs);

  const SILK = 20, silkPos = new Float32Array((SILK + 1) * 3), silkGeo = new THREE.BufferGeometry(); silkGeo.setAttribute('position', new THREE.BufferAttribute(silkPos, 3));
  const silk = new THREE.Line(silkGeo, new THREE.LineBasicMaterial({ color: 0xffd6d0, transparent: true, opacity: 0, depthWrite: false })); silk.frustumCulled = false; scene.add(silk);

  const pos = { x: 0, y: 0 }, vel = { x: 0, y: 0 }, UP = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), q = new THREE.Quaternion(), M = new THREE.Matrix4(), P = new THREE.Vector3(), S = new THREE.Vector3();
  const legs = LEGS.map((l) => ({ ...l, knot: -1, x: 0, y: 0, z: 0, fx: 0, fy: 0, t: 1, dur: 0.14 }));
  let W = 1, H = 1, k = 1, head = -Math.PI / 2, ready = false, moving = false, lead = 0, air = 0, hook = -1, drop = 0, topX = 0, clock = 0, idle = 2, flee = null, gone = false, scared = 0, tap = null, from = null;

  const size = () => { W = net.w; H = net.h; k = W <= 860 ? 0.68 : clamp(H / 760, 0.95, 1.4); cam.right = W; cam.top = H; cam.updateProjectionMatrix(); };
  const place = (l, i, a, b, r) => {
    dir.copy(b).sub(a); const len = Math.max(0.01, dir.length()); q.setFromUnitVectors(UP, dir.divideScalar(len));
    limbs.setMatrixAt(i, M.compose(P.copy(a), q, S.set(r * k, len, r * k)));
  };
  // Where a leg wants its foot, for the present place, direction and speed
  const want = (l, ahead) => { const c = Math.cos(head), s = Math.sin(head), [x, y] = l.home; return [pos.x + (s * x + c * y) * k + vel.x * ahead, pos.y + (-c * x + s * y) * k + vel.y * ahead]; };
  const nearest = (x, y, reach, skip) => {
    const K = net.knots; let best = -1, d = reach * reach;
    for (let i = 0; i < K.count; i++) { if (!K.seen[i]) continue; const dx = K.xy[i * 2] - x, dy = K.xy[i * 2 + 1] - y, e = dx * dx + dy * dy; if (e < d && !(skip && legs.some((l) => l.knot === i))) { d = e; best = i; } }
    return best;
  };
  const grip = (l, x, y) => { l.knot = -1; l.knot = nearest(x, y, 44 * k, true); l.gx = x; l.gy = y; };
  const hold = (l) => (l.knot >= 0 ? [net.knots.xy[l.knot * 2], net.knots.xy[l.knot * 2 + 1]] : [l.gx, l.gy]);

  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3(), E = new THREE.Vector3(), F = new THREE.Vector3();
  function pose() {
    const c = Math.cos(head), s = Math.sin(head), speed = Math.hypot(vel.x, vel.y), bz = (23 + Math.sin(clock * 1.7) * 1.1 + Math.sin(clock * 26) * Math.min(1, speed / 300) * 1.2) * k;
    // body axes: x to its right, y ahead, z up
    body.matrix.set(s * k, c * k, 0, pos.x, -c * k, s * k, 0, pos.y, 0, 0, k, bz, 0, 0, 0, 1); body.matrixWorldNeedsUpdate = true;
    const puff = 1 + Math.sin(clock * 1.7) * 0.012; belly.scale.set(24 * puff, 26.5, 22 * puff);
    const spot = (v, x, y, z) => v.set(pos.x + (s * x + c * y) * k, pos.y + (-c * x + s * y) * k, bz + z * k);
    legs.forEach((l, i) => {
      const L = l.len * k; let a = L * 0.35, b = L * 0.35; const m = L * 0.32;
      spot(A, l.side * 8, l.hip, -1); F.set(l.x, l.y, l.z);
      const dx = F.x - A.x, dy = F.y - A.y, far = Math.hypot(dx, dy) || 1, ox = dx / far, oy = dy / far, bend = (74 - 52 * clamp(far / (L * 0.92), 0, 1)) * rad;
      D.set(F.x - ox * m * Math.cos(bend), F.y - oy * m * Math.cos(bend), F.z + m * Math.sin(bend));
      const run = (D.x - A.x) * ox + (D.y - A.y) * oy, rise = D.z - A.z; let gap = Math.hypot(run, rise); if (gap > (a + b) * 0.995) { const g = gap / ((a + b) * 0.995); a *= g; b *= g; }
      const up = Math.atan2(rise, run) + Math.acos(clamp((a * a + gap * gap - b * b) / (2 * a * gap || 1), -1, 1));
      B.set(A.x + ox * a * Math.cos(up), A.y + oy * a * Math.cos(up), A.z + a * Math.sin(up));
      C.copy(B).lerp(D, 0.24); C.z += 1.5 * k; E.copy(D).lerp(F, 0.68);
      const n = i * PER; place(l, n, A, B, 4.2); place(l, n + 1, B, C, 3.9); place(l, n + 2, C, D, 3.3); place(l, n + 3, D, E, 2.2); place(l, n + 4, E, F, 1.6);
    });
    [-1, 1].forEach((side, i) => { const w = Math.sin(clock * 5 + i * 2) * 1.5; spot(A, side * 4, 14, 0); spot(B, side * 7, 22 + w, 4); spot(C, side * 5, 29 + w, -5); const n = LEGS.length * PER + i * 2; place(null, n, A, B, 2); place(null, n + 1, B, C, 1.7); });
    limbs.instanceMatrix.needsUpdate = true;
    // Silk runs from the tail to the knot it left, or to the top of the page while you scroll
    const on = flee ? 0 : Math.max(air, drop); silk.visible = on > 0.02; silk.material.opacity = on * 0.75;
    if (silk.visible) {
      spot(A, 0, -60, 2); const K = net.knots, top = drop > air || hook < 0, x1 = top ? topX : K.xy[hook * 2], y1 = top ? H + 20 : K.xy[hook * 2 + 1], y0 = A.y + A.z * TILT, sag = Math.min(26, Math.hypot(x1 - A.x, y1 - y0) * 0.06) * (top ? 0.2 : 1);
      for (let i = 0; i <= SILK; i++) { const t = i / SILK; silkPos[i * 3] = A.x + (x1 - A.x) * t; silkPos[i * 3 + 1] = y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * sag; silkPos[i * 3 + 2] = -40; }
      silkGeo.attributes.position.needsUpdate = true;
    }
    net.u.uSpider.value.set((pos.x / W) * 2 - 1, ((pos.y + bz * TILT) / H) * 2 - 1, 1);
  }
  const rest = (s) => { const i = Math.min(4, Math.floor(s)), f = s - i, o = W <= 860 ? 2 : 0; return [(REST[i][o] * (1 - f) + REST[i + 1][o] * f) * W, (1 - REST[i][o + 1] * (1 - f) - REST[i + 1][o + 1] * f) * H]; };
  const hide = () => { gone = true; tap = null; scene.visible = false; net.u.uSpider.value.z = 0; };
  // A click on its body scares it: it runs off the nearest side of the screen and stays away until call(). x and y are in page pixels from the top left.
  function poke(x, y, still) {
    if (!ready || flee || gone) return false;
    const c = Math.cos(head), s = Math.sin(head), px = x - pos.x, py = H - y - pos.y - 13 * k, along = clamp(px * c + py * s, -52 * k, 14 * k);
    if (Math.hypot(px - c * along, py - s * along) > (W <= 860 ? 40 : 29) * k) return false;
    scared = performance.now(); if (still) { hide(); return true; }
    const out = 230 * k, exits = [[pos.x, [-out, pos.y]], [W - pos.x, [W + out, pos.y]], [pos.y, [pos.x, -out]], [H - pos.y, [pos.x, H + out]]].sort((a, b) => a[0] - b[0]);
    flee = exits[0][1]; return true;
  }
  // Send every click here: two quick ones in the same place bring it back, down its thread from the top.
  // The clicks that scared it do not count.
  function call(x, y) {
    const now = performance.now(); if (!gone || now - scared < 700) return false;
    const twice = tap && now - tap.at < 450 && Math.hypot(x - tap.x, y - tap.y) < 40; tap = { x, y, at: now };
    if (!twice) return false;
    gone = false; ready = false; tap = null; from = x; scene.visible = true; return true;
  }
  // Stand still at a section's resting place, for still pictures and reduced motion
  function sit(section) {
    if (gone) return;
    size(); net.track(); [pos.x, pos.y] = rest(section); vel.x = vel.y = 0; head = 125 * rad; air = drop = 0; ready = true;
    legs.forEach((l) => { l.knot = -1; }); legs.forEach((l) => { grip(l, ...want(l, 0)); [l.x, l.y] = hold(l); l.z = 0; l.t = 1; }); pose();
  }

  // Call net.track() first in each frame.
  // pointer: { x, y } from -1 to 1 or null, section: 0 to 5, scroll: pixels per second, down is positive,
  // cards: the box of the project cards, which would hide it, so it runs along their edge instead
  function update(dt, pointer, section, scroll, cards) {
    if (gone) return;
    dt = Math.min(dt, 0.05); clock += dt; size();
    if (!ready) { pos.x = from === null ? rest(0)[0] : from; from = null; pos.y = H + 120 * k; topX = pos.x; drop = 1; ready = true; legs.forEach((l) => { grip(l, ...want(l, 0)); [l.x, l.y] = hold(l); }); }
    // It heads for the pointer, and runs ahead in the direction you scroll.
    lead += (clamp(-scroll * 0.16, -H * 0.3, H * 0.3) - lead) * (1 - Math.exp(-dt * 5));
    let [tx, ty] = pointer ? [(pointer.x + 1) * 0.5 * W, (pointer.y + 1) * 0.5 * H] : rest(section);
    const edge = 46 * k; tx = clamp(tx, edge, W - edge); ty = clamp(ty + lead, edge, H - 72 - edge * 0.5);
    let edged = false;
    if (cards && W > 860) { const up = H - cards.top + 50 * k, down = H - cards.bottom - 52 * k; if (ty < up && ty > down) { const roomUp = up < H - 90, roomDown = down > 20; if (roomUp && (!roomDown || up - ty < ty - down)) { ty = up; edged = true; } else if (roomDown) { ty = down; edged = true; } } }
    if (flee) [tx, ty] = flee;
    const dx = tx - pos.x, dy = ty - pos.y, far = Math.hypot(dx, dy) || 1, stop = pointer && !edged ? 86 * k : 8;
    if (far > stop + 34 * k || Math.abs(lead) > 30 || flee) moving = true; if (far < stop) moving = false;
    const go = flee ? 1450 * k : moving ? clamp((far - stop) * 4.5, 0, (W <= 860 ? 520 : 860) * k) : 0, ease = 1 - Math.exp(-dt * 9);
    vel.x += ((dx / far) * go - vel.x) * ease; vel.y += ((dy / far) * go - vel.y) * ease;
    pos.x += vel.x * dt; pos.y += vel.y * dt;
    if (flee && (pos.x < -190 * k || pos.x > W + 190 * k || pos.y < -190 * k || pos.y > H + 190 * k)) { flee = null; vel.x = vel.y = 0; hide(); return; }
    const speed = Math.hypot(vel.x, vel.y), face = speed > 40 ? Math.atan2(vel.y, vel.x) : pointer && far > 24 * k ? Math.atan2(dy, dx) : head;
    const turn = Math.atan2(Math.sin(face - head), Math.cos(face - head)); head += flee ? clamp(turn * 22, -26, 26) * dt : clamp(turn * 8, -8, 8) * dt;

    // Walking: a foot lets go when it is left behind, and only while its neighbours hold on.
    const dur = clamp(0.2 - speed * 0.00016, flee ? 0.05 : 0.075, 0.2), ahead = clamp(dur * 0.9, 0.05, 0.12); idle -= dt;
    const fidget = idle < 0 && speed < 20 ? Math.floor(Math.random() * 8) : -1; if (idle < 0) idle = 1.4 + Math.random() * 2.6;
    let free = 0;
    legs.forEach((l, i) => {
      if (l.t >= 1) {
        const [hx, hy] = hold(l), [wx, wy] = want(l, ahead), off = Math.hypot(hx - wx, hy - wy), limit = l.len * 0.27 * k, lost = l.knot >= 0 && !net.knots.seen[l.knot];
        const busy = legs.some((o, j) => j !== i && o.t < 1 && ((o.side === l.side && Math.abs(o.pair - l.pair) === 1) || (o.pair === l.pair && o.side !== l.side)));
        if (lost || off > limit * 2.1 || (off > limit && !busy) || i === fidget) { l.fx = l.x; l.fy = l.y; l.t = 0; l.dur = i === fidget ? 0.26 : dur; const j = i === fidget ? 26 * k : 0; grip(l, wx + (Math.random() - 0.5) * j, wy + (Math.random() - 0.5) * j); }
        else { l.x += (hx - l.x) * 0.6; l.y += (hy - l.y) * 0.6; l.z = 0; }
      }
      if (l.t < 1) { l.t = Math.min(1, l.t + dt / l.dur); const [hx, hy] = hold(l), e = l.t * l.t * (3 - 2 * l.t); l.x = l.fx + (hx - l.fx) * e; l.y = l.fy + (hy - l.fy) * e; l.z = Math.sin(l.t * Math.PI) * 17 * k; }
      if (l.knot < 0) free++;
    });
    // Off the net it hangs on its own thread.
    const off = free >= 5; if (off && (hook < 0 || !net.knots.seen[hook])) hook = nearest(pos.x, pos.y, 4000, false); if (!off && air < 0.03) hook = -1;
    air += ((off ? 1 : 0) - air) * (1 - Math.exp(-dt * 6));
    const fast = Math.abs(scroll) > 260 || pos.y > H - 60; if (fast && drop < 0.05) topX = pos.x + 14 * k; drop += ((fast ? 1 : 0) - drop) * (1 - Math.exp(-dt * (fast ? 9 : 2.2)));
    pose();
  }
  return { scene, cam, update, sit, poke, call, state: () => ({ x: pos.x, y: H - pos.y, held: legs.filter((l) => l.knot >= 0).length, air, drop, speed: Math.hypot(vel.x, vel.y) }) };
}
