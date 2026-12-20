// 芝麻街角色娃娃：用簡單形狀拼出來，顏色和特徵貼近角色（不使用官方圖片）。
// 每個造型的原點在底部中心，臉朝 +z。

import * as THREE from '../vendor/three.module.min.js';
import { SPHERE, CONE, CYL, TORUS, mat, part, ball, cone, cyl, cheeks, BLACK, WHITE } from './animals.js';

/** 布偶的乒乓球大眼睛。lookX / lookY 可以讓眼珠看向不同方向。 */
function bigEyes(g, y, z, { spread = 0.07, size = 0.055, lookX = 0, lookY = 0, pupil = 0.5, tilt = 0 } = {}) {
  for (const sx of [-1, 1]) {
    const x = sx * spread;
    g.add(ball(WHITE, [x, y + sx * tilt, z], size, null, 0.35));
    g.add(ball(BLACK, [x + lookX * size * 0.35, y + sx * tilt + lookY * size * 0.35, z + size * 0.86], size * pupil, null, 0.15));
  }
}

/** 半月形的嘴巴 */
function mouth(g, y, z, w = 0.08, color = 0x3a0a10) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat(color, 0.6));
  m.position.set(0, y, z);
  m.scale.set(w, w * 0.6, w * 0.4);
  m.rotation.x = -0.25;
  return g.add(m);
}

/** 毛茸茸的頭頂（幾顆小球） */
function tuft(g, color, y, z, n = 5, spread = 0.05, size = 0.035) {
  for (let i = 0; i < n; i++) {
    const k = i - (n - 1) / 2;
    g.add(ball(color, [k * spread * 0.6, y + Math.cos(k * 0.6) * 0.03, z], [size, size * 1.6, size], [0, 0, -k * 0.35]));
  }
}

/** 橫條紋的上衣 */
function stripedShirt(g, colors, y0, h, r) {
  const n = colors.length;
  for (let i = 0; i < n; i++) {
    g.add(cyl(colors[i], [0, y0 + (i + 0.5) * (h / n), 0], [r * (1 - i * 0.03), h / n, r * (1 - i * 0.03)]));
  }
}

/** 怪獸布偶的基本身體：身體、頭、手、腳 */
function monster({ color, hr = 0.21, hy = 0.43, bodyR = 0.21, hands = color, feet = color, headScale = [1, 1, 1] }) {
  const g = new THREE.Group();
  g.add(ball(color, [0, bodyR * 0.9, 0], [bodyR, bodyR * 0.92, bodyR * 0.92]));
  g.add(ball(color, [0, hy, 0.02], [hr * headScale[0], hr * headScale[1], hr * headScale[2]]));
  for (const sx of [-1, 1]) {
    g.add(ball(feet, [sx * 0.1, 0.05, 0.13], [0.07, 0.05, 0.085]));
    g.add(ball(hands, [sx * 0.19, 0.2, 0.08], [0.055, 0.085, 0.055], [0.3, 0, sx * -0.5]));
  }
  return { g, hy, hz: 0.02, hr };
}

// ---------- 20 個角色 ----------

function elmo(shiny) {
  const red = shiny ? 0xff3355 : 0xe8312a;
  const { g, hy, hz, hr } = monster({ color: red });
  bigEyes(g, hy + 0.1, hz + hr * 0.72, { spread: 0.065, size: 0.058, lookY: 0.2 });
  g.add(ball(0xff8c1a, [0, hy + 0.0, hz + hr * 0.95], [0.06, 0.075, 0.055]));
  mouth(g, hy - 0.08, hz + hr * 0.86, 0.09);
  return g;
}

