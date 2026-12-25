// The 3D world: thousands of pieces simulated on the graphics card.
// Two textures hold every piece's position and velocity. Each frame a shader
// pulls the pieces toward the current shape and pushes them away from the cursor.
import * as THREE from 'three';
import { GPUComputationRenderer } from 'three/addons/misc/GPUComputationRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { builders, word } from './shapes.js';

export const STAGES = ['storm', 'bottle', 'pages', 'table', 'prism', 'phone', 'word'];
// Width and height of each shape, used to fit it into the space above the text on phones.
const BOX = { storm: [6.6, 5.6], bottle: [6.7, 5.5], pages: [5.4, 5.9], table: [6.2, 6.1], prism: [6, 4.4], phone: [3.6, 6.1] };
// How each stage sits: which side, how much it drifts, how it turns.
const POSE = {
  storm:  { side: 1,  chaos: 1,    swirl: 1, yaw: 0,     sway: 0,    pitch: 0.24, roll: -0.16, size: 1.0 },
  prism:  { side: 1,  chaos: 0.02, swirl: 0, yaw: -0.42, sway: 0.2,  pitch: 0.16, roll: 0,     size: 0.94 },
  phone:  { side: -1, chaos: 0,    swirl: 0, yaw: 0.45,  sway: 0.18, pitch: 0.06, roll: 0,     size: 1.0 },
  bottle: { side: 1,  chaos: 0.01, swirl: 0, yaw: 0,     sway: 0,    pitch: 0.24, roll: 0,     size: 0.92, spin: -0.2 },
  pages:  { side: -1, chaos: 0.06, swirl: 0, yaw: 0.16,  sway: 0.2,  pitch: 0.03, roll: 0,     size: 1.0 },
  table:  { side: -1, chaos: 0,    swirl: 0, yaw: 0.5,   sway: 0.12, pitch: 0.1,  roll: 0,     size: 0.96 },
  word:   { side: 0,  chaos: 0,    swirl: 0, yaw: 0,     sway: 0.16, pitch: 0.02, roll: 0,     size: 1 },
};

const VEL = /* glsl */`
uniform sampler2D tA, tB; uniform float mixv, time, dt, chaosA, chaosB, swirlA, swirlB, push, shockAge, drop, seedOff;
uniform vec3 rayO, rayD, shockAt;
float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
vec3 flow(vec3 p){ return vec3(sin(p.y*1.7+time*.7)+cos(p.z*1.3-time*.5), sin(p.z*1.5+time*.6)+cos(p.x*1.6+time*.4), sin(p.x*1.4-time*.55)+cos(p.y*1.2+time*.65)); }
vec3 turn(vec3 p, float s){ float a = s*time*.55/(.55+length(p.xz)*.55); float c=cos(a), n=sin(a); return vec3(c*p.x-n*p.z, p.y, n*p.x+c*p.z); }
void main(){
  vec2 uv = gl_FragCoord.xy / resolution.xy;
  float sd = h(uv + seedOff), s2 = h(uv + 7.7);
  vec3 p = texture2D(texturePosition, uv).xyz, v = texture2D(textureVelocity, uv).xyz;
  vec3 a = texture2D(tA, uv).xyz, b = texture2D(tB, uv).xyz;
  if (swirlA > 0.) a = turn(a, swirlA);
  if (swirlB > 0.) b = turn(b, swirlB);
  float m = smoothstep(sd*.5, sd*.5+.5, mixv);
  float mid = 4.*m*(1.-m);
  vec3 goal = mix(a, b, m);
  goal += flow(goal*.55 + s2*2.) * (mid*.95 + mix(chaosA, chaosB, m)*.16);
  float k = mix(26., 60., s2), c = 2.*sqrt(k)*.62;
  vec3 acc;
  if (drop > .5) {
    acc = vec3(0., -15., 0.);
    if (p.y < -2.9 + s2*.7) { v.y = abs(v.y)*.32; v.xz *= .86; acc.y = (-2.9 + s2*.7 - p.y)*60.; }
  } else acc = (goal - p)*k - v*c;
  // cursor: push away from the line running from the eye through the pointer
  vec3 w = p - rayO; vec3 off = w - rayD*dot(w, rayD); float d2 = dot(off, off);
  acc += normalize(off + 1e-4) * exp(-d2*3.4) * push * (55. + 45.*s2);
  acc += rayD * exp(-d2*3.4) * push * 16. * (sd-.3);
  // click: a wave travelling outward
  vec3 q = p - shockAt; float r = length(q);
  acc += normalize(q + 1e-4 + (vec3(sd, s2, h(uv+3.))-.5)*.5) * exp(-pow((r - shockAge*7.)*1.5, 2.)) * 330. * exp(-shockAge*2.6);
  v += acc*dt; float sp = length(v); if (sp > 26.) v *= 26./sp;
  gl_FragColor = vec4(v, 1.);
}`;
const POS = /* glsl */`
uniform float dt;
void main(){ vec2 uv = gl_FragCoord.xy/resolution.xy; vec4 p = texture2D(texturePosition, uv); gl_FragColor = vec4(p.xyz + texture2D(textureVelocity, uv).xyz*dt, 1.); }`;

