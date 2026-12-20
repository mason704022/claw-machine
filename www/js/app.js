import {
  NAME_MAX, storageWorks, loadPlayers, getPlayer, validateName,
  addPlayer, renamePlayer, deletePlayer, loadCollection, collectDoll, missingDolls,
} from './storage.js';
import { DOLLS, SESAME_IDS, RARITY_LABEL } from './dolls.js';
import { dollThumb } from './thumbs.js';
import { createMachine } from './machine3d.js';
import { createAudio } from './audio.js';

const SESAME_BOOK_SIZE = 20;
// 版本號：每次上傳新版都要加 1，sw.js 的 VERSION 也要一起改
const APP_VERSION = 'v5';

const $ = (sel) => document.querySelector(sel);

// ---------- 畫面切換（用網址的 # 記錄目前在哪一頁，手機的返回鍵也能用） ----------

const screens = {
  home: $('#screen-home'),
  names: $('#screen-names'),
  machine: $('#screen-machine'),
};

function go(hash) {
  if (location.hash === hash) route();
  else location.hash = hash;
}

function show(name) {
  if (name !== 'machine') unmountMachine();
  for (const [key, el] of Object.entries(screens)) el.hidden = key !== name;
  document.body.dataset.screen = name;
  window.scrollTo(0, 0);
}

function route() {
  // 有新版等著換：離開機台時再重新載入，不打斷正在玩的人
  if (pendingReload && !/^#\/(school|sesame\/)/.test(location.hash)) { location.reload(); return; }
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);

  if (parts[0] === 'school') {
    document.body.dataset.identity = 'school';
    currentPlayer = null;
    showMachine('school', '學校・夜市機台');
    return;
  }

  if (parts[0] === 'sesame' && parts[1]) {
    const player = getPlayer(parts[1]);
    if (!player) { go('#/sesame'); return; }
    document.body.dataset.identity = 'sesame';
    // 從名字清單點進來的：之後回清單用「上一頁」，手機返回鍵才不會多按一次
    if (document.body.dataset.screen === 'names') machineFromNames = true;
    else if (currentPlayer?.id !== player.id) machineFromNames = false;
    currentPlayer = player;
    showMachine('sesame', `芝麻街・${player.name}`);
    return;
  }

  if (parts[0] === 'sesame') {
    document.body.dataset.identity = 'sesame';
    renderNames();
    show('names');
    return;
  }

  document.body.dataset.identity = '';
  show('home');
}

// ---------- 3D 機台 ----------

let machine = null;
let machineKey = null;          // 哪一台機台：學校，或芝麻街＋哪個名字
let machineTheme = null;
let currentPlayer = null;       // 芝麻街目前的名字
const audio = createAudio();

function unmountMachine() {
  leavingMachine = false;
  if (machine) machine.dispose();
  machine = null;
  machineKey = null;
  machineTheme = null;
  audio.stopMusic();
  stopCountdown();
  hideResult();
  closeBook();
}

function showMachine(theme, title) {
  $('#machine-title').textContent = title;
  show('machine');
  const key = theme === 'sesame' ? `sesame:${currentPlayer.id}` : theme;
  if (machine && machineKey === key) return;
  unmountMachine();
  $('#btn-book').hidden = theme !== 'sesame';
  if (theme === 'sesame') updateBookCount();
  $('#stage-hint').textContent = '先按「投幣」・拖曳可以轉動・兩指或滾輪可以放大';
  $('#stage-hint').classList.remove('hint-warn');
  $('#stage-hint').hidden = false;
  $('#stage-error').hidden = true;
  try {
    machine = createMachine($('#stage'), theme, {
      onSound: (name) => audio.sfx(name),
      onBusy: () => updateGrabBtn(),
    }, {
      // 芝麻街：機台只放這本收集冊還沒有的娃娃
      dollIds: theme === 'sesame' ? sesameMachineIds() : null,
    });
    machineKey = key;
    machineTheme = theme;
    updateGrabBtn();
    machine.onFirstDrag(() => { $('#stage-hint').hidden = true; });
    audio.startMusic(theme);
  } catch (err) {
    console.error(err);
    $('#stage-hint').hidden = true;
    $('#stage-error').hidden = false;
  }
}