function cookieMonster(shiny) {
  const blue = shiny ? 0x3fa0ff : 0x2d6fe0;
  const { g, hy, hz, hr } = monster({ color: blue, hr: 0.22 });
  // 眼睛在頭頂，眼珠亂看
  g.add(ball(WHITE, [-0.07, hy + 0.2, hz + 0.05], 0.065, null, 0.35));
  g.add(ball(BLACK, [-0.06, hy + 0.21, hz + 0.11], 0.03, null, 0.15));
  g.add(ball(WHITE, [0.07, hy + 0.2, hz + 0.05], 0.065, null, 0.35));
  g.add(ball(BLACK, [0.1, hy + 0.18, hz + 0.1], 0.03, null, 0.15));
  mouth(g, hy - 0.04, hz + hr * 0.88, 0.14, 0x1a0508);
  // 手上拿著餅乾
  const cookie = cyl(0xd9a05b, [0, 0.27, 0.25], [0.085, 0.025, 0.085], [Math.PI / 2 - 0.3, 0, 0]);
  g.add(cookie);
  for (const [x, y] of [[-0.03, 0.3], [0.03, 0.26], [0.01, 0.31], [-0.02, 0.24]]) {
    g.add(ball(0x4a2a12, [x, y, 0.27], 0.014));
  }
  return g;
}

function bigBird() {
  const yellow = 0xffd43b, orange = 0xff8f1f;
  const g = new THREE.Group();
  g.add(ball(yellow, [0, 0.3, 0], [0.22, 0.27, 0.21]));
  g.add(ball(yellow, [0, 0.6, 0.02], [0.15, 0.15, 0.15]));
  for (let i = 0; i < 5; i++) g.add(ball(yellow, [(i - 2) * 0.03, 0.76, 0.0], [0.02, 0.06, 0.02], [0, 0, (2 - i) * 0.3]));
  g.add(cone(orange, [0, 0.6, 0.19], [0.05, 0.1, 0.04], [Math.PI / 2, 0, 0]));
  g.add(cone(orange, [0, 0.56, 0.17], [0.04, 0.07, 0.03], [Math.PI / 2 + 0.3, 0, 0]));
  bigEyes(g, 0.65, 0.13, { spread: 0.055, size: 0.04, pupil: 0.45 });
  for (const sx of [-1, 1]) {
    g.add(ball(0xff7aa8, [sx * 0.055, 0.69, 0.155], [0.04, 0.015, 0.02]));
    // 粉紅橘條紋的腳
    for (let k = 0; k < 3; k++) g.add(cyl(k % 2 ? 0xff9fb5 : orange, [sx * 0.09, 0.02 + k * 0.025, 0.06], [0.025, 0.025, 0.025]));
    g.add(ball(orange, [sx * 0.09, 0.015, 0.12], [0.04, 0.015, 0.06]));
    g.add(ball(yellow, [sx * 0.21, 0.33, 0.02], [0.04, 0.13, 0.08], [0, 0, sx * 0.25]));
  }
  return g;
}

function bert() {
  const skin = 0xf2c12e;
  const g = new THREE.Group();
  stripedShirt(g, [0x6ab04c, 0xf7d23e, 0xd9534f, 0x6ab04c, 0xf7d23e], 0.02, 0.3, 0.16);
  g.add(ball(0x6ab04c, [0, 0.33, 0], [0.16, 0.06, 0.16]));
  g.add(ball(skin, [0, 0.52, 0.02], [0.12, 0.19, 0.12]));
  g.add(part(CYL, BLACK, [0, 0.6, 0.13], [0.09, 0.02, 0.012], [Math.PI / 2, 0, 0]));
  for (let i = 0; i < 6; i++) g.add(cone(BLACK, [(i - 2.5) * 0.035, 0.72, 0.0], [0.02, 0.07, 0.02], [0, 0, (2.5 - i) * 0.2]));
  g.add(ball(0xff8c1a, [0, 0.52, 0.14], [0.035, 0.03, 0.03]));
  for (const sx of [-1, 1]) {
    g.add(ball(WHITE, [sx * 0.045, 0.565, 0.11], 0.03, null, 0.35));
    g.add(ball(BLACK, [sx * 0.045, 0.565, 0.135], 0.013, null, 0.15));
    g.add(ball(skin, [sx * 0.18, 0.2, 0.06], [0.045, 0.07, 0.045]));
  }
  mouth(g, 0.43, 0.12, 0.06, 0x8a1c1c);
  return g;
}

