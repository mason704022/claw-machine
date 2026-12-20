// 小動物娃娃：用球、圓錐、圓柱拼成的絨毛玩偶。
// 每個造型的原點在底部中心，臉朝 +z。大約寬 0.5、高 0.6。

import * as THREE from '../vendor/three.module.min.js';

// 共用的幾何形狀和材質（很多娃娃共用，比較省資源）
const SPHERE = new THREE.SphereGeometry(1, 20, 14);
const CONE = new THREE.ConeGeometry(1, 1, 16);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 16);
const TORUS = new THREE.TorusGeometry(1, 0.28, 10, 24);
for (const g of [SPHERE, CONE, CYL, TORUS]) g.userData.shared = true;

const matCache = new Map();
function mat(color, rough = 0.95) {
  const key = `${color}-${rough}`;
  if (!matCache.has(key)) {
    const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 });
    m.userData.shared = true;
    matCache.set(key, m);
  }
  return matCache.get(key);
}

function part(geo, color, pos, scale, rot, rough) {
  const m = new THREE.Mesh(geo, mat(color, rough));
  m.position.set(...pos);
  if (typeof scale === 'number') m.scale.setScalar(scale);
  else m.scale.set(...scale);
  if (rot) m.rotation.set(...rot);
  return m;
}
const ball = (c, pos, s, rot, rough) => part(SPHERE, c, pos, s, rot, rough);
const cone = (c, pos, s, rot) => part(CONE, c, pos, s, rot);
const cyl = (c, pos, s, rot) => part(CYL, c, pos, s, rot);

const BLACK = 0x1b1b1f;
const WHITE = 0xffffff;
const PINK = 0xff9fb5;

/** 一對亮晶晶的眼睛 */
function eyes(g, y, z, spread = 0.075, size = 0.033, color = BLACK) {
  for (const sx of [-1, 1]) {
    g.add(ball(color, [sx * spread, y, z], size, null, 0.15));
    g.add(ball(WHITE, [sx * spread + 0.01, y + 0.012, z + size * 0.75], size * 0.32, null, 0.1));
  }
}

function cheeks(g, y, z, spread = 0.12) {
  for (const sx of [-1, 1]) g.add(ball(PINK, [sx * spread, y, z], [0.03, 0.02, 0.012]));
}

/**
 * 基本的坐姿玩偶：身體、頭、手、腳。
 * 回傳 { g, hy, hz, hr }：頭的中心高度、前後位置、半徑。
 */
function plush({ body, head = body, belly, hr = 0.2, hy = 0.43, bodyR = 0.22, feet = body, arms = body }) {
  const g = new THREE.Group();
  g.add(ball(body, [0, bodyR * 0.88, 0], [bodyR, bodyR * 0.9, bodyR * 0.92]));
  if (belly) g.add(ball(belly, [0, bodyR * 0.8, bodyR * 0.45], [bodyR * 0.68, bodyR * 0.66, bodyR * 0.55]));
  const hz = 0.03;
  g.add(ball(head, [0, hy, hz], hr));
  for (const sx of [-1, 1]) {
    g.add(ball(feet, [sx * 0.1, 0.05, 0.14], [0.065, 0.05, 0.08]));
    g.add(ball(arms, [sx * 0.19, 0.2, 0.08], [0.055, 0.085, 0.055], [0.3, 0, sx * -0.5]));
  }
  return { g, hy, hz, hr };
}

// ---------- 20 種小動物 ----------

function dog() {
  const tan = 0xd9a066, light = 0xf6e3c6, brown = 0x8b5a2b;
  const { g, hy, hz, hr } = plush({ body: tan, belly: light });
  for (const sx of [-1, 1]) g.add(ball(brown, [sx * 0.18, hy - 0.02, hz], [0.055, 0.13, 0.09], [0, 0, sx * 0.35]));
  g.add(ball(light, [0, hy - 0.06, hz + hr * 0.85], [0.09, 0.07, 0.07]));
  g.add(ball(BLACK, [0, hy - 0.035, hz + hr * 0.85 + 0.065], 0.032, null, 0.2));
  eyes(g, hy + 0.04, hz + hr * 0.86);
  g.add(ball(tan, [0, 0.18, -0.22], [0.04, 0.04, 0.08], [0.8, 0, 0]));
  return g;
}

