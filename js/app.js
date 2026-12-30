import { TILES, COLOR_GROUPS, PLAYER_STYLES, JAIL_FINE, MAX_PLAYERS } from './data.js';
import {
  createInitialState,
  currentPlayer,
  getPlayer,
  performRoll,
  performBuy,
  performPassBuy,
  startAuction,
  needsAuctionAutoFold,
  placeAuctionBid,
  foldAuction,
  performBuild,
  performSellHouse,
  performMortgage,
  performRedeem,
  performPayJail,
  performUseJailCard,
  performTradeOffer,
  performTradeRespond,
  declareBankruptcy,
  advanceTurn,
  dismissCard,
  getBuildableTiles,
  getSellableTiles,
  getMortgageableTiles,
  getRedeemableTiles,
  getOwnedTiles,
} from './engine.js';
import {
  SVG_ICONS,
  MODE_ART,
  makeHomeHeroSVG,
  makePawnSVG,
  makeCashSVG,
  makeTreeSVG,
  makeAvatarSVG,
  buildDiceCubeHTML,
  setDieFace,
  animateDice3D,
  PawnLayer,
  animateCardDraw,
  animateCashBills,
  showFloatingBanner,
  showCenterNotice,
  animateCashCounter,
  burstParticles,
  launchVictoryConfetti,
} from './fx.js';
import { NetManager } from './net.js';
import { fairInt } from './rng.js';
import { sfx } from './sound.js';
import { checkForUpdate, applyUpdate, fetchLocalManifest, isAndroidApp } from './updater.js';

const $ = (id) => document.getElementById(id);

let state = null;
let lastCashById = new Map();
let boardMode = null; // null | 'build' | 'sell' | 'mortgage' | 'redeem'
let isAnimating = false;
let botTimer = null;
let savedBadgeTimer = null;
let localProfileName = 'Shubh';
let localSetup = { mode: 'local', count: 2, players: [] };
let availableUpdate = null;

try {
  const savedName = localStorage.getItem('biz_player_name');
  if (savedName) localProfileName = savedName;
} catch {}

// Initialize persistent 3D Pawn overlay + 3D dice cubes + vector lawn art
const pawnLayer = new PawnLayer($('board'), $('pawn-overlay'));
$('dice-pair').innerHTML = buildDiceCubeHTML('die1') + buildDiceCubeHTML('die2');
setDieFace($('die1'), 1);
setDieFace($('die2'), 6);
$('deck-chest-inner').insertAdjacentHTML('afterbegin', SVG_ICONS.chestWhite);
$('deck-chance-inner').insertAdjacentHTML('afterbegin', SVG_ICONS.chanceWhite);
$('btn-open-log-multi').innerHTML = SVG_ICONS.notepad;
for (let i = 1; i <= 5; i++) {
  $(`tree-${i}`).innerHTML = makeTreeSVG(i - 1);
}
$('home-avatar').innerHTML = makeAvatarSVG(0);
$('home-hero-svg').innerHTML = makeHomeHeroSVG();
$('btn-home-groups').innerHTML = SVG_ICONS.friendsIcon;
$('home-gear-icon').innerHTML = SVG_ICONS.gearIcon;
$('mode-art-cpu').innerHTML = MODE_ART.cpu;
$('mode-art-local').innerHTML = MODE_ART.local;
$('mode-art-online').innerHTML = MODE_ART.online;
$('mode-art-friends').innerHTML = MODE_ART.friends;

// ===== NETWORK (PeerJS up to 7 players) =====
const net = new NetManager({
  onLobbyUpdate: (players, roomCode, isHost) => {
    renderOnlineLobby(players, roomCode, isHost);
  },
  onStateUpdate: async (newState, events) => {
    const prevCash = captureCashMap(state);
    state = newState;
    showScreen('game');
    if (events?.length) {
      await handleEvents(events, prevCash);
    } else {
      renderGame();
      checkPendingPopups();
    }
  },
  onAction: (actorId, action, payload) => {
    if (!state || !net.isHost) return;
    handleIntent(actorId, action, payload);
  },
  onStatus: (msg) => {
    $('online-status').textContent = msg;
  },
  onError: (msg) => {
    toast(msg);
    $('online-status').textContent = '⚠ ' + msg;
  },
});

function captureCashMap(s) {
  const m = new Map();
  if (s?.players) s.players.forEach((p) => m.set(p.id, p.cash));
  return m;
}

function getPlayerCardEl(pid) {
  return document.querySelector(`.player-card[data-pid="${pid}"]`);
}

// ===== HELPERS =====
function showScreen(name) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
  $('screen-' + name).classList.add('active');
  if (name === 'home') refreshResumeButton();
  if (name === 'game' && state) {
    requestAnimationFrame(() => pawnLayer.syncInstant(state, currentPlayer(state)?.id));
  }
}

function refreshResumeButton() {
  try {
    const raw = localStorage.getItem('biz_autosave');
    const saved = raw ? JSON.parse(raw) : null;
    const valid = saved && saved.players?.length >= 2 && saved.phase !== 'gameover';
    $('btn-resume-save').classList.toggle('hidden', !valid);
  } catch {
    $('btn-resume-save').classList.add('hidden');
  }
}

let toastTimer = null;
function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
}

function flashSavedBadge() {
  const el = $('saved-badge');
  if (!el) return;
  el.textContent = 'Game Saved!';
  clearTimeout(savedBadgeTimer);
  savedBadgeTimer = setTimeout(() => { el.textContent = ''; }, 1800);
}

let peekCleanup = null;
function attachPeekHandler(btn) {
  if (peekCleanup) { peekCleanup(); peekCleanup = null; }
  if (!btn) return;
  const overlay = $('modal-overlay');
  const pill = $('peek-pill');
  const startPeek = (e) => {
    e.preventDefault();
    overlay.classList.add('peeking');
    pill?.classList.remove('hidden');
  };
  const endPeek = () => {
    overlay.classList.remove('peeking');
    pill?.classList.add('hidden');
  };
  btn.addEventListener('pointerdown', startPeek);
  btn.addEventListener('touchstart', startPeek, { passive: false });
  window.addEventListener('pointerup', endPeek);
  window.addEventListener('pointercancel', endPeek);
  window.addEventListener('touchend', endPeek);
  window.addEventListener('touchcancel', endPeek);
  window.addEventListener('blur', endPeek);
  peekCleanup = () => {
    endPeek();
    btn.removeEventListener('pointerdown', startPeek);
    btn.removeEventListener('touchstart', startPeek);
    window.removeEventListener('pointerup', endPeek);
    window.removeEventListener('pointercancel', endPeek);
    window.removeEventListener('touchend', endPeek);
    window.removeEventListener('touchcancel', endPeek);
    window.removeEventListener('blur', endPeek);
  };
}

function peekButtonHTML() {
  return `<button type="button" class="peek-btn" id="btn-peek-map">👁 HOLD TO VIEW MAP</button>`;
}

function openModal(html, borderColor = '#ef6c00', extraClass = '') {
  if (peekCleanup) { peekCleanup(); peekCleanup = null; }
  const box = $('modal-box');
  box.className = 'modal-box' + (extraClass ? ' ' + extraClass : '');
  box.style.borderColor = borderColor;
  box.innerHTML = html;
  $('modal-overlay').classList.remove('hidden', 'peeking');
  const peekBtn = $('btn-peek-map');
  if (peekBtn) attachPeekHandler(peekBtn);
}

function closeModal() {
  if (peekCleanup) { peekCleanup(); peekCleanup = null; }
  $('modal-overlay').classList.remove('peeking');
  $('modal-overlay').classList.add('hidden');
  $('peek-pill')?.classList.add('hidden');
}

$('modal-overlay').addEventListener('click', (e) => {
  if (e.target === $('modal-overlay') && !$('modal-overlay').classList.contains('peeking')) {
    if (state?.phase === 'auction' || (state?.phase === 'buy' && state?.pendingBuy != null)) return;
    closeModal();
  }
});

function myControlledPlayerId() {
  if (!state) return null;
  if (state.mode === 'online') return net.myPlayerId;
  return currentPlayer(state)?.id || null;
}

function canActNow() {
  if (!state || isAnimating) return false;
  const cp = currentPlayer(state);
  if (!cp || cp.bankrupt) return false;
  if (state.mode === 'online') return cp.id === net.myPlayerId;
  return !cp.isBot;
}

function dispatch(action, payload = {}) {
  sfx.click();
  if (!state) return;
  if (state.mode === 'online' && !net.isHost) {
    net.sendAction(action, payload);
    return;
  }
  const actor = state.mode === 'online' ? net.myPlayerId : currentPlayer(state)?.id;
  handleIntent(actor, action, payload);
}

