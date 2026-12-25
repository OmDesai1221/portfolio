// Every project is a "shape": for each piece, where it sits, how it is turned,
// how big it is and what colour it is. The simulation moves pieces between them.
import * as THREE from 'three';

export const PALETTE = {
  ink: '#14172b', white: '#ffffff', violet: '#4b2bea', coral: '#ff6a45',
  cyan: '#2fc1df', yellow: '#ffcd29', green: '#0b6b50', sky: '#ffd9b0',
};

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const col = new Map();
const rgb = (hex) => {
  if (!col.has(hex)) { const c = new THREE.Color(hex); col.set(hex, [c.r, c.g, c.b]); }
  return col.get(hex);
};
const mixHex = (a, b, t) => { const A = rgb(a), B = rgb(b); return [0, 1, 2].map((i) => A[i] + (B[i] - A[i]) * t); };

// Small seeded random generator, so the build looks the same on every visit.
let seed = 7;
export const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const spread = (n) => (rnd() - 0.5) * 2 * n;

const basis = new THREE.Matrix4();
function face(normal, up = V(0, 1, 0)) {
  const z = normal.clone().normalize();
  const x = up.clone().cross(z).normalize();
  const y = z.clone().cross(x);
  return new THREE.Quaternion().setFromRotationMatrix(basis.makeBasis(x, y, z));
}
const randomQuat = () => new THREE.Quaternion(spread(1), spread(1), spread(1), spread(1)).normalize();

class Pile {
  constructor() { this.items = []; }
  add(p, q, s, c) { this.items.push([p.x, p.y, p.z, q.x, q.y, q.z, q.w, s[0], s[1], s[2], ...(typeof c === 'string' ? rgb(c) : c)]); }
}

// Pack a pile into the textures the graphics card reads.
function pack(pile, size) {
  const n = size * size;
  const items = pile.items;
  for (let i = items.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }
  const pos = new Float32Array(n * 4), quat = new Float32Array(n * 4), scale = new Float32Array(n * 4), color = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const it = items[i % items.length];
    const spare = i >= items.length;
    pos.set([it[0], it[1], it[2], 1], i * 4);
    quat.set([it[3], it[4], it[5], it[6]], i * 4);
    // Pieces a shape does not need shrink away inside a neighbour.
    scale.set(spare ? [0, 0, 0, 0] : [it[7], it[8], it[9], 1], i * 4);
    color.set([it[10], it[11], it[12], 1], i * 4);
  }
  const tex = (d) => { const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
  return { pos: tex(pos), quat: tex(quat), scale: tex(scale), color: tex(color), used: Math.min(items.length, n) };
}

const fit = (base, size) => base * (128 / size); // fewer pieces on phones means larger pieces

function storm(size) {
  const p = new Pile(), n = size * size;
  const colors = ['violet', 'violet', 'coral', 'coral', 'cyan', 'cyan', 'yellow', 'yellow', 'ink', 'white'].map((k) => PALETTE[k]);
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2;
    const outer = rnd() < 0.16;
    const r = outer ? 2.5 + Math.pow(rnd(), 1.6) * 2.2 : 0.5 + Math.pow(rnd(), 0.7) * 2.1;
    const y = outer ? spread(3) : spread(1) * (2.5 - r * 0.62);
    const big = rnd() < 0.05;
    const k = fit(big ? 0.15 + rnd() * 0.13 : 0.045 + rnd() * 0.05, size);
    p.add(V(Math.cos(a) * r, y, Math.sin(a) * r), randomQuat(), [k * (0.7 + rnd() * 1.6), k, k * (rnd() < 0.5 ? 0.22 : 0.9)], colors[Math.floor(rnd() * colors.length)]);
  }
  return pack(p, size);
}