function cat() {
  const grey = 0xb9bcc6, light = 0xf2f2f4;
  const { g, hy, hz, hr } = plush({ body: grey, belly: light });
  for (const sx of [-1, 1]) {
    g.add(cone(grey, [sx * 0.11, hy + 0.17, hz], [0.065, 0.13, 0.05], [0, 0, sx * -0.35]));
    g.add(cone(PINK, [sx * 0.105, hy + 0.165, hz + 0.02], [0.038, 0.08, 0.02], [0, 0, sx * -0.35]));
    for (const dy of [-0.01, 0.015]) g.add(cyl(0x555555, [sx * 0.15, hy - 0.04 + dy, hz + hr * 0.8], [0.004, 0.09, 0.004], [0, 0, Math.PI / 2 + sx * dy * 6]));
  }
  g.add(ball(PINK, [0, hy - 0.03, hz + hr * 0.97], [0.022, 0.016, 0.014]));
  eyes(g, hy + 0.03, hz + hr * 0.86, 0.075, 0.034);
  cheeks(g, hy - 0.04, hz + hr * 0.8);
  g.add(cyl(grey, [0.1, 0.22, -0.22], [0.03, 0.3, 0.03], [0.5, 0, -0.4]));
  return g;
}

function rabbit() {
  const white = 0xf7f5f2;
  const { g, hy, hz, hr } = plush({ body: white });
  for (const sx of [-1, 1]) {
    g.add(ball(white, [sx * 0.075, hy + 0.27, hz - 0.02], [0.05, 0.16, 0.04], [0, 0, sx * -0.12]));
    g.add(ball(PINK, [sx * 0.075, hy + 0.27, hz + 0.012], [0.028, 0.12, 0.015], [0, 0, sx * -0.12]));
  }
  g.add(ball(PINK, [0, hy - 0.03, hz + hr * 0.97], [0.022, 0.016, 0.014]));
  eyes(g, hy + 0.03, hz + hr * 0.86, 0.075, 0.034, 0x5a2a3a);
  cheeks(g, hy - 0.05, hz + hr * 0.78);
  g.add(ball(white, [0, 0.14, -0.22], 0.07));
  return g;
}

function bear() {
  const brown = 0x9c6b3f, light = 0xe5c49b;
  const { g, hy, hz, hr } = plush({ body: brown, belly: light });
  for (const sx of [-1, 1]) {
    g.add(ball(brown, [sx * 0.14, hy + 0.15, hz - 0.02], [0.065, 0.065, 0.04]));
    g.add(ball(light, [sx * 0.14, hy + 0.15, hz + 0.01], [0.035, 0.035, 0.02]));
  }
  g.add(ball(light, [0, hy - 0.06, hz + hr * 0.85], [0.085, 0.065, 0.06]));
  g.add(ball(BLACK, [0, hy - 0.035, hz + hr * 0.85 + 0.05], [0.03, 0.022, 0.02], null, 0.2));
  eyes(g, hy + 0.04, hz + hr * 0.86);
  return g;
}

function pig() {
  const pink = 0xf6b3c2, dark = 0xe07e98;
  const { g, hy, hz, hr } = plush({ body: pink });
  for (const sx of [-1, 1]) g.add(cone(pink, [sx * 0.12, hy + 0.15, hz + 0.04], [0.05, 0.09, 0.035], [0.6, 0, sx * -0.4]));
  g.add(cyl(dark, [0, hy - 0.04, hz + hr * 0.92], [0.065, 0.05, 0.05], [Math.PI / 2, 0, 0]));
  for (const sx of [-1, 1]) g.add(ball(0x7a3045, [sx * 0.022, hy - 0.04, hz + hr * 0.92 + 0.026], [0.012, 0.018, 0.008]));
  eyes(g, hy + 0.05, hz + hr * 0.84, 0.08, 0.028);
  cheeks(g, hy - 0.04, hz + hr * 0.72, 0.13);
  g.add(part(TORUS, pink, [0, 0.2, -0.22], 0.035, [0, Math.PI / 2, 0]));
  return g;
}

