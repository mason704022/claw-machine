// 3D 夾娃娃機：場景、機台、娃娃、爪子、360 度轉動、放大縮小、抓娃娃。
// 座標：機台中心在原點，正面朝 +z；y 往上。

import * as THREE from '../vendor/three.module.min.js';
import { DOLLS, SCHOOL_ANIMALS, SESAME_IDS, buildDoll } from './dolls.js';

// ---------- 機台尺寸 ----------
const W = 4;                 // 寬（x）
const D = 4;                 // 深（z）
const BASE_H = 2;            // 下半部櫃子高度
const GLASS_H = 3.2;         // 玻璃櫃高度
const TOP_H = 0.8;           // 上方招牌高度
const FLOOR_Y = BASE_H;      // 娃娃放的台面高度
const GANTRY_Y = BASE_H + GLASS_H - 0.22;
const CLAW_LIMIT = 1.6;      // 爪子可以移動的範圍（中心往外）
const MOVE_SPEED = 1.5;      // 爪子移動速度（每秒）
const ROPE_REST = 0.75;      // 平常爪子垂下的長度

// 投幣口（正面右下）
const COIN_SLOT = { x: 1.4, y: 0.95 };

// 出口（左前角）
export const CHUTE = { x0: -W / 2, x1: -0.9, z0: 0.9, z1: D / 2 };

const TAU = Math.PI * 2;
const PITCH_DEFAULT = 0.3;
const PITCH_MIN = 0.05;
const PITCH_MAX = 0.85;
const LOOK_TARGET = new THREE.Vector3(0, 3.15, 0);

// ---------- 主題 ----------
const THEMES = {
  school: {
    cabinet: 0xc62828,
    cabinetDark: 0x7f1414,
    trim: 0xffb300,
    floor: 0x6d2a2a,
    sign: { text: '夜市夾娃娃', bg: '#b71c1c', fg: '#ffe082', bulbs: true },
    dolls: SCHOOL_ANIMALS,
    dollCount: 10,
    winRate: 0.65,
    env: buildNightMarket,
  },
  sesame: {
    cabinet: 0xffcf33,
    cabinetDark: 0xd9a400,
    trim: 0x2fae66,
    floor: 0x9ad3f5,
    sign: { text: '芝麻街', bg: '#2fae66', fg: '#fff6c2', bulbs: false },
    dolls: SESAME_IDS,
    dollCount: 20,
    winRate: 1,
    env: buildSesameStreet,
  },
};

// ---------- 小工具 ----------

function std(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, ...extra });
}

function box(w, h, d, material) {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
}

function canvasTexture(width, height, draw) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  draw(c.getContext('2d'), width, height);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const FONT = '"Microsoft JhengHei", "PingFang TC", "Noto Sans TC", sans-serif';