function ernie() {
  const skin = 0xf28c28;
  const g = new THREE.Group();
  stripedShirt(g, [0xd9534f, 0x3d7bd9, 0xf7d23e, 0xd9534f, 0x3d7bd9], 0.02, 0.28, 0.18);
  g.add(ball(skin, [0, 0.45, 0.02], [0.2, 0.15, 0.16]));
  for (let i = 0; i < 7; i++) g.add(cone(BLACK, [(i - 3) * 0.04, 0.6 - Math.abs(i - 3) * 0.01, -0.01], [0.022, 0.06, 0.022], [0, 0, (3 - i) * 0.25]));
  g.add(ball(0xe23d2e, [0, 0.46, 0.17], 0.035));
  bigEyes(g, 0.5, 0.13, { spread: 0.05, size: 0.032, pupil: 0.45 });
  const smile = part(TORUS, 0x8a1c1c, [0, 0.42, 0.15], [0.09, 0.05, 0.05], [0.2, 0, Math.PI]);
  g.add(smile);
  for (const sx of [-1, 1]) g.add(ball(skin, [sx * 0.2, 0.18, 0.06], [0.045, 0.07, 0.045]));
  return g;
}

function grover() {
  const { g, hy, hz, hr } = monster({ color: 0x3d7bd9 });
  bigEyes(g, hy + 0.08, hz + hr * 0.75, { spread: 0.07, size: 0.05, lookX: -0.3 });
  g.add(ball(0xff7ab0, [0, hy - 0.01, hz + hr * 0.97], 0.05));
  mouth(g, hy - 0.1, hz + hr * 0.82, 0.08);
  return g;
}

function zoe() {
  const { g, hy, hz, hr } = monster({ color: 0xf58a3a, hr: 0.2 });
  bigEyes(g, hy + 0.07, hz + hr * 0.77, { spread: 0.065, size: 0.045 });
  g.add(ball(0x6fa8ff, [0, hy - 0.01, hz + hr * 0.97], 0.035));
  mouth(g, hy - 0.09, hz + hr * 0.84, 0.07);
  tuft(g, 0xf58a3a, hy + 0.2, hz, 5, 0.06, 0.03);
  for (const [x, c] of [[-0.07, 0xff4fa3], [0.07, 0xffd23f]]) g.add(ball(c, [x, hy + 0.2, hz + 0.04], 0.025, null, 0.4));
  return g;
}

function babyBear() {
  const brown = 0x8b5a2b, light = 0xd9b48a;
  const g = new THREE.Group();
  g.add(ball(0x3d7bd9, [0, 0.2, 0], [0.2, 0.2, 0.19]));
  g.add(ball(brown, [0, 0.45, 0.02], 0.19));
  for (const sx of [-1, 1]) {
    g.add(ball(brown, [sx * 0.14, 0.6, 0.0], [0.06, 0.06, 0.04]));
    g.add(ball(light, [sx * 0.14, 0.6, 0.025], [0.032, 0.032, 0.02]));
    g.add(ball(brown, [sx * 0.19, 0.2, 0.08], [0.05, 0.08, 0.05], [0.3, 0, sx * -0.5]));
    g.add(ball(brown, [sx * 0.1, 0.04, 0.13], [0.06, 0.045, 0.08]));
  }
  g.add(ball(light, [0, 0.4, 0.17], [0.08, 0.06, 0.06]));
  g.add(ball(BLACK, [0, 0.42, 0.225], [0.03, 0.022, 0.02], null, 0.2));
  bigEyes(g, 0.5, 0.15, { spread: 0.065, size: 0.03, pupil: 0.55 });
  return g;
}