// 瀏覽器規定：使用者點過畫面之後才能出聲音
for (const ev of ['pointerdown', 'keydown']) {
  document.addEventListener(ev, () => audio.unlock(), { capture: true });
}

// ---------- 抓娃娃和結果 ----------

let resultTimer = 0;

function hideResult() {
  clearTimeout(resultTimer);
  $('#result-pop').hidden = true;
}

function showResult(kind, big, small, ms = 2200) {
  const pop = $('#result-pop');
  clearTimeout(resultTimer);
  pop.className = `result-pop result-${kind}`;
  $('#result-big').textContent = big;
  $('#result-small').textContent = small || '';
  $('#result-small').hidden = !small;
  pop.hidden = false;
  // 重新播放跳出來的動畫
  pop.style.animation = 'none';
  void pop.offsetWidth;
  pop.style.animation = '';
  resultTimer = setTimeout(() => { pop.hidden = true; }, ms);
}

function refundCoin() {
  const plus = $('#coin-plus');
  plus.hidden = false;
  plus.style.animation = 'none';
  void plus.offsetWidth;
  plus.style.animation = '';
  setTimeout(() => { plus.hidden = true; }, 1300);
}

async function doGrab({ keepPopup = false } = {}) {
  if (!machine || machine.isBusy()) return;
  stopCountdown();
  if (!keepPopup) hideResult();
  const current = machine;
  const p = current.grab();
  updateGrabBtn();
  const result = await p;
  if (current !== machine) return;
  updateGrabBtn();
  if (!result) return;

  if (result.type === 'win') {
    audio.sfx('win');
    if (machineTheme === 'school') {
      showResult('win', `🎉 獲得 ${result.name}！`, '');
      // 學校：機台自動補一隻新的
      setTimeout(() => machine?.refillOne(result.id), 700);
    } else {
      // 芝麻街：放進收集冊
      const info = collectDoll(currentPlayer.id, result.id, SESAME_IDS);
      const rarity = RARITY_LABEL[DOLLS[result.id]?.rarity] || '';
      updateBookCount();
      const note = info.isNew ? `放進收集冊（${info.got}/${info.total}）` : `已經收集過了（${info.got}/${info.total}）`;
      showResult('win', `🎉 獲得 ${result.name}！`, `${rarity ? rarity + '・' : ''}${note}`);
      const current = machine;
      leavingMachine = true;
      updateGrabBtn();
      if (info.complete) {
        // 集滿：換新的一本（回到機台時會重新放滿 20 隻）
        setTimeout(() => {
          if (machine !== current) return;
          audio.sfx('complete');
          showResult('complete', '🏆 收集冊集滿了！', `第 ${info.bookNo} 本完成，換新的一本`, 3500);
          updateBookCount();
        }, 2000);
      }
      // 夾到之後：等娃娃展示完，回到芝麻街的名字清單，換下一個人
      await waitUntilIdle(current);
      await new Promise((r) => setTimeout(r, info.complete ? 2800 : 900));
      if (machine !== current) return;
      leavingMachine = false;
      if (machineFromNames) history.back();
      else location.replace('#/sesame');
    }
  } else if (result.type === 'slip') {
    audio.sfx('miss');
    showResult('miss', '哎呀，掉下去了！', `${result.name} 滑回去了，再試一次`);
  } else if (result.type === 'miss') {
    audio.sfx('miss');
    showResult('miss', '沒夾到！', '對準娃娃再試一次');
  } else if (result.type === 'almost') {
    audio.sfx('almost');
    showResult('almost', '差一點點！', '退還 1 枚代幣 🪙');
    refundCoin();
  }
}