function signTexture({ text, bg, fg, bulbs }) {
  return canvasTexture(1024, 200, (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    if (bulbs) {
      for (let x = 24; x < w; x += 48) {
        for (const y of [16, h - 16]) {
          g.fillStyle = (x / 48) % 2 < 1 ? '#fff3b0' : '#ffd54f';
          g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fill();
        }
      }
    }
    g.font = `900 120px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 14;
    g.strokeStyle = 'rgba(0,0,0,.35)';
    g.strokeText(text, w / 2, h / 2 + 6);
    g.fillStyle = fg;
    g.fillText(text, w / 2, h / 2 + 6);
  });
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

// ---------- 機台 ----------

function buildMachine(theme) {
  const root = new THREE.Group();
  const cab = std(theme.cabinet);
  const cabDark = std(theme.cabinetDark);
  const trim = std(theme.trim, { roughness: 0.35, metalness: 0.3 });
  const black = std(0x15121c, { roughness: 0.8 });

  // 下半部櫃子
  const base = box(W + 0.2, BASE_H, D + 0.2, cab);
  base.position.y = BASE_H / 2;
  root.add(base);
  const plinth = box(W + 0.3, 0.25, D + 0.3, cabDark);
  plinth.position.y = 0.125;
  root.add(plinth);
  const stripe = box(W + 0.24, 0.12, D + 0.24, trim);
  stripe.position.y = BASE_H - 0.12;
  root.add(stripe);

  // 正面操作台（裝飾用）
  const panel = box(W * 0.92, 0.22, 0.7, cabDark);
  panel.position.set(0, BASE_H - 0.45, D / 2 + 0.38);
  panel.rotation.x = 0.25;
  root.add(panel);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.35), std(0x333333));
  stick.position.set(0.6, BASE_H - 0.2, D / 2 + 0.4);
  root.add(stick);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 16), std(0xe53935, { roughness: 0.3 }));
  knob.position.set(0.6, BASE_H - 0.02, D / 2 + 0.4);
  root.add(knob);
  const button = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 24), std(0x43a047, { roughness: 0.3 }));
  button.position.set(1.3, BASE_H - 0.3, D / 2 + 0.45);
  button.rotation.x = 0.25;
  root.add(button);
  // 投幣口：金色框和一條細縫
  const coin = box(0.36, 0.46, 0.04, trim);
  coin.position.set(COIN_SLOT.x, COIN_SLOT.y, D / 2 + 0.11);
  root.add(coin);
  const coinFace = box(0.28, 0.38, 0.04, black);
  coinFace.position.set(COIN_SLOT.x, COIN_SLOT.y, D / 2 + 0.13);
  root.add(coinFace);
  const slit = box(0.04, 0.2, 0.02, std(0x000000, { roughness: 1 }));
  slit.position.set(COIN_SLOT.x, COIN_SLOT.y + 0.05, D / 2 + 0.155);
  root.add(slit);
  const slotLight = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.06), new THREE.MeshBasicMaterial({ color: 0xff3b3b }));
  slotLight.position.set(COIN_SLOT.x, COIN_SLOT.y - 0.12, D / 2 + 0.152);
  root.add(slotLight);

  // 出獎口的門
  const doorFrame = box(1.05, 0.85, 0.05, trim);
  doorFrame.position.set((CHUTE.x0 + CHUTE.x1) / 2 + 0.05, 0.8, D / 2 + 0.11);
  root.add(doorFrame);
  const door = box(0.9, 0.7, 0.05, black);
  door.position.set(doorFrame.position.x, 0.8, D / 2 + 0.13);
  root.add(door);

  // 台面
  const floor = box(W, 0.06, D, std(theme.floor, { roughness: 0.9 }));
  floor.position.y = FLOOR_Y - 0.03;
  root.add(floor);

  // 出口洞口和透明擋板
  const hole = new THREE.Mesh(
    new THREE.PlaneGeometry(CHUTE.x1 - CHUTE.x0, CHUTE.z1 - CHUTE.z0),
    std(0x050308, { roughness: 1 }),
  );
  hole.rotation.x = -Math.PI / 2;
  hole.position.set((CHUTE.x0 + CHUTE.x1) / 2, FLOOR_Y + 0.005, (CHUTE.z0 + CHUTE.z1) / 2);
  root.add(hole);

  const acrylic = new THREE.MeshStandardMaterial({
    color: 0xffffff, transparent: true, opacity: 0.28, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide,
  });
  const wallH = 0.7;
  const wallA = box(CHUTE.x1 - CHUTE.x0, wallH, 0.04, acrylic);
  wallA.position.set((CHUTE.x0 + CHUTE.x1) / 2, FLOOR_Y + wallH / 2, CHUTE.z0);
  const wallB = box(0.04, wallH, CHUTE.z1 - CHUTE.z0, acrylic);
  wallB.position.set(CHUTE.x1, FLOOR_Y + wallH / 2, (CHUTE.z0 + CHUTE.z1) / 2);
  const capA = box(CHUTE.x1 - CHUTE.x0, 0.05, 0.07, trim);
  capA.position.set(wallA.position.x, FLOOR_Y + wallH, CHUTE.z0);
  const capB = box(0.07, 0.05, CHUTE.z1 - CHUTE.z0, trim);
  capB.position.set(CHUTE.x1, FLOOR_Y + wallH, wallB.position.z);
  root.add(wallA, wallB, capA, capB);

  // 四根柱子
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = box(0.16, GLASS_H, 0.16, trim);
      post.position.set(sx * (W / 2), BASE_H + GLASS_H / 2, sz * (D / 2));
      root.add(post);
    }
  }

  // 玻璃
  const glass = new THREE.MeshStandardMaterial({
    color: 0xdff4ff, transparent: true, opacity: 0.1, roughness: 0.02, metalness: 0.1,
    depthWrite: false, side: THREE.DoubleSide,
  });
  const glassFaces = [
    { w: W, pos: [0, 0, D / 2], ry: 0 },
    { w: W, pos: [0, 0, -D / 2], ry: Math.PI },
    { w: D, pos: [W / 2, 0, 0], ry: Math.PI / 2 },
    { w: D, pos: [-W / 2, 0, 0], ry: -Math.PI / 2 },
  ];
  for (const f of glassFaces) {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(f.w, GLASS_H), glass);
    pane.position.set(f.pos[0], BASE_H + GLASS_H / 2, f.pos[2]);
    pane.rotation.y = f.ry;
    pane.renderOrder = 2;
    root.add(pane);
  }

  // 上方招牌（四面都有，轉到哪裡都看得到）
  const header = box(W + 0.3, TOP_H, D + 0.3, cab);
  header.position.y = BASE_H + GLASS_H + TOP_H / 2;
  root.add(header);
  const crown = box(W + 0.42, 0.1, D + 0.42, trim);
  crown.position.y = BASE_H + GLASS_H + TOP_H + 0.05;
  root.add(crown);
  const signMat = new THREE.MeshBasicMaterial({ map: signTexture(theme.sign) });
  for (const f of glassFaces) {
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(f.w + 0.1, TOP_H * 0.82), signMat);
    const n = new THREE.Vector3(f.pos[0], 0, f.pos[2]).normalize();
    sign.position.set(n.x * (W / 2 + 0.16), header.position.y, n.z * (D / 2 + 0.16));
    sign.rotation.y = f.ry;
    root.add(sign);
  }

  // 天花板的燈
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(W - 0.3, D - 0.3),
    new THREE.MeshBasicMaterial({ color: 0xfff8e1 }),
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = BASE_H + GLASS_H - 0.01;
  root.add(ceiling);
  const inner = new THREE.PointLight(0xfff3d6, 14, 7, 1.6);
  inner.position.set(0, BASE_H + GLASS_H - 0.4, 0);
  root.add(inner);

  // 軌道
  const metal = std(0xcfd3da, { roughness: 0.25, metalness: 0.7 });
  for (const sx of [-1, 1]) {
    const rail = box(0.08, 0.08, D - 0.1, metal);
    rail.position.set(sx * (W / 2 - 0.12), GANTRY_Y, 0);
    root.add(rail);
  }

  // 橫桿（前後移動）→ 台車（左右移動）→ 爪子
  const bridge = new THREE.Group();
  bridge.position.y = GANTRY_Y - 0.08;
  const bar = box(W - 0.2, 0.08, 0.12, metal);
  bridge.add(bar);
  root.add(bridge);

  const carriage = new THREE.Group();
  const carBox = box(0.34, 0.18, 0.34, std(0x37474f, { metalness: 0.4, roughness: 0.4 }));
  carBox.position.y = -0.12;
  carriage.add(carBox);
  bridge.add(carriage);

  const ropeMat = std(0x222222, { roughness: 0.6 });
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 8), ropeMat);
  carriage.add(rope);

  const claw = new THREE.Group();
  carriage.add(claw);
  const gold = std(0xf5c542, { roughness: 0.25, metalness: 0.75 });
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.2, 24), gold);
  claw.add(hub);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 12, 0, TAU, 0, Math.PI / 2), gold);
  dome.position.y = 0.1;
  claw.add(dome);

  const prongs = [];
  for (let i = 0; i < 3; i++) {
    const holder = new THREE.Group();
    holder.rotation.y = (i / 3) * TAU;
    claw.add(holder);
    const pivot = new THREE.Group();     // 打開或合起來時轉這個
    pivot.position.set(0, -0.08, 0.11);
    holder.add(pivot);
    const upper = box(0.05, 0.34, 0.05, gold);
    upper.position.set(0, -0.15, 0.1);
    upper.rotation.x = 0.6;
    const lower = box(0.05, 0.3, 0.05, gold);
    lower.position.set(0, -0.42, 0.12);
    lower.rotation.x = -0.45;
    const tip = box(0.07, 0.05, 0.1, gold);
    tip.position.set(0, -0.56, 0.05);
    pivot.add(upper, lower, tip);
    pivot.rotation.x = 0.15;
    prongs.push(pivot);
  }

  // 爪子在台面上的影子，幫忙對準
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.24, 32),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = FLOOR_Y + 0.01;
  root.add(shadow);

  return { root, bridge, carriage, rope, claw, prongs, shadow, slotLight };
}

// ---------- 娃娃擺放：隨機、不重疊、避開出口 ----------

const DOLL_GAP = 0.05;        // 娃娃之間至少留的空隙
const FLOOR_EDGE = 1.8;       // 台面可以放娃娃的範圍（中心往外，再扣掉娃娃半徑）

function spotIsFree(x, z, r, others) {
  const edge = FLOOR_EDGE - r;
  if (Math.abs(x) > edge || Math.abs(z) > edge) return false;
  // 出口和擋板的區域
  if (x < CHUTE.x1 + r + 0.06 && z > CHUTE.z0 - r - 0.06) return false;
  for (const o of others) {
    if (Math.hypot(x - o.x, z - o.z) < r + o.r + DOLL_GAP) return false;
  }
  return true;
}

/** 找一個空位：在很多隨機候選點裡，挑離其他娃娃最遠的那一個，這樣比較不會擠在一起。 */
function findSpot(r, others, tries = 60) {
  let best = null;
  let bestScore = -Infinity;
  const edge = FLOOR_EDGE - r;
  for (let i = 0; i < tries; i++) {
    const x = (Math.random() * 2 - 1) * edge;
    const z = (Math.random() * 2 - 1) * edge;
    if (!spotIsFree(x, z, r, others)) continue;
    let score = Infinity;
    for (const o of others) score = Math.min(score, Math.hypot(x - o.x, z - o.z) - r - o.r);
    // 加一點隨機，才不會排得太整齊
    score += Math.random() * 0.12;
    if (score > bestScore) { bestScore = score; best = { x, z }; }
  }
  return best;
}

/** 把一點推出出口區域，並限制在台面內 */
function keepOnFloor(p) {
  const edge = FLOOR_EDGE - p.r;
  p.x = clamp(p.x, -edge, edge);
  p.z = clamp(p.z, -edge, edge);
  const cx = CHUTE.x1 + p.r + 0.06;
  const cz = CHUTE.z0 - p.r - 0.06;
  if (p.x < cx && p.z > cz) {
    // 往比較近的那一邊推出去
    if (cx - p.x < p.z - cz) p.x = cx;
    else p.z = cz;
  }
}

/** 先隨便撒，再把重疊的娃娃互相推開，直到都不重疊。這樣很亂但不會疊在一起。
 *  fixed：已經在機台裡、不能移動的娃娃。 */
function relaxLayout(radii, fixed = []) {
  const pts = radii.map((r) => {
    const p = { x: (Math.random() * 2 - 1) * (FLOOR_EDGE - r), z: (Math.random() * 2 - 1) * (FLOOR_EDGE - r), r };
    keepOnFloor(p);
    return p;
  });
  for (let iter = 0; iter < 600; iter++) {
    let moved = false;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i];
        const b = pts[j];
        let dx = b.x - a.x;
        let dz = b.z - a.z;
        let d = Math.hypot(dx, dz);
        const need = a.r + b.r + DOLL_GAP + 0.01;
        if (d >= need) continue;
        if (d < 1e-4) { const ang = Math.random() * TAU; dx = Math.cos(ang); dz = Math.sin(ang); d = 1; }
        const push = (need - d) / 2 + 0.002;
        a.x -= (dx / d) * push; a.z -= (dz / d) * push;
        b.x += (dx / d) * push; b.z += (dz / d) * push;
        moved = true;
      }
    }
    // 碰到不能動的娃娃：只推新的
    for (const a of pts) {
      for (const f of fixed) {
        let dx = a.x - f.x;
        let dz = a.z - f.z;
        let d = Math.hypot(dx, dz);
        const need = a.r + f.r + DOLL_GAP + 0.01;
        if (d >= need) continue;
        if (d < 1e-4) { const ang = Math.random() * TAU; dx = Math.cos(ang); dz = Math.sin(ang); d = 1; }
        a.x += (dx / d) * (need - d + 0.002);
        a.z += (dz / d) * (need - d + 0.002);
        moved = true;
      }
    }
    for (const p of pts) keepOnFloor(p);
    if (!moved) break;
  }
  const ok = pts.every((p, i) => spotIsFree(p.x, p.z, p.r, [...fixed, ...pts.filter((_, j) => j !== i)]));
  return ok ? pts : null;
}

/** 幫一整組娃娃找位置。 */
export function layoutDolls(radii) {
  // 數量少（學校 10 隻）：一隻一隻挑空位
  for (let attempt = 0; attempt < 15; attempt++) {
    const placed = [];
    let ok = true;
    for (const r of radii) {
      const spot = findSpot(r, placed);
      if (!spot) { ok = false; break; }
      placed.push({ ...spot, r });
    }
    if (ok) return placed;
  }
  // 數量多（芝麻街 20 隻）：撒開再推開
  for (let attempt = 0; attempt < 30; attempt++) {
    const pts = relaxLayout(radii);
    if (pts) return pts;
  }
  // 真的放不下（不太會發生）：盡量放
  const placed = [];
  for (const r of radii) {
    const spot = findSpot(r, placed, 400);
    if (spot) placed.push({ ...spot, r });
  }
  return placed;
}

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function dollHeight(doll) {
  const box3 = new THREE.Box3().setFromObject(doll);
  return box3.max.y - box3.min.y;
}

function makeDoll(id, spot) {
  const doll = buildDoll(id);
  const spinners = [];
  doll.traverse((o) => { if (o.userData.spin) spinners.push(o); });
  doll.userData.spinners = spinners;
  doll.userData.h = dollHeight(doll);
  doll.position.set(spot.x, FLOOR_Y, spot.z);
  // 隨機轉一下方向，有些稍微歪一點，看起來比較自然
  doll.rotation.set((Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 2.2, (Math.random() - 0.5) * 0.12);
  doll.userData.home = { x: spot.x, z: spot.z, rot: doll.rotation.clone() };
  return doll;
}

// ---------- 夜市場景 ----------

function stripedTexture(a, b) {
  return canvasTexture(256, 64, (g, w, h) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? b : a;
      g.fillRect((i * w) / 8, 0, w / 8, h);
    }
  });
}

function stallSignTexture(text, bg) {
  return canvasTexture(512, 160, (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#fff3b0';
    g.lineWidth = 10;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.font = `900 92px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#fffbe6';
    g.fillText(text, w / 2, h / 2 + 4);
  });
}