function chick() {
  const yellow = 0xffd84d, orange = 0xff9a1f;
  const g = new THREE.Group();
  g.add(ball(yellow, [0, 0.25, 0], [0.25, 0.25, 0.24]));
  g.add(ball(yellow, [0, 0.47, 0.03], 0.17));
  for (const k of [-1, 0, 1]) g.add(ball(yellow, [k * 0.03, 0.66, 0.02], [0.025, 0.05, 0.025], [0, 0, k * -0.5]));
  g.add(cone(orange, [0, 0.45, 0.21], [0.045, 0.08, 0.035], [Math.PI / 2, 0, 0]));
  eyes(g, 0.5, 0.17, 0.07, 0.028);
  cheeks(g, 0.43, 0.15, 0.1);
  for (const sx of [-1, 1]) {
    g.add(ball(yellow, [sx * 0.24, 0.27, 0], [0.04, 0.1, 0.08], [0, 0, sx * 0.4]));
    g.add(ball(orange, [sx * 0.08, 0.03, 0.12], [0.05, 0.025, 0.07]));
  }
  return g;
}

function frog() {
  const green = 0x6cc04a, light = 0xd8f0b0;
  const g = new THREE.Group();
  g.add(ball(green, [0, 0.2, 0], [0.25, 0.2, 0.23]));
  g.add(ball(light, [0, 0.17, 0.12], [0.17, 0.13, 0.12]));
  g.add(ball(green, [0, 0.4, 0.03], [0.22, 0.15, 0.18]));
  for (const sx of [-1, 1]) {
    g.add(ball(green, [sx * 0.1, 0.53, 0.06], 0.07));
    g.add(ball(WHITE, [sx * 0.1, 0.54, 0.1], 0.05, null, 0.3));
    g.add(ball(BLACK, [sx * 0.1, 0.545, 0.142], 0.026, null, 0.15));
    g.add(ball(green, [sx * 0.15, 0.04, 0.13], [0.08, 0.03, 0.08]));
  }
  g.add(part(TORUS, 0xc0392b, [0, 0.37, 0.19], [0.06, 0.03, 0.03], [0, 0, Math.PI]));
  cheeks(g, 0.38, 0.18, 0.13);
  return g;
}

function penguin() {
  const dark = 0x263238, orange = 0xffa000;
  const g = new THREE.Group();
  g.add(ball(dark, [0, 0.28, 0], [0.22, 0.28, 0.21]));
  g.add(ball(WHITE, [0, 0.24, 0.07], [0.16, 0.21, 0.15]));
  g.add(ball(dark, [0, 0.55, 0.01], 0.17));
  g.add(ball(WHITE, [0, 0.53, 0.07], [0.13, 0.12, 0.11]));
  g.add(cone(orange, [0, 0.52, 0.2], [0.035, 0.07, 0.025], [Math.PI / 2, 0, 0]));
  eyes(g, 0.57, 0.165, 0.055, 0.026);
  cheeks(g, 0.5, 0.15, 0.09);
  for (const sx of [-1, 1]) {
    g.add(ball(dark, [sx * 0.21, 0.3, 0.02], [0.035, 0.14, 0.07], [0, 0, sx * 0.35]));
    g.add(ball(orange, [sx * 0.08, 0.025, 0.1], [0.06, 0.025, 0.08]));
  }
  return g;
}

function panda() {
  const { g, hy, hz, hr } = plush({ body: 0xf7f7f7, arms: BLACK, feet: BLACK });
  for (const sx of [-1, 1]) {
    g.add(ball(BLACK, [sx * 0.14, hy + 0.15, hz - 0.02], [0.065, 0.065, 0.045]));
    g.add(ball(BLACK, [sx * 0.08, hy + 0.02, hz + hr * 0.82], [0.045, 0.06, 0.03], [0, 0, sx * -0.5]));
    g.add(ball(WHITE, [sx * 0.075, hy + 0.03, hz + hr * 0.82 + 0.03], 0.016, null, 0.1));
    g.add(ball(BLACK, [sx * 0.075, hy + 0.03, hz + hr * 0.82 + 0.036], 0.01, null, 0.1));
  }
  g.add(ball(BLACK, [0, hy - 0.05, hz + hr * 0.97], [0.03, 0.02, 0.015], null, 0.2));
  cheeks(g, hy - 0.07, hz + hr * 0.75, 0.12);
  return g;
}