function prairie() {
  const skin = 0xf4b6a6, hair = 0xffd75e, dress = 0xb06ad9;
  const g = new THREE.Group();
  g.add(cone(dress, [0, 0.17, 0], [0.2, 0.34, 0.2]));
  g.add(ball(skin, [0, 0.46, 0.02], 0.15));
  g.add(ball(hair, [0, 0.52, -0.01], [0.16, 0.13, 0.15]));
  g.add(ball(hair, [0, 0.55, 0.08], [0.13, 0.05, 0.07]));
  for (const sx of [-1, 1]) {
    g.add(ball(hair, [sx * 0.16, 0.42, -0.03], [0.05, 0.11, 0.05]));
    g.add(ball(skin, [sx * 0.17, 0.2, 0.05], [0.04, 0.07, 0.04]));
  }
  g.add(ball(0xe58a7a, [0, 0.44, 0.16], 0.022));
  bigEyes(g, 0.48, 0.12, { spread: 0.05, size: 0.03, pupil: 0.55 });
  mouth(g, 0.4, 0.13, 0.04, 0x9b2335);
  cheeks(g, 0.42, 0.13, 0.08);
  return g;
}

function herry() {
  const blue = 0x1f5fbf;
  const { g, hy, hz, hr } = monster({ color: blue, hr: 0.22, bodyR: 0.23 });
  g.add(ball(0x6b4bc8, [0, hy - 0.01, hz + hr * 0.95], 0.075));
  bigEyes(g, hy + 0.09, hz + hr * 0.75, { spread: 0.07, size: 0.035, pupil: 0.6 });
  g.add(part(CYL, BLACK, [0, hy + 0.14, hz + hr * 0.82], [0.12, 0.022, 0.012], [Math.PI / 2, 0, 0]));
  mouth(g, hy - 0.1, hz + hr * 0.8, 0.07);
  tuft(g, BLACK, hy + 0.21, hz, 4, 0.05, 0.025);
  return g;
}

function julia() {
  const skin = 0xf6c9a0, hair = 0xe8642a;
  const g = new THREE.Group();
  g.add(ball(0x8e5bd6, [0, 0.2, 0], [0.19, 0.2, 0.18]));
  g.add(ball(skin, [0, 0.45, 0.02], 0.15));
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * Math.PI;
    g.add(ball(hair, [Math.cos(a) * 0.15, 0.47 + Math.sin(a) * 0.12, -0.02], 0.06));
  }
  for (const sx of [-1, 1]) g.add(ball(skin, [sx * 0.19, 0.2, 0.06], [0.045, 0.07, 0.045]));
  g.add(ball(0xe0a080, [0, 0.43, 0.165], 0.02));
  bigEyes(g, 0.48, 0.12, { spread: 0.05, size: 0.03, pupil: 0.55 });
  mouth(g, 0.39, 0.13, 0.04, 0x9b2335);
  cheeks(g, 0.42, 0.13, 0.08);
  return g;
}

function oscar() {
  const green = 0x5aa02c, can = 0xaab4be;
  const g = new THREE.Group();
  // 垃圾桶
  g.add(cyl(can, [0, 0.16, 0], [0.22, 0.32, 0.22]));
  for (const y of [0.06, 0.16, 0.26]) g.add(part(TORUS, 0x8a949e, [0, y, 0], [0.22, 0.22, 0.08], [Math.PI / 2, 0, 0], 0.4));
  // 打開的蓋子
  g.add(cyl(can, [0, 0.52, -0.2], [0.23, 0.025, 0.23], [-1.1, 0, 0]));
  // 從桶子裡探出頭
  g.add(ball(green, [0, 0.4, 0.02], [0.17, 0.15, 0.15]));
  g.add(part(CYL, 0x5a3a1a, [0, 0.49, 0.14], [0.1, 0.025, 0.015], [Math.PI / 2, 0, -0.08]));
  bigEyes(g, 0.44, 0.12, { spread: 0.05, size: 0.032, pupil: 0.55 });
  mouth(g, 0.36, 0.13, 0.07);
  for (const sx of [-1, 1]) g.add(ball(green, [sx * 0.17, 0.34, 0.1], [0.04, 0.06, 0.04]));
  return g;
}