let leavingMachine = false;     // 芝麻街夾到後，正要回名字清單
let machineFromNames = false;   // 是不是從名字清單點進機台的

/** 等機台的展示動畫結束 */
async function waitUntilIdle(m) {
  while (m === machine && m.isBusy()) await new Promise((r) => setTimeout(r, 100));
}

/** 「抓！」按鈕：還沒投幣時是「投幣」 */
function updateGrabBtn() {
  const btn = $('#btn-grab');
  const hasCoin = !!machine?.hasCoin();
  btn.disabled = !machine || machine.isBusy() || leavingMachine;
  btn.classList.toggle('coin-mode', !hasCoin);
  btn.textContent = hasCoin ? '抓！' : '🪙 投幣';
  btn.setAttribute('aria-label', hasCoin ? '抓娃娃' : '投一枚代幣');
}

async function insertCoin() {
  if (!machine || machine.isBusy() || machine.hasCoin() || leavingMachine) return;
  hideResult();
  const current = machine;
  const p = current.insertCoin();
  updateGrabBtn();
  await p;
  if (current !== machine) return;
  updateGrabBtn();
  if (machine.hasCoin()) startCountdown();
}

// ---------- 倒數計時：投幣後開始，時間到自動抓 ----------

const TIME_LIMIT = { school: 30, sesame: 40 };   // 秒
let countdown = null;   // { deadline, left, timer, pausedLeft }

function startCountdown() {
  stopCountdown();
  const total = TIME_LIMIT[machineTheme] || 30;
  countdown = { deadline: performance.now() + total * 1000, left: total, pausedLeft: null, timer: 0 };
  $('#timer').hidden = false;
  $('#stage-hint').hidden = true;   // 手機上提示會擋到倒數，先收起來
  renderCountdown(total);
  countdown.timer = setInterval(tickCountdown, 200);
}

function stopCountdown() {
  if (countdown) clearInterval(countdown.timer);
  countdown = null;
  $('#timer').hidden = true;
  $('#timer').classList.remove('timer-hurry');
}

/** 看收集冊時先暫停倒數 */
function pauseCountdown() {
  if (!countdown || countdown.pausedLeft != null) return;
  countdown.pausedLeft = Math.max(0, countdown.deadline - performance.now());
}

function resumeCountdown() {
  if (!countdown || countdown.pausedLeft == null) return;
  countdown.deadline = performance.now() + countdown.pausedLeft;
  countdown.pausedLeft = null;
}

function tickCountdown() {
  if (!countdown || countdown.pausedLeft != null) return;
  const ms = countdown.deadline - performance.now();
  const left = Math.max(0, Math.ceil(ms / 1000));
  if (left !== countdown.left) {
    countdown.left = left;
    renderCountdown(left);
    if (left > 0 && left <= 5) audio.sfx('click');
  }
  if (ms <= 0) {
    // 時間到：自動抓
    stopCountdown();
    if (machine && machine.hasCoin() && !machine.isBusy()) {
      showResult('almost', '⏰ 時間到！', '自動抓下去', 1200);
      doGrab({ keepPopup: true });
    }
  }
}

function renderCountdown(left) {
  $('#timer-num').textContent = String(left);
  $('#timer').classList.toggle('timer-hurry', left <= 5);
}

let coinHintTimer = 0;
/** 沒投幣就按方向鍵時提醒一下 */
function remindCoin() {
  const hint = $('#stage-hint');
  hint.textContent = '請先投幣 🪙';
  hint.hidden = false;
  hint.classList.add('hint-warn');
  clearTimeout(coinHintTimer);
  coinHintTimer = setTimeout(() => { hint.hidden = true; hint.classList.remove('hint-warn'); }, 1500);
  const btn = $('#btn-grab');
  btn.classList.remove('nudge');
  void btn.offsetWidth;
  btn.classList.add('nudge');
}

function onGrabButton() {
  if (!machine) return;
  if (machine.hasCoin()) doGrab();
  else insertCoin();
}