function koala() {
  const grey = 0x9aa3ad, light = 0xe9ecef;
  const { g, hy, hz, hr } = plush({ body: grey, belly: light });
  for (const sx of [-1, 1]) {
    g.add(ball(grey, [sx * 0.19, hy + 0.08, hz - 0.01], [0.1, 0.1, 0.05]));
    g.add(ball(light, [sx * 0.19, hy + 0.08, hz + 0.025], [0.065, 0.065, 0.025]));
  }
  g.add(ball(0x3a3a44, [0, hy - 0.03, hz + hr * 0.92], [0.04, 0.06, 0.035], null, 0.3));
  eyes(g, hy + 0.04, hz + hr * 0.84, 0.085, 0.028);
  return g;
}

function giraffe() {
  const yellow = 0xf2c14e, spot = 0xb5651d, light = 0xf9e0a8;
  const g = new THREE.Group();
  g.add(ball(yellow, [0, 0.2, -0.02], [0.22, 0.2, 0.22]));
  g.add(cyl(yellow, [0, 0.42, 0.04], [0.07, 0.3, 0.07], [0.15, 0, 0]));
  g.add(ball(yellow, [0, 0.62, 0.07], [0.14, 0.13, 0.15]));
  g.add(ball(light, [0, 0.58, 0.19], [0.08, 0.06, 0.05]));
  for (const sx of [-1, 1]) {
    g.add(cyl(spot, [sx * 0.05, 0.77, 0.05], [0.013, 0.08, 0.013]));
    g.add(ball(spot, [sx * 0.05, 0.815, 0.05], 0.025));
    g.add(ball(yellow, [sx * 0.13, 0.67, 0.05], [0.05, 0.025, 0.03], [0, 0, sx * -0.4]));
    g.add(ball(yellow, [sx * 0.1, 0.05, 0.12], [0.05, 0.05, 0.06]));
  }
  eyes(g, 0.65, 0.19, 0.06, 0.026);
  const spots = [[0.12, 0.28, 0.12], [-0.14, 0.22, 0.13], [0.05, 0.36, 0.08], [-0.06, 0.13, 0.19], [0.18, 0.15, -0.05], [-0.17, 0.3, -0.06], [0.06, 0.5, 0.11]];
  for (const [x, y, z] of spots) {
    const n = new THREE.Vector3(x, y - 0.2, z).normalize();
    const s = ball(spot, [x, y, z], [0.04, 0.04, 0.012]);
    s.lookAt(s.position.clone().add(n));
    g.add(s);
  }
  return g;
}

function lion() {
  const yellow = 0xf2b84b, mane = 0xc0661d, light = 0xfbe7c0;
  const { g, hy, hz, hr } = plush({ body: yellow, belly: light });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.add(ball(mane, [Math.cos(a) * 0.19, hy + Math.sin(a) * 0.19, hz - 0.04], 0.075));
  }
  g.add(ball(yellow, [0, hy, hz + 0.01], hr * 0.95));
  for (const sx of [-1, 1]) g.add(ball(yellow, [sx * 0.13, hy + 0.13, hz + 0.02], [0.045, 0.045, 0.03]));
  g.add(ball(light, [0, hy - 0.06, hz + hr * 0.8], [0.08, 0.06, 0.06]));
  g.add(ball(0x6d3b1f, [0, hy - 0.03, hz + hr * 0.8 + 0.05], [0.028, 0.02, 0.018], null, 0.3));
  eyes(g, hy + 0.04, hz + hr * 0.8);
  g.add(cyl(yellow, [0.12, 0.15, -0.22], [0.018, 0.22, 0.018], [0.9, 0, -0.3]));
  g.add(ball(mane, [0.17, 0.22, -0.3], 0.04));
  return g;
}