// Authoritative action processor (runs locally OR on online host)
function handleIntent(actorId, action, payload = {}) {
  if (!state) return;
  const prevCash = captureCashMap(state);
  const cp = currentPlayer(state);
  const events = [];

  if (action === 'ROLL') {
    if (cp.id !== actorId || state.phase !== 'roll') return;
    events.push(...performRoll(state));
  } else if (action === 'BUY') {
    if (cp.id !== actorId) return;
    const tid = state.pendingBuy;
    if (performBuy(state)) events.push({ type: 'buy', tileId: tid, playerId: actorId });
  } else if (action === 'PASS') {
    if (cp.id !== actorId) return;
    performPassBuy(state);
  } else if (action === 'START_AUCTION') {
    if (cp.id !== actorId) return;
    startAuction(state);
  } else if (action === 'AUCTION_BID') {
    if (placeAuctionBid(state, actorId, payload.amount)) sfx.bid();
  } else if (action === 'AUCTION_FOLD') {
    const hadAuc = state.auction;
    foldAuction(state, actorId);
    if (hadAuc && !state.auction && state.lastBought) {
      events.push({ type: 'buy', tileId: state.lastBought.tileId, playerId: state.lastBought.playerId });
    }
  } else if (action === 'AUCTION_AUTO_FOLD') {
    const af = needsAuctionAutoFold(state);
    if (!af || af.player.id !== actorId) return;
    const hadAuc = state.auction;
    foldAuction(state, actorId, { auto: true, reason: af.reason });
    events.push({ type: 'notice', text: `${af.player.name} auto-folded (${af.reason})`, tone: 'bad' });
    if (hadAuc && !state.auction && state.lastBought) {
      events.push({ type: 'buy', tileId: state.lastBought.tileId, playerId: state.lastBought.playerId });
    }
  } else if (action === 'DISMISS_BOUGHT') {
    state.lastBought = null;
  } else if (action === 'PAY_JAIL') {
    if (cp.id !== actorId) return;
    if (performPayJail(state)) events.push({ type: 'pay', playerId: actorId, amount: JAIL_FINE });
  } else if (action === 'USE_JAIL_CARD') {
    if (cp.id !== actorId) return;
    performUseJailCard(state);
  } else if (action === 'BUILD') {
    if (performBuild(state, payload.tileId, actorId)) {
      events.push({ type: 'build', tileId: payload.tileId, playerId: actorId });
    }
  } else if (action === 'SELL') {
    if (performSellHouse(state, payload.tileId, actorId)) events.push({ type: 'cash', playerId: actorId });
  } else if (action === 'MORTGAGE') {
    if (performMortgage(state, payload.tileId, actorId)) events.push({ type: 'cash', playerId: actorId });
  } else if (action === 'REDEEM') {
    if (performRedeem(state, payload.tileId, actorId)) events.push({ type: 'pay', playerId: actorId });
  } else if (action === 'TRADE_OFFER') {
    performTradeOffer(state, { ...payload, fromId: actorId });
  } else if (action === 'TRADE_RESPOND') {
    if (state.pendingTrade?.toId === actorId) {
      performTradeRespond(state, !!payload.accept);
    }
  } else if (action === 'BANKRUPT') {
    if (state.pendingDebt?.playerId === actorId || cp.id === actorId) {
      declareBankruptcy(state, actorId);
    }
  } else if (action === 'END_TURN') {
    if (cp.id !== actorId) return;
    if (!advanceTurn(state)) {
      toast('Cash is negative! Sell, mortgage, or trade to reach ₹0+ first.');
      return;
    }
  } else if (action === 'DISMISS_CARD') {
    dismissCard(state);
  }

  if (state.mode === 'online' && net.isHost) {
    net.broadcastState(state, events);
  }

  const hasSeqAnim = events.some((e) => e.type === 'dice' || e.type === 'move' || e.type === 'jailMove' || e.type === 'card');
  if (hasSeqAnim) {
    handleEvents(events, prevCash);
  } else {
    handleEvents(events, prevCash);
  }
}

// ===== SEQUENTIAL READABLE 60FPS ANIMATION PIPELINE =====
function pauseCardForReading(deck, text) {
  return new Promise((resolve) => {
    const isChance = deck === 'chance';
    const cp = currentPlayer(state);
    const isBot = state?.mode !== 'online' && !!cp?.isBot;
    openModal(`
      <div class="modal-title">${isChance ? 'CHANCE' : 'COMMUNITY CHEST'}</div>
      <div class="card-inner-frame ${isChance ? '' : 'chest'}">
        <div class="card-inner-title">${isChance ? 'CHANCE' : 'COMMUNITY CHEST'}</div>
        <div class="card-inner-text">${text}</div>
      </div>
      <button class="modal-close" id="btn-card-ok">OK</button>
    `, '#f07600', 'cream');
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      closeModal();
      if (state) state.pendingCard = null;
      resolve();
    };
    const okBtn = $('btn-card-ok');
    if (okBtn) okBtn.onclick = finish;
    // Give bots & remote online viewers a generous pause to read the card before the pawn moves
    const autoRead = isBot || (state?.mode === 'online' && cp?.id !== net.myPlayerId);
    if (autoRead) setTimeout(finish, 2900);
  });
}

async function handleEvents(events = [], prevCash = null) {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  isAnimating = events.some((e) => e.type === 'dice' || e.type === 'move' || e.type === 'jailMove' || e.type === 'card' || e.type === 'notice');

  for (const ev of events) {
    if (ev.type === 'dice') {
      await animateDice3D(ev.roll.die1, ev.roll.die2, ev.roll.isDouble);
    } else if (ev.type === 'move') {
      await pawnLayer.hopPath(state, ev.playerId, ev.from, ev.to);
    } else if (ev.type === 'jailMove') {
      await pawnLayer.hopPath(state, ev.playerId, ev.from, 10, { directJail: true });
    } else if (ev.type === 'card') {
      await animateCardDraw(ev.deck, ev.text);
      await pauseCardForReading(ev.deck, ev.text);
      await wait(240);
    } else if (ev.type === 'notice') {
      await showCenterNotice(ev.text, ev.tone || 'info', 1850);
    } else if (ev.type === 'buy') {
      sfx.buy();
      const tileEl = $('board').querySelector(`[data-tid="${ev.tileId}"]`);
      const owner = getPlayer(state, ev.playerId);
      if (tileEl) burstParticles(tileEl, [owner?.color || '#69f0ae', '#ffeb3b', '#ffffff'], 16);
      await wait(260);
    } else if (ev.type === 'build') {
      sfx.build();
      const tileEl = $('board').querySelector(`[data-tid="${ev.tileId}"]`);
      if (tileEl) burstParticles(tileEl, ['#69f0ae', '#ffeb3b', '#fff'], 12);
      await wait(280);
    } else if (ev.type === 'passGo') {
      sfx.cash();
      const goEl = $('board').querySelector('[data-tid="0"]');
      const cardEl = getPlayerCardEl(ev.playerId);
      if (goEl && cardEl) animateCashBills(goEl, cardEl, 5);
      await showCenterNotice(`Passed GO! Collected +₹${ev.amount}`, 'good', 1500);
    } else if (ev.type === 'pay') {
      sfx.pay();
      const fromEl = getPlayerCardEl(ev.playerId);
      const toEl = ev.to ? getPlayerCardEl(ev.to) : document.querySelector('.center');
      if (fromEl && toEl) animateCashBills(fromEl, toEl, 5);
      await wait(650);
    } else if (ev.type === 'cash') {
      sfx.cash();
      const toEl = getPlayerCardEl(ev.playerId);
      const center = document.querySelector('.center');
      if (center && toEl) animateCashBills(center, toEl, 4);
      await wait(580);
    }
  }

  isAnimating = false;
  if (state?.phase === 'gameover') {
    sfx.win();
    launchVictoryConfetti();
  }

  renderGame(prevCash);
  checkPendingPopups();
  scheduleBotIfNeeded();
}

// ===== BOARD BUILDING (Exact 40 tiles with crisp SVG icons) =====
function tileGridPos(id) {
  if (id === 0)  return { col: 11, row: 11, side: 'corner' };
  if (id < 10)   return { col: 11 - id, row: 11, side: 'bottom' };
  if (id === 10) return { col: 1,  row: 11, side: 'corner' };
  if (id < 20)   return { col: 1,  row: 11 - (id - 10), side: 'left' };
  if (id === 20) return { col: 1,  row: 1,  side: 'corner' };
  if (id < 30)   return { col: 1 + (id - 20), row: 1, side: 'top' };
  if (id === 30) return { col: 11, row: 1,  side: 'corner' };
  return { col: 11, row: 1 + (id - 30), side: 'right' };
}

function buildBoardDOM() {
  const board = $('board');
  board.querySelectorAll('.tile, .corner').forEach((n) => n.remove());

  for (const t of TILES) {
    const pos = tileGridPos(t.id);
    const el = document.createElement('div');
    el.dataset.tid = t.id;
    el.style.gridColumn = pos.col;
    el.style.gridRow = pos.row;

    const isVert = pos.side === 'top' || pos.side === 'bottom';

    if (t.type === 'go') {
      el.className = 'corner corner-go';
      el.innerHTML = `<span class="go-label">GO</span><div class="go-diamond">${SVG_ICONS.goArrow}</div>`;
    } else if (t.type === 'jail') {
      el.className = 'corner corner-jail';
      el.innerHTML = `<span class="jv-text">JUST VISITING</span><div class="jail-box"><div class="jail-inner"><span>IN</span>${SVG_ICONS.jailBars}<span>JAIL</span></div></div>`;
    } else if (t.type === 'parking') {
      el.className = 'corner corner-fp';
      el.innerHTML = `<div class="fp-inner"><span>FREE</span>${SVG_ICONS.parkingCar}<span>PARKING</span></div>`;
    } else if (t.type === 'gotojail') {
      el.className = 'corner corner-gtj';
      el.innerHTML = `<div class="gtj-inner"><span>GO TO</span>${SVG_ICONS.handcuffs}<span>JAIL</span></div>`;
    } else if (t.type === 'property') {
      const grp = COLOR_GROUPS[t.group];
      el.className = `tile ${pos.side}`;
      const isBhu = t.id === 3;
      const textCls = isVert ? 'v-text' : 'h-text';
      el.innerHTML = `
        <div class="color-bar ${grp.css}" data-band="${t.id}"></div>
        <div class="${textCls}">
          <span class="price">₹ ${t.price}</span>
          <span class="name${isBhu ? ' bhu' : ''}">${t.shortName.replace(/\n/g, '')}</span>
        </div>`;
    } else if (t.type === 'station') {
      el.className = `tile ${pos.side} no-bar`;
      const iconHTML = `<div class="${isVert ? 'v-icon' : 'h-icon'}">${SVG_ICONS.train}</div>`;
      const textHTML = `<div class="${isVert ? 'v-text' : 'h-text'}"><span class="price">₹ ${t.price}</span><span class="name">STATION</span></div>`;
      el.innerHTML = (pos.side === 'top' || pos.side === 'left') ? textHTML + iconHTML : iconHTML + textHTML;
    } else if (t.type === 'utility') {
      el.className = `tile ${pos.side} no-bar`;
      const ico = t.icon === 'bulb' ? SVG_ICONS.bulb : SVG_ICONS.water;
      const iconHTML = `<div class="${isVert ? 'v-icon' : 'h-icon'}">${ico}</div>`;
      const textHTML = `<div class="${isVert ? 'v-text' : 'h-text'}"><span class="price">₹ ${t.price}</span><span class="name">${t.shortName}</span></div>`;
      el.innerHTML = (pos.side === 'top' || pos.side === 'left') ? textHTML + iconHTML : iconHTML + textHTML;
    } else if (t.type === 'chance') {
      el.className = `tile ${pos.side} no-bar`;
      const iconHTML = `<div class="${isVert ? 'v-icon' : 'h-icon'}">${SVG_ICONS.chance}</div>`;
      const textHTML = `<div class="${isVert ? 'v-text' : 'h-text'}"><span class="special${isVert ? '' : ' sm'}">CHANCE</span></div>`;
      el.innerHTML = (pos.side === 'top' || pos.side === 'left') ? textHTML + iconHTML : iconHTML + textHTML;
    } else if (t.type === 'chest') {
      el.className = `tile ${pos.side} no-bar`;
      const iconHTML = `<div class="${isVert ? 'v-icon' : 'h-icon'}">${SVG_ICONS.chest}</div>`;
      const textHTML = `<div class="${isVert ? 'v-text' : 'h-text'}"><span class="special${isVert ? '' : ' sm'}">CHEST</span></div>`;
      el.innerHTML = (pos.side === 'top' || pos.side === 'left') ? textHTML + iconHTML : iconHTML + textHTML;
    } else if (t.type === 'tax') {
      el.className = `tile ${pos.side} no-bar`;
      const iconHTML = `<div class="${isVert ? 'v-icon' : 'h-icon'}">${SVG_ICONS.taxBag}</div>`;
      const textHTML = `<div class="${isVert ? 'v-text' : 'h-text'}"><span class="price tax">PAY ₹ ${t.amount}</span><span class="name">${t.shortName}</span></div>`;
      el.innerHTML = (pos.side === 'top' || pos.side === 'left') ? textHTML + iconHTML : iconHTML + textHTML;
    }

    el.addEventListener('click', () => onTileClick(t.id));
    board.appendChild(el);
  }
}