$('#btn-grab').addEventListener('click', onGrabButton);
// 提醒的搖晃動畫結束後，恢復投幣按鈕原本的閃動
$('#btn-grab').addEventListener('animationend', (e) => {
  if (e.animationName === 'nudge') e.currentTarget.classList.remove('nudge');
});

// 大螢幕：空白鍵或 Enter 也可以抓
document.addEventListener('keydown', (e) => {
  if (screens.machine.hidden || !$('#modal').hidden || !$('#book').hidden || e.repeat) return;
  if (e.key === ' ' || e.key === 'Enter') {
    if (e.target instanceof HTMLButtonElement && e.target.id !== 'btn-grab') return;
    e.preventDefault();
    onGrabButton();
  }
});

// ---------- 收集冊 ----------

const SESAME_REFILL_AT = 10;   // 芝麻街機台剩這麼多隻時，補到 20 隻

/** 補娃娃的順序：先放還沒收集到的，再放已經收集過的 */
function sesameRefillOrder() {
  const c = loadCollection(currentPlayer.id);
  const missing = SESAME_IDS.filter((id) => !c.current.includes(id));
  const have = SESAME_IDS.filter((id) => c.current.includes(id));
  return [...missing, ...have];
}

/** 進入芝麻街機台時放哪些娃娃：還沒收集到的；如果只剩 10 隻以下，就補到 20 隻 */
function sesameMachineIds() {
  const missing = missingDolls(currentPlayer.id, SESAME_IDS);
  return missing.length > SESAME_REFILL_AT ? missing : sesameRefillOrder();
}

function updateBookCount() {
  if (!currentPlayer) return;
  const c = loadCollection(currentPlayer.id);
  const got = SESAME_IDS.filter((id) => c.current.includes(id)).length;
  $('#book-count').textContent = `${got}/${SESAME_IDS.length}`;
}

let bookPage = 'current';

function renderBook() {
  const c = loadCollection(currentPlayer.id);
  const tabs = $('#book-tabs');
  tabs.replaceChildren();
  const pages = [{ key: 'current', label: `第 ${c.books.length + 1} 本（目前）`, ids: c.current }];
  c.books.forEach((ids, i) => pages.push({ key: `old${i}`, label: `第 ${i + 1} 本 ✓`, ids }));
  if (!pages.some((p) => p.key === bookPage)) bookPage = 'current';
  tabs.hidden = pages.length < 2;
  for (const p of pages) {
    const b = document.createElement('button');
    b.className = 'chip' + (p.key === bookPage ? ' active' : '');
    b.textContent = p.label;
    b.addEventListener('click', () => { bookPage = p.key; renderBook(); });
    tabs.append(b);
  }

  const page = pages.find((p) => p.key === bookPage);
  const got = SESAME_IDS.filter((id) => page.ids.includes(id)).length;
  $('#book-title').textContent = `${currentPlayer.name} 的收集冊`;
  $('#book-progress').textContent = page.key === 'current'
    ? `已收集 ${got} / ${SESAME_IDS.length}` + (got === 0 ? '：去夾娃娃吧！' : '')
    : `已集滿 ${got} / ${SESAME_IDS.length} 🏆`;

  const grid = $('#book-grid');
  grid.replaceChildren();
  for (const id of SESAME_IDS) {
    const d = DOLLS[id];
    const have = page.ids.includes(id);
    const li = document.createElement('li');
    li.className = `book-card rarity-${d.rarity}` + (have ? ' have' : ' missing');
    const img = document.createElement('img');
    img.src = dollThumb(id);
    img.alt = have ? d.name : '還沒收集到';
    const name = document.createElement('span');
    name.className = 'book-name';
    name.textContent = have ? d.name : '？？？';
    li.append(img, name);
    if (d.rarity !== 'common') {
      const badge = document.createElement('span');
      badge.className = 'book-badge';
      badge.textContent = d.rarity === 'rare' ? '⭐' : '✨';
      li.append(badge);
    }
    grid.append(li);
  }
}