function prism(size) {
  const p = new Pile(), sp = fit(0.083, size), R = 2.15, D = 1.9;
  const corner = [90, 210, 330].map((d) => V(Math.cos(d * Math.PI / 180) * R, Math.sin(d * Math.PI / 180) * R - 0.25, 0));
  const shades = ['#ffffff', '#cfc7ff', '#a99bff'];
  for (let e = 0; e < 3; e++) {
    const a = corner[e], b = corner[(e + 1) % 3], dir = b.clone().sub(a), L = dir.length(); dir.normalize();
    const nrm = V(dir.y, -dir.x, 0); if (nrm.dot(a.clone().add(b)) < 0) nrm.negate();
    const q = face(nrm, V(0, 0, 1));
    for (let u = sp / 2; u < L; u += sp) for (let z = -D / 2; z <= D / 2; z += sp) {
      p.add(a.clone().addScaledVector(dir, u).add(V(0, 0, z)), q, [sp * 0.94, sp * 0.94, 0.09 + rnd() * 0.05], mixHex(shades[e], '#ffffff', rnd() * 0.35));
    }
  }
  const inside = (x, y) => corner.every((a, i) => { const b = corner[(i + 1) % 3]; return (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x) >= 0; });
  for (const s of [1, -1]) for (let x = -R; x <= R; x += sp) for (let y = -R; y <= R; y += sp) if (inside(x, y)) {
    const edge = !(inside(x + sp * 3, y) && inside(x - sp * 3, y) && inside(x, y - sp * 3) && inside(x, y + sp * 3));
    p.add(V(x, y, s * (D / 2 + (edge ? 0.06 : 0))), face(V(0, 0, s)), [sp * 0.94, sp * 0.94, 0.1 + rnd() * 0.05], edge ? '#ffffff' : mixHex('#8f7dff', '#d9d3ff', (y + R) / (2 * R) * 0.8 + rnd() * 0.2));
  }
  // Left: the rough idea, all over the place. Right: the same material, sorted.
  for (let i = 0; i < 620 * (size / 128) ** 2; i++) {
    const t = rnd(), k = fit(0.05 + rnd() * 0.07, size);
    p.add(V(-1.1 - t * 3.1, -0.1 + t * -0.35 + spread(0.1 + t * 0.85), spread(0.1 + t * 0.8)), randomQuat(), [k * 1.7, k, k * 0.6], ['#ffffff', '#ff6a45', '#ffcd29', '#2fc1df', '#14172b'][i % 5]);
  }
  const rays = ['#ff5a4d', '#ff9a3d', '#ffd22e', '#3ed598', '#2fc1df', '#7aa7ff', '#ff8ad8'];
  const step = fit(0.17, size);
  rays.forEach((c, i) => {
    const ang = (3 - i) * 0.105 - 0.05, d = V(Math.cos(ang), Math.sin(ang), 0), side = V(-d.y, d.x, 0), q = face(V(0, 0, 1), side);
    for (let t = 0.9; t < 5.4; t += step) for (let r = -1; r <= 1; r++) for (let z = -1; z <= 1; z++)
      p.add(V(0.35, -0.2, 0).addScaledVector(d, t).addScaledVector(side, r * 0.062 * (0.8 + t * 0.12)).add(V(0, 0, z * 0.12)), q, [step * 0.9, 0.055 * (0.8 + t * 0.12), 0.1], c);
  });
  return pack(p, size);
}