function count() {
  const purple = 0x8e5bd6, cape = 0x1f1a2e;
  const g = new THREE.Group();
  g.add(cone(cape, [0, 0.18, 0], [0.22, 0.36, 0.22]));
  for (const sx of [-1, 1]) g.add(cone(0x7a1f3d, [sx * 0.12, 0.34, -0.04], [0.06, 0.12, 0.03], [0, 0, sx * 0.9]));
  g.add(ball(purple, [0, 0.47, 0.02], 0.16));
  g.add(cone(BLACK, [0, 0.6, 0.06], [0.07, 0.08, 0.04], [Math.PI, 0, 0]));
  g.add(ball(BLACK, [0, 0.58, -0.02], [0.15, 0.08, 0.13]));
  g.add(ball(0x6b3fb0, [0, 0.45, 0.17], [0.03, 0.04, 0.03]));
  bigEyes(g, 0.5, 0.12, { spread: 0.055, size: 0.032, pupil: 0.55 });
  g.add(part(TORUS, 0xffc93c, [0.055, 0.5, 0.165], 0.04, null, 0.3));
  for (const sx of [-1, 1]) g.add(cone(WHITE, [sx * 0.03, 0.38, 0.15], [0.012, 0.03, 0.012], [Math.PI, 0, 0]));
  mouth(g, 0.39, 0.14, 0.06);
  g.add(ball(purple, [0.18, 0.28, 0.08], [0.04, 0.04, 0.04]));
  return g;
}

function abby() {
  const lavender = 0xc7a0e8;
  const { g, hy, hz, hr } = monster({ color: lavender, hr: 0.19 });
  bigEyes(g, hy + 0.05, hz + hr * 0.8, { spread: 0.06, size: 0.04 });
  g.add(ball(0xff7ab0, [0, hy - 0.02, hz + hr * 0.97], 0.03));
  mouth(g, hy - 0.08, hz + hr * 0.85, 0.055);
  tuft(g, 0xff7ab0, hy + 0.19, hz, 5, 0.05, 0.03);
  // 翅膀
  const wingMat = new THREE.MeshStandardMaterial({ color: 0xffb3e0, transparent: true, opacity: 0.7, roughness: 0.4 });
  wingMat.userData.shared = true;
  for (const sx of [-1, 1]) {
    const w = new THREE.Mesh(SPHERE, wingMat);
    w.position.set(sx * 0.15, 0.32, -0.18);
    w.scale.set(0.13, 0.17, 0.02);
    w.rotation.set(0, sx * 0.5, sx * -0.4);
    g.add(w);
  }
  // 魔法棒
  g.add(cyl(0xffffff, [0.24, 0.3, 0.1], [0.01, 0.2, 0.01], [0, 0, -0.3]));
  g.add(part(new THREE.OctahedronGeometry(1), 0xffd23f, [0.27, 0.41, 0.1], 0.045, null, 0.3));
  return g;
}

function rosita() {
  const teal = 0x22b3b3;
  const { g, hy, hz, hr } = monster({ color: teal, hr: 0.2 });
  bigEyes(g, hy + 0.07, hz + hr * 0.77, { spread: 0.065, size: 0.048 });
  g.add(ball(0xff7ab0, [0, hy - 0.01, hz + hr * 0.97], [0.05, 0.04, 0.04]));
  mouth(g, hy - 0.09, hz + hr * 0.84, 0.07);
  for (const sx of [-1, 1]) g.add(cone(teal, [sx * 0.24, 0.26, 0.0], [0.08, 0.14, 0.02], [0, 0, sx * 1.6]));
  g.add(part(TORUS, 0xff7ab0, [0, 0.33, 0.04], [0.16, 0.16, 0.1], [Math.PI / 2, 0, 0]));
  return g;
}