function dolphin() {
  const blue = 0x5aa9e6, light = 0xd6ecfb;
  const g = new THREE.Group();
  g.add(ball(blue, [0, 0.18, 0], [0.19, 0.17, 0.3]));
  g.add(ball(light, [0, 0.12, 0.05], [0.14, 0.1, 0.24]));
  g.add(ball(blue, [0, 0.16, 0.3], [0.07, 0.06, 0.09]));
  g.add(cone(blue, [0, 0.36, -0.03], [0.06, 0.13, 0.02], [-0.35, 0, 0]));
  for (const sx of [-1, 1]) {
    g.add(ball(blue, [sx * 0.18, 0.1, 0.06], [0.08, 0.02, 0.05], [0, sx * 0.5, sx * -0.4]));
    g.add(ball(blue, [sx * 0.08, 0.14, -0.33], [0.09, 0.02, 0.05], [0, sx * -0.5, 0]));
    g.add(ball(BLACK, [sx * 0.13, 0.24, 0.17], 0.026, null, 0.15));
    g.add(ball(WHITE, [sx * 0.145, 0.25, 0.185], 0.009, null, 0.1));
  }
  cheeks(g, 0.17, 0.22, 0.1);
  return g;
}

function unicorn() {
  const white = 0xfbf7ff, maneA = 0xff8fc8, maneB = 0xb388ff, gold = 0xffc93c;
  const { g, hy, hz, hr } = plush({ body: white });
  g.add(cone(gold, [0, hy + 0.25, hz + 0.06], [0.035, 0.15, 0.035], [0.25, 0, 0]));
  for (const sx of [-1, 1]) g.add(cone(white, [sx * 0.12, hy + 0.16, hz - 0.02], [0.04, 0.09, 0.03], [0, 0, sx * -0.4]));
  for (let i = 0; i < 5; i++) {
    g.add(ball(i % 2 ? maneB : maneA, [0, hy + 0.15 - i * 0.07, hz - 0.12 - i * 0.02], 0.06));
  }
  g.add(ball(0xffd1e0, [0, hy - 0.06, hz + hr * 0.85], [0.08, 0.06, 0.06]));
  eyes(g, hy + 0.03, hz + hr * 0.86, 0.075, 0.03, 0x4a2c6a);
  cheeks(g, hy - 0.04, hz + hr * 0.75);
  g.add(ball(maneA, [0, 0.2, -0.24], [0.05, 0.1, 0.05], [0.6, 0, 0]));
  return g;
}

function luckyCat() {
  const white = 0xfffdf7, red = 0xe53935, gold = 0xffc107;
  const { g, hy, hz, hr } = plush({ body: white });
  for (const sx of [-1, 1]) {
    g.add(cone(white, [sx * 0.11, hy + 0.17, hz], [0.065, 0.12, 0.05], [0, 0, sx * -0.35]));
    g.add(cone(red, [sx * 0.105, hy + 0.165, hz + 0.02], [0.035, 0.07, 0.02], [0, 0, sx * -0.35]));
  }
  g.add(ball(0xf39c34, [0.1, hy + 0.12, hz + 0.05], [0.06, 0.05, 0.05]));
  g.add(part(TORUS, red, [0, hy - 0.17, hz + 0.02], [0.13, 0.13, 0.1], [Math.PI / 2, 0, 0]));
  g.add(ball(gold, [0, hy - 0.2, hz + 0.15], 0.035, null, 0.3));
  // 舉起來招財的手
  g.add(ball(white, [0.2, hy + 0.02, hz + 0.08], [0.055, 0.09, 0.055], [0, 0, -0.2]));
  eyes(g, hy + 0.03, hz + hr * 0.86, 0.075, 0.03);
  g.add(ball(PINK, [0, hy - 0.03, hz + hr * 0.97], [0.02, 0.015, 0.012]));
  cheeks(g, hy - 0.05, hz + hr * 0.78);
  return g;
}

