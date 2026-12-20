// 收集冊用的娃娃小圖：用一個小小的 3D 畫面把每個娃娃拍成圖片，拍過就記住。

import * as THREE from '../vendor/three.module.min.js';
import { buildDoll } from './dolls.js';

const SIZE = 256;
const cache = new Map();
let renderer = null;
let scene = null;
let camera = null;

function setup() {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(SIZE, SIZE, false);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb0a090, 1.6));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(1.5, 3, 4);
  scene.add(key);
  camera = new THREE.PerspectiveCamera(30, 1, 0.01, 20);
}

/** 回傳娃娃小圖的網址（data URL） */
export function dollThumb(id) {
  if (cache.has(id)) return cache.get(id);
  if (!renderer) setup();
  const doll = buildDoll(id);
  doll.rotation.y = -0.35;
  scene.add(doll);

  const box3 = new THREE.Box3().setFromObject(doll);
  const center = box3.getCenter(new THREE.Vector3());
  const size = box3.getSize(new THREE.Vector3());
  const radius = Math.max(size.x, size.y, size.z) * 0.62;
  const dist = radius / Math.tan(THREE.MathUtils.degToRad(15));
  camera.position.set(center.x, center.y + radius * 0.35, center.z + dist);
  camera.lookAt(center);

  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL('image/png');
  scene.remove(doll);
  doll.traverse((o) => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); });
  cache.set(id, url);
  return url;
}