function telly() {
  const magenta = 0xd33f8f;
  const g = new THREE.Group();
  g.add(ball(magenta, [0, 0.19, 0], [0.2, 0.19, 0.19]));
  g.add(cone(magenta, [0, 0.5, 0.02], [0.18, 0.32, 0.16]));
  g.add(ball(magenta, [0, 0.38, 0.02], [0.18, 0.1, 0.16]));
  for (let i = 0; i < 5; i++) g.add(cone(i % 2 ? 0xff9f1c : 0xffd23f, [(i - 2) * 0.03, 0.68, 0.02], [0.02, 0.08, 0.02], [0, 0, (2 - i) * 0.3]));
  bigEyes(g, 0.48, 0.1, { spread: 0.055, size: 0.05, pupil: 0.35, lookY: -0.4 });
  g.add(ball(0xff8c1a, [0, 0.41, 0.17], 0.04));
  mouth(g, 0.33, 0.16, 0.06);
  for (const sx of [-1, 1]) {
    g.add(ball(magenta, [sx * 0.19, 0.2, 0.08], [0.05, 0.08, 0.05], [0.3, 0, sx * -0.5]));
    g.add(ball(magenta, [sx * 0.1, 0.04, 0.13], [0.06, 0.045, 0.08]));
  }
  return g;
}

function twoHeaded() {
  const orange = 0xe8902a, hair = 0x3d7bd9;
  const g = new THREE.Group();
  g.add(ball(orange, [0, 0.2, 0], [0.24, 0.2, 0.2]));
  for (const sx of [-1, 1]) {
    const hx = sx * 0.11;
    g.add(ball(orange, [hx, 0.45, 0.02], 0.12));
    g.add(ball(WHITE, [hx - 0.035, 0.49, 0.11], 0.028, null, 0.35));
    g.add(ball(WHITE, [hx + 0.035, 0.49, 0.11], 0.028, null, 0.35));
    g.add(ball(BLACK, [hx - 0.035, 0.49, 0.133], 0.014, null, 0.15));
    g.add(ball(BLACK, [hx + 0.035, 0.49, 0.133], 0.014, null, 0.15));
    g.add(ball(0xd9534f, [hx, 0.45, 0.13], 0.025));
    mouth(g, 0.4, 0.105, 0.045);
    for (let k = -1; k <= 1; k++) g.add(cone(hair, [hx + k * 0.03, 0.58, 0.0], [0.018, 0.06, 0.018], [0, 0, -k * 0.4]));
    g.add(ball(orange, [sx * 0.24, 0.2, 0.06], [0.05, 0.08, 0.05], [0.3, 0, sx * -0.5]));
    g.add(ball(orange, [sx * 0.11, 0.04, 0.13], [0.065, 0.045, 0.08]));
  }
  return g;
}

function snuffy() {
  const brown = 0x7a4a2a, dark = 0x5c3720;
  const g = new THREE.Group();
  g.add(ball(brown, [0, 0.22, -0.03], [0.24, 0.21, 0.28]));
  g.add(ball(brown, [0, 0.38, 0.14], 0.15));
  // 長鼻子
  const trunk = [[0, 0.33, 0.28, 0.05], [0, 0.25, 0.33, 0.045], [0, 0.17, 0.35, 0.04], [0, 0.1, 0.36, 0.036], [0, 0.05, 0.38, 0.034]];
  for (const [x, y, z, r] of trunk) g.add(ball(brown, [x, y, z], r));
  for (const sx of [-1, 1]) {
    // 長長的睫毛眼睛
    g.add(ball(WHITE, [sx * 0.065, 0.44, 0.25], 0.025, null, 0.35));
    g.add(ball(BLACK, [sx * 0.065, 0.44, 0.27], 0.013, null, 0.15));
    for (let k = -1; k <= 1; k++) g.add(cyl(BLACK, [sx * 0.065 + k * 0.012, 0.47, 0.26], [0.003, 0.03, 0.003], [0.4, 0, k * 0.4]));
    for (const z of [0.14, -0.18]) g.add(cyl(dark, [sx * 0.13, 0.06, z], [0.055, 0.12, 0.055]));
  }
  tuft(g, dark, 0.53, 0.12, 4, 0.05, 0.025);
  return g;
}

// ---------- 名單 ----------