function phone(size) {
  const p = new Pile(), sp = fit(0.056, size), W = 2.75, H = 5.5, T = 0.34;
  const round = (x, y, w, h, r) => { const dx = Math.max(Math.abs(x) - (w / 2 - r), 0), dy = Math.max(Math.abs(y) - (h / 2 - r), 0); return Math.hypot(dx, dy) <= r && Math.abs(x) <= w / 2 && Math.abs(y) <= h / 2; };
  const front = face(V(0, 0, 1)), back = face(V(0, 0, -1));
  const cx = -0.44, line = (v, at) => Math.abs(v - at) < sp * 0.55;
  for (let x = -W / 2 + sp / 2; x < W / 2; x += sp) for (let y = -H / 2 + sp / 2; y < H / 2; y += sp) {
    if (!round(x, y, W, H, 0.42)) continue;
    const bezel = !round(x, y, W - 0.24, H - 0.24, 0.32);
    let c = '#14172b', z = T / 2 + 0.04, deep = 0.1;
    if (!bezel) {
      z = T / 2; deep = 0.08;
      const inView = y < 1.95 && y > -1.55;
      if (inView) {
        // The picture in the viewfinder, one tile per pixel.
        const hill = -0.15 + 0.5 * Math.sin(x * 1.9 + 0.6), far = 0.42 + 0.34 * Math.sin(x * 2.6 + 2.4);
        c = mixHex('#ffb877', '#fff0cf', Math.min(1, Math.max(0, (y + 0.1) / 2)) * 0.85 + rnd() * 0.1);
        if (Math.hypot(x - 0.72, y - 1.12) < 0.33) { c = '#ffffff'; z += 0.03; }
        if (y < far) c = mixHex('#e8794f', '#f2946a', rnd());
        if (y < hill) c = mixHex('#a93f4a', '#bd4c50', rnd());
        if (y < -0.95) c = mixHex('#5c2145', '#6c2a4e', rnd());
        if (line(x, -W / 6 + 0.04) || line(x, W / 6 - 0.04) || line(y, 0.78) || line(y, -0.38)) { c = '#ffffff'; z += 0.03; }
        const head = Math.hypot((x - cx) / 0.29, (y - 0.78) / 0.36), hair = Math.hypot((x - cx) / 0.34, (y - 0.88) / 0.4);
        const drop = 0.4 - y;
        const body = drop > 0 && Math.abs(x - cx) < (drop < 0.14 ? 0.13 : Math.min(0.6 + Math.max(0, drop - 0.5) * 0.05, 0.13 + Math.sqrt(Math.max(0, drop - 0.12)) * 0.92));
        const neck = drop > -0.1 && drop < 0.16 && Math.abs(x - cx) < 0.12;
        if (hair < 1 && y > 0.78) { c = '#231726'; z += 0.2; }
        if (head < 1 && y < 1.0) { c = '#a5673f'; z += 0.24; }
        if (neck) { c = '#8f5633'; z += 0.18; } else if (body) { c = mixHex('#17456b', '#1d5584', rnd()); z += 0.2; }
        // Focus brackets around the face.
        const bx = Math.abs(x - cx), by = Math.abs(y - 0.74);
        if ((bx < 0.58 && bx > 0.33 && Math.abs(by - 0.58) < sp * 0.6) || (by < 0.58 && by > 0.33 && Math.abs(bx - 0.58) < sp * 0.6)) { c = '#ffcd29'; z = T / 2 + 0.36; }
      } else {
        c = '#1c2038';
        if (y < -1.55) {
          const d = Math.hypot(x, y + 2.1);
          if (d < 0.3) { c = '#ffffff'; z += 0.08; } else if (d < 0.4 && d > 0.355) c = '#ffffff';
          if (Math.abs(x - 0.85) < 0.17 && Math.abs(y + 2.1) < 0.17) { c = '#ff6a45'; z += 0.04; }
          if (Math.abs(x + 0.85) < 0.17 && Math.abs(y + 2.1) < 0.17) { c = '#2fc1df'; z += 0.04; }
        } else {
          if (Math.abs(x) < 0.36 && Math.abs(y - 2.42) < 0.075) c = '#000000';
          else if (Math.abs(x) < 0.82 && Math.abs(y - 2.14) < 0.09) { c = '#3ed598'; z += 0.05; }
        }
      }
    }
    p.add(V(x, y, z), front, [sp * 0.95, sp * 0.95, deep], c);
  }
  const bs = sp * 1.5;
  for (let x = -W / 2 + bs / 2; x < W / 2; x += bs) for (let y = -H / 2 + bs / 2; y < H / 2; y += bs) if (round(x, y, W, H, 0.42)) {
    const cam = x > 0.1 && x < 1.15 && y > 1.35 && y < 2.45;
    const lens = [[0.4, 2.13], [0.4, 1.63], [0.86, 1.88]].some(([a, b]) => Math.hypot(x - a, y - b) < 0.2);
    p.add(V(x, y, -T / 2 - (cam ? 0.09 : 0)), back, [bs * 0.96, bs * 0.96, cam ? 0.2 : 0.08], lens ? '#0a0c18' : cam ? '#4a5376' : '#2c3354');
  }
  const r = 0.42, sides = [];
  const push = (x, y, nx, ny) => sides.push([x, y, V(nx, ny, 0)]);
  for (let y = -H / 2 + r; y <= H / 2 - r; y += sp) { push(W / 2, y, 1, 0); push(-W / 2, y, -1, 0); }
  for (let x = -W / 2 + r; x <= W / 2 - r; x += sp) { push(x, H / 2, 0, 1); push(x, -H / 2, 0, -1); }
  for (let a = 0; a < Math.PI * 2; a += sp / r) { const c = Math.cos(a), s = Math.sin(a); push(Math.sign(c) * (W / 2 - r) + c * r, Math.sign(s) * (H / 2 - r) + s * r, c, s); }
  for (const [x, y, nrm] of sides) { const q = face(nrm, V(0, 0, 1)); for (let z = -T / 2 + sp / 2; z < T / 2; z += sp) p.add(V(x, y, z), q, [sp * 0.95, sp * 0.95, 0.08], '#8f9abf'); }
  return pack(p, size);
}