function getHighlightedTiles() {
  if (!state || !boardMode) return [];
  const pid = state.mode === 'online' ? net.myPlayerId : currentPlayer(state)?.id;
  if (!pid) return [];
  if (boardMode === 'build') return getBuildableTiles(state, pid);
  if (boardMode === 'sell') return getSellableTiles(state, pid);
  if (boardMode === 'mortgage') return getMortgageableTiles(state, pid);
  if (boardMode === 'redeem') return getRedeemableTiles(state, pid);
  return [];
}

function onTileClick(tileId) {
  sfx.click();
  if (boardMode && state) {
    const allowed = getHighlightedTiles();
    if (!allowed.includes(tileId)) {
      toast('Not eligible for ' + boardMode.toUpperCase());
      return;
    }
    if (boardMode === 'build') dispatch('BUILD', { tileId });
    else if (boardMode === 'sell') dispatch('SELL', { tileId });
    else if (boardMode === 'mortgage') dispatch('MORTGAGE', { tileId });
    else if (boardMode === 'redeem') dispatch('REDEEM', { tileId });
    return;
  }
  showTileDeed(tileId);
}

// ===== GAME RENDERING (preserves smooth counter roll-ups & persistent pawns) =====
function renderGame(prevCashMap = null) {
  if (!state) return;
  const highlights = getHighlightedTiles();
  const cp = currentPlayer(state);
  const board = $('board');

  // Highlight active action button when in a board mode
  ['build', 'sell', 'mortgage', 'redeem'].forEach((m) => {
    $(`btn-${m}`)?.classList.toggle('mode-on', boardMode === m);
  });

  // Update tiles: owner flag + bar, houses/hotel, mortgaged stamp, highlight
  for (const t of TILES) {
    const el = board.querySelector(`[data-tid="${t.id}"]`);
    if (!el) continue;

    el.classList.toggle('highlighted', highlights.includes(t.id));
    const prop = state.properties[t.id];
    el.classList.toggle('mortgaged', !!prop?.mortgaged);

    let bar = el.querySelector('.owner-bar');
    let flag = el.querySelector('.owner-flag');
    if (prop?.owner) {
      const owner = getPlayer(state, prop.owner);
      if (!bar) {
        bar = document.createElement('div');
        bar.className = 'owner-bar';
        el.appendChild(bar);
      }
      bar.style.background = owner?.color || '#164273';
      if (!prop.houses) {
        if (!flag) {
          flag = document.createElement('div');
          flag.className = 'owner-flag';
          el.appendChild(flag);
        }
        flag.style.background = owner?.color || '#164273';
      } else {
        flag?.remove();
      }
    } else {
      bar?.remove();
      flag?.remove();
    }

    // Mortgage red circular stamp
    let mBadge = el.querySelector('.mortgage-badge');
    if (prop?.mortgaged && !mBadge) {
      mBadge = document.createElement('div');
      mBadge.className = 'mortgage-badge';
      mBadge.innerHTML = SVG_ICONS.mortgageStamp;
      el.appendChild(mBadge);
    } else if (!prop?.mortgaged && mBadge) {
      mBadge.remove();
    }

    // Houses / Hotel pips
    const band = el.querySelector(`[data-band="${t.id}"]`);
    if (band) {
      const desired = prop?.houses === 5 ? 5 : (prop?.houses || 0);
      if (Number(band.dataset.houses || 0) !== desired) {
        band.dataset.houses = String(desired);
        band.innerHTML = desired === 5
          ? '<span class="hotel-pip"></span>'
          : '<span class="house-pip"></span>'.repeat(desired);
      }
    }
  }

  // Mode banner
  if (boardMode) {
    $('mode-banner').classList.remove('hidden');
    $('mode-banner-text').textContent = `${boardMode.toUpperCase()}: Tap highlighted land (${highlights.length} available)`;
  } else {
    $('mode-banner').classList.add('hidden');
  }

  // Players row (exact 2-player cqw layout with centered dark navy notepad box)
  const pg = $('players-grid');
  pg.innerHTML = '';
  const isTwo = state.players.length === 2;
  pg.classList.toggle('multi', !isTwo);
  $('btn-open-log-multi')?.classList.toggle('hidden', isTwo);

  state.players.forEach((p, idx) => {
    const isAct = cp?.id === p.id;
    const isNeg = p.cash < 0 && !p.bankrupt;
    const card = document.createElement('div');
    card.className = 'player-card ' + (isAct ? 'active' : 'inactive') + (p.bankrupt ? ' bankrupt' : '') + (isNeg ? ' is-negative' : '');
    card.dataset.pid = p.id;
    const oldVal = prevCashMap?.has(p.id) ? prevCashMap.get(p.id) : (lastCashById.get(p.id) ?? p.cash);
    const fmt = (v) => (v < 0 ? `-₹ ${Math.abs(v)}` : `₹ ${v}`);
    card.innerHTML = `
      <div class="avatar">${makeAvatarSVG(idx)}</div>
      <div class="p-info">
        <div class="p-top">
          ${makePawnSVG(p.color)}
          <div class="name-badge" style="background:${p.color}">${p.name}${p.inJail ? ' 🔒' : ''}</div>
        </div>
        <div class="p-money">
          ${makeCashSVG()}
          <span class="amount${oldVal < 0 ? ' neg-cash' : ''}" data-amt="${p.id}">${fmt(oldVal)}</span>
        </div>
      </div>`;
    card.addEventListener('click', () => showPlayerInfo(p.id, idx));
    pg.appendChild(card);

    if (oldVal !== p.cash) {
      const amtEl = card.querySelector(`[data-amt="${p.id}"]`);
      animateCashCounter(amtEl, oldVal, p.cash, 880);
      const diff = p.cash - oldVal;
      showFloatingBanner(card, (diff > 0 ? '+₹' : '-₹') + Math.abs(diff), diff > 0 ? '#69f0ae' : '#ff2e3b');
    }

    if (isTwo && idx === 0) {
      const notes = document.createElement('button');
      notes.className = 'notepad-box';
      notes.title = 'Recent Events';
      notes.innerHTML = SVG_ICONS.notepad;
      notes.addEventListener('click', showFairnessModal);
      pg.appendChild(notes);
    }
  });

  lastCashById = captureCashMap(state);

  // Sync floating 3D SVG pawns smoothly
  if (!isAnimating) {
    pawnLayer.syncInstant(state, cp?.id);
    if (state.lastDice) {
      setDieFace($('die1'), state.lastDice.die1);
      setDieFace($('die2'), state.lastDice.die2);
    }
  }

  renderControls();
}