function sheep() {
  const wool = 0xfaf6ee, face = 0x4a3b36;
  const g = new THREE.Group();
  const puffs = [[0, 0.22, 0, 0.22], [0.13, 0.28, 0.05, 0.12], [-0.13, 0.28, 0.05, 0.12], [0.12, 0.14, -0.08, 0.12], [-0.12, 0.14, -0.08, 0.12], [0, 0.34, -0.05, 0.13]];
  for (const [x, y, z, r] of puffs) g.add(ball(wool, [x, y, z], r));
  g.add(ball(face, [0, 0.42, 0.12], [0.13, 0.15, 0.12]));
  for (const k of [-1, 0, 1]) g.add(ball(wool, [k * 0.06, 0.56, 0.1], 0.055));
  for (const sx of [-1, 1]) {
    g.add(ball(face, [sx * 0.15, 0.45, 0.1], [0.07, 0.03, 0.035], [0, 0, sx * 0.3]));
    g.add(ball(face, [sx * 0.09, 0.04, 0.13], [0.045, 0.04, 0.06]));
  }
  eyes(g, 0.45, 0.225, 0.05, 0.03, WHITE);
  for (const sx of [-1, 1]) g.add(ball(BLACK, [sx * 0.05, 0.45, 0.25], 0.016, null, 0.15));
  return g;
}

function duck() {
  const yellow = 0xffe066, orange = 0xff8f1f;
  const g = new THREE.Group();
  g.add(ball(yellow, [0, 0.2, -0.03], [0.22, 0.19, 0.26]));
  g.add(cone(yellow, [0, 0.3, -0.28], [0.06, 0.12, 0.04], [-1.0, 0, 0]));
  g.add(ball(yellow, [0, 0.45, 0.07], 0.16));
  g.add(ball(orange, [0, 0.41, 0.23], [0.08, 0.025, 0.07]));
  eyes(g, 0.48, 0.2, 0.065, 0.026);
  cheeks(g, 0.42, 0.18, 0.1);
  for (const sx of [-1, 1]) {
    g.add(ball(yellow, [sx * 0.21, 0.23, -0.03], [0.04, 0.09, 0.12], [0.2, 0, sx * 0.2]));
    g.add(ball(orange, [sx * 0.08, 0.025, 0.14], [0.06, 0.02, 0.08]));
  }
  return g;
}

function fox() {
  const orange = 0xf07c2a, white = 0xfff6ea;
  const { g, hy, hz, hr } = plush({ body: orange, belly: white, feet: 0x3a2a20, arms: orange });
  for (const sx of [-1, 1]) {
    g.add(cone(orange, [sx * 0.12, hy + 0.18, hz], [0.07, 0.15, 0.05], [0, 0, sx * -0.3]));
    g.add(cone(0x3a2a20, [sx * 0.143, hy + 0.24, hz], [0.03, 0.05, 0.03], [0, 0, sx * -0.3]));
    g.add(ball(white, [sx * 0.07, hy - 0.05, hz + hr * 0.75], [0.08, 0.06, 0.06]));
  }
  g.add(ball(white, [0, hy - 0.07, hz + hr * 0.86], [0.07, 0.05, 0.06]));
  g.add(ball(BLACK, [0, hy - 0.045, hz + hr * 0.86 + 0.055], 0.024, null, 0.2));
  eyes(g, hy + 0.03, hz + hr * 0.86, 0.07, 0.028);
  g.add(ball(orange, [0.16, 0.16, -0.2], [0.08, 0.08, 0.17], [0.4, 0.6, 0]));
  g.add(ball(white, [0.24, 0.12, -0.33], [0.05, 0.05, 0.06], [0.4, 0.6, 0]));
  return g;
}

