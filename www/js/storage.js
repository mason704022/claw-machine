// 存檔：芝麻街的名字清單和每個名字的收集冊，存在這台裝置的瀏覽器裡。

const PLAYERS_KEY = 'claw.v1.sesame.players';
const COLLECTION_PREFIX = 'claw.v1.sesame.collection.';

export const NAME_MAX = 12;

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function storageWorks() {
  try {
    const k = 'claw.v1.test';
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}

export function loadPlayers() {
  const list = read(PLAYERS_KEY, []);
  return Array.isArray(list) ? list.filter(p => p && p.id && typeof p.name === 'string') : [];
}

function savePlayers(list) {
  return write(PLAYERS_KEY, list);
}

export function getPlayer(id) {
  return loadPlayers().find(p => p.id === id) || null;
}

/** 檢查名字。回傳錯誤訊息，沒有問題就回傳 null。 */
export function validateName(name, exceptId = null) {
  const n = name.trim();
  if (!n) return '請輸入名字';
  if ([...n].length > NAME_MAX) return `名字最多 ${NAME_MAX} 個字`;
  const dup = loadPlayers().some(p => p.id !== exceptId && p.name === n);
  if (dup) return '這個名字已經有了，請換一個';
  return null;
}

function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function addPlayer(name) {
  const list = loadPlayers();
  const player = { id: newId(), name: name.trim(), created: Date.now() };
  list.push(player);
  savePlayers(list);
  return player;
}

export function renamePlayer(id, name) {
  const list = loadPlayers();
  const p = list.find(x => x.id === id);
  if (!p) return;
  p.name = name.trim();
  savePlayers(list);
}

export function deletePlayer(id) {
  savePlayers(loadPlayers().filter(p => p.id !== id));
  try { localStorage.removeItem(COLLECTION_PREFIX + id); } catch { /* 忽略 */ }
}

/**
 * 收集冊：{ books: [[娃娃 id...], ...]（已集滿的舊冊子）, current: [娃娃 id...]（目前這本） }
 */
export function loadCollection(id) {
  const c = read(COLLECTION_PREFIX + id, null);
  return {
    books: Array.isArray(c?.books) ? c.books.filter(Array.isArray) : [],
    current: Array.isArray(c?.current) ? c.current.filter(x => typeof x === 'string') : [],
  };
}

export function saveCollection(id, collection) {
  return write(COLLECTION_PREFIX + id, collection);
}

/**
 * 夾到一隻娃娃，放進目前這本收集冊。
 * allIds：這本收集冊的全部娃娃。集滿時，這本存成舊冊子，換新的一本。
 * 回傳 { got, total, isNew, complete, bookNo }
 */
export function collectDoll(playerId, dollId, allIds) {
  const c = loadCollection(playerId);
  const isNew = !c.current.includes(dollId);
  if (isNew) c.current.push(dollId);
  const total = allIds.length;
  const got = allIds.filter(x => c.current.includes(x)).length;
  let complete = false;
  let bookNo = c.books.length + 1;
  if (got >= total) {
    c.books.push(allIds.filter(x => c.current.includes(x)));
    c.current = [];
    complete = true;
  }
  saveCollection(playerId, c);
  return { got, total, isNew, complete, bookNo };
}

/** 目前這本還沒收集到的娃娃（給機台用） */
export function missingDolls(playerId, allIds) {
  const c = loadCollection(playerId);
  const missing = allIds.filter(x => !c.current.includes(x));
  return missing.length ? missing : [...allIds];
}