function renderControls() {
  if (!state) return;
  const cp = currentPlayer(state);
  const canAct = canActNow();
  const prompt = $('turn-prompt');
  const btns = $('turn-buttons');
  const diceBox = $('dice-box');
  btns.innerHTML = '';
  diceBox.classList.remove('ready');

  if (state.phase === 'gameover') {
    const w = getPlayer(state, state.winnerId);
    prompt.textContent = `🏆 ${w?.name || 'Winner'} won the game!`;
    btns.innerHTML = `<button class="act-btn roll" id="btn-go-home">BACK TO MENU</button>`;
    $('btn-go-home').onclick = () => {
      try { localStorage.removeItem('biz_autosave'); } catch {}
      net.destroy();
      state = null;
      pawnLayer.syncInstant(null);
      showScreen('home');
    };
    return;
  }

  if (state.phase === 'debt' && state.pendingDebt) {
    const d = state.pendingDebt;
    const debtor = getPlayer(state, d.playerId);
    prompt.textContent = `${debtor.name} owes ₹${d.amount} (${d.reason})`;
    if (d.playerId === myControlledPlayerId()) {
      btns.innerHTML = `<button class="act-btn pass" id="btn-bankrupt">Declare Bankruptcy</button>`;
      $('btn-bankrupt').onclick = () => dispatch('BANKRUPT');
    }
    return;
  }

  // Negative balance recovery blocker: must reach ₹0 or above before playing next chance / ending turn!
  if (cp && cp.cash < 0 && !cp.bankrupt) {
    const alert = document.createElement('div');
    alert.className = 'neg-alert';
    alert.textContent = `⚠ ${cp.name} has -₹${Math.abs(cp.cash)}! Sell, mortgage, or trade to reach ₹0+`;
    prompt.textContent = '';
    btns.appendChild(alert);
    if (canAct) {
      const bkBtn = document.createElement('button');
      bkBtn.className = 'act-btn pass';
      bkBtn.textContent = 'DECLARE BANKRUPTCY';
      bkBtn.onclick = () => dispatch('BANKRUPT');
      btns.appendChild(bkBtn);
    }
    return;
  }

  if (!canAct) {
    prompt.textContent = cp?.isBot ? `${cp.name} (CPU) is thinking...` : `Waiting for ${cp?.name}...`;
    return;
  }

  if (state.phase === 'roll') {
    diceBox.classList.add('ready');
    if (cp.inJail) {
      const attempt = cp.jailTurns + 1;
      prompt.textContent = `IN JAIL — Choose an option (Attempt ${attempt}/3)`;

      const payBtn = document.createElement('button');
      payBtn.className = 'act-btn jail';
      payBtn.textContent = `1. PAY ₹${JAIL_FINE}`;
      payBtn.onclick = () => dispatch('PAY_JAIL');

      const cardBtn = document.createElement('button');
      cardBtn.className = 'act-btn end';
      cardBtn.textContent = `2. FREE CARD (${cp.jailCards})`;
      cardBtn.disabled = cp.jailCards <= 0;
      if (cp.jailCards <= 0) cardBtn.style.opacity = '0.45';
      cardBtn.onclick = () => { if (cp.jailCards > 0) dispatch('USE_JAIL_CARD'); };

      const dblBtn = document.createElement('button');
      dblBtn.className = 'act-btn roll';
      dblBtn.textContent = `3. ROLL DOUBLE (${attempt}/3)`;
      dblBtn.onclick = () => dispatch('ROLL');

      btns.append(payBtn, cardBtn, dblBtn);
    } else {
      prompt.textContent = 'Tap the dice to roll';
    }
  } else if (state.phase === 'buy' && state.pendingBuy != null) {
    prompt.textContent = 'Make a decision';
    const vBtn = document.createElement('button');
    vBtn.className = 'act-btn buy';
    vBtn.textContent = 'FOR SALE';
    vBtn.onclick = () => showForSaleModal(state.pendingBuy);
    btns.appendChild(vBtn);
  } else if (state.phase === 'auction' && state.auction) {
    const a = state.auction;
    const bidder = getPlayer(state, a.activeIds[a.bidderIdx]);
    prompt.textContent = `Auction: ${bidder?.name || '...'} is bidding...`;
  } else if (state.phase === 'end') {
    const eBtn = document.createElement('button');
    eBtn.className = 'act-btn buy';
    eBtn.textContent = 'DONE';
    eBtn.onclick = () => { boardMode = null; dispatch('END_TURN'); };
    btns.appendChild(eBtn);
    prompt.textContent = 'Tap Done to end your turn';
  }
}

// ===== EMBEDDED MINI DEED + VIDEO-EXACT POPUPS =====
function buildMiniDeedHTML(tileId, priceBadge = false) {
  const t = TILES[tileId];
  if (!t) return '';
  if (t.type === 'property') {
    const hex = COLOR_GROUPS[t.group].hex;
    const h = SVG_ICONS.house;
    const ht = SVG_ICONS.hotel;
    return `<div class="mini-deed">
      <div class="mini-deed-head" style="background:${hex}">${t.name}</div>
      <div class="mini-deed-body">
        <div style="text-align:center;font-size:12px;margin-bottom:3px;">${priceBadge ? `<span style="background:#1fa314;color:#fff;padding:1px 4px;border-radius:3px;font-size:9px;margin-right:3px;">₹${t.price}</span>` : ''}RENT ₹ ${t.rents[0]}</div>
        <div class="mini-deed-row"><span>${h}</span><span>₹ ${t.rents[1]}</span></div>
        <div class="mini-deed-row"><span>${h}${h}</span><span>₹ ${t.rents[2]}</span></div>
        <div class="mini-deed-row"><span>${h}${h}${h}</span><span>₹ ${t.rents[3]}</span></div>
        <div class="mini-deed-row"><span>${h}${h}${h}${h}</span><span>₹ ${t.rents[4]}</span></div>
        <div class="mini-deed-row"><span>${ht}</span><span>₹ ${t.rents[5]}</span></div>
        <div style="text-align:center;font-size:8.5px;margin-top:3px;color:#555;">Build ₹${t.buildCost} · Mortgage ₹${t.mortgage}</div>
      </div>
    </div>`;
  }
  if (t.type === 'station') {
    return `<div class="mini-deed">
      <div class="mini-deed-head" style="background:#546e7a">${t.name}</div>
      <div class="mini-deed-body">
        <div style="text-align:center;font-size:12px;margin-bottom:4px;">RENT ₹ 25</div>
        <div class="mini-deed-row"><span>2 stations</span><span>₹ 50</span></div>
        <div class="mini-deed-row"><span>3 stations</span><span>₹ 100</span></div>
        <div class="mini-deed-row"><span>4 stations</span><span>₹ 200</span></div>
        <div style="text-align:center;font-size:8.5px;margin-top:4px;color:#555;">Mortgage ₹${t.mortgage}</div>
      </div>
    </div>`;
  }
  return `<div class="mini-deed">
    <div class="mini-deed-head" style="background:#0277bd">${t.name}</div>
    <div class="mini-deed-body" style="text-align:center;padding:8px 6px;">
      <div>1 owned: <b>4×</b> dice</div>
      <div style="margin-top:4px;">2 owned: <b>10×</b> dice</div>
      <div style="font-size:8.5px;margin-top:6px;color:#555;">Mortgage ₹${t.mortgage}</div>
    </div>
  </div>`;
}

let boughtTimer = null;
function showForSaleModal(tileId) {
  const t = TILES[tileId];
  const cp = currentPlayer(state);
  const canBuy = cp && cp.cash >= t.price;
  openModal(`
    <div class="modal-title">FOR SALE</div>
    <div class="popup-split">
      ${buildMiniDeedHTML(tileId)}
      <div class="popup-side">
        <div class="price-callout">FOR ₹ ${t.price}</div>
        <button class="auc-btn buy" id="fs-buy" ${canBuy ? '' : 'disabled style="opacity:0.5"'}>BUY</button>
        <button class="auc-btn red" id="fs-auc">AUCTION</button>
      </div>
    </div>
    ${peekButtonHTML()}
  `, '#f07600', 'cream');
  $('fs-buy').onclick = () => { if (canBuy) { closeModal(); dispatch('BUY'); } };
  $('fs-auc').onclick = () => { closeModal(); dispatch('START_AUCTION'); };
}

function showLandBoughtModal(lb) {
  const buyer = getPlayer(state, lb.playerId);
  if (!buyer) return;
  openModal(`
    <div class="modal-title">LAND BOUGHT</div>
    <div class="popup-split">
      ${buildMiniDeedHTML(lb.tileId)}
      <div class="popup-side">
        <div class="tag-bought">₹ ${lb.price}</div>
        <div style="width:42px;height:56px;">${makePawnSVG(buyer.color, 'bought-pawn')}</div>
        <div class="buyer-pill" style="background:${buyer.color}">${buyer.name}</div>
      </div>
    </div>
    <button class="modal-close" id="lb-ok" style="margin-top:10px;padding:7px;font-size:13px;">OK</button>
  `, '#f07600', 'cream');
  const finish = () => {
    clearTimeout(boughtTimer);
    if (state?.lastBought?.ts === lb.ts) {
      closeModal();
      state.lastBought = null;
      scheduleBotIfNeeded();
    }
  };
  $('lb-ok').onclick = finish;
  clearTimeout(boughtTimer);
  boughtTimer = setTimeout(finish, 3100);
}