function buildNightMarket(scene) {
  scene.background = new THREE.Color(0x1a1030);
  scene.fog = new THREE.Fog(0x1a1030, 26, 55);

  scene.add(new THREE.HemisphereLight(0xffe0b0, 0x2a1d3a, 1.1));
  const key = new THREE.DirectionalLight(0xffd9a8, 1.1);
  key.position.set(4, 10, 8);
  scene.add(key);

  const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 48), std(0x2e2638, { roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const stalls = [
    ['雞排', '#c62828', '#ffffff'], ['珍奶', '#6d4c41', '#ffe0b2'], ['烤香腸', '#d84315', '#ffffff'],
    ['棉花糖', '#ec407a', '#ffffff'], ['射氣球', '#1565c0', '#ffffff'], ['撈金魚', '#00838f', '#ffffff'],
    ['地瓜球', '#ef6c00', '#fff3e0'], ['臭豆腐', '#558b2f', '#ffffff'], ['刨冰', '#0277bd', '#e1f5fe'],
    ['雞蛋糕', '#f9a825', '#fffde7'],
  ];
  const wood = std(0x8d5a3b, { roughness: 0.9 });
  const R = 17;
  stalls.forEach(([name, color, stripe], i) => {
    const a = (i / stalls.length) * TAU + 0.3;
    const stall = new THREE.Group();
    stall.position.set(Math.sin(a) * R, 0, Math.cos(a) * R);
    stall.lookAt(0, 0, 0);

    const counter = box(2.6, 1.1, 1.1, wood);
    counter.position.y = 0.55;
    stall.add(counter);
    const front = box(2.62, 0.3, 0.02, std(color));
    front.position.set(0, 0.9, 0.56);
    stall.add(front);
    for (const sx of [-1.25, 1.25]) {
      const post = box(0.1, 2.6, 0.1, wood);
      post.position.set(sx, 1.3, -0.4);
      stall.add(post);
    }
    const awning = box(3, 0.08, 1.8, new THREE.MeshStandardMaterial({ map: stripedTexture(color, stripe), roughness: 0.8 }));
    awning.position.set(0, 2.65, 0.1);
    awning.rotation.x = 0.25;
    stall.add(awning);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 0.7),
      new THREE.MeshBasicMaterial({ map: stallSignTexture(name, color) }),
    );
    sign.position.set(0, 3.25, -0.4);
    stall.add(sign);
    const lamp = new THREE.PointLight(0xffc46b, 6, 6, 1.8);
    lamp.position.set(0, 2.2, 0.6);
    stall.add(lamp);
    scene.add(stall);
  });

  // 一圈燈籠
  const lanternR = 18;
  const lanternCount = 24;
  const pts = [];
  for (let i = 0; i < lanternCount; i++) {
    const a = (i / lanternCount) * TAU;
    const x = Math.sin(a) * lanternR;
    const z = Math.cos(a) * lanternR;
    const color = i % 2 ? 0xff7043 : 0xe53935;
    const lantern = new THREE.Group();
    const bodyL = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 20, 14),
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.9, roughness: 0.6 }),
    );
    bodyL.scale.set(1, 0.85, 1);
    const capMat = std(0x2b1a0a);
    const capT = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12), capMat);
    capT.position.y = 0.29;
    const capB = capT.clone();
    capB.position.y = -0.29;
    const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.25, 8), std(0xffca28));
    tassel.position.y = -0.45;
    lantern.add(bodyL, capT, capB, tassel);
    lantern.position.set(x, 5.4 + (i % 2) * 0.25, z);
    scene.add(lantern);
    pts.push(new THREE.Vector3(x, 5.8 + (i % 2) * 0.25, z));
  }
  pts.push(pts[0].clone());
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x3a2a1a })));

  // 小燈泡串
  const bulbMatA = new THREE.MeshBasicMaterial({ color: 0xfff1a8 });
  const bulbMatB = new THREE.MeshBasicMaterial({ color: 0xffb74d });
  const bulbGeo = new THREE.SphereGeometry(0.07, 8, 6);
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * TAU;
    const sag = Math.abs(Math.sin(a * 5)) * 0.5;
    const b = new THREE.Mesh(bulbGeo, i % 2 ? bulbMatA : bulbMatB);
    b.position.set(Math.sin(a) * 16, 4.4 - sag, Math.cos(a) * 16);
    scene.add(b);
  }
}