function mouse() {
  const grey = 0xb8b8c4, light = 0xeceaf2;
  const { g, hy, hz, hr } = plush({ body: grey, belly: light, hy: 0.41, hr: 0.18 });
  for (const sx of [-1, 1]) {
    g.add(ball(grey, [sx * 0.15, hy + 0.15, hz - 0.01], [0.1, 0.1, 0.035]));
    g.add(ball(PINK, [sx * 0.15, hy + 0.15, hz + 0.018], [0.065, 0.065, 0.015]));
    for (const dy of [-0.01, 0.015]) g.add(cyl(0x666666, [sx * 0.13, hy - 0.04 + dy, hz + hr * 0.8], [0.004, 0.08, 0.004], [0, 0, Math.PI / 2 + sx * dy * 6]));
  }
  g.add(ball(PINK, [0, hy - 0.03, hz + hr * 1.02], 0.025));
  eyes(g, hy + 0.03, hz + hr * 0.86, 0.065, 0.03);
  g.add(cyl(PINK, [0.08, 0.06, -0.3], [0.012, 0.25, 0.012], [1.3, 0, -0.5]));
  return g;
}

function elephant() {
  const grey = 0x9fb3c8, pinkInner = 0xf2c1cf;
  const { g, hy, hz, hr } = plush({ body: grey, hr: 0.21 });
  for (const sx of [-1, 1]) {
    g.add(ball(grey, [sx * 0.21, hy, hz - 0.03], [0.04, 0.15, 0.13], [0, sx * 0.3, 0]));
    g.add(ball(pinkInner, [sx * 0.2, hy, hz], [0.02, 0.1, 0.085], [0, sx * 0.3, 0]));
  }
  // 鼻子：一節一節往前往下彎
  const trunk = [[0, -0.04, 0.2, 0.06], [0, -0.1, 0.24, 0.05], [0, -0.16, 0.25, 0.045], [0, -0.2, 0.28, 0.04]];
  for (const [x, y, z, r] of trunk) g.add(ball(grey, [x, hy + y, hz + z], r));
  eyes(g, hy + 0.05, hz + hr * 0.82, 0.085, 0.028);
  cheeks(g, hy - 0.04, hz + hr * 0.75, 0.13);
  return g;
}

// ---------- 名單 ----------

export const ANIMALS = {
  dog: { name: '小狗', build: dog, r: 0.27 },
  cat: { name: '小貓', build: cat, r: 0.27 },
  rabbit: { name: '兔子', build: rabbit, r: 0.26 },
  bear: { name: '小熊', build: bear, r: 0.27 },
  pig: { name: '小豬', build: pig, r: 0.27 },
  chick: { name: '小雞', build: chick, r: 0.27 },
  frog: { name: '青蛙', build: frog, r: 0.27 },
  penguin: { name: '企鵝', build: penguin, r: 0.26 },
  panda: { name: '熊貓', build: panda, r: 0.27 },
  koala: { name: '無尾熊', build: koala, r: 0.29 },
  giraffe: { name: '長頸鹿', build: giraffe, r: 0.26 },
  lion: { name: '獅子', build: lion, r: 0.29 },
  dolphin: { name: '海豚', build: dolphin, r: 0.32 },
  unicorn: { name: '獨角獸', build: unicorn, r: 0.28 },
  luckycat: { name: '招財貓', build: luckyCat, r: 0.27 },
  sheep: { name: '小羊', build: sheep, r: 0.27 },
  duck: { name: '小鴨', build: duck, r: 0.29 },
  fox: { name: '狐狸', build: fox, r: 0.3 },
  mouse: { name: '老鼠', build: mouse, r: 0.27 },
  elephant: { name: '大象', build: elephant, r: 0.29 },
};

/** 學校：企劃裡的 15 種動物 */
export const SCHOOL_ANIMALS = [
  'dog', 'cat', 'rabbit', 'bear', 'pig', 'chick', 'frog', 'penguin',
  'panda', 'koala', 'giraffe', 'lion', 'dolphin', 'unicorn', 'luckycat',
];


export function buildAnimal(id) {
  const a = ANIMALS[id];
  const g = a.build();
  g.userData.dollId = id;
  g.userData.name = a.name;
  g.userData.r = a.r;
  return g;
}

// 給芝麻街角色共用的小工具
export { SPHERE, CONE, CYL, TORUS, mat, part, ball, cone, cyl, eyes, cheeks, BLACK, WHITE, PINK };