function showAuctionModal() {
  const a = state?.auction;
  if (!a) return;
  const bidderId = a.activeIds[a.bidderIdx];
  const bidder = getPlayer(state, bidderId);
  if (!bidder) return;
  const minBid = a.highBid + 1;
  const canBid = bidder.cash >= minBid;
  const autoFoldInfo = needsAuctionAutoFold(state);
  const isSoleLeft = a.activeIds.length === 1 && !a.highBidderId;
  const isMyTurn = canBid && (state.mode === 'online' ? bidder.id === net.myPlayerId : !bidder.isBot);

  const histHtml = a.history.length
    ? a.history.map((h, i) => {
        if (h.folded) {
          return `<div class="bid-pill folded">${h.name}: ${h.auto ? 'AUTO-FOLD' : 'FOLDED'}${h.reason ? ` (${h.reason})` : ''}</div>`;
        }
        const isTop = h.playerId === a.highBidderId && h.amount === a.highBid;
        return `<div class="bid-pill ${isTop || i === 0 ? 'top' : ''}" ${isTop ? `style="background:${h.color}"` : ''}>${h.name} : ₹ ${h.amount}</div>`;
      }).join('')
    : '<div class="bid-pill">No bids yet</div>';

  const statusBanner = autoFoldInfo
    ? `<div class="autofold-banner">⚠ <b>${bidder.name}</b> auto-folding: ${autoFoldInfo.reason}</div>`
    : isSoleLeft && canBid
      ? `<div class="sole-bid-banner">Last bidder! Place 1 bid (min ₹${minBid}) to win.</div>`
      : '';

  openModal(`
    <div class="modal-title">AUCTION</div>
    <div class="popup-split" style="align-items:start;">
      ${buildMiniDeedHTML(a.tileId, true)}
      <div class="popup-side">
        <div style="font-size:12px;font-weight:900;color:${bidder.color}">${bidder.name} <span style="font-weight:700;color:#475569">${autoFoldInfo ? 'auto-folding...' : 'is bidding...'}</span></div>
        <div style="font-size:10.5px;font-weight:800;color:#1e4f85;">Cash: <span style="color:${bidder.cash <= 0 ? '#d32f2f' : '#138a09'}">${bidder.cash < 0 ? '-₹' + Math.abs(bidder.cash) : '₹' + bidder.cash}</span> · High: ₹${a.highBid}</div>
        <div class="bid-hist">${histHtml}</div>
      </div>
    </div>
    ${statusBanner}
    ${isMyTurn ? `
      <div class="bid-controls">
        <div class="bid-input-row">
          <span class="bid-rs">₹</span>
          <input type="number" class="bid-num-input" id="auc-num" inputmode="numeric" min="${minBid}" max="${bidder.cash}" value="${minBid}" aria-label="Bid amount" />
          <span class="bid-range-hint" id="auc-hint">Min ₹${minBid} · Max ₹${bidder.cash}</span>
        </div>
        <input type="range" class="bid-slider" id="auc-slider" min="${minBid}" max="${bidder.cash}" value="${minBid}" />
        <div class="bid-quick-row">
          <button type="button" class="bid-chip" data-add="1">+1</button>
          <button type="button" class="bid-chip" data-add="10">+10</button>
          <button type="button" class="bid-chip" data-add="50">+50</button>
          <button type="button" class="bid-chip" data-add="100">+100</button>
          <button type="button" class="bid-chip max" data-set="${bidder.cash}">MAX</button>
        </div>
        <div class="num-keypad" id="auc-keypad">
          <button type="button" class="kp-btn" data-kp="1">1</button>
          <button type="button" class="kp-btn" data-kp="2">2</button>
          <button type="button" class="kp-btn" data-kp="3">3</button>
          <button type="button" class="kp-btn" data-kp="4">4</button>
          <button type="button" class="kp-btn" data-kp="5">5</button>
          <button type="button" class="kp-btn" data-kp="6">6</button>
          <button type="button" class="kp-btn" data-kp="7">7</button>
          <button type="button" class="kp-btn" data-kp="8">8</button>
          <button type="button" class="kp-btn" data-kp="9">9</button>
          <button type="button" class="kp-btn util" data-kp="C">C</button>
          <button type="button" class="kp-btn" data-kp="0">0</button>
          <button type="button" class="kp-btn util" data-kp="BS">⌫</button>
        </div>
        <div class="bid-btns">
          <button class="auc-btn buy" id="auc-bid">BID ₹${minBid}</button>
          <button class="auc-btn red" id="auc-fold">FOLD</button>
        </div>
      </div>
    ` : `<div style="text-align:center;margin-top:8px;font-weight:800;font-size:12px;color:#334e68;">${autoFoldInfo ? `Skipping ${bidder.name} automatically...` : `Waiting for ${bidder.name}...`}</div>`}
    ${peekButtonHTML()}
  `, '#f07600', 'cream');

  if (isMyTurn) {
    const sl = $('auc-slider');
    const num = $('auc-num');
    const bidBtn = $('auc-bid');
    const hint = $('auc-hint');
    let untouched = true;

    const syncUI = (rawVal, fromSlider = false) => {
      const parsed = Math.floor(Number(rawVal));
      const valid = Number.isFinite(parsed) && parsed >= minBid && parsed <= bidder.cash;
      if (fromSlider) num.value = String(parsed);
      else if (valid) sl.value = String(parsed);
      bidBtn.textContent = valid ? `BID ₹${parsed}` : `BID`;
      bidBtn.disabled = !valid;
      bidBtn.style.opacity = valid ? '1' : '0.5';
      hint.textContent = valid
        ? `Min ₹${minBid} · Max ₹${bidder.cash}`
        : (parsed > bidder.cash ? `Over cash (max ₹${bidder.cash})` : `Enter ₹${minBid}–₹${bidder.cash}`);
      hint.style.color = valid ? '#1e4f85' : '#c62828';
    };

    sl.oninput = () => { untouched = false; syncUI(sl.value, true); };
    num.oninput = () => { untouched = false; syncUI(num.value, false); };

    document.querySelectorAll('.bid-chip').forEach((chip) => {
      chip.onclick = () => {
        sfx.click();
        untouched = false;
        let next = chip.dataset.set
          ? Number(chip.dataset.set)
          : Math.max(minBid - 1, Number(num.value) || minBid - 1) + Number(chip.dataset.add);
        next = Math.max(minBid, Math.min(bidder.cash, Math.floor(next)));
        num.value = String(next);
        sl.value = String(next);
        syncUI(next, true);
      };
    });

    document.querySelectorAll('[data-kp]').forEach((k) => {
      k.onclick = () => {
        sfx.click();
        const key = k.dataset.kp;
        let cur = untouched ? '' : String(num.value || '').replace(/\D/g, '');
        if (key === 'C') { cur = ''; untouched = false; }
        else if (key === 'BS') { cur = cur.slice(0, -1); untouched = false; }
        else {
          if (cur.length < 6) cur += key;
          untouched = false;
        }
        num.value = cur;
        syncUI(cur === '' ? 0 : cur, false);
      };
    });

    bidBtn.onclick = () => {
      const amt = Math.floor(Number(num.value));
      if (!Number.isFinite(amt) || amt < minBid || amt > bidder.cash) {
        toast(`Enter a bid between ₹${minBid} and ₹${bidder.cash}`);
        return;
      }
      if (state.mode === 'online' && !net.isHost) net.sendAction('AUCTION_BID', { amount: amt });
      else handleIntent(bidder.id, 'AUCTION_BID', { amount: amt });
    };
    $('auc-fold').onclick = () => {
      if (state.mode === 'online' && !net.isHost) net.sendAction('AUCTION_FOLD');
      else handleIntent(bidder.id, 'AUCTION_FOLD');
    };
  }
}

// ===== POPUPS =====
function checkPendingPopups() {
  if (!state) return;
  if (state.mode !== 'online') {
    try {
      localStorage.setItem('biz_autosave', JSON.stringify(state));
      flashSavedBadge();
    } catch {}
  }

  if (state.lastBought) {
    showLandBoughtModal(state.lastBought);
    return;
  }
  if (state.phase === 'auction' && state.auction) {
    showAuctionModal();
    return;
  }
  if (state.phase === 'buy' && state.pendingBuy != null && canActNow()) {
    showForSaleModal(state.pendingBuy);
    return;
  }
  if (state.pendingCard) {
    const c = state.pendingCard;
    const isChance = c.deck === 'chance';
    openModal(`
      <div class="modal-title">${isChance ? 'CHANCE' : 'COMMUNITY CHEST'}</div>
      <div class="card-inner-frame ${isChance ? '' : 'chest'}">
        <div class="card-inner-title">${isChance ? 'CHANCE' : 'COMMUNITY CHEST'}</div>
        <div class="card-inner-text">${c.text}</div>
      </div>
      <button class="modal-close" id="btn-card-ok">OK</button>
    `, '#f07600', 'cream');
    $('btn-card-ok').onclick = () => {
      closeModal();
      dispatch('DISMISS_CARD');
    };
  } else if (state.pendingTrade && state.pendingTrade.toId === myControlledPlayerId()) {
    showIncomingTradeModal(state.pendingTrade);
  }
}

function showTileDeed(tileId) {
  const t = TILES[tileId];
  if (!t) return;
  const prop = state?.properties[tileId];
  const owner = prop?.owner ? getPlayer(state, prop.owner) : null;

  if (t.type === 'property') {
    const hex = COLOR_GROUPS[t.group].hex;
    const h = SVG_ICONS.house;
    const ht = SVG_ICONS.hotel;
    openModal(`
      <div class="modal-title" style="background:${hex}">${t.name}</div>
      <div style="text-align:center;font-size:21px;font-weight:900">RENT ₹ ${t.rents[0]}</div>
      <div class="deed-sub">Rent is doubled on owning all unimproved sites in the group.</div>
      <table class="deed-table">
        <tr><td>${h}</td><td>₹ ${t.rents[1]}</td></tr>
        <tr><td>${h}${h}</td><td>₹ ${t.rents[2]}</td></tr>
        <tr><td>${h}${h}${h}</td><td>₹ ${t.rents[3]}</td></tr>
        <tr><td>${h}${h}${h}${h}</td><td>₹ ${t.rents[4]}</td></tr>
        <tr><td>${ht}</td><td>₹ ${t.rents[5]}</td></tr>
      </table>
      <div class="deed-meta">
        Price: ₹${t.price} · Construction ₹${t.buildCost} each<br/>
        Mortgage ₹${t.mortgage}
        ${owner ? `<br/><span style="color:${owner.color}">Owned by ${owner.name}</span>` : ''}
      </div>
      <button class="modal-close" id="m-close">CLOSE</button>
    `, hex);
  } else if (t.type === 'station') {
    openModal(`
      <div class="modal-title" style="background:#546e7a">${t.name}</div>
      <div style="text-align:center;font-size:21px;font-weight:900">RENT ₹ 25</div>
      <table class="deed-table" style="margin-top:8px">
        <tr><td>2 Stations</td><td>₹ 50</td></tr>
        <tr><td>3 Stations</td><td>₹ 100</td></tr>
        <tr><td>4 Stations</td><td>₹ 200</td></tr>
      </table>
      <div class="deed-meta">Price: ₹${t.price} · Mortgage ₹${t.mortgage}
        ${owner ? `<br/><span style="color:${owner.color}">Owned by ${owner.name}</span>` : ''}
      </div>
      <button class="modal-close" id="m-close">CLOSE</button>
    `, '#546e7a');
  } else if (t.type === 'utility') {
    openModal(`
      <div class="modal-title" style="background:#0277bd">${t.name}</div>
      <p style="text-align:center;font-weight:700;font-size:14px;line-height:1.45;">
        If one Utility is owned, rent is <b>4×</b> amount shown on dice.<br/><br/>
        If both Utilities are owned, rent is <b>10×</b> amount shown on dice.
      </p>
      <div class="deed-meta">Price: ₹${t.price} · Mortgage ₹${t.mortgage}
        ${owner ? `<br/><span style="color:${owner.color}">Owned by ${owner.name}</span>` : ''}
      </div>
      <button class="modal-close" id="m-close">CLOSE</button>
    `, '#0277bd');
  } else {
    openModal(`
      <div class="modal-title" style="background:#1565c0">${t.name}</div>
      <p style="text-align:center;font-weight:700">${t.type === 'tax' ? `Pay ₹${t.amount} tax to bank.` : t.type === 'go' ? 'Collect ₹200 every time you pass or land here.' : 'Special board space.'}</p>
      <button class="modal-close" id="m-close">CLOSE</button>
    `, '#1565c0');
  }
  $('m-close').onclick = closeModal;
}