function bottle(size) {
  const p = new Pile(), sp = fit(0.069, size);
  // Outline of a 19-litre bottle: height, radius.
  const profile = (y) => {
    if (y > 2.12) return 0.43;
    if (y > 1.78) return 0.36;
    if (y > 1.05) { const t = (1.78 - y) / 0.73; return 0.36 + (1.32 - 0.36) * Math.sin(t * Math.PI / 2); }
    const rib = Math.max(0, Math.cos((y - 0.05) * Math.PI / 0.46)) ** 6 * 0.075;
    return 1.32 - rib - (y < -1.95 ? (-1.95 - y) * 0.9 : 0);
  };
  const base = -2.2, surface = 0.92;
  for (let y = base; y < 2.42; y += sp) {
    const r = profile(y), slope = (profile(y + 0.02) - profile(y - 0.02)) / 0.04;
    const count = Math.max(6, Math.round((2 * Math.PI * r) / sp));
    for (let i = 0; i < count; i++) {
      const a = (i + (Math.round(y / sp) % 2) * 0.5) / count * Math.PI * 2;
      const n = V(Math.cos(a), -slope, Math.sin(a)).normalize();
      let c;
      if (y > 2.12) c = '#0c2f8f';
      else if (y > surface + 0.06 * Math.sin(a * 3)) c = mixHex('#e9fbff', '#ffffff', rnd());
      else c = mixHex('#0b3fc4', '#2f8bff', Math.min(1, Math.max(0, (y - base) / 3.1)) * 0.75 + rnd() * 0.25);
      // Label with a drop on it.
      if (y > -0.95 && y < 0.35) {
        const ang = Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2)), x = ang * 1.3, v = y + 0.42;
        if (Math.abs(x) < 1.05) {
          c = '#ffffff';
          const w = v < 0 ? Math.sqrt(Math.max(0, 0.1 - v * v)) : Math.max(0, 0.316 * (1 - v / 0.56) ** 0.85);
          if (Math.abs(x) < w) c = '#1d6bf2';
        }
      }
      p.add(V(Math.cos(a) * r, y, Math.sin(a) * r), face(n), [sp * 0.96, sp * 0.96, 0.08], c);
    }
  }
  for (let x = -1.1; x < 1.1; x += sp * 1.4) for (let z = -1.1; z < 1.1; z += sp * 1.4) if (Math.hypot(x, z) < 1.08) p.add(V(x, base, z), face(V(0, -1, 0), V(0, 0, 1)), [sp * 1.35, sp * 1.35, 0.07], '#0b3fc4');
  for (let x = -0.4; x < 0.4; x += sp) for (let z = -0.4; z < 0.4; z += sp) if (Math.hypot(x, z) < 0.42) p.add(V(x, 2.42, z), face(V(0, 1, 0), V(0, 0, 1)), [sp, sp, 0.07], '#0c2f8f');
  // The delivery round: a road, stops on it, and a truck.
  const road = 2.55, ry = -2.2, rs = sp * 1.15;
  for (const k of [-3, -2, -1, 0, 1, 2, 3]) {
    const r = road + k * rs, count = Math.round(2 * Math.PI * r / rs);
    for (let i = 0; i < count; i++) {
      const a = i / count * Math.PI * 2, dash = k === 0 && Math.floor(a * 6) % 2 === 0;
      p.add(V(Math.cos(a) * r, ry, Math.sin(a) * r), face(V(0, 1, 0), V(Math.cos(a), 0, Math.sin(a))), [rs * 0.96, rs * 0.96, 0.07], dash ? '#ffffff' : '#14304f');
    }
  }
  for (const [a, c] of [[0.4, '#ff6a45'], [2.5, '#ffcd29'], [4.6, '#ff6a45']]) for (let i = 0; i < 150 * (size / 128) ** 2; i++) {
    const v = V(spread(1), spread(1), spread(1)).normalize(), s = fit(0.075, size);
    p.add(V(Math.cos(a) * (road + 0.55), ry + 0.62, Math.sin(a) * (road + 0.55)).addScaledVector(v, 0.2), face(v, V(0.1, 1, 0.2)), [s, s, 0.06], c);
    if (i % 6 === 0) p.add(V(Math.cos(a) * (road + 0.55), ry + 0.02 + (i / 150) * 0.45, Math.sin(a) * (road + 0.55)), face(V(0, 0, 1)), [0.05, 0.09, 0.05], '#14304f');
  }
  const ta = 1.25, tc = V(Math.cos(ta) * road, ry + 0.42, Math.sin(ta) * road), fwd = V(-Math.sin(ta), 0, Math.cos(ta)), out = V(Math.cos(ta), 0, Math.sin(ta)), ts = sp * 1.05;
  const block = (o, L, h, w, c, y0) => {
    for (const [n, u, v, du, dv, off] of [[out, fwd, V(0, 1, 0), L, h, w / 2], [out.clone().negate(), fwd, V(0, 1, 0), L, h, w / 2], [V(0, 1, 0), fwd, out, L, w, h / 2], [fwd, out, V(0, 1, 0), w, h, L / 2], [fwd.clone().negate(), out, V(0, 1, 0), w, h, L / 2]])
      for (let i = -du / 2 + ts / 2; i < du / 2; i += ts) for (let j = -dv / 2 + ts / 2; j < dv / 2; j += ts)
        p.add(tc.clone().addScaledVector(fwd, o).add(V(0, y0, 0)).addScaledVector(n, off).addScaledVector(u, i).addScaledVector(v, j), face(n, v), [ts, ts, 0.06], c);
  };
  block(-0.2, 0.95, 0.66, 0.6, '#ffffff', 0.12); block(0.5, 0.42, 0.46, 0.58, '#ff6a45', 0.02);
  for (const o of [-0.45, 0.45]) for (const s of [1, -1]) for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, r = i % 2 ? 0.15 : 0.07; p.add(tc.clone().addScaledVector(fwd, o + Math.cos(a) * r).addScaledVector(out, s * 0.31).add(V(0, -0.24 + Math.sin(a) * r, 0)), face(out), [0.09, 0.09, 0.08], '#0e1020'); }
  return pack(p, size);
}

