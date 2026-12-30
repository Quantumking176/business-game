import { TILES, COLOR_GROUPS, PLAYER_STYLES, JAIL_FINE, MAX_PLAYERS } from './data.js';
import {
  createInitialState,
  currentPlayer,
  getPlayer,
  performRoll,
  performBuy,
  performPassBuy,
  startAuction,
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
  getPlayerNetWorth,
} from './engine.js';
import { NetManager } from './net.js';
import { sfx } from './sound.js';
import { checkForUpdate, applyUpdate, fetchLocalManifest, isAndroidApp } from './updater.js';

const $ = (id) => document.getElementById(id);

let state = null;
let boardMode = null; // null | 'build' | 'sell' | 'mortgage' | 'redeem'
let isAnimating = false;
let botTimer = null;
let localProfileName = 'Shubh';
let localSetup = { mode: 'local', count: 2, players: [] };
let availableUpdate = null;

try {
  const savedName = localStorage.getItem('biz_player_name');
  if (savedName) localProfileName = savedName;
} catch {}

// ===== NETWORK (PeerJS up to 7 players) =====
const net = new NetManager({
  onLobbyUpdate: (players, roomCode, isHost) => {
    renderOnlineLobby(players, roomCode, isHost);
  },
  onStateUpdate: (newState, events) => {
    const prev = state;
    state = newState;
    showScreen('game');
    if (events?.length) handleEvents(events, prev);
    renderGame();
    checkPendingPopups();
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

// ===== HELPERS =====
function showScreen(name) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
  $('screen-' + name).classList.add('active');
}

let toastTimer = null;
function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
}

function openModal(html, borderColor = '#ef6c00', extraClass = '') {
  const box = $('modal-box');
  box.className = 'modal-box' + (extraClass ? ' ' + extraClass : '');
  box.style.borderColor = borderColor;
  box.innerHTML = html;
  $('modal-overlay').classList.remove('hidden');
}

function closeModal() {
  $('modal-overlay').classList.add('hidden');
}

$('modal-overlay').addEventListener('click', (e) => {
  if (e.target === $('modal-overlay')) closeModal();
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
  const cp = currentPlayer(state);
  const events = [];

  if (action === 'ROLL') {
    if (cp.id !== actorId || state.phase !== 'roll') return;
    events.push(...performRoll(state));
  } else if (action === 'BUY') {
    if (cp.id !== actorId) return;
    if (performBuy(state)) events.push({ type: 'buy' });
  } else if (action === 'PASS') {
    if (cp.id !== actorId) return;
    performPassBuy(state);
  } else if (action === 'START_AUCTION') {
    if (cp.id !== actorId) return;
    startAuction(state);
  } else if (action === 'AUCTION_BID') {
    placeAuctionBid(state, actorId, payload.amount);
  } else if (action === 'AUCTION_FOLD') {
    foldAuction(state, actorId);
  } else if (action === 'DISMISS_BOUGHT') {
    state.lastBought = null;
  } else if (action === 'PAY_JAIL') {
    if (cp.id !== actorId) return;
    if (performPayJail(state)) events.push({ type: 'pay' });
  } else if (action === 'USE_JAIL_CARD') {
    if (cp.id !== actorId) return;
    performUseJailCard(state);
  } else if (action === 'BUILD') {
    if (performBuild(state, payload.tileId, actorId)) events.push({ type: 'buy' });
  } else if (action === 'SELL') {
    if (performSellHouse(state, payload.tileId, actorId)) events.push({ type: 'cash' });
  } else if (action === 'MORTGAGE') {
    if (performMortgage(state, payload.tileId, actorId)) events.push({ type: 'cash' });
  } else if (action === 'REDEEM') {
    if (performRedeem(state, payload.tileId, actorId)) events.push({ type: 'pay' });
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
    advanceTurn(state);
  } else if (action === 'DISMISS_CARD') {
    dismissCard(state);
  }

  if (state.mode === 'online' && net.isHost) {
    net.broadcastState(state, events);
  }

  const hasAnim = events.some((e) => e.type === 'dice' || e.type === 'move');
  if (hasAnim) {
    handleEvents(events);
  } else {
    handleEvents(events);
    renderGame();
    checkPendingPopups();
    scheduleBotIfNeeded();
  }
}

async function handleEvents(events) {
  let diceEvent = null;
  let moveEvent = null;
  for (const ev of events) {
    if (ev.type === 'dice') diceEvent = ev;
    else if (ev.type === 'move') moveEvent = ev;
  }

  if (diceEvent) {
    await animateDiceAsync(diceEvent.roll.die1, diceEvent.roll.die2);
  }
  if (moveEvent) {
    await animatePawnMove(moveEvent.playerId, moveEvent.from, moveEvent.to);
  }

  for (const ev of events) {
    if (ev.type === 'buy') sfx.buy();
    else if (ev.type === 'cash') sfx.cash();
    else if (ev.type === 'pay') sfx.pay();
    else if (ev.type === 'card') sfx.card();
    else if (ev.type === 'jail') sfx.jail();
  }
  if (state?.phase === 'gameover') sfx.win();
  renderGame();
  checkPendingPopups();
  scheduleBotIfNeeded();
}

function animateDiceAsync(d1, d2) {
  return new Promise((resolve) => {
    const box = $('dice-box');
    box.classList.add('rolling');
    sfx.dice();
    isAnimating = true;
    let ticks = 0;
    const iv = setInterval(() => {
      renderDie($('die1'), 1 + Math.floor(Math.random() * 6));
      renderDie($('die2'), 1 + Math.floor(Math.random() * 6));
      ticks++;
      if (ticks >= 8) {
        clearInterval(iv);
        box.classList.remove('rolling');
        renderDie($('die1'), d1);
        renderDie($('die2'), d2);
        isAnimating = false;
        resolve();
      }
    }, 65);
  });
}

function animatePawnMove(playerId, from, to) {
  return new Promise((resolve) => {
    if (!state || from === to) return resolve();
    const player = getPlayer(state, playerId);
    if (!player) return resolve();
    const forwardDist = (to - from + 40) % 40;
    const backwardDist = (from - to + 40) % 40;
    const stepDir = backwardDist < forwardDist && backwardDist <= 5 ? -1 : 1;
    const steps = stepDir === 1 ? forwardDist : backwardDist;
    if (steps <= 0 || steps > 40) return resolve();

    isAnimating = true;
    let curr = from;
    let count = 0;
    const board = $('board');

    const stepTick = () => {
      // Remove temporary ghost pawn from previous tile
      board.querySelectorAll('.pawn-anim').forEach((n) => n.remove());
      curr = (curr + stepDir + 40) % 40;
      count++;
      const tileEl = board.querySelector(`[data-tid="${curr}"] .pawns-layer`);
      if (tileEl) {
        const ghost = document.createElement('span');
        ghost.className = 'pawn-piece active-pawn hopping pawn-anim';
        ghost.style.background = player.color;
        tileEl.appendChild(ghost);
      }
      sfx.step();

      if (count >= steps) {
        setTimeout(() => {
          board.querySelectorAll('.pawn-anim').forEach((n) => n.remove());
          isAnimating = false;
          resolve();
        }, 140);
      } else {
        setTimeout(stepTick, 130);
      }
    };

    // Hide the player's static pawn during hopping
    renderGame(playerId);
    stepTick();
  });
}

// ===== DICE RENDERING =====
const PIP_MAP = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function renderDie(el, value) {
  const active = PIP_MAP[value] || [4];
  let html = '';
  for (let i = 0; i < 9; i++) {
    if (active.includes(i)) {
      html += `<span class="pip ${value === 6 || value === 1 ? 'red' : ''}"></span>`;
    } else {
      html += '<span></span>';
    }
  }
  el.innerHTML = html;
}

// ===== BOARD BUILDING (Exact 40 tiles) =====
function tileGridPos(id) {
  // Returns { col, row, side } in 1..11 CSS grid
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

    if (t.type === 'go') {
      el.className = 'corner corner-go';
      el.innerHTML = `<div class="corner-badge">GO</div>`;
    } else if (t.type === 'jail') {
      el.className = 'corner corner-jail';
      el.innerHTML = `<span class="visit-label">JUST VISITING</span><div class="jail-box">⛓</div>`;
    } else if (t.type === 'parking') {
      el.className = 'corner corner-fp';
      el.innerHTML = `<div class="corner-badge">🚗</div>`;
    } else if (t.type === 'gotojail') {
      el.className = 'corner corner-gtj';
      el.innerHTML = `<div class="corner-badge">🔒</div>`;
    } else if (t.type === 'property') {
      el.className = `tile ${pos.side}`;
      const hex = COLOR_GROUPS[t.group].hex;
      el.innerHTML = `
        <div class="bar" style="background:${hex}" data-band="${t.id}"></div>
        <div class="tile-text">
          <span class="price">₹${t.price}</span>
          <span class="name">${t.shortName.replace(/\n/g, '')}</span>
        </div>`;
    } else if (t.type === 'station') {
      el.className = `tile ${pos.side}`;
      el.innerHTML = `
        <div class="tile-text">
          <span class="icon-sm">🚆</span>
          <span class="price">₹${t.price}</span>
          <span class="name">Station</span>
        </div>`;
    } else if (t.type === 'utility') {
      el.className = `tile ${pos.side}`;
      el.innerHTML = `
        <div class="tile-text">
          <span class="icon-sm">${t.icon === 'bulb' ? '💡' : '🚰'}</span>
          <span class="price">₹${t.price}</span>
          <span class="name">${t.shortName}</span>
        </div>`;
    } else if (t.type === 'chance') {
      el.className = `tile ${pos.side}`;
      el.innerHTML = `<div class="tile-text"><span class="icon-sm">📣</span><span class="name">Chance</span></div>`;
    } else if (t.type === 'chest') {
      el.className = `tile ${pos.side}`;
      el.innerHTML = `<div class="tile-text"><span class="icon-sm">🧰</span><span class="name">Chest</span></div>`;
    } else if (t.type === 'tax') {
      el.className = `tile ${pos.side}`;
      el.innerHTML = `<div class="tile-text"><span class="icon-sm">💸</span><span class="price">PAY ₹${t.amount}</span><span class="name">${t.shortName}</span></div>`;
    }

    const pawnsLayer = document.createElement('div');
    pawnsLayer.className = 'pawns-layer';
    el.appendChild(pawnsLayer);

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

// ===== GAME RENDERING =====
function renderGame(hidePawnPlayerId = null) {
  if (!state) return;
  const highlights = getHighlightedTiles();
  const cp = currentPlayer(state);

  // Tiles: owner flag, houses/hotel, mortgaged, highlights, pawns
  const board = $('board');
  for (const t of TILES) {
    const el = board.querySelector(`[data-tid="${t.id}"]`);
    if (!el) continue;

    el.classList.toggle('highlighted', highlights.includes(t.id));
    const prop = state.properties[t.id];
    el.classList.toggle('mortgaged', !!prop?.mortgaged);

    // Owner colored bar & lawn flag tab
    let bar = el.querySelector('.owner-bar');
    let flag = el.querySelector('.owner-flag');
    if (prop?.owner) {
      const owner = getPlayer(state, prop.owner);
      if (!bar) {
        bar = document.createElement('div');
        bar.className = 'owner-bar';
        el.appendChild(bar);
      }
      bar.style.background = owner?.color || '#000';
      if (!flag) {
        flag = document.createElement('div');
        flag.className = 'owner-flag';
        el.appendChild(flag);
      }
      flag.style.background = owner?.color || '#000';
    } else {
      if (bar) bar.remove();
      if (flag) flag.remove();
    }

    // Houses / Hotel pips on color band
    const band = el.querySelector(`[data-band="${t.id}"]`);
    if (band) {
      let pips = '';
      if (prop?.houses === 5) pips = '<span class="hotel-pip"></span>';
      else if (prop?.houses > 0) pips = '<span class="house-pip"></span>'.repeat(prop.houses);
      band.innerHTML = pips;
    }

    // Pawns
    const layer = el.querySelector('.pawns-layer');
    layer.innerHTML = '';
    for (const p of state.players) {
      if (p.bankrupt || p.pos !== t.id || p.id === hidePawnPlayerId) continue;
      const pawn = document.createElement('span');
      pawn.className = 'pawn-piece' + (cp && p.id === cp.id ? ' active-pawn' : '');
      pawn.style.background = p.color;
      layer.appendChild(pawn);
    }
  }

  // Mode banner
  if (boardMode) {
    $('mode-banner').classList.remove('hidden');
    $('mode-banner-text').textContent = `${boardMode.toUpperCase()}: Tap highlighted land (${highlights.length} available)`;
  } else {
    $('mode-banner').classList.add('hidden');
  }

  // Players row (exact user HTML: 2 players side-by-side with 📝 in center, or 2-col grid for 3-7)
  const pg = $('players-grid');
  pg.innerHTML = '';
  const isTwo = state.players.length === 2;
  pg.classList.toggle('multi', !isTwo);
  $('btn-open-log-multi')?.classList.toggle('hidden', isTwo);

  state.players.forEach((p, idx) => {
    const card = document.createElement('div');
    card.className = 'player-card' + (cp?.id === p.id ? ' active' : '') + (p.bankrupt ? ' bankrupt' : '');
    card.innerHTML = `
      <div class="avatar">${p.emoji}</div>
      <div class="player-info">
        <div class="player-top">
          <span class="pawn-ico">♟️</span>
          <div class="player-name" style="background:${p.color}">${p.name}${p.inJail ? ' 🔒' : ''}</div>
        </div>
        <div class="money">💵 ₹ ${p.cash}</div>
      </div>`;
    card.addEventListener('click', () => showPlayerInfo(p.id));
    pg.appendChild(card);

    if (isTwo && idx === 0) {
      const notes = document.createElement('button');
      notes.className = 'notes-icon';
      notes.title = 'Recent Events';
      notes.textContent = '📝';
      notes.addEventListener('click', showFairnessModal);
      pg.appendChild(notes);
    }
  });

  // Dice
  if (state.lastDice && !isAnimating) {
    renderDie($('die1'), state.lastDice.die1);
    renderDie($('die2'), state.lastDice.die2);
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
    $('btn-go-home').onclick = () => { net.destroy(); state = null; showScreen('home'); };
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

  if (!canAct) {
    prompt.textContent = cp?.isBot ? `${cp.name} (CPU) is thinking...` : `Waiting for ${cp?.name}...`;
    return;
  }

  if (state.phase === 'roll') {
    diceBox.classList.add('ready');
    prompt.textContent = cp.inJail ? `${cp.name} is in Jail! Roll doubles or pay ₹${JAIL_FINE}` : `${cp.name}: Roll the dice!`;
    const rBtn = document.createElement('button');
    rBtn.className = 'act-btn roll';
    rBtn.textContent = '🎲 ROLL DICE';
    rBtn.onclick = () => dispatch('ROLL');
    btns.appendChild(rBtn);

    if (cp.inJail) {
      if (cp.cash >= JAIL_FINE) {
        const jBtn = document.createElement('button');
        jBtn.className = 'act-btn jail';
        jBtn.textContent = `Pay ₹${JAIL_FINE}`;
        jBtn.onclick = () => dispatch('PAY_JAIL');
        btns.appendChild(jBtn);
      }
      if (cp.jailCards > 0) {
        const cBtn = document.createElement('button');
        cBtn.className = 'act-btn end';
        cBtn.textContent = 'Use Free Card';
        cBtn.onclick = () => dispatch('USE_JAIL_CARD');
        btns.appendChild(cBtn);
      }
    }
  } else if (state.phase === 'buy' && state.pendingBuy != null) {
    prompt.textContent = 'Make a decision';
    const vBtn = document.createElement('button');
    vBtn.className = 'act-btn buy';
    vBtn.textContent = 'OPEN FOR SALE';
    vBtn.onclick = () => showForSaleModal(state.pendingBuy);
    btns.appendChild(vBtn);
  } else if (state.phase === 'auction' && state.auction) {
    const a = state.auction;
    const bidder = getPlayer(state, a.activeIds[a.bidderIdx]);
    prompt.textContent = `Auction: ${bidder?.name || '...'} is bidding...`;
  } else if (state.phase === 'end') {
    prompt.textContent = 'Tap Done to end your turn';
    const eBtn = document.createElement('button');
    eBtn.className = 'act-btn buy';
    eBtn.textContent = 'DONE';
    eBtn.onclick = () => { boardMode = null; dispatch('END_TURN'); };
    btns.appendChild(eBtn);
  }
}

// ===== EMBEDDED MINI DEED + VIDEO-EXACT POPUPS =====
function buildMiniDeedHTML(tileId, priceBadge = false) {
  const t = TILES[tileId];
  if (!t) return '';
  if (t.type === 'property') {
    const hex = COLOR_GROUPS[t.group].hex;
    return `<div class="mini-deed">
      <div class="mini-deed-head" style="background:${hex}">${t.name}</div>
      <div class="mini-deed-body">
        <div style="text-align:center;font-size:12px;margin-bottom:2px;">${priceBadge ? `<span style="background:#2e8b22;color:#fff;padding:1px 4px;border-radius:3px;font-size:9px;margin-right:3px;">₹${t.price}</span>` : ''}RENT ₹ ${t.rents[0]}</div>
        <div class="mini-deed-row"><span>🏠</span><span>₹ ${t.rents[1]}</span></div>
        <div class="mini-deed-row"><span>🏠🏠</span><span>₹ ${t.rents[2]}</span></div>
        <div class="mini-deed-row"><span>🏠🏠🏠</span><span>₹ ${t.rents[3]}</span></div>
        <div class="mini-deed-row"><span>🏠🏠🏠🏠</span><span>₹ ${t.rents[4]}</span></div>
        <div class="mini-deed-row"><span>🏨</span><span>₹ ${t.rents[5]}</span></div>
        <div style="text-align:center;font-size:8.5px;margin-top:2px;color:#555;">Build ₹${t.buildCost} · Mortgage ₹${t.mortgage}</div>
      </div>
    </div>`;
  }
  if (t.type === 'station') {
    return `<div class="mini-deed">
      <div class="mini-deed-head" style="background:#455a64">${t.name}</div>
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
  `, '#ef6c00', 'cream');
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
        <div style="font-size:32px;line-height:1;">${buyer.emoji}</div>
        <div class="buyer-pill" style="background:${buyer.color}">${buyer.name}</div>
      </div>
    </div>
  `, '#ef6c00', 'cream');
  clearTimeout(boughtTimer);
  boughtTimer = setTimeout(() => {
    if (state?.lastBought?.ts === lb.ts) {
      closeModal();
      state.lastBought = null;
    }
  }, 1900);
}

function showAuctionModal() {
  const a = state?.auction;
  if (!a) return;
  const bidderId = a.activeIds[a.bidderIdx];
  const bidder = getPlayer(state, bidderId);
  if (!bidder) return;
  const minBid = Math.min(bidder.cash, a.highBid + 1);
  const canBid = bidder.cash > a.highBid;
  const isMyTurn = state.mode === 'online' ? bidder.id === net.myPlayerId : !bidder.isBot;

  const histHtml = a.history.length
    ? a.history.map((h, i) => `<div class="bid-pill ${i === 0 ? 'top' : ''}" ${i === 0 ? `style="background:${h.color}"` : ''}>${h.name} : ₹ ${h.amount}</div>`).join('')
    : '<div class="bid-pill">No bids yet</div>';

  openModal(`
    <div class="modal-title">AUCTION</div>
    <div class="popup-split" style="align-items:start;">
      ${buildMiniDeedHTML(a.tileId, true)}
      <div class="popup-side">
        <div style="font-size:12px;font-weight:900;color:${bidder.color}">${bidder.name} <span style="font-weight:700;color:#666">is bidding...</span></div>
        <div class="bid-hist">${histHtml}</div>
      </div>
    </div>
    ${isMyTurn ? `
      <div class="bid-controls">
        <div class="bid-amount-box" id="auc-val">₹ ${minBid}</div>
        <input type="range" class="bid-slider" id="auc-slider" min="${minBid}" max="${Math.max(minBid, bidder.cash)}" value="${minBid}" ${canBid ? '' : 'disabled'} />
        <div class="bid-btns">
          <button class="auc-btn buy" id="auc-bid" ${canBid ? '' : 'disabled style="opacity:0.5"'}>BID</button>
          <button class="auc-btn red" id="auc-fold">FOLD</button>
        </div>
      </div>
    ` : `<div style="text-align:center;margin-top:10px;font-weight:800;font-size:12px;color:#555;">Waiting for ${bidder.name}...</div>`}
  `, '#ef6c00', 'cream');

  if (isMyTurn) {
    const sl = $('auc-slider');
    sl.oninput = () => { $('auc-val').textContent = '₹ ' + sl.value; };
    $('auc-bid').onclick = () => {
      const amt = Number(sl.value);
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
    try { localStorage.setItem('biz_autosave', JSON.stringify(state)); } catch {}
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
    `, '#ef6c00', 'cream');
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
    openModal(`
      <div class="modal-title" style="background:${hex}">${t.name}</div>
      <div style="text-align:center;font-size:20px;font-weight:900">RENT ₹ ${t.rents[0]}</div>
      <div class="deed-sub">Rent is doubled on owning all unimproved sites in the group.</div>
      <table class="deed-table">
        <tr><td>🏠 1 House</td><td>₹ ${t.rents[1]}</td></tr>
        <tr><td>🏠🏠 2 Houses</td><td>₹ ${t.rents[2]}</td></tr>
        <tr><td>🏠🏠🏠 3 Houses</td><td>₹ ${t.rents[3]}</td></tr>
        <tr><td>🏠🏠🏠🏠 4 Houses</td><td>₹ ${t.rents[4]}</td></tr>
        <tr><td>🏨 Hotel</td><td>₹ ${t.rents[5]}</td></tr>
      </table>
      <div class="deed-meta">
        Price: ₹${t.price} · Build: ₹${t.buildCost} each<br/>
        Mortgage: ₹${t.mortgage}
        ${owner ? `<br/><span style="color:${owner.color}">Owned by ${owner.name}</span>` : ''}
      </div>
      <button class="modal-close" id="m-close">CLOSE</button>
    `, hex);
  } else if (t.type === 'station') {
    openModal(`
      <div class="modal-title" style="background:#455a64">${t.name}</div>
      <div style="text-align:center;font-size:20px;font-weight:900">RENT ₹ 25</div>
      <table class="deed-table" style="margin-top:8px">
        <tr><td>2 Stations</td><td>₹ 50</td></tr>
        <tr><td>3 Stations</td><td>₹ 100</td></tr>
        <tr><td>4 Stations</td><td>₹ 200</td></tr>
      </table>
      <div class="deed-meta">Price: ₹${t.price} · Mortgage: ₹${t.mortgage}
        ${owner ? `<br/><span style="color:${owner.color}">Owned by ${owner.name}</span>` : ''}
      </div>
      <button class="modal-close" id="m-close">CLOSE</button>
    `, '#455a64');
  } else if (t.type === 'utility') {
    openModal(`
      <div class="modal-title" style="background:#0277bd">${t.name}</div>
      <p style="text-align:center;font-weight:700;font-size:14px;">
        If one Utility is owned, rent is <b>4×</b> dice roll.<br/><br/>
        If both Utilities are owned, rent is <b>10×</b> dice roll.
      </p>
      <div class="deed-meta">Price: ₹${t.price} · Mortgage: ₹${t.mortgage}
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

function showPlayerInfo(playerId) {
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
  const nw = getPlayerNetWorth(state, playerId);
  const propsHtml = owned.length
    ? owned.map((t) => {
        const pr = state.properties[t.id];
        const col = t.group ? COLOR_GROUPS[t.group].hex : '#546e7a';
        return `<div style="display:flex;justify-content:space-between;padding:5px 8px;margin:3px 0;background:#fff;border-left:6px solid ${col};border-radius:6px;font-size:12px;font-weight:700;">
          <span>${t.name}${pr.mortgaged ? ' (M)' : ''}</span>
          <span>${pr.houses === 5 ? '🏨' : pr.houses > 0 ? '🏠×' + pr.houses : '₹' + t.price}</span>
        </div>`;
      }).join('')
    : '<div style="text-align:center;padding:18px;font-weight:800;color:#8d6e63;">Owns no property.</div>';

  openModal(`
    <div class="modal-title" style="background:#00a896">PLAYER INFORMATION</div>
    <div style="display:flex;align-items:center;justify-content:center;gap:14px;margin:6px 0 10px;">
      <div class="p-av" style="width:62px;height:62px;font-size:34px;border-color:${p.color}">${p.emoji}</div>
      <div>
        <div style="background:${p.color};color:#fff;font-weight:900;padding:4px 18px;border-radius:6px;font-size:15px;margin-bottom:4px;">${p.name}</div>
        <div style="font-weight:900;font-size:17px;color:#2e7d32;">💵 ₹ ${p.cash}</div>
      </div>
    </div>
    <div style="text-align:center;font-size:15px;font-weight:900;margin-bottom:10px;">🏠 ${houses} &nbsp;&nbsp;&nbsp;&nbsp; 🏨 ${hotels}</div>
    <div style="max-height:190px;overflow-y:auto;">${propsHtml}</div>
    <button class="modal-close" id="m-close">CLOSE</button>
  `, '#00a896', 'player-modal');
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
        <input type="number" id="tr-ocash" min="0" max="${me.cash}" value="0" style="width:100%;margin-top:4px;padding:5px;border-radius:6px;border:1px solid #ccc;font-weight:800;" placeholder="Cash ₹" />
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
      <button class="modal-close" id="m-close">CANCEL</button>
    `, '#e65100');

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
      // For local/CPU games, immediately show response prompt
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
  `, '#1565c0');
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
  `, '#1565c0');
  $('mn-update').onclick = () => showUpdateModal();
  $('mn-fair').onclick = () => showFairnessModal();
  $('mn-sound').onclick = () => { sfx.setMuted(!sfx.muted); showMenuModal(); };
  $('mn-home').onclick = () => {
    closeModal();
    clearTimeout(botTimer);
    net.destroy();
    state = null;
    boardMode = null;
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
  `, '#2e7d32');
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

// ===== FAIR BOT AI (uses exact same crypto-RNG dice — ZERO bias!) =====
function scheduleBotIfNeeded() {
  clearTimeout(botTimer);
  if (!state || state.phase === 'gameover' || state.mode === 'online') return;

  // Handle fair bot bidding during Auction
  if (state.phase === 'auction' && state.auction) {
    const a = state.auction;
    const bidder = getPlayer(state, a.activeIds[a.bidderIdx]);
    if (!bidder || !bidder.isBot) return;
    const tile = TILES[a.tileId];
    botTimer = setTimeout(() => {
      if (!state?.auction) return;
      const maxWilling = Math.min(bidder.cash, Math.floor(tile.price * 1.15));
      if (a.highBid + 5 <= maxWilling && bidder.cash > a.highBid) {
        const nextBid = Math.min(maxWilling, a.highBid + Math.max(1, Math.floor(tile.price * 0.08)));
        handleIntent(bidder.id, 'AUCTION_BID', { amount: nextBid });
      } else {
        handleIntent(bidder.id, 'AUCTION_FOLD');
      }
    }, 800);
    return;
  }

  const cp = currentPlayer(state);
  if (!cp || !cp.isBot || cp.bankrupt) return;

  botTimer = setTimeout(() => {
    if (!state || currentPlayer(state)?.id !== cp.id) return;
    if (state.pendingCard) {
      closeModal();
      handleIntent(cp.id, 'DISMISS_CARD');
      return;
    }
    if (state.phase === 'debt') {
      const m = getMortgageableTiles(state, cp.id);
      if (m.length) { handleIntent(cp.id, 'MORTGAGE', { tileId: m[0] }); return; }
      const s = getSellableTiles(state, cp.id);
      if (s.length) { handleIntent(cp.id, 'SELL', { tileId: s[0] }); return; }
      handleIntent(cp.id, 'BANKRUPT');
      return;
    }
    if (state.phase === 'roll') {
      if (cp.inJail && cp.jailCards > 0) handleIntent(cp.id, 'USE_JAIL_CARD');
      else if (cp.inJail && cp.cash >= 250) handleIntent(cp.id, 'PAY_JAIL');
      handleIntent(cp.id, 'ROLL');
    } else if (state.phase === 'buy') {
      const tile = TILES[state.pendingBuy];
      if (tile && cp.cash >= tile.price) handleIntent(cp.id, 'BUY');
      else handleIntent(cp.id, 'START_AUCTION');
    } else if (state.phase === 'end') {
      const buildable = getBuildableTiles(state, cp.id);
      if (buildable.length && cp.cash >= TILES[buildable[0]].buildCost + 120) {
        handleIntent(cp.id, 'BUILD', { tileId: buildable[0] });
        return;
      }
      handleIntent(cp.id, 'END_TURN');
    }
  }, 850);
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
      <div class="pi-dot" style="background:${p.color}">${p.emoji}</div>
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
  list.innerHTML = players.map((p) => `
    <div class="op-item">
      <div class="pi-dot" style="background:${p.color}">${p.emoji}</div>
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
  `, '#1565c0');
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

$('btn-home-sound').textContent = sfx.muted ? '🔇' : '🔊';
$('btn-home-sound').onclick = () => {
  sfx.setMuted(!sfx.muted);
  $('btn-home-sound').textContent = sfx.muted ? '🔇' : '🔊';
};
$('btn-home-fair').onclick = showFairnessModal;
$('btn-home-update').onclick = showUpdateModal;
$('btn-version-pill').onclick = showUpdateModal;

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
  boardMode = null;
  buildBoardDOM();
  showScreen('game');
  renderDie($('die1'), 1);
  renderDie($('die2'), 6);
  renderGame();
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
  const code = $('join-code-input').value.trim();
  if (code.length < 4) return toast('Enter a valid room code');
  $('online-status').textContent = `Connecting to ${code.toUpperCase()}...`;
  try {
    await net.joinRoom(code, name);
  } catch (err) {
    $('online-status').textContent = '⚠ ' + err.message;
  }
};

$('btn-start-online').onclick = () => {
  if (!net.isHost || net.lobbyPlayers.length < 2) return;
  state = createInitialState(net.lobbyPlayers, 'online');
  boardMode = null;
  buildBoardDOM();
  net.broadcastState(state, []);
  showScreen('game');
  renderDie($('die1'), 1);
  renderDie($('die2'), 6);
  renderGame();
};

// In-game action bar
$('btn-menu').onclick = showMenuModal;
$('btn-open-log-multi').onclick = showFairnessModal;
$('dice-box').onclick = () => { if (canActNow() && state?.phase === 'roll') dispatch('ROLL'); };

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
    build: { title: 'BUILD', text: 'To BUILD a House or Hotel, tap on highlighted land on the board.<br/><small>Note: You need to own all properties under the same coloured group to build. They must be built symmetrically.</small>', icon: '🏠' },
    sell: { title: 'SELL', text: 'To SELL a House or Hotel, tap on highlighted land on the board.', icon: '🏨' },
    mortgage: { title: 'MORTGAGE', text: 'To MORTGAGE, tap on the highlighted land.', icon: '🚫' },
    redeem: { title: 'REDEEM', text: 'To REDEEM, tap on the highlighted land.', icon: '✅' },
  };
  const h = hints[mode];
  if (h) {
    openModal(`
      <div class="modal-title" style="background:#ef6c00">${h.title}</div>
      <div style="text-align:center;font-weight:800;font-size:14px;padding:6px 4px;">${h.text}</div>
      <div style="text-align:center;font-size:44px;margin:10px 0;">${h.icon}</div>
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
silentUpdateCheck();