function showPlayerInfo(playerId, idx = 0) {
  if (!state) return;
  const p = getPlayer(state, playerId);
  if (!p) return;
  const owned = getOwnedTiles(state, playerId);
  let houses = 0, hotels = 0;
  for (const t of owned) {
    const h = state.properties[t.id].houses;
    if (h === 5) hotels++;
    else houses += h;
  }
  const propsHtml = owned.length
    ? owned.map((t) => {
        const pr = state.properties[t.id];
        const col = t.group ? COLOR_GROUPS[t.group].hex : '#546e7a';
        return `<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 9px;margin:3px 0;background:#fff;border-left:6px solid ${col};border-radius:6px;font-size:12px;font-weight:700;">
          <span>${t.name}${pr.mortgaged ? ' (M)' : ''}</span>
          <span>${pr.houses === 5 ? SVG_ICONS.hotel : pr.houses > 0 ? SVG_ICONS.house + ' ×' + pr.houses : '₹' + t.price}</span>
        </div>`;
      }).join('')
    : '<div style="text-align:center;padding:18px;font-weight:800;color:#7a5e2c;">Owns no property.</div>';

  openModal(`
    <div class="modal-title" style="background:#00b4a0">PLAYER INFORMATION</div>
    <div style="display:flex;align-items:center;justify-content:center;gap:14px;margin:6px 0 10px;">
      <div style="width:62px;height:62px;border-radius:50%;overflow:hidden;border:3.5px solid ${p.color};box-shadow:0 3px 8px rgba(0,0,0,0.25);">${makeAvatarSVG(idx)}</div>
      <div>
        <div style="background:${p.color};color:#fff;font-weight:900;padding:4px 18px;border-radius:6px;font-size:15px;margin-bottom:5px;">${p.name}</div>
        <div style="display:flex;align-items:center;gap:6px;font-weight:900;font-size:17px;color:${p.cash < 0 ? '#ff1e2d' : '#1b8a10'};">
          <span style="width:26px;height:16px;display:inline-block;">${makeCashSVG('bill-svg')}</span> ${p.cash < 0 ? '-₹ ' + Math.abs(p.cash) : '₹ ' + p.cash}
        </div>
      </div>
    </div>
    <div style="text-align:center;font-size:15px;font-weight:900;margin-bottom:10px;">${SVG_ICONS.house} ${houses} &nbsp;&nbsp;&nbsp;&nbsp; ${SVG_ICONS.hotel} ${hotels}</div>
    <div style="max-height:190px;overflow-y:auto;">${propsHtml}</div>
    <button class="modal-close" id="m-close">CLOSE</button>
  `, '#00b4a0', 'player-modal');
  $('m-close').onclick = closeModal;
}

function showFairnessModal() {
  const logHtml = (state?.log || ['No game events yet.'])
    .slice(0, 40)
    .map((m) => `<div class="log-item">${m}</div>`)
    .join('');

  openModal(`
    <div class="modal-title" style="background:#1565c0">📋 Recent Events</div>
    <div class="log-list">${logHtml}</div>
    <button class="modal-close" id="m-close">CLOSE</button>
  `, '#1565c0', 'cream');
  $('m-close').onclick = closeModal;
}

function showTradeModal() {
  if (!state || !canActNow()) return toast('Wait for your turn to trade');
  const me = currentPlayer(state);
  const others = state.players.filter((p) => p.id !== me.id && !p.bankrupt);
  if (!others.length) return;

  let targetId = others[0].id;
  const offerProps = new Set();
  const reqProps = new Set();

  function renderTrade() {
    const target = getPlayer(state, targetId);
    const myProps = getOwnedTiles(state, me.id).filter((t) => state.properties[t.id].houses === 0);
    const tProps = getOwnedTiles(state, targetId).filter((t) => state.properties[t.id].houses === 0);

    openModal(`
      <div class="modal-title" style="background:#e65100">🤝 Trade</div>
      <div style="margin-bottom:8px;font-size:12px;font-weight:800;">
        Trade with:
        <select id="tr-target" style="margin-left:6px;padding:4px 8px;border-radius:8px;font-weight:800;">
          ${others.map((o) => `<option value="${o.id}" ${o.id === targetId ? 'selected' : ''}>${o.name} (₹${o.cash})</option>`).join('')}
        </select>
      </div>
      <div class="trade-col">
        <div style="font-size:12px;font-weight:900;">You Give (${me.name}):</div>
        <input type="number" id="tr-ocash" min="0" max="${Math.max(0, me.cash)}" value="0" style="width:100%;margin-top:4px;padding:5px;border-radius:6px;border:1px solid #ccc;font-weight:800;" placeholder="Cash ₹" />
        <div class="trade-prop-list">
          ${myProps.map((t) => `<span class="trade-chip ${offerProps.has(t.id) ? 'selected' : ''}" data-my="${t.id}">${t.name}</span>`).join('') || '<span style="font-size:11px;opacity:0.6">No unimproved props</span>'}
        </div>
      </div>
      <div class="trade-col">
        <div style="font-size:12px;font-weight:900;">You Get (${target.name}):</div>
        <input type="number" id="tr-rcash" min="0" max="${target.cash}" value="0" style="width:100%;margin-top:4px;padding:5px;border-radius:6px;border:1px solid #ccc;font-weight:800;" placeholder="Cash ₹" />
        <div class="trade-prop-list">
          ${tProps.map((t) => `<span class="trade-chip ${reqProps.has(t.id) ? 'selected' : ''}" data-req="${t.id}">${t.name}</span>`).join('') || '<span style="font-size:11px;opacity:0.6">No unimproved props</span>'}
        </div>
      </div>
      <button class="big-btn green" id="tr-send" style="margin-top:6px;">SEND OFFER</button>
      ${peekButtonHTML()}
      <button class="modal-close" id="m-close">CANCEL</button>
    `, '#e65100', 'cream');

    $('tr-target').onchange = (e) => { targetId = e.target.value; reqProps.clear(); renderTrade(); };
    document.querySelectorAll('[data-my]').forEach((el) => {
      el.onclick = () => {
        const id = Number(el.dataset.my);
        offerProps.has(id) ? offerProps.delete(id) : offerProps.add(id);
        renderTrade();
      };
    });
    document.querySelectorAll('[data-req]').forEach((el) => {
      el.onclick = () => {
        const id = Number(el.dataset.req);
        reqProps.has(id) ? reqProps.delete(id) : reqProps.add(id);
        renderTrade();
      };
    });
    $('tr-send').onclick = () => {
      const offerCash = Math.max(0, Number($('tr-ocash').value) || 0);
      const requestCash = Math.max(0, Number($('tr-rcash').value) || 0);
      closeModal();
      dispatch('TRADE_OFFER', {
        toId: targetId,
        offerCash,
        requestCash,
        offerProps: [...offerProps],
        requestProps: [...reqProps],
      });
      if (state.mode !== 'online') {
        const target = getPlayer(state, targetId);
        if (target?.isBot) {
          const valGive = offerCash + [...offerProps].reduce((a, id) => a + TILES[id].price, 0);
          const valTake = requestCash + [...reqProps].reduce((a, id) => a + TILES[id].price, 0);
          setTimeout(() => handleIntent(target.id, 'TRADE_RESPOND', { accept: valGive >= valTake * 1.05 }), 500);
        } else if (state.pendingTrade) {
          showIncomingTradeModal(state.pendingTrade);
        }
      }
    };
    $('m-close').onclick = closeModal;
  }
  renderTrade();
}

function showIncomingTradeModal(tr) {
  const from = getPlayer(state, tr.fromId);
  const to = getPlayer(state, tr.toId);
  const giveList = [...tr.offerProps.map((id) => TILES[id].name), ...(tr.offerCash ? ['₹' + tr.offerCash] : [])].join(', ') || 'Nothing';
  const getList = [...tr.requestProps.map((id) => TILES[id].name), ...(tr.requestCash ? ['₹' + tr.requestCash] : [])].join(', ') || 'Nothing';

  openModal(`
    <div class="modal-title" style="background:#1565c0">🤝 Trade Offer</div>
    <p style="font-size:13px;font-weight:800;text-align:center;">
      <b>${from?.name}</b> offers to <b>${to?.name}</b>:
    </p>
    <div class="trade-col"><b>You Receive:</b> ${giveList}</div>
    <div class="trade-col"><b>You Give:</b> ${getList}</div>
    <div style="display:flex;gap:8px;margin-top:8px;">
      <button class="big-btn green" id="tr-yes">ACCEPT</button>
      <button class="big-btn red" id="tr-no">DECLINE</button>
    </div>
    ${peekButtonHTML()}
  `, '#1565c0', 'cream');
  $('tr-yes').onclick = () => { closeModal(); handleOrSendTradeResp(tr.toId, true); };
  $('tr-no').onclick = () => { closeModal(); handleOrSendTradeResp(tr.toId, false); };
}

function handleOrSendTradeResp(toId, accept) {
  if (state.mode === 'online' && !net.isHost) {
    net.sendAction('TRADE_RESPOND', { accept });
  } else {
    handleIntent(toId, 'TRADE_RESPOND', { accept });
  }
}

function showMenuModal() {
  openModal(`
    <div class="modal-title" style="background:#1565c0">⚙️ Menu</div>
    <div style="display:flex;flex-direction:column;gap:8px;">
      <button class="big-btn green" id="mn-update">🔄 Check & Update App (No APK)</button>
      <button class="big-btn blue" id="mn-fair">📋 Recent Events Log</button>
      <button class="big-btn orange" id="mn-sound">${sfx.muted ? '🔇 Sound: OFF' : '🔊 Sound: ON'}</button>
      <button class="big-btn red" id="mn-home">🏠 Exit to Home</button>
    </div>
    <button class="modal-close" id="m-close">RESUME GAME</button>
  `, '#1565c0', 'cream');
  $('mn-update').onclick = () => showUpdateModal();
  $('mn-fair').onclick = () => showFairnessModal();
  $('mn-sound').onclick = () => { sfx.setMuted(!sfx.muted); showMenuModal(); };
  $('mn-home').onclick = () => {
    closeModal();
    clearTimeout(botTimer);
    net.destroy();
    state = null;
    boardMode = null;
    pawnLayer.syncInstant(null);
    showScreen('home');
  };
  $('m-close').onclick = closeModal;
}