// The same five kinds of information, first buried in letters, then in columns.
const FIELD = ['#4b2bea', '#ff6a45', '#0b8f6b', '#1d6bf2', '#d92f7d'];
function pages(size) {
  const p = new Pile(), sp = fit(0.058, size), W = 1.95, H = 2.6;
  const sheets = [[-1.35, 1.35, -0.5, -0.32, 0.35], [1.25, 1.25, 0.2, 0.28, -0.4], [-1.3, -1.2, 0.5, 0.22, 0.4], [1.3, -1.35, -0.4, -0.3, -0.3], [0, 0.05, 1.15, 0.1, 0.1]];
  sheets.forEach(([X, Y, Z, roll, yaw], n) => {
    const rot = new THREE.Quaternion().setFromEuler(new THREE.Euler(spread(0.3), yaw, roll));
    const f = (x, y) => 0.2 * Math.sin(x * 2.6 + n * 2) * Math.cos(y * 1.9 + n) + 0.09 * Math.sin(x * 6 + y * 5 + n * 3);
    let row = 0;
    for (let y = -H / 2; y < H / 2; y += sp, row++) {
      let word = 0, on = false, tone = '#3b405c';
      for (let x = -W / 2; x < W / 2; x += sp) {
        if (word-- <= 0) { on = !on; word = on ? 2 + Math.floor(rnd() * 6) : 0; tone = rnd() < 0.24 ? FIELD[Math.floor(rnd() * 5)] : '#3b405c'; }
        const text = on && row % 3 === 1 && Math.abs(x) < W / 2 - 0.16 && Math.abs(y) < H / 2 - 0.2 && !(row % 15 > 11 && x > 0);
        const nrm = V(-(f(x + 0.01, y) - f(x - 0.01, y)) / 0.02, -(f(x, y + 0.01) - f(x, y - 0.01)) / 0.02, 1).normalize().applyQuaternion(rot);
        p.add(V(x, y, f(x, y) + (text ? 0.025 : 0)).applyQuaternion(rot).add(V(X, Y, Z)), face(nrm, V(0, 1, 0).applyQuaternion(rot)), [sp * 1.03, sp * (text ? 0.8 : 1.03), 0.04], text ? tone : '#ffffff');
      }
    }
  });
  return pack(p, size);
}