const PIECE_HEAD = /* glsl */`
uniform sampler2D tPos, tVel, qA, qB, sA, sB, cA, cB, gA, gB; uniform float mixv, time, grow, seedOff;
attribute vec2 ref; varying vec3 vPiece;
float hh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
vec3 rot(vec4 q, vec3 v){ return v + 2.*cross(q.xyz, cross(q.xyz, v) + q.w*v); }
vec4 pieceQ; vec3 pieceS, pieceP;
void piece(){
  float sd = hh(ref + seedOff), m = smoothstep(sd*.5, sd*.5+.5, mixv);
  pieceP = texture2D(tPos, ref).xyz; vec3 v = texture2D(tVel, ref).xyz;
  vec4 a = texture2D(qA, ref), b = texture2D(qB, ref); if (dot(a,b) < 0.) b = -b;
  vec4 q = normalize(mix(a, b, m) + 1e-5);
  // pieces tumble while they travel and square up as they arrive
  vec3 ax = normalize(vec3(sd-.5, hh(ref+3.1)-.5, hh(ref+5.3)-.5) + 1e-4);
  float loose = clamp(length(v)*.16 + 4.*m*(1.-m)*.7, 0., 1.);
  float an = loose*(2.6 + sd*3.) * sin(time*(.8+sd) + sd*40.);
  vec4 t = vec4(ax*sin(an*.5), cos(an*.5));
  pieceQ = normalize(vec4(q.w*t.xyz + t.w*q.xyz + cross(q.xyz, t.xyz), q.w*t.w - dot(q.xyz, t.xyz)));
  pieceS = max(mix(texture2D(sA, ref).xyz, texture2D(sB, ref).xyz, m) * grow, 1e-4);
}`;

function patch(mat, uniforms, colour) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace('void main() {', `${PIECE_HEAD}\nvoid main() {\n piece();${colour ? `\n float cs = hh(ref + seedOff), cm = smoothstep(cs*.5, cs*.5+.5, mixv); vPiece = mix(texture2D(cA, ref).rgb, texture2D(cB, ref).rgb, cm);` : ' vPiece = vec3(0.);'}`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = rot(pieceQ, normalize(normal / pieceS));')
      .replace('#include <begin_vertex>', 'vec3 transformed = rot(pieceQ, position * pieceS) + pieceP;');
    if (colour) s.fragmentShader = s.fragmentShader
      .replace('void main() {', 'varying vec3 vPiece;\nvoid main() {')
      .replace('#include <color_fragment>', 'diffuseColor.rgb *= vPiece;');
  };
  mat.customProgramCacheKey = () => (colour ? 'piece' : 'piece-depth');
  return mat;
}