// ===== IN-APP OTA UPDATER MODAL =====
async function showUpdateModal() {
  openModal(`
    <div class="modal-title" style="background:#2e7d32">🔄 App Updater (OTA)</div>
    <div id="upd-body" style="text-align:center;font-size:13px;font-weight:700;padding:8px 0;">
      Checking GitHub for the latest version...
    </div>
    <div class="prog-bg hidden" id="upd-prog-bg"><div class="prog-fill" id="upd-prog" style="width:0%"></div></div>
    <div id="upd-actions"></div>
    <button class="modal-close" id="m-close">CLOSE</button>
  `, '#2e7d32', 'cream');
  $('m-close').onclick = closeModal;

  try {
    const res = await checkForUpdate();
    availableUpdate = res.hasUpdate ? res.remote : null;
    $('home-update-dot').classList.toggle('hidden', !res.hasUpdate);
    $('version-label').textContent = 'v' + res.local.version;

    const body = $('upd-body');
    const actions = $('upd-actions');
    if (res.hasUpdate) {
      body.innerHTML = `
        <div style="font-size:16px;color:#1b5e20;margin-bottom:6px;">🎉 Update Available!</div>
        <div>Installed: <b>v${res.local.version}</b> → Latest: <b>v${res.remote.version}</b></div>
        <div style="background:#fff;border-radius:8px;padding:8px;margin-top:8px;font-size:12px;text-align:left;">
          ${res.remote.notes || 'Bug fixes and improvements.'}
        </div>
        <div style="font-size:11px;color:#555;margin-top:6px;">Updates instantly inside app — NO new APK install needed!</div>
      `;
      actions.innerHTML = `<button class="big-btn green" id="btn-do-ota" style="margin-top:8px;">⚡ UPDATE NOW</button>`;
      $('btn-do-ota').onclick = async () => {
        $('btn-do-ota').disabled = true;
        $('upd-prog-bg').classList.remove('hidden');
        try {
          await applyUpdate(res.remote, (pct, msg) => {
            $('upd-prog').style.width = pct + '%';
            body.textContent = msg;
          });
        } catch (err) {
          body.textContent = 'Update failed: ' + err.message;
        }
      };
    } else {
      body.innerHTML = `
        <div style="font-size:16px;color:#1565c0;margin-bottom:4px;">✅ You are up to date!</div>
        <div>Version: <b>v${res.local.version}</b> (Build ${res.local.build || 1})</div>
        <div style="font-size:11px;color:#555;margin-top:6px;">
          ${isAndroidApp() ? 'Android App OTA Bridge Active' : 'Web / PWA OTA Active'}
        </div>
      `;
      actions.innerHTML = `<button class="small-btn" id="btn-force-refresh" style="margin-top:8px;">Force Reload Latest Files</button>`;
      $('btn-force-refresh').onclick = () => applyUpdate(res.remote, (pct, msg) => {
        $('upd-prog-bg').classList.remove('hidden');
        $('upd-prog').style.width = pct + '%';
        body.textContent = msg;
      });
    }
  } catch (err) {
    $('upd-body').innerHTML = `<div style="color:#b71c1c;">⚠ Could not check updates:<br/>${err.message}</div>`;
  }
}

async function silentUpdateCheck() {
  try {
    const local = await fetchLocalManifest();
    $('version-label').textContent = 'v' + local.version;
    const res = await checkForUpdate();
    if (res.hasUpdate) {
      availableUpdate = res.remote;
      $('home-update-dot').classList.remove('hidden');
      $('version-label').textContent = `v${local.version} → v${res.remote.version} Update!`;
    }
  } catch {}
}

// ===== FAIR BOT AI (exact same crypto-RNG dice — ZERO bias, relaxed readable pacing!) =====
function scheduleBotIfNeeded() {
  clearTimeout(botTimer);
  if (!state || isAnimating || state.phase === 'gameover') return;
  if (state.mode === 'online' && !net.isHost) return;

  if (state.phase === 'auction' && state.auction) {
    const a = state.auction;
    const af = needsAuctionAutoFold(state);
    if (af) {
      // Automatically fold anyone who cannot afford the next minimum bid — after a readable pause!
      botTimer = setTimeout(() => {
        if (!state?.auction) return;
        const stillAf = needsAuctionAutoFold(state);
        if (stillAf && stillAf.player.id === af.player.id) {
          handleIntent(af.player.id, 'AUCTION_AUTO_FOLD');
        }
      }, 1450);
      return;
    }
    if (state.mode === 'online') return;
    const bidder = getPlayer(state, a.activeIds[a.bidderIdx]);
    if (!bidder || !bidder.isBot) return;
    const tile = TILES[a.tileId];
    botTimer = setTimeout(() => {
      if (!state?.auction) return;
      // Never bid against self!
      if (a.highBidderId === bidder.id) return;
      const otherCanBid = a.activeIds.some((id) => {
        if (id === bidder.id) return false;
        const op = getPlayer(state, id);
        return op && op.cash >= a.highBid + 1;
      });
      // Opening bid when no one else can afford: take it cleanly with 1 tiny bid!
      if (a.highBid === 0 && !otherCanBid) {
        const cheap = Math.min(bidder.cash, Math.max(1, Math.min(10, Math.floor(tile.price * 0.1))));
        handleIntent(bidder.id, 'AUCTION_BID', { amount: cheap });
        return;
      }
      // Fair CSPRNG-varied max willingness (never bids blindly down to ₹0 against nobody)
      const pct = 70 + fairInt(43).value; // 70%–112%
      const maxWilling = Math.min(bidder.cash, Math.floor((tile.price * pct) / 100));
      if (a.highBid === 0) {
        const openPct = 15 + fairInt(16).value; // 15%–30%
        const opener = Math.max(1, Math.min(bidder.cash, Math.floor((tile.price * openPct) / 100)));
        handleIntent(bidder.id, 'AUCTION_BID', { amount: opener });
        return;
      }
      const step = 5 + fairInt(Math.max(6, Math.floor(tile.price * 0.08))).value;
      const nextBid = Math.min(bidder.cash, a.highBid + step);
      if (nextBid <= maxWilling && nextBid > a.highBid) {
        handleIntent(bidder.id, 'AUCTION_BID', { amount: nextBid });
      } else {
        handleIntent(bidder.id, 'AUCTION_FOLD');
      }
    }, 1350);
    return;
  }

  if (state.mode === 'online') return;

  const cp = currentPlayer(state);
  if (!cp || !cp.isBot || cp.bankrupt) return;

  botTimer = setTimeout(() => {
    if (!state || isAnimating || currentPlayer(state)?.id !== cp.id) return;
    if (state.lastBought) return;
    if (state.pendingCard) {
      closeModal();
      handleIntent(cp.id, 'DISMISS_CARD');
      return;
    }
    // Recover from negative cash first (must be ₹0+ before playing next turn!)
    if (cp.cash < 0) {
      const m = getMortgageableTiles(state, cp.id);
      if (m.length) { handleIntent(cp.id, 'MORTGAGE', { tileId: m[0] }); return; }
      const s = getSellableTiles(state, cp.id);
      if (s.length) { handleIntent(cp.id, 'SELL', { tileId: s[0] }); return; }
      handleIntent(cp.id, 'BANKRUPT');
      return;
    }
    if (state.phase === 'roll') {
      if (cp.inJail && cp.jailCards > 0) handleIntent(cp.id, 'USE_JAIL_CARD');
      else if (cp.inJail && cp.cash >= 300) handleIntent(cp.id, 'PAY_JAIL');
      handleIntent(cp.id, 'ROLL');
    } else if (state.phase === 'buy') {
      const tile = TILES[state.pendingBuy];
      if (tile && cp.cash >= tile.price) handleIntent(cp.id, 'BUY');
      else handleIntent(cp.id, 'START_AUCTION');
    } else if (state.phase === 'end') {
      const buildable = getBuildableTiles(state, cp.id);
      if (buildable.length && cp.cash >= TILES[buildable[0]].buildCost + 140) {
        handleIntent(cp.id, 'BUILD', { tileId: buildable[0] });
        return;
      }
      handleIntent(cp.id, 'END_TURN');
    }
  }, 1500);
}

// ===== LOBBY LOGIC =====
function openLocalLobby(mode) {
  localSetup.mode = mode;
  localSetup.count = 2;
  localSetup.players = Array.from({ length: MAX_PLAYERS }, (_, i) => ({
    name: i === 0 ? localProfileName : mode === 'cpu' ? `Bot ${i}` : `Player ${i + 1}`,
    isBot: mode === 'cpu' && i > 0,
    color: PLAYER_STYLES[i].color,
    emoji: PLAYER_STYLES[i].emoji,
  }));
  $('lobby-title').textContent = mode === 'cpu' ? 'V/S Computer (2–7)' : 'Pass Device (2–7)';
  $('lobby-local-panel').classList.remove('hidden');
  $('lobby-online-panel').classList.add('hidden');
  renderLocalLobby();
  showScreen('lobby');
}

function renderLocalLobby() {
  $('pc-count').textContent = localSetup.count;
  const list = $('lobby-player-inputs');
  list.innerHTML = '';
  for (let i = 0; i < localSetup.count; i++) {
    const p = localSetup.players[i];
    const row = document.createElement('div');
    row.className = 'pi-row';
    row.innerHTML = `
      <div class="pi-dot" style="border-color:${p.color}">${makeAvatarSVG(i)}</div>
      <input type="text" maxlength="14" value="${p.name}" data-idx="${i}" />
      <button class="pi-toggle ${p.isBot ? 'bot' : ''}" data-bot="${i}">${p.isBot ? 'CPU' : 'HUMAN'}</button>
    `;
    list.appendChild(row);
  }
  list.querySelectorAll('input').forEach((inp) => {
    inp.oninput = (e) => { localSetup.players[Number(e.target.dataset.idx)].name = e.target.value; };
  });
  list.querySelectorAll('[data-bot]').forEach((btn) => {
    btn.onclick = () => {
      const idx = Number(btn.dataset.bot);
      localSetup.players[idx].isBot = !localSetup.players[idx].isBot;
      renderLocalLobby();
    };
  });
}

