import * as THREE from 'three';

// One net, six shapes. The vertex shader blends between them as the page scrolls.
const U = 96, V = 108, TAU = Math.PI * 2;
const gauss = (x, s) => Math.exp(-(x * x) / (s * s));
// Head and shoulders: height, half width, half depth
const BUST = [[1.5,.02,.02],[1.47,.2,.24],[1.38,.38,.46],[1.22,.5,.6],[1.02,.545,.655],[.82,.535,.63],[.64,.485,.56],[.48,.4,.48],[.36,.3,.4],[.24,.255,.29],[.06,.265,.275],[-.08,.34,.3],[-.2,.6,.36],[-.32,.92,.41],[-.5,1.16,.46],[-.8,1.27,.49],[-1.9,1.3,.5]];
function profile(y) {
  let k = 0; while (k < BUST.length - 2 && BUST[k + 1][0] > y) k++;
  const a = BUST[Math.max(0, k - 1)], b = BUST[k], c = BUST[k + 1], d = BUST[Math.min(BUST.length - 1, k + 2)];
  const t = (b[0] - y) / (b[0] - c[0]);
  const cr = (i) => Math.max(0.01, 0.5 * (2 * b[i] + (c[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * t * t + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * t * t * t));
  return [cr(1), cr(2)];
}
function bust(u, v) {
  const y = v < 0.7 ? 1.5 - (v / 0.7) * 1.7 : -0.2 - ((v - 0.7) / 0.3) * 1.7;
  const th = (u - 0.5) * TAU, [rx, rz] = profile(y);
  let f = 0;
  f += 0.17 * gauss(y - 0.77, 0.075) * gauss(th, 0.17) + 0.09 * gauss(y - 0.9, 0.12) * gauss(th, 0.12);
  f += 0.045 * gauss(y - 1.02, 0.05) * gauss(th, 0.6) - 0.085 * gauss(y - 0.93, 0.06) * (gauss(th - 0.4, 0.2) + gauss(th + 0.4, 0.2));
  f += 0.055 * gauss(y - 0.6, 0.035) * gauss(th, 0.26) + 0.05 * gauss(y - 0.54, 0.03) * gauss(th, 0.22) - 0.03 * gauss(y - 0.49, 0.025) * gauss(th, 0.3);
  f += 0.1 * gauss(y - 0.41, 0.07) * gauss(th, 0.42);
  const hair = Math.max(0, Math.min(1, (y - 1.1 + Math.max(0, Math.abs(th) - 0.9) * 0.55) * 6)) * (y > 0.45 ? 1 : 0);
  const h = hair * (0.075 + 0.026 * Math.sin(th * 6 + y * 9) + 0.014 * Math.sin(th * 11 - y * 13));
  const ear = 0.09 * gauss(y - 0.85, 0.11) * (gauss(th - 1.6, 0.13) + gauss(th + 1.6, 0.13));
  return [Math.sin(th) * (rx + h + ear), y + h * 0.7, Math.cos(th) * (rz + h) + f];
}
const SHAPES = [
  bust,
  (u, v) => [(u - 0.5) * 17, -1.35, 4 - v * 16],
  (u, v) => { const a = u * TAU, b = v * Math.PI; return [Math.sin(b) * Math.cos(a) * 1.75, Math.cos(b) * 1.75, Math.sin(b) * Math.sin(a) * 1.75]; },
  (u, v) => { const a = u * TAU + v * 1.8; return [Math.cos(a) * 2.5, Math.sin(a) * 2.5, 6 - v * 24]; },
  (u, v) => [(u - 0.5) * 10.5, (0.5 - v) * 6.4, 0],
  (u, v) => { const r = 0.12 + v * v * 6.5, a = u * TAU + (1 - v) * 1.6; return [Math.cos(a) * r, -0.35 / (r + 0.12) - 0.2, Math.sin(a) * r]; }
];

const vert = /* glsl */`
attribute vec3 p1, p2, p3, p4, p5, nrm; attribute vec2 grid; attribute float major;
uniform float uW[6], uTime, uShake, uReveal, uTravel, uSpin, uAspect, uPulse; uniform vec2 uMouse, uLook, uPulseAt; uniform vec4 uBust; uniform vec3 uGlobe, uSpider; uniform vec4 uGrab[3]; uniform vec3 uPull[3];
varying float vA, vHot, vLight;
mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0,-s,0,1,0,s,0,c);} mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1,0,0,0,c,s,0,-s,c);}
void main(){
  float t=uTime;
  float turn=smoothstep(.72,.5,grid.y);
  mat3 look=ry(uLook.x*(.35+.65*turn)-.28)*rx(uLook.y*turn);
  vec3 a=look*position*uBust.w+uBust.xyz; a.y+=sin(t*.9)*.012;
  vec3 b=p1; float zz=b.z-uTravel; b.y+=.34*sin(b.x*.7+t*.5)*cos(zz*.55)+.2*sin(zz*1.1+t*.7)+.05*b.x*b.x*.25;
  vec3 c=ry(uSpin+t*.12)*p2; c=rx(.35)*c*uGlobe.z+vec3(uGlobe.xy,0.); 
  vec3 d=p3; float s3=uSpin*.6+t*.05; d.xy=mat2(cos(s3),sin(s3),-sin(s3),cos(s3))*d.xy; d.xy+=vec2(sin(d.z*.22+t*.3),cos(d.z*.19+t*.24))*.45;
  vec3 e=p4; e.z=.42*sin(e.x*1.1+t*.8)*cos(e.y*.9-t*.5)+.2*sin(e.y*2.+t);
  vec3 f=ry(-t*.14)*p5; f.y+=.05*sin(length(p5.xz)*4.-t*2.); f=rx(.42)*f+vec3(uGlobe.x*.45,-.35,0.);
  vec3 p=a*uW[0]+b*uW[1]+c*uW[2]+d*uW[3]+e*uW[4]+f*uW[5];
  vec2 g=grid*6.2832; p+=vec3(sin(g.y*2.+g.x+t*.6),cos(g.x*2.-g.y*1.5+t*.5),sin(g.x*3.+g.y*2.))*uShake*.55;
  vec4 mv=modelViewMatrix*vec4(p,1.); vec4 q=projectionMatrix*mv;
  vec2 n=q.xy/q.w, m=uMouse-n; m.x*=uAspect; float dist=length(m);
  float hot=q.w>0.?exp(-dist*dist*9.):0.;
  float ring=length((uPulseAt-n)*vec2(uAspect,1.))-uPulse*3.; float wave=exp(-ring*ring*60.)*(1.-uPulse)*step(.001,uPulse);
  vec2 sd=(uSpider.xy-n)*vec2(uAspect,1.); float web=exp(-dot(sd,sd)*20.)*uSpider.z;
  float grab=(1.-uW[0]*.86); vec3 o=mv.xyz; float tug=0.;
  mv.xy+=vec2(m.x,m.y)*hot*.62*grab; mv.z+=(hot*.42+wave*.5)*grab;
  // Threads near a grabbed knot go with it, less and less with distance.
  for(int i=0;i<3;i++){float far=length(o-uGrab[i].xyz)*uGrab[i].w; float k=exp(-(sqrt(far*far+.0025)-.05)*5.); mv.xyz+=uPull[i]*k; tug+=k*length(uPull[i])*uGrab[i].w;}
  gl_Position=projectionMatrix*mv;
  vec3 nn=normalize(look*nrm); vec3 vd=normalize(-mv.xyz);
  float rim=pow(1.-abs(dot(nn,vd)),1.6), key=max(0.,dot(nn,normalize(vec3(-.75,.35,.55))));
  vLight=mix(1.,.2+.8*key+.32*pow(max(0.,nn.z),2.)+.8*rim,uW[0]); 
  float fog=smoothstep(-19.,-7.,mv.z)*smoothstep(-.6,-2.6,mv.z);
  float mx=mix(major,1.,uW[0]*uW[0]);
  float rev=smoothstep(0.,.12,uReveal*1.15-grid.y);
  float low=mix(1.,smoothstep(1.,.8,grid.y),uW[0]);
  vA=mx*mix(fog,1.,uW[0])*rev*low; vHot=clamp(hot+wave+web*.14+min(tug*1.5,.8),0.,1.);
  #ifdef POINTS
  gl_PointSize=(1.6+vHot*5.)*POINTS*(1.-uW[0]);
  #endif
}`;
const frag = /* glsl */`
precision highp float; uniform float uAlpha, uSolid; uniform vec4 uPanel; varying float vA, vHot, vLight;
void main(){
  bool inPanel=gl_FragCoord.x>uPanel.x&&gl_FragCoord.x<uPanel.z&&gl_FragCoord.y>uPanel.y&&gl_FragCoord.y<uPanel.w;
  #ifdef SOLID
  gl_FragColor=vec4(vec3(.022,.012,.014),uSolid*step(.5,vA)); if(gl_FragColor.a<.01)discard; return;
  #endif
  #ifdef POINTS
  if(length(gl_PointCoord-.5)>.5)discard;
  #endif
  vec3 red=mix(vec3(.5,.03,.06),vec3(1.,.13,.17),clamp(vLight,0.,1.)); red=mix(red,vec3(1.,.72,.68),clamp(vLight-1.,0.,1.)*.7);
  vec3 col=mix(red,vec3(1.,.86,.83),vHot*.85); float a=uAlpha*clamp(vLight,.12,1.);
  if(inPanel){col=mix(vec3(.1,0.,.01),vec3(1.),vHot*.9);a=uAlpha;}
  a=vA*clamp(a+vHot*.65,0.,1.); if(a<.004)discard; gl_FragColor=vec4(col,a);
}`;

export function createNet(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  const dpr = Math.min(devicePixelRatio || 1, 2); r.setPixelRatio(dpr);
  const cam = new THREE.PerspectiveCamera(35, 1, 0.1, 60); cam.position.z = 7;
  const scene = new THREE.Scene(), W = U + 1, count = W * (V + 1), geo = new THREE.BufferGeometry();
  SHAPES.forEach((fn, s) => {
    const a = new Float32Array(count * 3);
    for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) a.set(fn(i / U, j / V), (j * W + i) * 3);
    geo.setAttribute(s ? 'p' + s : 'position', new THREE.BufferAttribute(a, 3));
  });
  const grid = new Float32Array(count * 2), tri = [], knots = [];
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
    const k = j * W + i; grid[k * 2] = i / U; grid[k * 2 + 1] = j / V;
    if (i < U && j < V) tri.push(k, k + W, k + 1, k + 1, k + W, k + W + 1);
    if ((i + j) % 4 === 0 && (i - j + 400) % 4 === 0) knots.push(k);
  }
  geo.setAttribute('grid', new THREE.BufferAttribute(grid, 2)); geo.setIndex(tri); geo.computeVertexNormals();
  const nr = geo.getAttribute('normal');
  for (let j = 0; j <= V; j++) { const a = j * W, b = a + U, n = new THREE.Vector3().fromBufferAttribute(nr, a).add(new THREE.Vector3().fromBufferAttribute(nr, b)).normalize(); nr.setXYZ(a, n.x, n.y, n.z); nr.setXYZ(b, n.x, n.y, n.z); }
  geo.setAttribute('nrm', nr);

  const u = { uW: { value: [1, 0, 0, 0, 0, 0] }, uTime: { value: 0 }, uShake: { value: 0 }, uReveal: { value: 0 }, uTravel: { value: 0 }, uSpin: { value: 0 }, uAspect: { value: 1 }, uPulse: { value: 0 }, uMouse: { value: new THREE.Vector2(9, 9) }, uLook: { value: new THREE.Vector2() }, uPulseAt: { value: new THREE.Vector2() }, uBust: { value: new THREE.Vector4(0, 0, 0, 1) }, uGlobe: { value: new THREE.Vector3() }, uSpider: { value: new THREE.Vector3(0, 0, 0) }, uGrab: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 0, 1)) }, uPull: { value: [0, 1, 2].map(() => new THREE.Vector3()) }, uAlpha: { value: 1 }, uSolid: { value: 1 }, uPanel: { value: new THREE.Vector4(-1, -1, -1, -1) } };
  const mat = (defines, extra) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, defines, ...extra });
  const solidMat = mat({ SOLID: 1 }, { depthWrite: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 });
  const solid = new THREE.Mesh(geo, solidMat);
  // Diagonal threads. Fine threads only show on the head; the wide shapes keep every fourth one.
  const lines = [[], []];
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) {
    const k = j * W + i;
    lines[(i - j + 400) % 4 === 0 ? 0 : 1].push(k, k + W + 1); lines[(i + 1 + j) % 4 === 0 ? 0 : 1].push(k + 1, k + W);
  }
  const share = (index, m) => { const g = new THREE.BufferGeometry(); for (const n in geo.attributes) g.setAttribute(n, geo.attributes[n]); g.setAttribute('major', new THREE.BufferAttribute(new Float32Array(count).fill(m), 1)); g.setIndex(index); return g; };
  const main = new THREE.LineSegments(share(lines[0], 1), mat({})), fine = new THREE.LineSegments(share(lines[1], 0), mat({})), pts = new THREE.Points(share(knots, 1), mat({ POINTS: dpr.toFixed(1) }));
  geo.setAttribute('major', new THREE.BufferAttribute(new Float32Array(count).fill(1), 1));
  [solid, fine, main, pts].forEach((o, i) => { o.frustumCulled = false; o.renderOrder = i; scene.add(o); });

  // The same sums as the vertex shader, for the knots only, so the spider knows where it can put its feet.
  const src = [geo.getAttribute('position'), ...[1, 2, 3, 4, 5].map((s) => geo.getAttribute('p' + s))].map((a) => a.array), nrm = nr.array;
  const K = { count: knots.length, xy: new Float32Array(knots.length * 2), seen: new Uint8Array(knots.length) }, view = new Float32Array(knots.length * 3);
  // Three pulls at most: the one in the hand, and older ones still swinging back.
  const LENS = 1 / Math.tan(17.5 * Math.PI / 180), pulls = [0, 1, 2].map(() => ({ knot: -1, held: false, dx: 0, dy: 0, v: new THREE.Vector3() })), goal = new THREE.Vector3();
  let hand = null, turn = 0;
  const near = (x, y) => {
    const reach = u.uW.value[0] > 0.5 ? 38 : 80; let best = -1, d = reach * reach;
    for (let i = 0; i < K.count; i++) { if (!K.seen[i]) continue; const a = K.xy[i * 2] - x, b = api.h - K.xy[i * 2 + 1] - y, e = a * a + b * b; if (e < d) { d = e; best = i; } }
    return best;
  };
  // x and y are in page pixels from the top left
  function grab(x, y) {
    const knot = near(x, y); if (knot < 0) return false;
    turn = (turn + 1) % 3; hand = pulls[turn]; Object.assign(hand, { knot, held: true, dx: 0, dy: 0, x, y }); hand.v.set(0, 0, 0); u.uPull.value[turn].set(0, 0, 0); return true;
  }
  const drag = (x, y) => { if (hand) { hand.dx = (x - hand.x) * 2 / api.h; hand.dy = (hand.y - y) * 2 / api.h; } };
  // Lets go and says how far the net was stretched, in half screen heights
  const release = () => { if (!hand) return 0; const i = pulls.indexOf(hand); hand.held = false; hand = null; return u.uPull.value[i].length() * u.uGrab.value[i].w; };
  function swing(dt) {
    pulls.forEach((p, i) => {
      if (p.knot < 0) return;
      const at = u.uGrab.value[i], P = u.uPull.value[i], o = p.knot * 3, X = view[o], Y = view[o + 1], Z = view[o + 2], deep = Math.max(0.8, -Z); at.set(X, Y, Z, (LENS / deep) * (api.w <= 860 ? 1.6 : 1));
      if (p.held) {
        // It follows the hand, then gets harder to stretch. The end also comes towards the viewer, so it stays in front of the body.
        const far = Math.hypot(p.dx, p.dy), soft = 1 / Math.cbrt(1 + (far / 0.95) ** 3), z = Math.min(0.3 * far * soft * deep / LENS, deep * 0.22), s = (deep - z) / deep, wide = (deep - z) / LENS;
        goal.set(X * s + p.dx * soft * wide - X, Y * s + p.dy * soft * wide - Y, z); P.lerp(goal, 1 - Math.exp(-dt * 24));
      } else {
        for (let left = dt; left > 0; left -= 1 / 120) { const h = Math.min(left, 1 / 120); p.v.addScaledVector(P, -190 * h).multiplyScalar(Math.exp(-6 * h)); P.addScaledVector(p.v, h); }
        if (P.length() < 0.002 && p.v.length() < 0.02) { P.set(0, 0, 0); p.knot = -1; }
      }
    });
  }
  function track(dt = 0) {
    const { sin, cos, exp, sqrt } = Math, w = u.uW.value, t = u.uTime.value, sh = u.uShake.value * 0.55, B = u.uBust.value, G = u.uGlobe.value, mo = u.uMouse.value, asp = u.uAspect.value, f = LENS, grab = 1 - w[0] * 0.86;
    const s2 = u.uSpin.value + t * 0.12, c2 = cos(s2), n2 = sin(s2), s3 = u.uSpin.value * 0.6 + t * 0.05, c3 = cos(s3), n3 = sin(s3), c5 = cos(-t * 0.14), n5 = sin(-t * 0.14), a35 = cos(0.35), b35 = sin(0.35), a42 = cos(0.42), b42 = sin(0.42);
    for (let i = 0; i < K.count; i++) {
      const k = knots[i], o = k * 3, gx = grid[k * 2], gy = grid[k * 2 + 1]; let X = 0, Y = 0, Z = 0, ok = 1;
      if (w[0]) {
        const p = src[0], e = Math.max(0, Math.min(1, (0.72 - gy) / 0.22)), turn = e * e * (3 - 2 * e), a = u.uLook.value.x * (0.35 + 0.65 * turn) - 0.28, b = u.uLook.value.y * turn, ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b);
        const y = cb * p[o + 1] - sb * p[o + 2], z = sb * p[o + 1] + cb * p[o + 2]; X += w[0] * ((ca * p[o] + sa * z) * B.w + B.x); Y += w[0] * (y * B.w + B.y + sin(t * 0.9) * 0.012); Z += w[0] * ((ca * z - sa * p[o]) * B.w + B.z);
        if (w[0] > 0.5 && (gy > 0.88 || ca * (sb * nrm[o + 1] + cb * nrm[o + 2]) - sa * nrm[o] < 0.12)) ok = 0;
      }
      if (w[1]) { const p = src[1], x = p[o], z = p[o + 2], zz = z - u.uTravel.value; X += w[1] * x; Y += w[1] * (p[o + 1] + 0.34 * sin(x * 0.7 + t * 0.5) * cos(zz * 0.55) + 0.2 * sin(zz * 1.1 + t * 0.7) + 0.0125 * x * x); Z += w[1] * z; }
      if (w[2]) { const p = src[2], x = c2 * p[o] + n2 * p[o + 2], y = p[o + 1], z = c2 * p[o + 2] - n2 * p[o], zz = b35 * y + a35 * z; X += w[2] * (x * G.z + G.x); Y += w[2] * ((a35 * y - b35 * z) * G.z + G.y); Z += w[2] * zz * G.z; if (w[2] > 0.5 && zz < 0.1) ok = 0; }
      if (w[3]) { const p = src[3], z = p[o + 2]; X += w[3] * (c3 * p[o] - n3 * p[o + 1] + sin(z * 0.22 + t * 0.3) * 0.45); Y += w[3] * (n3 * p[o] + c3 * p[o + 1] + cos(z * 0.19 + t * 0.24) * 0.45); Z += w[3] * z; }
      if (w[4]) { const p = src[4], x = p[o], y = p[o + 1]; X += w[4] * x; Y += w[4] * y; Z += w[4] * (0.42 * sin(x * 1.1 + t * 0.8) * cos(y * 0.9 - t * 0.5) + 0.2 * sin(y * 2 + t)); }
      if (w[5]) { const p = src[5], x = c5 * p[o] + n5 * p[o + 2], z = c5 * p[o + 2] - n5 * p[o], y = p[o + 1] + 0.05 * sin(sqrt(p[o] * p[o] + p[o + 2] * p[o + 2]) * 4 - t * 2); X += w[5] * (x + G.x * 0.45); Y += w[5] * (a42 * y - b42 * z - 0.35); Z += w[5] * (b42 * y + a42 * z); }
      if (sh) { const g = gx * TAU, h = gy * TAU; X += sin(h * 2 + g + t * 0.6) * sh; Y += cos(g * 2 - h * 1.5 + t * 0.5) * sh; Z += sin(g * 3 + h * 2) * sh; }
      Z -= 7; view[i * 3] = X; view[i * 3 + 1] = Y; view[i * 3 + 2] = Z; K.seen[i] = ok; if (Z > -0.8 || (w[0] < 0.5 && Z < -17) || u.uReveal.value * 1.15 < gy + 0.1) K.seen[i] = 0;
    }
    swing(Math.min(dt, 0.05));
    for (let i = 0; i < K.count; i++) {
      const vx = view[i * 3], vy = view[i * 3 + 1], vz = view[i * 3 + 2]; let X = vx, Y = vy, Z = vz;
      const mx = (mo.x - (f / asp) * X / -Z) * asp, my = mo.y - f * Y / -Z, hot = exp(-(mx * mx + my * my) * 9);
      X += mx * hot * 0.62 * grab; Y += my * hot * 0.62 * grab; Z += hot * 0.42 * grab;
      for (let g = 0; g < 3; g++) { if (pulls[g].knot < 0) continue; const a = u.uGrab.value[g], P = u.uPull.value[g], x = vx - a.x, y = vy - a.y, z = vz - a.z, k = exp(-(sqrt((x * x + y * y + z * z) * a.w * a.w + 0.0025) - 0.05) * 5); X += P.x * k; Y += P.y * k; Z += P.z * k; }
      const nx = (f / asp) * X / -Z, ny = f * Y / -Z; K.xy[i * 2] = (nx + 1) * 0.5 * api.w; K.xy[i * 2 + 1] = (ny + 1) * 0.5 * api.h; if (Z > -0.5 || nx < -1.05 || nx > 1.05 || ny < -1.05 || ny > 1.05) K.seen[i] = 0;
    }
  }

  let ALPHA;
  const resize = (w = innerWidth, h = innerHeight) => { r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); u.uAspect.value = w / h; api.w = w; api.h = h;
    const phone = w <= 860; ALPHA = phone ? [1, 0.45, 0.26, 0.35, 0.6, 0.5] : [1, 0.62, 0.7, 0.5, 0.75, 0.75];
    const half = 2.207 * (w / h);
    u.uBust.value.set(phone ? 0 : 0.12, phone ? 0.2 : -0.42, 0, phone ? Math.min(0.8, half * 0.62) : 1.32);
    u.uGlobe.value.set(phone ? 0 : half * 0.52, 0, phone ? 0.62 : 1);
  };
  const api = {
    u, resize, dpr, track, near, grab, drag, release, pulling: () => (hand ? hand : null), knots: K, w: 1, h: 1, spider: null,
    setShape(s) {
      const i = Math.min(4, Math.floor(s)), f0 = s - i, f = f0 * f0 * (3 - 2 * f0), w = u.uW.value;
      w.fill(0); w[i] = 1 - f; w[i + 1] = f; u.uShake.value = Math.sin(f * Math.PI);
      u.uAlpha.value = ALPHA[i] * (1 - f) + ALPHA[i + 1] * f;
      u.uSolid.value = Math.max(0, (w[0] - 0.72) / 0.28); solid.visible = u.uSolid.value > 0; solidMat.depthWrite = w[0] > 0.9; fine.visible = w[0] > 0.02;
    },
    render() { r.autoClear = true; r.render(scene, cam); if (api.spider) { r.autoClear = false; r.clearDepth(); r.render(api.spider.scene, api.spider.cam); } }
  };
  resize();
  return api;
}