export const SESAME_CHARACTERS = {
  elmo: { name: '艾蒙', build: () => elmo(false), r: 0.27, rarity: 'common' },
  cookie: { name: '餅乾怪獸', build: () => cookieMonster(false), r: 0.29, rarity: 'common' },
  bigbird: { name: '大鳥', build: bigBird, r: 0.27, rarity: 'common' },
  bert: { name: '伯特', build: bert, r: 0.24, rarity: 'common' },
  ernie: { name: '恩尼', build: ernie, r: 0.26, rarity: 'common' },
  grover: { name: '格羅弗', build: grover, r: 0.27, rarity: 'common' },
  zoe: { name: '柔伊', build: zoe, r: 0.27, rarity: 'common' },
  babybear: { name: '小熊', build: babyBear, r: 0.26, rarity: 'common' },
  prairie: { name: '普蕾莉', build: prairie, r: 0.24, rarity: 'common' },
  herry: { name: '哈利怪獸', build: herry, r: 0.28, rarity: 'common' },
  julia: { name: '茱莉亞', build: julia, r: 0.25, rarity: 'common' },
  oscar: { name: '奧斯卡', build: oscar, r: 0.27, rarity: 'rare' },
  count: { name: '伯爵', build: count, r: 0.25, rarity: 'rare' },
  abby: { name: '艾比', build: abby, r: 0.29, rarity: 'rare' },
  rosita: { name: '羅西塔', build: rosita, r: 0.3, rarity: 'rare' },
  telly: { name: '泰利', build: telly, r: 0.26, rarity: 'rare' },
  twoheaded: { name: '雙頭怪獸', build: twoHeaded, r: 0.3, rarity: 'rare' },
  snuffy: { name: '大象阿史', build: snuffy, r: 0.32, rarity: 'shiny' },
  shinyelmo: { name: '閃亮艾蒙', build: () => elmo(true), r: 0.27, rarity: 'shiny' },
  shinycookie: { name: '閃亮餅乾怪獸', build: () => cookieMonster(true), r: 0.29, rarity: 'shiny' },
};

export const SESAME_IDS = Object.keys(SESAME_CHARACTERS);

// ---------- 稀有和閃亮的記號 ----------

const STAR = new THREE.OctahedronGeometry(1);
STAR.userData.shared = true;
const shinyCache = new Map();

function shinyMaterial(m) {
  if (!shinyCache.has(m)) {
    const s = new THREE.MeshStandardMaterial({
      color: m.color, emissive: m.color, emissiveIntensity: 0.35,
      roughness: 0.35, metalness: 0.25, transparent: m.transparent, opacity: m.opacity,
    });
    s.userData.shared = true;
    shinyCache.set(m, s);
  }
  return shinyCache.get(m);
}

/** 稀有：頭上一顆金色星星。閃亮：整隻發光，旁邊有小亮片。 */
export function decorateRarity(g, rarity) {
  if (rarity === 'common') return;
  const box3 = new THREE.Box3().setFromObject(g);
  const top = box3.max.y;
  const goldMat = mat(0xffc93c, 0.25);
  if (rarity === 'rare') {
    const star = new THREE.Mesh(STAR, goldMat);
    star.position.set(0, top + 0.07, 0);
    star.scale.set(0.05, 0.065, 0.05);
    star.userData.spin = true;
    g.add(star);
    return;
  }
  // 閃亮
  g.traverse((o) => { if (o.isMesh) o.material = shinyMaterial(o.material); });
  const sparkleMat = new THREE.MeshBasicMaterial({ color: 0xfff6b0 });
  sparkleMat.userData.shared = true;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const s = new THREE.Mesh(STAR, sparkleMat);
    s.position.set(Math.cos(a) * 0.25, 0.15 + (i % 3) * 0.16, Math.sin(a) * 0.22);
    s.scale.setScalar(0.025);
    s.userData.spin = true;
    g.add(s);
  }
  const star = new THREE.Mesh(STAR, goldMat);
  star.position.set(0, top + 0.07, 0);
  star.scale.set(0.06, 0.08, 0.06);
  star.userData.spin = true;
  g.add(star);
}

export const RARITY_LABEL = { common: '', rare: '⭐ 稀有', shiny: '✨ 閃亮' };