// ---------- 芝麻街場景 ----------

function buildingTexture(base, windowColor, floors, cols) {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    const mw = w / cols;
    const mh = h / floors;
    for (let f = 0; f < floors; f++) {
      for (let c = 0; c < cols; c++) {
        g.fillStyle = '#ffffff';
        g.fillRect(c * mw + mw * 0.2, f * mh + mh * 0.18, mw * 0.6, mh * 0.6);
        g.fillStyle = windowColor;
        g.fillRect(c * mw + mw * 0.26, f * mh + mh * 0.24, mw * 0.48, mh * 0.48);
      }
    }
  });
}

function streetSignTexture() {
  return canvasTexture(256, 160, (g, w, h) => {
    g.fillStyle = '#2e7d32';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffffff';
    g.lineWidth = 8;
    g.strokeRect(10, 10, w - 20, h - 20);
    g.font = `900 100px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#ffffff';
    g.fillText('123', w / 2, h / 2 + 6);
  });
}

function buildSesameStreet(scene) {
  scene.background = new THREE.Color(0x8fd8ff);
  scene.fog = new THREE.Fog(0x8fd8ff, 34, 70);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x8fbf6a, 1.4));
  const sun = new THREE.DirectionalLight(0xfff4d6, 1.6);
  sun.position.set(6, 12, 8);
  scene.add(sun);

  const grass = new THREE.Mesh(new THREE.CircleGeometry(70, 48), std(0x7cc95a, { roughness: 1 }));
  grass.rotation.x = -Math.PI / 2;
  scene.add(grass);
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(14, 48), std(0xd9d4c7, { roughness: 1 }));
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.01;
  scene.add(plaza);

  const buildings = [
    ['#b5533c', '#7fc8f8', 6.5, 3, 3.6], ['#ffd23f', '#5aa9e6', 4.5, 2, 3.2], ['#2f7de1', '#ffe08a', 5.5, 3, 3.4],
    ['#3fbf5f', '#fff3c4', 4, 2, 3], ['#f07c2a', '#bde0fe', 6, 3, 3.6], ['#8e5bd6', '#ffe08a', 5, 3, 3.2],
    ['#e8453c', '#cdeffd', 4.5, 2, 3.4], ['#1fb5b0', '#fff3c4', 5.5, 3, 3.6], ['#b5533c', '#ffe08a', 7, 4, 3.8],
  ];
  const R = 20;
  buildings.forEach(([color, win, h, floors, w], i) => {
    const a = (i / buildings.length) * TAU + 0.15;
    const b = new THREE.Group();
    b.position.set(Math.sin(a) * R, 0, Math.cos(a) * R);
    b.lookAt(0, 0, 0);
    const tex = buildingTexture(color, win, floors, 3);
    const body = box(w, h, 3, [
      std(color), std(color), std(color), std(color),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }), std(color),
    ]);
    body.position.y = h / 2;
    b.add(body);
    const roof = box(w + 0.3, 0.3, 3.3, std(0x5d4037));
    roof.position.y = h + 0.15;
    b.add(roof);
    const door = box(0.9, 1.5, 0.05, std(0x6d4c41));
    door.position.set(0, 0.75, 1.52);
    b.add(door);
    const steps = box(1.4, 0.25, 0.5, std(0xbcaaa4));
    steps.position.set(0, 0.12, 1.75);
    b.add(steps);
    if (i === 0) {
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.75), new THREE.MeshBasicMaterial({ map: streetSignTexture() }));
      sign.position.set(0, 1.95, 1.54);
      b.add(sign);
    }
    scene.add(b);
  });

  // 樹和路燈
  const trunkMat = std(0x7b4f2c, { roughness: 1 });
  const leafMat = std(0x43a047, { roughness: 0.9 });
  const lampMat = std(0x37474f, { roughness: 0.5, metalness: 0.4 });
  for (let i = 0; i < 9; i++) {
    const a = ((i + 0.5) / 9) * TAU + 0.15;
    const x = Math.sin(a) * 16.5;
    const z = Math.cos(a) * 16.5;
    if (i % 3 === 1) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.6, 10), lampMat);
      pole.position.set(x, 1.8, z);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff6d5 }));
      bulb.position.set(x, 3.75, z);
      scene.add(pole, bulb);
    } else {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 1.8, 10), trunkMat);
      trunk.position.set(x, 0.9, z);
      const crown = new THREE.Mesh(new THREE.SphereGeometry(1.1, 18, 14), leafMat);
      crown.position.set(x, 2.5, z);
      scene.add(trunk, crown);
    }
  }

  // 雲
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.25 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.5;
    const cloud = new THREE.Group();
    for (let k = 0; k < 4; k++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.9 + (k % 2) * 0.4, 14, 10), cloudMat);
      puff.position.set(k * 1.1 - 1.6, (k % 2) * 0.35, 0);
      cloud.add(puff);
    }
    cloud.position.set(Math.sin(a) * 30, 15 + (i % 3), Math.cos(a) * 30);
    cloud.lookAt(0, 15, 0);
    scene.add(cloud);
  }
}

// ---------- 建立整個 3D 畫面 ----------

const ZOOM_MIN = 0.5;
const ZOOM_MAX = 1.3;
const HUB_TOP = GANTRY_Y - 0.08 - 0.3;     // 繩子長度為 0 時，爪子中心的高度
const PRONG_REST = 0.15;
const PRONG_OPEN = -0.5;
const PRONG_HOLD = 0.3;
const PRONG_EMPTY = 0.55;
const PRONG_LOOSE = 0.08;    // 沒抓牢：只合到一半
const CHUTE_DROP = { x: (CHUTE.x0 + CHUTE.x1) / 2 + 0.05, z: (CHUTE.z0 + CHUTE.z1) / 2 - 0.05 };

const lerp = (a, b, t) => a + (b - a) * t;
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const easeOutBounce = (t) => {
  const n = 7.5625, d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
  return n * (t -= 2.625 / d) * t + 0.984375;
};

/**
 * @param {HTMLElement} container 放畫面的元素
 * @param {'school'|'sesame'} themeName
 * @param {{ onSound?: (name: string) => void, onBusy?: (busy: boolean) => void }} hooks
 */
export function createMachine(container, themeName, hooks = {}, options = {}) {
  const theme = THEMES[themeName];
  const sound = (name) => hooks.onSound?.(name);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const canvas = renderer.domElement;
  canvas.className = 'stage-canvas';
  container.append(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);

  theme.env(scene);
  const m = buildMachine(theme);
  scene.add(m.root);
  scene.add(camera);   // 讓「螢幕前的娃娃」可以掛在鏡頭上

  // ---- 娃娃 ----
  const dolls = new THREE.Group();
  scene.add(dolls);

  function fillMachine(ids, dropIn = false) {
    const list = shuffle(ids);
    const others = dolls.children.map((d) => ({ x: d.userData.home.x, z: d.userData.home.z, r: d.userData.r }));
    const radii = list.map((id) => DOLLS[id].r);
    let spots;
    if (!others.length) {
      spots = layoutDolls(radii);
    } else {
      // 機台裡已經有娃娃：一隻一隻找空位，找不到就改用「推開」的方法
      const fixed = [...others];
      spots = radii.map((r) => {
        const s = findSpot(r, others, 300);
        if (s) others.push({ ...s, r });
        return s;
      });
      if (spots.some((x) => !x)) {
        for (let attempt = 0; attempt < 30; attempt++) {
          const relaxed = relaxLayout(radii, fixed);
          if (relaxed) { spots = relaxed; break; }
        }
      }
    }
    list.forEach((id, i) => {
      const spot = spots[i];
      if (!spot) return;
      const doll = makeDoll(id, spot);
      dolls.add(doll);
      if (dropIn) dropDollIn(doll, i * 0.12);
    });
  }

  /** 新娃娃從上面掉進機台 */
  function dropDollIn(doll, delay = 0) {
    doll.userData.spawning = true;
    const y0 = FLOOR_Y + 2.2;
    doll.position.y = y0;
    doll.visible = false;
    wait(delay).then(() => {
      doll.visible = true;
      return tween(0.75, (p) => { doll.position.y = lerp(y0, FLOOR_Y, easeOutBounce(p)); });
    }).then(() => { doll.userData.spawning = false; });
  }

  // 芝麻街：只放收集冊裡還沒有的娃娃
  // 學校：15 種動物隨機挑 10 種
  fillMachine(options.dollIds || shuffle(theme.dolls).slice(0, theme.dollCount));

  // ---- 狀態 ----
  const clawPos = { x: CHUTE_DROP.x, z: CHUTE_DROP.z };
  const prevClaw = { ...clawPos };
  const clawVel = { x: 0, z: 0 };
  const input = { left: false, right: false, fwd: false, back: false };
  const stick = { x: 0, y: 0 };   // 搖桿：x 往右、y 往前，長度 0～1（推越多走越快）
  let rope = ROPE_REST;
  let prong = PRONG_REST;
  let busy = false;
  let locked = true;   // 還沒投幣時鎖住，不能移動爪子
  let yaw = 0;
  let targetYaw = 0;
  let pitch = PITCH_DEFAULT;
  let targetPitch = PITCH_DEFAULT;
  let zoom = 1;
  let targetZoom = 1;
  let baseDist = 12;
  let onFirstDrag = null;
  const lookTarget = LOOK_TARGET.clone();

  // ---- 動畫工具 ----
  const tweens = [];
  function tween(duration, fn) {
    return new Promise((resolve) => tweens.push({ t: 0, duration, fn, resolve }));
  }
  function wait(seconds) { return tween(seconds, () => {}); }
  function stepTweens(dt) {
    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i];
      tw.t += dt;
      const p = Math.min(1, tw.t / tw.duration);
      tw.fn(p);
      if (p >= 1) {
        tweens.splice(i, 1);
        tw.resolve();
      }
    }
  }

  // ---- 畫面大小 ----
  function resize() {
    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // 讓整台機台（含轉 45 度時的寬度）都放得進畫面
    const halfV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const needV = 4.1 / halfV;
    const needH = 3.3 / (halfV * camera.aspect);
    baseDist = Math.max(needV, needH) + 1.4;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  // ---- 拖曳轉動、兩指放大 ----
  const pointers = new Map();
  let pinchStart = null;

  function pinchDistance() {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  function onPointerDown(e) {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { canvas.setPointerCapture(e.pointerId); } catch { /* 沒關係 */ }
    if (pointers.size === 2) pinchStart = { d: pinchDistance(), zoom: targetZoom };
  }
  function onPointerMove(e) {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (pointers.size >= 2) {
      if (pinchStart) {
        const d = pinchDistance();
        if (d > 10) api.setZoom(pinchStart.zoom * (pinchStart.d / d));
      }
      return;
    }
    const w = Math.max(200, container.clientWidth);
    const h = Math.max(200, container.clientHeight);
    targetYaw -= (dx / w) * TAU * 0.75;
    targetPitch = clamp(targetPitch + (dy / h) * 1.2, PITCH_MIN, PITCH_MAX);
    if ((dx || dy) && onFirstDrag) { onFirstDrag(); onFirstDrag = null; }
  }
  function onPointerUp(e) {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinchStart = null;
  }
  function onWheel(e) {
    e.preventDefault();
    api.setZoom(targetZoom * Math.exp(e.deltaY * 0.0012));
  }
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });

  // ---- 鍵盤（大螢幕用） ----
  const KEYS = {
    ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'fwd', ArrowDown: 'back',
    a: 'left', d: 'right', w: 'fwd', s: 'back',
  };
  function keyDir(e) { return KEYS[e.key] || KEYS[(e.key || '').toLowerCase()]; }
  function onKeyDown(e) {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    const dir = keyDir(e);
    if (dir) { input[dir] = true; e.preventDefault(); return; }
    if (e.repeat) return;
    const k = (e.key || '').toLowerCase();
    if (k === 'q') api.rotateStep(-1);
    else if (k === 'e') api.rotateStep(1);
    else if (k === 'r') api.resetView();
    else if (k === '+' || k === '=') api.zoomStep(1);
    else if (k === '-' || k === '_') api.zoomStep(-1);
  }
  function onKeyUp(e) {
    const dir = keyDir(e);
    if (dir) input[dir] = false;
  }
  function onBlur() {
    for (const k of Object.keys(input)) input[k] = false;
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  // ---- 抓娃娃 ----

  /** 爪子正下方的娃娃（沒有就回傳 null） */
  function dollUnderClaw() {
    let best = null;
    let bestD = Infinity;
    for (const d of dolls.children) {
      if (d.userData.spawning || d.userData.taken) continue;
      const dist = Math.hypot(d.position.x - clawPos.x, d.position.z - clawPos.z);
      const reach = Math.min(0.3, d.userData.r * 0.95);
      if (dist < reach && dist < bestD) { best = d; bestD = dist; }
    }
    return best;
  }

  function setBusy(b) {
    busy = b;
    hooks.onBusy?.(b);
  }

  /**
   * 抓一次。回傳結果：
   * { type: 'win', id, name, emptied } 夾到了
   * { type: 'slip', name }             學校：夾起來又掉下去
   * { type: 'miss' }                   學校：沒對準
   * { type: 'almost' }                 芝麻街：沒對準（差一點點）
   */
  /** 爪子移回起點（出口上方） */
  async function returnHome() {
    const from = { ...clawPos };
    const dist = Math.hypot(CHUTE_DROP.x - from.x, CHUTE_DROP.z - from.z);
    if (dist < 0.02) return;
    await tween(Math.max(0.4, dist / 1.3), (p) => {
      const e = easeInOut(p);
      clawPos.x = lerp(from.x, CHUTE_DROP.x, e);
      clawPos.z = lerp(from.z, CHUTE_DROP.z, e);
    });
  }

  async function grab() {
    if (busy || locked || coinAnimating) return null;
    locked = true;    // 這一枚代幣用掉了
    setBusy(true);
    onBlur();

    const target = dollUnderClaw();
    const success = !!target && Math.random() < theme.winRate;
    const tipY = target ? FLOOR_Y + target.userData.h * 0.42 : FLOOR_Y + 0.06;
    const ropeDown = HUB_TOP - (tipY + 0.62);

    // 張開爪子、往下
    sound('down');
    await tween(0.3, (p) => { prong = lerp(PRONG_REST, PRONG_OPEN, p); });
    await tween(1.3, (p) => { rope = lerp(ROPE_REST, ropeDown, easeInOut(p)); });

    // 合起來：沒抓牢時爪子只合到一半，軟軟的
    sound('close');
    const loose = !!target && !success;
    const closed = !target ? PRONG_EMPTY : loose ? PRONG_LOOSE : PRONG_HOLD;
    await tween(loose ? 0.7 : 0.45, (p) => { prong = lerp(PRONG_OPEN, closed, p); });
    if (target) {
      target.userData.taken = true;
      m.claw.attach(target);
    }
    await wait(0.2);

    // 往上
    sound('up');
    let result;
    if (loose) {
      // 學校沒中：爪子鬆鬆的，娃娃一邊晃一邊往下滑，拉到一半就掉下去
      const midRope = lerp(ropeDown, ROPE_REST, 0.55);
      const startLocal = target.position.clone();
      const startRot = target.rotation.clone();
      const side = Math.random() < 0.5 ? -1 : 1;
      await tween(1.1, (p) => {
        rope = lerp(ropeDown, midRope, easeInOut(p));
        prong = closed - p * 0.12 + Math.sin(p * 40) * 0.03 * p;      // 爪子抖抖的、越來越鬆
        target.position.y = startLocal.y - p * p * 0.14;               // 慢慢往下滑
        target.position.x = startLocal.x + Math.sin(p * 14) * 0.025 * p;
        target.rotation.z = startRot.z + side * (p * 0.35 + Math.sin(p * 16) * 0.12 * p);
      });
      sound('slip');
      prong = lerp(PRONG_LOOSE, PRONG_OPEN, 0.6);
      dolls.attach(target);
      const start = target.position.clone();
      const startR = target.rotation.clone();
      const home = target.userData.home;
      await Promise.all([
        tween(0.6, (p) => {
          target.position.set(lerp(start.x, home.x, p), lerp(start.y, FLOOR_Y, easeOutBounce(p)), lerp(start.z, home.z, p));
          target.rotation.set(lerp(startR.x, home.rot.x, p), lerp(startR.y, home.rot.y, p), lerp(startR.z, home.rot.z, p));
        }),
        tween(0.8, (p) => { rope = lerp(midRope, ROPE_REST, easeInOut(p)); }),
      ]);
      target.rotation.copy(home.rot);
      target.userData.taken = false;
      await tween(0.25, (p) => { prong = lerp(prong, PRONG_REST, p); });
      await returnHome();
      result = { type: 'slip', name: target.userData.name };
    } else {
      await tween(1.2, (p) => { rope = lerp(ropeDown, ROPE_REST, easeInOut(p)); });
      if (target) {
        // 移到出口上方
        await returnHome();
        await wait(0.15);
        // 放開，娃娃掉進出口
        sound('release');
        await tween(0.25, (p) => { prong = lerp(PRONG_HOLD, PRONG_OPEN, p); });
        dolls.attach(target);
        const y0 = target.position.y;
        await tween(0.55, (p) => {
          target.position.y = lerp(y0, FLOOR_Y - 1.4, p * p);
          target.scale.setScalar(1 - p * 0.3);
        });
        dolls.remove(target);
        result = { type: 'win', id: target.userData.dollId, name: target.userData.name, left: dolls.children.length };
        tween(0.25, (p) => { prong = lerp(PRONG_OPEN, PRONG_REST, p); });
        // 夾到的娃娃放大出現在螢幕前；展示完才能再玩
        showcase(result.id).then(() => setBusy(false));
        return result;
      } else {
        // 沒夾到：爪子自己回到起點
        await tween(0.25, (p) => { prong = lerp(PRONG_EMPTY, PRONG_REST, p); });
        await returnHome();
        result = { type: theme.winRate >= 1 ? 'almost' : 'miss' };
      }
    }

    setBusy(false);
    return result;
  }

  // ---- 投幣 ----

  const coinGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.03, 32);
  const coinMat = std(0xffc93c, { roughness: 0.25, metalness: 0.8 });
  let coinAnimating = false;

  /** 投一枚代幣：代幣飛進投幣口，投好就可以移動爪子 */
  async function insertCoin() {
    if (busy || !locked || coinAnimating) return false;
    coinAnimating = true;
    const holder = new THREE.Group();
    const c = new THREE.Mesh(coinGeo, coinMat);
    c.rotation.x = Math.PI / 2;           // 一開始正面朝向玩家
    holder.add(c);
    scene.add(holder);
    const from = new THREE.Vector3(COIN_SLOT.x, COIN_SLOT.y + 0.7, D / 2 + 1.5);
    const to = new THREE.Vector3(COIN_SLOT.x, COIN_SLOT.y + 0.05, D / 2 + 0.2);
    sound('click');
    await tween(0.55, (p) => {
      const e = easeInOut(p);
      holder.position.lerpVectors(from, to, e);
      holder.position.y += Math.sin(p * Math.PI) * 0.25;
      holder.rotation.y = e * (Math.PI / 2);  // 轉成側面對準細縫
    });
    await tween(0.18, (p) => { holder.position.z = lerp(to.z, D / 2 + 0.02, p); });
    scene.remove(holder);
    sound('insert');
    locked = false;
    coinAnimating = false;
    return true;
  }

  // ---- 夾到的娃娃出現在螢幕前 ----

  const easeOutBack = (t) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2;

  async function showcase(id) {
    const holder = new THREE.Group();
    const doll = buildDoll(id);
    const spinners = [];
    doll.traverse((o) => { if (o.userData.spin) spinners.push(o); });
    const b3 = new THREE.Box3().setFromObject(doll);
    const h = b3.max.y - b3.min.y;
    const w = Math.max(b3.max.x - b3.min.x, b3.max.z - b3.min.z);
    doll.position.y = -(b3.min.y + h / 2);
    holder.add(doll);

    // 一圈小星星
    const ring = new THREE.Group();
    const starMat = new THREE.MeshBasicMaterial({ color: 0xfff3a0 });
    const starGeo = new THREE.OctahedronGeometry(0.035);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      const st = new THREE.Mesh(starGeo, starMat);
      st.position.set(Math.cos(a) * w * 0.95, Math.sin(a * 2) * h * 0.35, Math.sin(a) * w * 0.95);
      ring.add(st);
    }
    holder.add(ring);
    const light = new THREE.PointLight(0xffffff, 2.5, 6, 1.5);
    light.position.set(0.5, 0.8, 1.2);
    holder.add(light);

    // 背後變暗，讓娃娃更明顯
    const dimMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthWrite: false });
    const dim = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), dimMat);
    dim.position.z = -3.2;

    // 大小：高度約佔畫面一半，手機直式時也不會超出左右
    const dist = 2.4;
    const viewH = 2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const size = Math.min((viewH * 0.55) / h, (viewH * camera.aspect * 0.6) / w);
    holder.position.set(0, -viewH * 0.04, -dist);
    holder.scale.setScalar(0.001);
    camera.add(dim, holder);

    await tween(0.5, (p) => {
      holder.scale.setScalar(Math.max(0.001, easeOutBack(p) * size));
      holder.rotation.y = lerp(-1.2, 0, p);
      dimMat.opacity = p * 0.55;
    });
    await tween(2.2, (p) => {
      holder.rotation.y = Math.sin(p * TAU) * 0.6;
      holder.position.y = -viewH * 0.04 + Math.sin(p * TAU * 2) * 0.03;
      ring.rotation.y = p * TAU;
      for (const sp of spinners) sp.rotation.y = p * 12;
    });
    await tween(0.35, (p) => {
      holder.scale.setScalar(Math.max(0.001, (1 - p) * size));
      dimMat.opacity = (1 - p) * 0.55;
    });
    camera.remove(dim, holder);
    dim.geometry.dispose();
    dimMat.dispose();
    starGeo.dispose();
    starMat.dispose();
    doll.traverse((o) => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); });
  }

  // ---- 每一格畫面 ----
  const clock = new THREE.Clock();
  let raf = 0;
  let t = 0;

  function frame() {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    t += dt;
    stepTweens(dt);

    // 鏡頭平滑跟上
    const k = 1 - Math.exp(-dt * 9);
    yaw += (targetYaw - yaw) * k;
    pitch += (targetPitch - pitch) * k;
    zoom += (targetZoom - zoom) * k;

    // 爪子移動：方向跟著目前的鏡頭；抓的時候不能動
    if (!busy && !locked) {
      let ix = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      let iy = (input.fwd ? 1 : 0) - (input.back ? 1 : 0);
      if (ix || iy) {
        const len = Math.hypot(ix, iy);
        ix /= len;
        iy /= len;
      } else {
        ix = stick.x;
        iy = stick.y;
      }
      if (ix || iy) {
        const s = Math.sin(yaw);
        const c = Math.cos(yaw);
        clawPos.x = clamp(clawPos.x + (c * ix - s * iy) * MOVE_SPEED * dt, -CLAW_LIMIT, CLAW_LIMIT);
        clawPos.z = clamp(clawPos.z + (-s * ix - c * iy) * MOVE_SPEED * dt, -CLAW_LIMIT, CLAW_LIMIT);
      }
    }
    const vx = dt > 0 ? (clawPos.x - prevClaw.x) / dt : 0;
    const vz = dt > 0 ? (clawPos.z - prevClaw.z) / dt : 0;
    prevClaw.x = clawPos.x;
    prevClaw.z = clawPos.z;
    clawVel.x += (vx - clawVel.x) * (1 - Math.exp(-dt * 6));
    clawVel.z += (vz - clawVel.z) * (1 - Math.exp(-dt * 6));

    // 投幣口的燈：等投幣時紅燈閃，投好變綠燈
    m.slotLight.material.color.setHex(locked ? (Math.sin(t * 7) > 0 ? 0xff3b3b : 0x4a1010) : 0x3bff6a);

    // 稀有和閃亮娃娃身上的星星會轉
    for (const d of dolls.children) for (const sp of d.userData.spinners || []) sp.rotation.y += dt * 2.2;

    m.bridge.position.z = clawPos.z;
    m.carriage.position.x = clawPos.x;
    m.shadow.position.set(clawPos.x, FLOOR_Y + 0.01, clawPos.z);

    // 繩子和爪子（爪子會落後一點點，像真的吊在繩子上）
    const r = rope + (busy ? 0 : Math.sin(t * 1.6) * 0.015);
    m.rope.scale.y = r;
    m.rope.position.y = -0.2 - r / 2;
    m.claw.position.y = -0.2 - r - 0.1;
    m.claw.rotation.z = -clawVel.x * 0.12 + (busy ? 0 : Math.sin(t * 1.3) * 0.015);
    m.claw.rotation.x = clawVel.z * 0.12;
    for (const pv of m.prongs) pv.rotation.x = prong;

    // 鏡頭位置：放大時看的位置稍微往下，比較看得到台面
    const zf = clamp((zoom - ZOOM_MIN) / (1 - ZOOM_MIN), 0, 1);
    lookTarget.set(0, lerp(2.55, LOOK_TARGET.y, zf), 0);
    const dist = baseDist * zoom;
    const cp = Math.cos(pitch);
    camera.position.set(
      lookTarget.x + Math.sin(yaw) * cp * dist,
      lookTarget.y + Math.sin(pitch) * dist,
      lookTarget.z + Math.cos(yaw) * cp * dist,
    );
    camera.lookAt(lookTarget);

    renderer.render(scene, camera);
  }
  frame();

  const api = {
    /** 方向按鈕：dir 是 left / right / fwd / back */
    setDir(dir, pressed) {
      if (dir in input) input[dir] = !!pressed;
    },
    /** 搖桿：x 往右、y 往前（畫面方向），長度最多 1 */
    setStick(x, y) {
      const len = Math.hypot(x, y);
      const k = len > 1 ? 1 / len : 1;
      stick.x = x * k;
      stick.y = y * k;
    },
    /** 每次轉 45 度；+1 是鏡頭往右繞 */
    rotateStep(sign) {
      targetYaw += sign * (Math.PI / 4);
    },
    setZoom(z) {
      targetZoom = clamp(z, ZOOM_MIN, ZOOM_MAX);
    },
    /** +1 放大、-1 縮小 */
    zoomStep(sign) {
      api.setZoom(targetZoom * (sign > 0 ? 0.8 : 1.25));
    },
    /** 回到正面（走最近的方向轉回去），也恢復原本的大小 */
    resetView() {
      targetYaw = Math.round(targetYaw / TAU) * TAU;
      targetPitch = PITCH_DEFAULT;
      targetZoom = 1;
    },
    grab,
    insertCoin,
    hasCoin: () => !locked,
    isBusy: () => busy || coinAnimating,
    /** 學校：補一隻機台裡沒有的動物（也不補剛被夾走的那一種） */
    refillOne(justWonId) {
      const present = new Set(dolls.children.map((d) => d.userData.dollId));
      const choices = theme.dolls.filter((id) => !present.has(id) && id !== justWonId);
      if (choices.length) fillMachine([choices[Math.floor(Math.random() * choices.length)]], true);
    },
    /** 補娃娃：把清單裡機台還沒有的放進去，最多補到 max 隻 */
    topUp(ids, max = theme.dollCount) {
      const present = new Set(dolls.children.map((d) => d.userData.dollId));
      const room = max - dolls.children.length;
      const add = ids.filter((id) => !present.has(id)).slice(0, Math.max(0, room));
      if (add.length) fillMachine(add, true);
      return add.length;
    },
    dollCount: () => dolls.children.length,
    onFirstDrag(fn) { onFirstDrag = fn; },
    /** 測試用 */
    debugState() {
      return {
        claw: { ...clawPos }, yaw: targetYaw, pitch: targetPitch, zoom: targetZoom, busy,
        dolls: dolls.children.map((d) => ({ id: d.userData.dollId, x: +d.position.x.toFixed(2), z: +d.position.z.toFixed(2), r: d.userData.r })),
      };
    },
    /** 測試用：把爪子移到某個位置 */
    debugMoveClaw(x, z) {
      clawPos.x = clamp(x, -CLAW_LIMIT, CLAW_LIMIT);
      clawPos.z = clamp(z, -CLAW_LIMIT, CLAW_LIMIT);
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      tweens.length = 0;
      coinGeo.dispose();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      scene.traverse((obj) => {
        if (obj.geometry && !obj.geometry.userData.shared) obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
        for (const mat of mats) {
          if (mat.userData.shared) continue;
          if (mat.map) mat.map.dispose();
          mat.dispose();
        }
      });
      renderer.dispose();
      canvas.remove();
    },
  };
  return api;
}