function table(size) {
  const p = new Pile(), sp = fit(0.062, size), cols = 5, rows = 9, cw = 1.0, ch = 0.5, gap = 0.09;
  const q = face(V(0, 0, 1)), X0 = -(cols * (cw + gap) - gap) / 2, Y0 = (rows * (ch + gap) - gap) / 2;
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    const x0 = X0 + c * (cw + gap), y1 = Y0 - r * (ch + gap), head = r === 0, len = 0.35 + rnd() * 0.45, lift = head ? 0.12 : 0;
    for (let x = sp / 2; x < cw; x += sp) for (let y = sp / 2; y < ch; y += sp) {
      const text = Math.abs(y - ch / 2) < sp * 0.9 && x > 0.12 && x < 0.12 + len * (cw - 0.2);
      p.add(V(x0 + x, y1 - y, lift + (text ? 0.05 : 0)), q, [sp * 0.97, sp * 0.97, 0.1], head ? (text ? '#ffffff' : FIELD[c]) : text ? FIELD[c] : '#ffffff');
    }
  }
  return pack(p, size);
}

// Whatever the visitor types, built from the same pieces.
let pad;
export function word(text, size, maxW, maxH) {
  pad ??= document.createElement('canvas');
  const g = pad.getContext('2d', { willReadFrequently: true }), S = 140;
  const font = `800 ${S}px "Mona Sans Variable", system-ui, sans-serif`;
  g.font = font;
  const lines = text.trim().split(/\s+/).flatMap((w) => { const c = [...w]; const out = []; while (c.length > 14) out.push(c.splice(0, Math.ceil(c.length / Math.ceil(c.length / 11))).join('')); out.push(c.join('')); return out; }).reduce((a, w) => { const last = a[a.length - 1]; if (last !== undefined && (last + ' ' + w).length <= Math.max(9, Math.ceil(text.length / 3))) a[a.length - 1] = last + ' ' + w; else a.push(w); return a; }, []);
  const w = Math.max(...lines.map((l) => g.measureText(l).width)) + 20, lh = S * 0.92, h = lines.length * lh + S * 0.25;
  pad.width = Math.ceil(w); pad.height = Math.ceil(h);
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#000';
  lines.forEach((l, i) => g.fillText(l, w / 2, S * 0.86 + i * lh));
  const data = g.getImageData(0, 0, pad.width, pad.height).data;
  let ink = 0; for (let i = 3; i < data.length; i += 16) if (data[i] > 128) ink += 4;
  const unit = Math.min(maxW / w, maxH / h);
  // Choose a grid so front and back layers use nearly every piece.
  const px = Math.max(2, Math.sqrt((ink * 2.15) / (size * size * 0.97))), s = px * unit;
  const p = new Pile(), q = face(V(0, 0, 1)), tones = ['#ffffff', '#ffffff', '#ffcd29', '#ff6a45', '#2fc1df', '#b9aaff'];
  for (let y = px / 2; y < pad.height; y += px) for (let x = px / 2; x < pad.width; x += px) {
    if (data[(Math.floor(y) * pad.width + Math.floor(x)) * 4 + 3] < 128) continue;
    const X = (x - w / 2) * unit, Y = (h / 2 - y) * unit, c = rnd() < 0.8 ? '#ffffff' : tones[Math.floor(rnd() * tones.length)];
    p.add(V(X, Y, 0.12 + rnd() * 0.05), q, [s * 0.96, s * 0.96, 0.2], c);
    p.add(V(X, Y, -0.12), q, [s * 0.96, s * 0.96, 0.22], '#ffcd29');
  }
  if (!p.items.length) return word('hello', size, maxW, maxH);
  return pack(p, size);
}

export const builders = { storm, prism, phone, bottle, pages, table };