function openOnlineLobby() {
  $('lobby-title').textContent = 'Online Multiplayer (2–7)';
  $('lobby-local-panel').classList.add('hidden');
  $('lobby-online-panel').classList.remove('hidden');
  $('online-name').value = localProfileName;
  $('online-status').textContent = 'Create a room or enter a friend’s code.';
  $('online-player-list').innerHTML = '';
  $('room-code-card').classList.add('hidden');
  $('btn-start-online').classList.add('hidden');
  showScreen('lobby');
}

function renderOnlineLobby(players, roomCode, isHost) {
  if (isHost) {
    $('room-code-card').classList.remove('hidden');
    $('room-code-display').textContent = roomCode;
    $('btn-start-online').classList.toggle('hidden', players.length < 2);
  }
  const list = $('online-player-list');
  list.innerHTML = players.map((p, i) => `
    <div class="op-item">
      <div class="pi-dot" style="border-color:${p.color}">${makeAvatarSVG(i)}</div>
      <span>${p.name} ${p.isHost ? '👑' : ''}</span>
    </div>
  `).join('');
}

// ===== EVENT WIRING =====
$('home-player-name').textContent = localProfileName;
$('home-profile-chip').onclick = () => {
  openModal(`
    <div class="modal-title" style="background:#1565c0">Your Profile Name</div>
    <input id="prof-input" type="text" maxlength="14" value="${localProfileName}" style="width:100%;padding:10px;border-radius:10px;border:2px solid #ccc;font-size:15px;font-weight:800;" />
    <button class="big-btn green" id="prof-save" style="margin-top:10px;">SAVE</button>
  `, '#1565c0', 'cream');
  $('prof-save').onclick = () => {
    const v = $('prof-input').value.trim();
    if (v) {
      localProfileName = v.slice(0, 14);
      localStorage.setItem('biz_player_name', localProfileName);
      $('home-player-name').textContent = localProfileName;
    }
    closeModal();
  };
};

function showSettingsModal() {
  openModal(`
    <div class="modal-title" style="background:#1565c0">⚙️ Settings</div>
    <div style="display:flex;flex-direction:column;gap:8px;">
      <button class="big-btn green" id="st-update">🔄 Check & Update App (No APK)</button>
      <button class="big-btn blue" id="st-fair">📋 Recent Events Log</button>
      <button class="big-btn orange" id="st-sound">${sfx.muted ? '🔇 Sound: OFF' : '🔊 Sound: ON'}</button>
      <button class="big-btn blue" id="st-name">✏️ Edit Profile Name</button>
    </div>
    <button class="modal-close" id="m-close">CLOSE</button>
  `, '#1565c0', 'cream');
  $('st-update').onclick = () => showUpdateModal();
  $('st-fair').onclick = () => showFairnessModal();
  $('st-sound').onclick = () => { sfx.setMuted(!sfx.muted); showSettingsModal(); };
  $('st-name').onclick = () => $('home-profile-chip').click();
  $('m-close').onclick = closeModal;
}

$('btn-home-groups').onclick = () => { sfx.click(); openOnlineLobby(); };
$('btn-home-settings').onclick = () => { sfx.click(); showSettingsModal(); };
$('btn-version-pill').onclick = showUpdateModal;

$('btn-resume-save').onclick = () => {
  try {
    const saved = JSON.parse(localStorage.getItem('biz_autosave'));
    if (!saved?.players?.length) return;
    state = saved;
    state.lastBought = null;
    boardMode = null;
    lastCashById = captureCashMap(state);
    buildBoardDOM();
    showScreen('game');
    renderGame();
    requestAnimationFrame(() => pawnLayer.introDrop(state));
    checkPendingPopups();
    scheduleBotIfNeeded();
  } catch {
    toast('Could not load saved game');
  }
};

$('btn-mode-cpu').onclick = () => { sfx.click(); openLocalLobby('cpu'); };
$('btn-mode-local').onclick = () => { sfx.click(); openLocalLobby('local'); };
$('btn-mode-online').onclick = () => { sfx.click(); openOnlineLobby(); };
$('btn-mode-friends').onclick = () => { sfx.click(); openOnlineLobby(); };

$('btn-lobby-back').onclick = () => { net.destroy(); showScreen('home'); };
$('btn-pc-minus').onclick = () => { if (localSetup.count > 2) { localSetup.count--; renderLocalLobby(); } };
$('btn-pc-plus').onclick = () => { if (localSetup.count < MAX_PLAYERS) { localSetup.count++; renderLocalLobby(); } };

$('btn-start-local').onclick = () => {
  const cfgs = localSetup.players.slice(0, localSetup.count).map((p, i) => ({
    id: 'p' + i,
    name: p.name.trim() || `Player ${i + 1}`,
    isBot: p.isBot,
    color: p.color,
    emoji: p.emoji,
  }));
  state = createInitialState(cfgs, localSetup.mode);
  lastCashById = captureCashMap(state);
  boardMode = null;
  buildBoardDOM();
  showScreen('game');
  setDieFace($('die1'), 1);
  setDieFace($('die2'), 6);
  renderGame();
  requestAnimationFrame(() => pawnLayer.introDrop(state));
  scheduleBotIfNeeded();
};

$('tab-host').onclick = () => {
  $('tab-host').classList.add('active');
  $('tab-join').classList.remove('active');
  $('online-host-box').classList.remove('hidden');
  $('online-join-box').classList.add('hidden');
};
$('tab-join').onclick = () => {
  $('tab-join').classList.add('active');
  $('tab-host').classList.remove('active');
  $('online-join-box').classList.remove('hidden');
  $('online-host-box').classList.add('hidden');
};

$('btn-create-room').onclick = async () => {
  const name = $('online-name').value.trim() || localProfileName;
  $('online-status').textContent = 'Creating room...';
  try {
    await net.hostRoom(name);
  } catch (err) {
    $('online-status').textContent = '⚠ ' + err.message;
  }
};

$('btn-copy-code').onclick = () => {
  const code = $('room-code-display').textContent;
  navigator.clipboard?.writeText(code).catch(() => {});
  toast('Room code copied: ' + code);
};

$('btn-join-room').onclick = async () => {
  const name = $('online-name').value.trim() || localProfileName;
  const code = $('join-code-input').value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^QKBIZ(?=[A-Z0-9]{4,})/, '');
  if (code.length < 4) return toast('Enter a valid room code');
  $('join-code-input').value = code;
  $('online-status').textContent = `Connecting to ${code}...`;
  try {
    await net.joinRoom(code, name);
  } catch (err) {
    $('online-status').textContent = '⚠ ' + err.message;
  }
};

$('btn-start-online').onclick = () => {
  if (!net.isHost || net.lobbyPlayers.length < 2) return;
  state = createInitialState(net.lobbyPlayers, 'online');
  lastCashById = captureCashMap(state);
  boardMode = null;
  buildBoardDOM();
  net.broadcastState(state, []);
  showScreen('game');
  setDieFace($('die1'), 1);
  setDieFace($('die2'), 6);
  renderGame();
  requestAnimationFrame(() => pawnLayer.introDrop(state));
};

// In-game action bar
$('btn-menu').onclick = showMenuModal;
$('btn-open-log-multi').onclick = showFairnessModal;
$('dice-box').onclick = () => {
  if (!canActNow() || state?.phase !== 'roll') return;
  if (currentPlayer(state).cash < 0) {
    toast('Cash is negative! Sell, mortgage, or trade to reach ₹0+ first.');
    return;
  }
  dispatch('ROLL');
};

function toggleBoardMode(mode) {
  if (!state) return;
  if (boardMode === mode) {
    boardMode = null;
    renderGame();
    return;
  }
  boardMode = mode;
  renderGame();
  const hints = {
    build: { title: 'BUILD', text: 'To BUILD a House or Hotel, tap on highlighted land on the board.<br/><small>Note: You need to own all properties under the same coloured group to build. They must be built symmetrically.</small>', icon: SVG_ICONS.house },
    sell: { title: 'SELL', text: 'To SELL a House or Hotel, tap on highlighted land on the board.', icon: SVG_ICONS.hotel },
    mortgage: { title: 'MORTGAGE', text: 'To MORTGAGE, tap on the highlighted land.', icon: `<span style="display:inline-block;width:54px;height:54px;">${SVG_ICONS.mortgageStamp}</span>` },
    redeem: { title: 'REDEEM', text: 'To REDEEM, tap on the highlighted land.', icon: `<span style="display:inline-block;width:54px;height:54px;">${SVG_ICONS.mortgageStamp}</span>` },
  };
  const h = hints[mode];
  if (h) {
    openModal(`
      <div class="modal-title" style="background:#ef6c00">${h.title}</div>
      <div style="text-align:center;font-weight:800;font-size:14px;padding:6px 4px;">${h.text}</div>
      <div style="text-align:center;margin:14px 0;transform:scale(1.6);">${h.icon}</div>
      <button class="modal-close" id="m-close">CLOSE</button>
    `, '#ef6c00', 'cream');
    $('m-close').onclick = closeModal;
  }
}

$('btn-build').onclick = () => toggleBoardMode('build');
$('btn-sell').onclick = () => toggleBoardMode('sell');
$('btn-mortgage').onclick = () => toggleBoardMode('mortgage');
$('btn-redeem').onclick = () => toggleBoardMode('redeem');
$('btn-trade').onclick = showTradeModal;
$('btn-mode-cancel').onclick = () => { boardMode = null; renderGame(); };

// Register Service Worker & check OTA updates on launch
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
buildBoardDOM();
refreshResumeButton();
silentUpdateCheck();