export function createWorld(canvas, { reduced = false } = {}) {
  const small = Math.min(innerWidth, innerHeight) < 600;
  const size = small ? 96 : 128, count = size * size;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  if (!renderer.capabilities.isWebGL2) throw new Error('WebGL 2 is needed');
  let ratio = Math.min(devicePixelRatio || 1, small ? 2 : 1.75);
  renderer.setPixelRatio(ratio);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  camera.position.z = 14;
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.62;
  const sun = new THREE.DirectionalLight('#fff6ea', 2.5);
  sun.position.set(-3.4, 6, 8.5); sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 1, far: 22 });
  sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.028; sun.shadow.radius = 2.4;
  scene.add(sun, sun.target);
  const group = new THREE.Group(); scene.add(group);

  const shapes = {}, get = (k) => (shapes[k] ??= k === 'word' ? word('hello', size, 9, 3) : builders[k](size));
  get('storm'); get('bottle');

  const gpu = new GPUComputationRenderer(size, size, renderer);
  gpu.setDataType(renderer.extensions.has('EXT_color_buffer_float') ? THREE.FloatType : THREE.HalfFloatType);
  const p0 = gpu.createTexture(), v0 = gpu.createTexture(), src = shapes.storm.pos.image.data;
  for (let i = 0; i < count; i++) { const f = reduced ? 1 : 3.4; for (let k = 0; k < 3; k++) p0.image.data[i * 4 + k] = src[i * 4 + k] * f; p0.image.data[i * 4 + 3] = 1; }
  const vVel = gpu.addVariable('textureVelocity', VEL, v0), vPos = gpu.addVariable('texturePosition', POS, p0);
  gpu.setVariableDependencies(vVel, [vPos, vVel]); gpu.setVariableDependencies(vPos, [vPos, vVel]);
  const U = (v) => ({ value: v }), mixv = U(0), time = U(0), dt = U(1 / 60), seedOff = U(0);
  const sim = { tA: U(null), tB: U(null), mixv, time, dt, seedOff, chaosA: U(1), chaosB: U(0), swirlA: U(1), swirlB: U(0), push: U(0), drop: U(0), shockAge: U(9), shockAt: U(new THREE.Vector3()), rayO: U(new THREE.Vector3(0, 0, 50)), rayD: U(new THREE.Vector3(0, 0, -1)) };
  Object.assign(vVel.material.uniforms, sim); vPos.material.uniforms.dt = dt;
  const err = gpu.init(); if (err) throw new Error(err);

  const look = { tPos: U(null), tVel: U(null), qA: U(null), qB: U(null), sA: U(null), sB: U(null), cA: U(null), cB: U(null), mixv, time, seedOff, grow: U(1) };
  const box = new RoundedBoxGeometry(1, 1, 1, 1, 0.09), geo = new THREE.InstancedBufferGeometry();
  geo.index = box.index; geo.setAttribute('position', box.attributes.position); geo.setAttribute('normal', box.attributes.normal);
  const ref = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) { ref[i * 2] = ((i % size) + 0.5) / size; ref[i * 2 + 1] = (Math.floor(i / size) + 0.5) / size; }
  geo.setAttribute('ref', new THREE.InstancedBufferAttribute(ref, 2)); geo.instanceCount = count;
  const material = patch(new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0 }), look, true);
  const mesh = new THREE.Mesh(geo, material);
  mesh.customDepthMaterial = patch(new THREE.MeshDepthMaterial(), look, false);
  mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);

  let W = 1, H = 1, visH = 1, visW = 1, narrow = false;
  let said = 'hello', stage = 0, wanted = 0, last = performance.now(), running = true, paused = reduced, zoom = 0, zoomTo = 0, fresh = true;
  const pointer = { x: 0, y: 0, on: 0, seen: false }, drag = { x: 0, y: 0, vx: 0, vy: 0, held: false };
  const stats = { fps: 60, frames: 0, acc: 0, count: size * size, slow: 0 };
  const inv = new THREE.Matrix4(), ndc = new THREE.Vector3(), tmp = new THREE.Vector3();

  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; if (w === W && h === H && resize.ratio === ratio) return;
    W = w; H = h; resize.ratio = ratio;
    renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
    visH = 2 * Math.tan(camera.fov * Math.PI / 360) * camera.position.z; visW = visH * camera.aspect; narrow = W / H < 1.12;
  }
  const space = {}; // free area above the text for each stage, in pixels: [top, bottom]
  function pose(name) {
    const P = POSE[name], [t, b] = space[name] ?? [H * 0.1, H * 0.5], mid = visH * (0.5 - (t + b) / 2 / H);
    if (name === 'word') return { x: 0, y: mid, s: 1, P };
    if (narrow) { const [w, h] = BOX[name]; return { x: 0, y: mid, s: Math.min((visW * 0.96) / w, (visH * (b - t) * 0.9) / H / h), P }; }
    const side = P.side * visW * (name === 'storm' ? 0.262 : 0.225);
    return { x: side, y: 0, s: Math.min(1, visW / 13.6, visH / 7.4) * P.size, P };
  }
  const L = THREE.MathUtils.lerp, ease = (t) => t * t * (3 - 2 * t);

  function step(d) {
    if (!paused) time.value += d;
    const still = paused && reduced, gapS = (still ? Math.round(wanted) : wanted) - stage;
    stage = still ? Math.round(wanted) : stage + gapS * (1 - Math.exp(-d * 5.5));
    if (!still && Math.abs(gapS) < 0.0005) stage = wanted;
    const i = Math.min(STAGES.length - 2, Math.floor(stage)), f = stage - i, A = get(STAGES[i]), B = get(STAGES[i + 1]);
    sim.tA.value = A.pos; sim.tB.value = B.pos;
    look.qA.value = A.quat; look.qB.value = B.quat; look.sA.value = A.scale; look.sB.value = B.scale; look.cA.value = A.color; look.cB.value = B.color;
    mixv.value = f;
    const a = pose(STAGES[i]), b = pose(STAGES[i + 1]), e = ease(f);
    const live = paused ? 0 : 1;
    sim.chaosA.value = a.P.chaos * live; sim.chaosB.value = b.P.chaos * live; sim.swirlA.value = a.P.swirl; sim.swirlB.value = b.P.swirl;
    if (!drag.held) { drag.x += drag.vx * d; drag.y += drag.vy * d; const k = Math.exp(-d * 2.2); drag.vx *= k; drag.vy *= k; const back = Math.exp(-d * 0.55); drag.x *= back; drag.y *= back; }
    zoom += (zoomTo - zoom) * (1 - Math.exp(-d * 6));
    const t = time.value, turnOf = (P) => P.yaw + Math.sin(t * 0.5) * P.sway + (P.spin ? t * P.spin : 0);
    // While the phone settles, it goes from crooked to level.
    const level = (n, x) => (n === 'phone' ? 0.3 * (1 - x) ** 2 : 0);
    group.position.set(L(a.x, b.x, e), L(a.y, b.y, e), zoom * 4.4);
    const s = L(a.s, b.s, e); group.scale.setScalar(s);
    const lean = pointer.seen && !drag.held ? 1 : 0;
    let ya = turnOf(a.P), yb = turnOf(b.P); const tau = Math.PI * 2; yb += Math.round((ya - yb) / tau) * tau;
    group.rotation.set(L(a.P.pitch, b.P.pitch, e) - pointer.y * 0.07 * lean + drag.y, L(ya, yb, e) + pointer.x * 0.14 * lean + drag.x, L(a.P.roll, b.P.roll, e) + L(level(STAGES[i], 1), level(STAGES[i + 1], f), e) * 1.4);
    sun.target.position.copy(group.position); sun.position.set(group.position.x - 3.4, group.position.y + 6, 8.5 + group.position.z);
    group.updateMatrixWorld(true);

    inv.copy(group.matrixWorld).invert();
    ndc.set(pointer.x, pointer.y, 0.5).unproject(camera);
    sim.rayO.value.copy(camera.position).applyMatrix4(inv);
    sim.rayD.value.copy(tmp.copy(ndc).applyMatrix4(inv)).sub(sim.rayO.value).normalize();
    pointer.on *= Math.exp(-d * 1.6); sim.push.value = paused && reduced ? 0 : Math.min(1, pointer.on);
    sim.shockAge.value += d;
    // Two small steps keep the springs steady on slow screens.
    // With animation turned off, jump straight to the finished shape.
    const jump = still && (gapS !== 0 || fresh); if (jump) fresh = false;
    const n = jump ? 90 : d > 1 / 50 ? 2 : 1; dt.value = jump ? 1 / 45 : Math.min(d, 1 / 24) / n;
    for (let j = 0; j < n; j++) gpu.compute();
    look.tPos.value = gpu.getCurrentRenderTarget(vPos).texture; look.tVel.value = gpu.getCurrentRenderTarget(vVel).texture;
  }
  const draw = () => renderer.render(scene, camera);

  function quality() {
    // Lower the sharpness, then the shadows, if this device cannot keep up.
    if (stats.fps > 42) { stats.slow = 0; return; }
    if (++stats.slow < 3) return; stats.slow = 0;
    if (ratio > 1) { ratio = Math.max(1, ratio - 0.4); renderer.setPixelRatio(ratio); resize(); }
    else if (renderer.shadowMap.enabled && stats.fps < 34) { renderer.shadowMap.enabled = false; sun.castShadow = false; material.needsUpdate = true; }
    else if (geo.instanceCount === count && stats.fps < 26) { geo.instanceCount = count / 2; stats.count = count / 2; look.grow.value = 1.35; }
  }
  function loop(now) {
    if (!running) return;
    requestAnimationFrame(loop);
    const d = Math.min(0.1, (now - last) / 1000); last = now; if (d <= 0) return;
    stats.frames++; stats.acc += d;
    if (stats.acc >= 1) { stats.fps = Math.round(stats.frames / stats.acc); stats.frames = stats.acc = 0; if (!document.hidden) quality(); }
    step(d); draw();
  }

  resize();
  addEventListener('resize', resize);
  // Build the other shapes in idle moments so scrolling never waits for them.
  const idle = window.requestIdleCallback ?? ((f) => setTimeout(f, 60));
  const rest = STAGES.filter((k) => k !== 'word');
  const prepare = () => { const k = rest.find((x) => !shapes[x]); if (k) { get(k); idle(prepare); } };
  idle(prepare);

  return {
    stats, STAGES,
    fit(areas) { Object.assign(space, areas); this.say(said); },
    start() { running = true; last = performance.now(); requestAnimationFrame(loop); },
    stop() { running = false; },
    get running() { return running; },
    to(v) { wanted = Math.max(0, Math.min(STAGES.length - 1, v)); },
    point(x, y, power = 1) { pointer.x = (x / W) * 2 - 1; pointer.y = 1 - (y / H) * 2; pointer.on = Math.min(1.2, Math.max(pointer.on, power)); pointer.seen = true; },
    grab(on) { drag.held = on; if (on) drag.vx = drag.vy = 0; },
    turn(dx, dy, d) { drag.x += dx * 0.007; drag.y = Math.max(-0.9, Math.min(0.9, drag.y + dy * 0.005)); drag.vx = (dx * 0.007) / Math.max(d, 0.008); drag.vy = (dy * 0.005) / Math.max(d, 0.008) * 0.5; },
    shock(x, y) {
      if (reduced) return;
      const hit = ndc.set((x / W) * 2 - 1, 1 - (y / H) * 2, 0.5).unproject(camera).sub(camera.position).normalize();
      const far = (group.position.z - camera.position.z) / hit.z;
      sim.shockAt.value.copy(hit.multiplyScalar(far).add(camera.position)).applyMatrix4(inv.copy(group.matrixWorld).invert());
      sim.shockAge.value = 0;
    },
    say(text) {
      said = text; const [t, b] = space.word ?? [H * 0.1, H * 0.4], old = shapes.word;
      shapes.word = word(text, size, Math.min(visW * (narrow ? 0.86 : 0.72), 12), Math.max(0.5, visH * ((b - t) / H) * 0.84));
      seedOff.value = Math.random(); fresh = true; if (old) Object.values(old).forEach((x) => x.dispose?.());
    },
    drop(on) { sim.drop.value = on ? 1 : 0; },
    wire(on) { material.wireframe = on; },
    pause(on) { paused = on; },
    zoom(on) { zoomTo = on ? 1 : 0; },
    // Used by the checks: run the simulation without waiting for real time.
    advance(seconds, fps = 45) { for (let t = 0; t < seconds; t += 1 / fps) step(1 / fps); draw(); },
  };
}