function openBook() {
  if (!currentPlayer) return;
  bookPage = 'current';
  $('#book').hidden = false;
  pauseCountdown();
  renderBook();
}

function closeBook() {
  $('#book').hidden = true;
  resumeCountdown();
}

$('#btn-book').addEventListener('click', openBook);
$('#book-close').addEventListener('click', closeBook);
$('#book').addEventListener('click', (e) => { if (e.target === $('#book')) closeBook(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#book').hidden) closeBook(); });

// ---------- 音樂開關 ----------

function renderMusicBtn() {
  const btn = $('#btn-music');
  const on = !audio.isMuted();
  btn.textContent = on ? '🔊 音樂' : '🔇 音樂';
  btn.setAttribute('aria-pressed', String(on));
  btn.classList.toggle('is-off', !on);
}
$('#btn-music').addEventListener('click', () => {
  audio.setMuted(!audio.isMuted());
  renderMusicBtn();
});
renderMusicBtn();

// ---------- 方向鍵、轉動、放大 ----------

// 搖桿：按住拖動，推越遠爪子走越快；放開就回到中間
{
  const joy = $('#joystick');
  const knob = $('#joy-knob');
  const arrows = {
    up: joy.querySelector('.joy-up'), down: joy.querySelector('.joy-down'),
    left: joy.querySelector('.joy-left'), right: joy.querySelector('.joy-right'),
  };
  const DEAD = 0.18;   // 中間一小圈不算推
  let pointerId = null;

  const moveTo = (e) => {
    const r = joy.getBoundingClientRect();
    const max = r.width * 0.32;                      // 搖桿頭最多推多遠
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > max) { dx *= max / len; dy *= max / len; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    let x = dx / max;
    let y = -dy / max;                                // 往上推 = 往前
    const m = Math.hypot(x, y);
    if (m < DEAD) { x = 0; y = 0; }
    else { const k = (m - DEAD) / (1 - DEAD) / m; x *= k; y *= k; }
    arrows.up.classList.toggle('lit', y > 0.3);
    arrows.down.classList.toggle('lit', y < -0.3);
    arrows.right.classList.toggle('lit', x > 0.3);
    arrows.left.classList.toggle('lit', x < -0.3);
    machine?.setStick(x, y);
  };

  const release = () => {
    pointerId = null;
    joy.classList.remove('active');
    knob.style.transform = '';
    for (const a of Object.values(arrows)) a.classList.remove('lit');
    machine?.setStick(0, 0);
  };

  joy.addEventListener('pointerdown', (e) => {
    if (pointerId !== null) return;
    e.preventDefault();
    pointerId = e.pointerId;
    joy.classList.add('active');
    if (machine && !machine.hasCoin() && !machine.isBusy()) remindCoin();
    // 手指滑出搖桿也繼續算，放開才停
    try { joy.setPointerCapture(e.pointerId); } catch { /* 有些瀏覽器不支援，沒關係 */ }
    moveTo(e);
  });
  joy.addEventListener('pointermove', (e) => { if (e.pointerId === pointerId) moveTo(e); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    joy.addEventListener(ev, (e) => { if (e.pointerId === pointerId) release(); });
  }
  joy.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('blur', release);
}

$('#btn-rot-left').addEventListener('click', () => machine?.rotateStep(-1));
$('#btn-rot-right').addEventListener('click', () => machine?.rotateStep(1));
$('#btn-front').addEventListener('click', () => machine?.resetView());
$('#btn-zoom-in').addEventListener('click', () => machine?.zoomStep(1));
$('#btn-zoom-out').addEventListener('click', () => machine?.zoomStep(-1));
$('#btn-machine-back').addEventListener('click', () => go('#/'));

// 測試用：在主控台可以用 window.__claw 看狀態
Object.defineProperty(window, '__claw', { get: () => machine });

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-go]');
  if (!btn) return;
  const target = btn.dataset.go;
  go(target === 'home' ? '#/' : `#/${target}`);
});

window.addEventListener('hashchange', route);

// ---------- 對話框 ----------

const modal = {
  root: $('#modal'),
  title: $('#modal-title'),
  text: $('#modal-text'),
  input: $('#modal-input'),
  error: $('#modal-error'),
  ok: $('#modal-ok'),
  cancel: $('#modal-cancel'),
};

let closeModal = null;

/**
 * 開對話框。
 * opts: { title, text, okText, danger, input: { value, placeholder, validate(value) => 錯誤訊息或 null } }
 * 回傳：按確定時，有輸入框就回傳輸入的文字，沒有就回傳 true；取消回傳 null。
 */
function openModal(opts) {
  if (closeModal) closeModal(null);
  return new Promise((resolve) => {
    modal.title.textContent = opts.title || '';
    modal.text.textContent = opts.text || '';
    modal.text.hidden = !opts.text;
    modal.ok.textContent = opts.okText || '確定';
    modal.ok.classList.toggle('btn-danger', !!opts.danger);
    modal.ok.classList.toggle('btn-primary', !opts.danger);
    modal.error.hidden = true;

    const hasInput = !!opts.input;
    modal.input.hidden = !hasInput;
    if (hasInput) {
      modal.input.value = opts.input.value || '';
      modal.input.placeholder = opts.input.placeholder || '';
    }

    modal.root.hidden = false;
    // 刪除這類危險動作，預設停在「取消」，避免不小心按 Enter 就刪掉
    setTimeout(() => (hasInput ? modal.input : opts.danger ? modal.cancel : modal.ok).focus(), 30);

    const submit = () => {
      if (hasInput) {
        const value = modal.input.value;
        const err = opts.input.validate ? opts.input.validate(value) : null;
        if (err) {
          modal.error.textContent = err;
          modal.error.hidden = false;
          modal.input.focus();
          return;
        }
        finish(value.trim());
      } else {
        finish(true);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') finish(null);
      else if (e.key === 'Enter' && !e.isComposing && (hasInput || !opts.danger)) { e.preventDefault(); submit(); }
    };
    const onBackdrop = (e) => { if (e.target === modal.root) finish(null); };
    const onInput = () => { modal.error.hidden = true; };
    const onOk = () => submit();
    const onCancel = () => finish(null);

    function finish(result) {
      modal.root.hidden = true;
      modal.ok.removeEventListener('click', onOk);
      modal.cancel.removeEventListener('click', onCancel);
      modal.root.removeEventListener('click', onBackdrop);
      modal.input.removeEventListener('input', onInput);
      document.removeEventListener('keydown', onKey);
      closeModal = null;
      resolve(result);
    }

    modal.ok.addEventListener('click', onOk);
    modal.cancel.addEventListener('click', onCancel);
    modal.root.addEventListener('click', onBackdrop);
    modal.input.addEventListener('input', onInput);
    document.addEventListener('keydown', onKey);
    closeModal = finish;
  });
}

// ---------- 芝麻街名字清單 ----------

const AVATAR_COLORS = ['#e8453c', '#2f7de1', '#f2b705', '#2fae66', '#8e5bd6', '#f07c2a', '#1fb5b0', '#e04f9b'];

function avatarColor(id) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

function bookProgress(id) {
  const c = loadCollection(id);
  const got = Array.isArray(c.current) ? c.current.length : 0;
  const done = Array.isArray(c.books) ? c.books.length : 0;
  return { got, done };
}

function renderNames() {
  const list = $('#name-list');
  const players = loadPlayers();
  list.replaceChildren();
  $('#names-empty').hidden = players.length > 0;

  for (const p of players) {
    const li = document.createElement('li');
    li.className = 'name-row';

    const main = document.createElement('button');
    main.className = 'name-main';
    main.addEventListener('click', () => go(`#/sesame/${encodeURIComponent(p.id)}`));

    const avatar = document.createElement('span');
    avatar.className = 'avatar';
    avatar.style.background = avatarColor(p.id);
    avatar.textContent = [...p.name][0] || '?';

    const text = document.createElement('span');
    text.className = 'name-text';
    const nm = document.createElement('span');
    nm.className = 'name-label';
    nm.textContent = p.name;
    const prog = document.createElement('span');
    prog.className = 'name-progress';
    const { got, done } = bookProgress(p.id);
    prog.textContent = `收集冊 ${got}/${SESAME_BOOK_SIZE}` + (done ? `・已集滿 ${done} 本` : '');
    text.append(nm, prog);

    main.append(avatar, text);

    const edit = document.createElement('button');
    edit.className = 'icon-btn';
    edit.textContent = '✏️';
    edit.setAttribute('aria-label', `修改「${p.name}」`);
    edit.title = '改名';
    edit.addEventListener('click', () => onRename(p));

    const del = document.createElement('button');
    del.className = 'icon-btn';
    del.textContent = '🗑️';
    del.setAttribute('aria-label', `刪除「${p.name}」`);
    del.title = '刪除';
    del.addEventListener('click', () => onDelete(p));

    li.append(main, edit, del);
    list.append(li);
  }
}

async function onAdd() {
  const name = await openModal({
    title: '新增名字',
    okText: '新增',
    input: { placeholder: `最多 ${NAME_MAX} 個字`, validate: (v) => validateName(v) },
  });
  if (name === null) return;
  addPlayer(name);
  renderNames();
}

async function onRename(p) {
  const name = await openModal({
    title: '修改名字',
    okText: '儲存',
    input: { value: p.name, placeholder: `最多 ${NAME_MAX} 個字`, validate: (v) => validateName(v, p.id) },
  });
  if (name === null || name === p.name) return;
  renamePlayer(p.id, name);
  renderNames();
}

async function onDelete(p) {
  const { got, done } = bookProgress(p.id);
  const extra = done ? `，以及已集滿的 ${done} 本` : '';
  const ok = await openModal({
    title: `刪除「${p.name}」？`,
    text: `這個名字的收集冊（目前 ${got}/${SESAME_BOOK_SIZE}${extra}）也會一起刪掉，刪除後無法復原。`,
    okText: '刪除',
    danger: true,
  });
  if (!ok) return;
  deletePlayer(p.id);
  renderNames();
}

$('#btn-add-name').addEventListener('click', onAdd);

// ---------- 啟動 ----------

if (!storageWorks()) {
  // 無痕模式等情況下瀏覽器不能存資料，提醒一下
  const warn = document.createElement('div');
  warn.className = 'storage-warning';
  warn.textContent = '注意：這個瀏覽器目前無法儲存資料（可能是無痕模式），名字和收集冊關掉後會不見。';
  document.body.prepend(warn);
}

$('#app-version').textContent = APP_VERSION;
route();

// ---------- 離線快取和自動更新 ----------
// 手機「加到主畫面」後沒有網路也能玩；有網路時，打開或切回遊戲就檢查新版，有的話自動換上。
var pendingReload = false;

function reloadForUpdate() {
  const playing = machine && (machine.isBusy() || machine.hasCoin() || leavingMachine);
  if (playing || !screens.machine.hidden) {
    pendingReload = true;    // 在機台畫面：等回到封面或名字清單再換
    return;
  }
  location.reload();
}

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // 第一次安裝不用重新載入；之後換成新版才重新載入
    if (!hadController || reloading) return;
    reloading = true;
    reloadForUpdate();
  });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
    const check = () => { if (navigator.onLine) reg.update().catch(() => {}); };
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
    window.addEventListener('online', check);
    window.addEventListener('pageshow', (e) => { if (e.persisted) check(); });
    setInterval(check, 30 * 60 * 1000);
  }).catch(() => {});
}
