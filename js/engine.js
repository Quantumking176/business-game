import {
  TILES,
  COLOR_GROUPS,
  STATION_TILES,
  UTILITY_TILES,
  CHANCE_CARDS,
  CHEST_CARDS,
  STARTING_CASH,
  GO_SALARY,
  JAIL_FINE,
  PLAYER_STYLES,
} from './data.js';
import { rollBalancedDice, fairShuffle, fairInt } from './rng.js';

export function createInitialState(playersConfig, mode = 'local') {
  const players = playersConfig.map((p, idx) => ({
    id: p.id || `p${idx}`,
    name: (p.name || `Player ${idx + 1}`).slice(0, 14),
    isBot: !!p.isBot,
    peerId: p.peerId || null,
    uid: p.uid || null,
    avatarIdx: typeof p.avatarIdx === 'number' ? p.avatarIdx : idx,
    color: p.color || PLAYER_STYLES[idx % PLAYER_STYLES.length].color,
    emoji: p.emoji || PLAYER_STYLES[idx % PLAYER_STYLES.length].emoji,
    cash: STARTING_CASH,
    pos: 0,
    inJail: false,
    jailTurns: 0,
    jailCards: 0,
    lastCreditorId: null,
    bankrupt: false,
  }));

  const properties = {};
  for (const t of TILES) {
    if (t.type === 'property' || t.type === 'station' || t.type === 'utility') {
      properties[t.id] = { owner: null, houses: 0, mortgaged: false }; // houses: 0..4, 5 = hotel
    }
  }

  return {
    mode, // 'cpu' | 'local' | 'online'
    players,
    properties,
    currentIdx: 0,
    phase: 'roll', // 'roll' | 'buy' | 'end' | 'debt' | 'gameover'
    lastDice: null,
    doublesCount: 0,
    pendingBuy: null, // tileId
    pendingCard: null, // { deck, text, playerId }
    pendingTrade: null, // trade offer object
    pendingDebt: null, // { playerId, creditorId, amount, reason }
    auction: null, // { tileId, activeIds, bidderIdx, highBid, highBidderId, history: [{playerId, name, color, amount}] }
    lastBought: null, // { tileId, playerId, price, ts }
    chanceDeck: fairShuffle(CHANCE_CARDS.map((c) => c.id)),
    chestDeck: fairShuffle(CHEST_CARDS.map((c) => c.id)),
    turnNumber: 1,
    log: ['Game started! All players begin with ₹' + STARTING_CASH + '.'],
    fairnessLog: [], // [{ seq, playerName, die1, die2, total, isDouble, raw1, raw2, source, ts }]
    diceStats: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 },
    totalRolls: 0,
    winnerId: null,
    seq: 1,
    turnStartedAt: Date.now(),
    diceCycleUsed: [],
    diceCycleNumber: 1,
  };
}

export function getPlayer(state, id) {
  return state.players.find((p) => p.id === id) || null;
}

export function currentPlayer(state) {
  return state.players[state.currentIdx];
}

export function addLog(state, msg) {
  state.log.unshift(msg);
  if (state.log.length > 60) state.log.pop();
}

export function ownsFullGroup(state, playerId, groupKey) {
  const g = COLOR_GROUPS[groupKey];
  if (!g) return false;
  return g.tiles.every((tid) => state.properties[tid]?.owner === playerId);
}

export function countStations(state, playerId) {
  return STATION_TILES.filter((tid) => state.properties[tid]?.owner === playerId).length;
}

export function countUtilities(state, playerId) {
  return UTILITY_TILES.filter((tid) => state.properties[tid]?.owner === playerId).length;
}

export function calcRent(state, tileId, diceTotal = 0, doubleStation = false) {
  const tile = TILES[tileId];
  const prop = state.properties[tileId];
  if (!prop || !prop.owner || prop.mortgaged) return 0;

  if (tile.type === 'property') {
    if (prop.houses > 0) return tile.rents[prop.houses];
    const base = tile.rents[0];
    return ownsFullGroup(state, prop.owner, tile.group) ? base * 2 : base;
  }
  if (tile.type === 'station') {
    const cnt = countStations(state, prop.owner);
    const rent = tile.rents[Math.max(0, cnt - 1)] || 25;
    return doubleStation ? rent * 2 : rent;
  }
  if (tile.type === 'utility') {
    const cnt = countUtilities(state, prop.owner);
    const d = diceTotal || (state.lastDice?.total ?? 7);
    return (cnt >= 2 ? 10 : 4) * d;
  }
  return 0;
}

export function getBuildableTiles(state, playerId) {
  const result = [];
  for (const [groupKey, group] of Object.entries(COLOR_GROUPS)) {
    if (!ownsFullGroup(state, playerId, groupKey)) continue;
    const props = group.tiles.map((id) => state.properties[id]);
    if (props.some((p) => p.mortgaged)) continue;
    const minH = Math.min(...props.map((p) => p.houses));
    const player = getPlayer(state, playerId);
    if (!player || player.cash < group.houseCost) continue;
    for (const tid of group.tiles) {
      const p = state.properties[tid];
      if (p.houses < 5 && p.houses === minH) {
        result.push(tid);
      }
    }
  }
  return result;
}

export function getSellableTiles(state, playerId) {
  const result = [];
  for (const [, group] of Object.entries(COLOR_GROUPS)) {
    const props = group.tiles.map((id) => ({ id, ...state.properties[id] }));
    const owned = props.filter((p) => p.owner === playerId);
    if (owned.length === 0) continue;
    const maxH = Math.max(...owned.map((p) => p.houses));
    if (maxH <= 0) continue;
    for (const p of owned) {
      if (p.houses === maxH && p.houses > 0) result.push(p.id);
    }
  }
  return result;
}

export function getMortgageableTiles(state, playerId) {
  const result = [];
  for (const t of TILES) {
    const p = state.properties[t.id];
    if (!p || p.owner !== playerId || p.mortgaged) continue;
    if (t.type === 'property') {
      const group = COLOR_GROUPS[t.group];
      if (group.tiles.some((tid) => state.properties[tid].houses > 0)) continue;
    }
    result.push(t.id);
  }
  return result;
}

export function getRedeemableTiles(state, playerId) {
  const player = getPlayer(state, playerId);
  if (!player) return [];
  const result = [];
  for (const t of TILES) {
    const p = state.properties[t.id];
    if (!p || p.owner !== playerId || !p.mortgaged) continue;
    const cost = Math.ceil(t.mortgage * 1.1);
    if (player.cash >= cost) result.push(t.id);
  }
  return result;
}

export function getPlayerNetWorth(state, playerId) {
  const player = getPlayer(state, playerId);
  if (!player || player.bankrupt) return 0;
  let total = player.cash;
  for (const t of TILES) {
    const p = state.properties[t.id];
    if (!p || p.owner !== playerId) continue;
    total += p.mortgaged ? Math.floor(t.price / 2) : t.price;
    if (p.houses > 0 && t.buildCost) total += p.houses * t.buildCost;
  }
  return total;
}

function sendToJail(state, player, events = null) {
  const from = player.pos;
  player.pos = 10;
  player.inJail = true;
  player.jailTurns = 0;
  state.doublesCount = 0;
  state.phase = 'end';
  if (events) events.push({ type: 'jailMove', playerId: player.id, from, to: 10 });
  addLog(state, `${player.name} was sent to Jail!`);
}

function chargePlayer(state, player, amount, creditorId, reason) {
  if (amount <= 0) return true;
  player.cash -= amount;
  if (creditorId) {
    const cred = getPlayer(state, creditorId);
    if (cred) cred.cash += amount;
  }
  if (player.cash < 0) {
    player.lastCreditorId = creditorId || null;
    addLog(state, `⚠ ${player.name} is negative (₹${player.cash}) after ${reason}! Must reach ₹0+ before next turn.`);
  }
  return true;
}

export function resolveDebtIfPossible(state) {
  for (const p of state.players) {
    if (p.cash >= 0) p.lastCreditorId = null;
  }
  if (!state.pendingDebt) return false;
  const { playerId, creditorId, amount, reason } = state.pendingDebt;
  const player = getPlayer(state, playerId);
  if (!player || player.cash < amount) return false;
  player.cash -= amount;
  if (creditorId) {
    const cred = getPlayer(state, creditorId);
    if (cred) cred.cash += amount;
  }
  addLog(state, `${player.name} paid ₹${amount} (${reason}).`);
  state.pendingDebt = null;
  state.phase = state.lastDice?.isDouble && !player.inJail ? 'roll' : 'end';
  return true;
}

export function declareBankruptcy(state, playerId) {
  const player = getPlayer(state, playerId);
  if (!player || player.bankrupt) return;
  const creditorId = state.pendingDebt?.creditorId || player.lastCreditorId || null;
  const creditor = creditorId ? getPlayer(state, creditorId) : null;

  if (creditor && player.cash > 0) {
    creditor.cash += player.cash;
  }
  player.cash = 0;
  player.lastCreditorId = null;
  player.bankrupt = true;

  for (const t of TILES) {
    const p = state.properties[t.id];
    if (p && p.owner === playerId) {
      if (creditor && !creditor.bankrupt) {
        p.owner = creditor.id;
      } else {
        p.owner = null;
        p.houses = 0;
        p.mortgaged = false;
      }
    }
  }

  state.pendingDebt = null;
  state.pendingBuy = null;
  addLog(state, `${player.name} went bankrupt${creditor ? ` to ${creditor.name}` : ''}!`);

  const alive = state.players.filter((p) => !p.bankrupt);
  if (alive.length === 1) {
    state.winnerId = alive[0].id;
    state.phase = 'gameover';
    addLog(state, `🏆 ${alive[0].name} wins the game!`);
    return;
  }
  advanceTurn(state, true);
}

// 100% uniformly random card draw using CSPRNG rejection sampling
function drawCard(state, deckName, player) {
  const isChance = deckName === 'chance';
  const source = isChance ? CHANCE_CARDS : CHEST_CARDS;
  const idx = fairInt(source.length).value;
  const base = source[idx];

  if (base.action === 'randomCity') {
    const cityTiles = TILES.filter((t) => t.type === 'property' && t.id !== player.pos);
    const chosen = cityTiles[fairInt(cityTiles.length).value];
    const text = base.collectGo
      ? `Move to ${chosen.name}! (Pass GO: collect ₹${GO_SALARY})`
      : `Go to ${chosen.name} without passing GO. (Do not collect ₹${GO_SALARY})`;
    return { ...base, action: 'moveTo', target: chosen.id, text };
  }
  return { ...base };
}

function applyLanding(state, player, tileId, events, opts = {}) {
  const tile = TILES[tileId];
  if (tile.type === 'go') {
    addLog(state, `${player.name} landed on GO.`);
  } else if (tile.type === 'parking') {
    addLog(state, `${player.name} is resting at Free Parking.`);
  } else if (tile.type === 'jail') {
    addLog(state, `${player.name} is just visiting Jail.`);
  } else if (tile.type === 'gotojail') {
    events.push({ type: 'notice', text: `${player.name} sent to JAIL!`, tone: 'bad' });
    events.push({ type: 'jail', playerId: player.id });
    sendToJail(state, player, events);
    return;
  } else if (tile.type === 'tax') {
    events.push({ type: 'notice', text: `${tile.name}: -₹${tile.amount}`, tone: 'bad' });
    events.push({ type: 'pay', playerId: player.id, amount: tile.amount, reason: 'tax' });
    addLog(state, `${player.name} pays ${tile.name}: ₹${tile.amount}.`);
    chargePlayer(state, player, tile.amount, null, tile.name);
  } else if (tile.type === 'chance' || tile.type === 'chest') {
    const card = drawCard(state, tile.type, player);
    events.push({ type: 'card', deck: tile.type, text: card.text });
    state.pendingCard = { deck: tile.type, text: card.text, playerId: player.id };
    addLog(state, `${player.name} drew ${tile.type === 'chance' ? 'Chance' : 'Community Chest'}: "${card.text}"`);
    applyCard(state, player, card, events);
    return;
  } else if (tile.type === 'property' || tile.type === 'station' || tile.type === 'utility') {
    const prop = state.properties[tileId];
    if (!prop.owner) {
      state.pendingBuy = tileId;
      state.phase = 'buy';
      return;
    } else if (prop.owner !== player.id) {
      if (prop.mortgaged) {
        events.push({ type: 'notice', text: `${tile.name} is mortgaged — no rent!`, tone: 'info' });
        addLog(state, `${tile.name} is mortgaged — no rent due.`);
      } else {
        const owner = getPlayer(state, prop.owner);
        const rent = calcRent(state, tileId, state.lastDice?.total || 0, !!opts.doubleStation);
        events.push({ type: 'notice', text: `${player.name} pays ₹${rent} rent to ${owner.name} (${tile.name})`, tone: 'bad' });
        events.push({ type: 'pay', playerId: player.id, to: owner.id, amount: rent, tileId });
        addLog(state, `${player.name} pays ₹${rent} rent to ${owner.name} for ${tile.name}.`);
        chargePlayer(state, player, rent, owner.id, `Rent for ${tile.name}`);
      }
    }
  }
  state.phase = state.lastDice?.isDouble && !player.inJail ? 'roll' : 'end';
}

function applyCard(state, player, card, events) {
  if (card.action === 'cash') {
    if (card.amount >= 0) {
      player.cash += card.amount;
      if (player.cash >= 0) player.lastCreditorId = null;
      events.push({ type: 'notice', text: `${player.name} received +₹${card.amount}!`, tone: 'good' });
      events.push({ type: 'cash', playerId: player.id, amount: card.amount });
    } else {
      events.push({ type: 'notice', text: `${player.name} paid -₹${-card.amount}`, tone: 'bad' });
      events.push({ type: 'pay', playerId: player.id, amount: -card.amount });
      chargePlayer(state, player, -card.amount, null, card.text);
    }
  } else if (card.action === 'jail') {
    events.push({ type: 'jail', playerId: player.id });
    sendToJail(state, player, events);
    return;
  } else if (card.action === 'jailCard') {
    player.jailCards += 1;
    events.push({ type: 'notice', text: `${player.name} got a Jail Free Card!`, tone: 'good' });
  } else if (card.action === 'moveTo') {
    const oldPos = player.pos;
    const avoidGo = !card.collectGo;
    const stepDir = avoidGo ? (card.target < oldPos ? -1 : 1) : 1;
    if (card.collectGo && ((card.target < oldPos) || (card.target === 0 && oldPos !== 0))) {
      player.cash += GO_SALARY;
      if (player.cash >= 0) player.lastCreditorId = null;
      addLog(state, `${player.name} passed GO and collected ₹${GO_SALARY}.`);
      events.push({ type: 'passGo', playerId: player.id, amount: GO_SALARY });
    }
    player.pos = card.target;
    events.push({ type: 'move', playerId: player.id, from: oldPos, to: card.target, stepDir, avoidGo });
    applyLanding(state, player, card.target, events);
    return;
  } else if (card.action === 'moveBy') {
    const oldPos = player.pos;
    const newPos = (oldPos + card.steps + 40) % 40;
    const stepDir = card.steps < 0 ? -1 : 1;
    player.pos = newPos;
    events.push({ type: 'move', playerId: player.id, from: oldPos, to: newPos, stepDir, avoidGo: card.steps < 0 });
    applyLanding(state, player, newPos, events);
    return;
  } else if (card.action === 'collectEach') {
    let total = 0;
    for (const other of state.players) {
      if (other.id === player.id || other.bankrupt) continue;
      chargePlayer(state, other, card.amount, player.id, card.text);
      total += card.amount;
      events.push({ type: 'pay', playerId: other.id, to: player.id, amount: card.amount });
    }
    if (player.cash >= 0) player.lastCreditorId = null;
    events.push({ type: 'notice', text: `${player.name} collected ₹${total} total!`, tone: 'good' });
  }

  state.phase = state.lastDice?.isDouble && !player.inJail ? 'roll' : 'end';
}

export function performRoll(state) {
  const events = [];
  if (state.phase !== 'roll') return events;
  const player = currentPlayer(state);
  if (!player || player.bankrupt) return events;
  if (player.cash < 0) return events; // must reach ₹0+ first!

  const roll = rollBalancedDice(state);
  state.lastDice = roll;
  state.totalRolls += 1;
  state.diceStats[roll.die1] = (state.diceStats[roll.die1] || 0) + 1;
  state.diceStats[roll.die2] = (state.diceStats[roll.die2] || 0) + 1;
  state.fairnessLog.unshift({
    seq: state.seq++,
    playerName: player.name,
    ...roll,
  });
  if (state.fairnessLog.length > 100) state.fairnessLog.pop();

  events.push({ type: 'dice', roll });
  addLog(state, `${player.name} rolled ${roll.die1} + ${roll.die2} = ${roll.total}${roll.isDouble ? ' (DOUBLES!)' : ''}`);

  if (player.inJail) {
    if (roll.isDouble) {
      player.inJail = false;
      player.jailTurns = 0;
      addLog(state, `${player.name} rolled doubles and escaped Jail!`);
      events.push({ type: 'notice', text: `DOUBLES! ${player.name} escapes Jail!`, tone: 'good' });
      const oldPos = player.pos;
      const newPos = (oldPos + roll.total) % 40;
      player.pos = newPos;
      events.push({ type: 'move', playerId: player.id, from: oldPos, to: newPos });
      applyLanding(state, player, newPos, events);
      // Jail doubles release the player but do not grant an extra roll. Keep a
      // pending purchase (or other landing decision) intact before ending.
      if (state.phase === 'roll') state.phase = 'end';
    } else {
      player.jailTurns += 1;
      if (player.jailTurns >= 3) {
        addLog(state, `${player.name} failed 3 turns in Jail — charged ₹${JAIL_FINE} & released!`);
        events.push({ type: 'notice', text: `3rd try failed! Charged ₹${JAIL_FINE} & released!`, tone: 'bad' });
        events.push({ type: 'pay', playerId: player.id, amount: JAIL_FINE, reason: 'jail' });
        player.inJail = false;
        player.jailTurns = 0;
        chargePlayer(state, player, JAIL_FINE, null, 'Jail fine (3 turns)');
        const oldPos = player.pos;
        const newPos = (oldPos + roll.total) % 40;
        player.pos = newPos;
        events.push({ type: 'move', playerId: player.id, from: oldPos, to: newPos });
        applyLanding(state, player, newPos, events);
      } else {
        addLog(state, `${player.name} stays in Jail (attempt ${player.jailTurns}/3).`);
        events.push({ type: 'notice', text: `No double — stay in Jail (${player.jailTurns}/3)`, tone: 'info' });
        state.phase = 'end';
      }
    }
    return events;
  }

  if (roll.isDouble) {
    state.doublesCount += 1;
    if (state.doublesCount >= 3) {
      addLog(state, `${player.name} rolled 3 doubles in a row — Go to Jail!`);
      events.push({ type: 'notice', text: `3 doubles in a row — Go to Jail!`, tone: 'bad' });
      events.push({ type: 'jail', playerId: player.id });
      sendToJail(state, player, events);
      return events;
    }
  } else {
    state.doublesCount = 0;
  }

  const oldPos = player.pos;
  const newPos = (oldPos + roll.total) % 40;
  const passedGo = newPos < oldPos;
  if (passedGo) {
    player.cash += GO_SALARY;
    if (player.cash >= 0) player.lastCreditorId = null;
    addLog(state, `${player.name} passed GO and collected ₹${GO_SALARY}!`);
  }
  player.pos = newPos;
  events.push({ type: 'move', playerId: player.id, from: oldPos, to: newPos, passedGo });
  if (passedGo) events.push({ type: 'passGo', playerId: player.id, amount: GO_SALARY });
  applyLanding(state, player, newPos, events);
  return events;
}

export function performPayJail(state) {
  const player = currentPlayer(state);
  if (!player || !player.inJail || state.phase !== 'roll') return false;
  chargePlayer(state, player, JAIL_FINE, null, 'Jail bail');
  player.inJail = false;
  player.jailTurns = 0;
  addLog(state, `${player.name} paid ₹${JAIL_FINE} to get out of Jail!`);
  return true;
}

export function performUseJailCard(state) {
  const player = currentPlayer(state);
  if (!player || !player.inJail || player.jailCards <= 0 || state.phase !== 'roll') return false;
  player.jailCards -= 1;
  player.inJail = false;
  player.jailTurns = 0;
  addLog(state, `${player.name} used a Get Out of Jail Free card.`);
  return true;
}

export function performBuy(state) {
  if (state.phase !== 'buy' || state.pendingBuy == null) return false;
  const player = currentPlayer(state);
  const tile = TILES[state.pendingBuy];
  const prop = state.properties[tile.id];
  if (!tile || !prop || prop.owner || player.cash < tile.price) return false;

  player.cash -= tile.price;
  prop.owner = player.id;
  addLog(state, `${player.name} bought ${tile.name} for ₹${tile.price}.`);
  state.lastBought = { tileId: tile.id, playerId: player.id, price: tile.price, ts: Date.now() };
  state.pendingBuy = null;
  state.phase = state.lastDice?.isDouble && !player.inJail ? 'roll' : 'end';
  return true;
}

export function performPassBuy(state) {
  if (state.phase !== 'buy' || state.pendingBuy == null) return false;
  const player = currentPlayer(state);
  const tile = TILES[state.pendingBuy];
  addLog(state, `${player.name} skipped buying ${tile?.name || 'property'}.`);
  state.pendingBuy = null;
  state.phase = state.lastDice?.isDouble && !player.inJail ? 'roll' : 'end';
  return true;
}

export function startAuction(state) {
  if (state.phase !== 'buy' || state.pendingBuy == null) return false;
  const tileId = state.pendingBuy;
  const tile = TILES[tileId];
  // Include ALL non-bankrupt players in turn order so everyone gets a visible turn/auto-fold
  const n = state.players.length;
  const activeIds = [];
  for (let i = 0; i < n; i++) {
    const p = state.players[(state.currentIdx + i) % n];
    if (p && !p.bankrupt) activeIds.push(p.id);
  }
  if (activeIds.length === 0) {
    state.pendingBuy = null;
    state.phase = state.lastDice?.isDouble && !currentPlayer(state).inJail ? 'roll' : 'end';
    return false;
  }
  state.pendingBuy = null;
  state.phase = 'auction';
  state.auction = {
    tileId,
    activeIds,
    foldedIds: [],
    bidderIdx: 0,
    bidStartedAt: Date.now(),
    highBid: 0,
    highBidderId: null,
    history: [],
  };
  addLog(state, `Auction started for ${tile.name}!`);
  return true;
}

export function needsAuctionAutoFold(state) {
  const a = state?.auction;
  if (state?.phase !== 'auction' || !a || !a.activeIds.length) return null;
  const bidderId = a.activeIds[a.bidderIdx];
  const player = getPlayer(state, bidderId);
  if (!player) return null;
  const minBid = a.highBid + 1;
  if (player.cash < minBid) {
    const reason = player.cash <= 0
      ? `cash ₹${player.cash} < ₹${minBid}`
      : `max ₹${player.cash} < ₹${minBid}`;
    return { player, minBid, reason };
  }
  return null;
}

export function placeAuctionBid(state, playerId, amount) {
  const a = state.auction;
  if (state.phase !== 'auction' || !a) return false;
  if (a.activeIds[a.bidderIdx] !== playerId) return false;
  // Never allow a player to bid against themselves
  if (a.highBidderId === playerId) {
    if (a.activeIds.length === 1) finishAuction(state);
    return false;
  }
  const player = getPlayer(state, playerId);
  const bid = Math.floor(Number(amount));
  if (!player || !Number.isFinite(bid) || bid <= a.highBid || bid > player.cash) return false;

  a.highBid = bid;
  a.highBidderId = playerId;
  a.history.unshift({ playerId, name: player.name, color: player.color, amount: bid });
  if (a.history.length > 8) a.history.pop();
  addLog(state, `${player.name} bid ₹${bid} on ${TILES[a.tileId].name}.`);

  // If this player is the sole remaining active bidder, end immediately after 1 bid!
  if (a.activeIds.length === 1) {
    finishAuction(state);
    return true;
  }
  a.bidderIdx = (a.bidderIdx + 1) % a.activeIds.length;
  a.bidStartedAt = Date.now();
  return true;
}

export function foldAuction(state, playerId, { auto = false, reason = '' } = {}) {
  const a = state.auction;
  if (state.phase !== 'auction' || !a) return false;
  const pos = a.activeIds.indexOf(playerId);
  if (pos === -1 || pos !== a.bidderIdx) return false;
  const player = getPlayer(state, playerId);

  a.activeIds.splice(pos, 1);
  if (!a.foldedIds) a.foldedIds = [];
  a.foldedIds.push(playerId);
  a.history.unshift({
    playerId,
    name: player?.name || 'Player',
    color: player?.color || '#b71c1c',
    folded: true,
    auto: !!auto,
    reason: reason || (auto ? 'Insufficient cash' : 'Folded'),
  });
  if (a.history.length > 8) a.history.pop();
  addLog(state, `${player?.name || 'Player'} ${auto ? `auto-folded (${reason})` : 'folded'} in auction.`);

  if (a.activeIds.length === 0) {
    finishAuction(state);
    return true;
  }
  if (a.activeIds.length === 1 && a.highBidderId && a.activeIds[0] === a.highBidderId) {
    finishAuction(state);
    return true;
  }
  a.bidderIdx = a.bidderIdx % a.activeIds.length;
  a.bidStartedAt = Date.now();
  return true;
}

function finishAuction(state) {
  const a = state.auction;
  const tile = TILES[a.tileId];
  if (a.highBidderId && a.highBid > 0) {
    const winner = getPlayer(state, a.highBidderId);
    if (winner && winner.cash >= a.highBid) {
      winner.cash -= a.highBid;
      state.properties[a.tileId].owner = winner.id;
      addLog(state, `${winner.name} won ${tile.name} at auction for ₹${a.highBid}!`);
      state.lastBought = { tileId: a.tileId, playerId: winner.id, price: a.highBid, ts: Date.now(), fromAuction: true };
    }
  } else {
    addLog(state, `No one could afford to bid on ${tile.name}.`);
  }
  state.auction = null;
  const cp = currentPlayer(state);
  state.phase = state.lastDice?.isDouble && !cp.inJail ? 'roll' : 'end';
}

export function performBuild(state, tileId, actorId = null) {
  const cp = currentPlayer(state);
  const pid = actorId || cp?.id;
  if (!cp || pid !== cp.id || state.phase === 'gameover') return false;
  const player = getPlayer(state, pid);
  const tile = TILES[tileId];
  if (!player || !tile || tile.type !== 'property') return false;
  if (!getBuildableTiles(state, pid).includes(tileId)) return false;
  const cost = tile.buildCost;
  if (player.cash < cost) return false;
  player.cash -= cost;
  state.properties[tileId].houses += 1;
  const h = state.properties[tileId].houses;
  addLog(state, `${player.name} built ${h === 5 ? 'a Hotel' : `House #${h}`} on ${tile.name} (₹${cost}).`);
  return true;
}

export function performSellHouse(state, tileId, actorId = null) {
  const cp = currentPlayer(state);
  const pid = actorId || cp?.id;
  if (!cp || pid !== cp.id || state.phase === 'gameover') return false;
  const player = getPlayer(state, pid);
  const tile = TILES[tileId];
  if (!player || !tile || tile.type !== 'property') return false;
  if (!getSellableTiles(state, pid).includes(tileId)) return false;
  const refund = Math.floor(tile.buildCost / 2);
  state.properties[tileId].houses -= 1;
  player.cash += refund;
  addLog(state, `${player.name} sold a building on ${tile.name} for ₹${refund}.`);
  resolveDebtIfPossible(state);
  return true;
}

export function performMortgage(state, tileId, actorId = null) {
  const cp = currentPlayer(state);
  const pid = actorId || cp?.id;
  if (!cp || pid !== cp.id || state.phase === 'gameover') return false;
  const player = getPlayer(state, pid);
  const tile = TILES[tileId];
  if (!player || !tile) return false;
  if (!getMortgageableTiles(state, pid).includes(tileId)) return false;
  state.properties[tileId].mortgaged = true;
  player.cash += tile.mortgage;
  addLog(state, `${player.name} mortgaged ${tile.name} for ₹${tile.mortgage}.`);
  resolveDebtIfPossible(state);
  return true;
}

export function performRedeem(state, tileId, actorId = null) {
  const cp = currentPlayer(state);
  const pid = actorId || cp?.id;
  if (!cp || pid !== cp.id || state.phase === 'gameover') return false;
  const player = getPlayer(state, pid);
  const tile = TILES[tileId];
  if (!player || !tile) return false;
  if (!getRedeemableTiles(state, pid).includes(tileId)) return false;
  const cost = Math.ceil(tile.mortgage * 1.1);
  player.cash -= cost;
  state.properties[tileId].mortgaged = false;
  addLog(state, `${player.name} redeemed ${tile.name} for ₹${cost}.`);
  return true;
}

export function performTradeOffer(state, offer) {
  // offer: { fromId, toId, offerCash, offerProps, requestCash, requestProps }
  const cp = currentPlayer(state);
  if (!cp || offer.fromId !== cp.id || state.phase === 'gameover') return false;
  const from = getPlayer(state, offer.fromId);
  const to = getPlayer(state, offer.toId);
  if (!from || !to || from.bankrupt || to.bankrupt || from.id === to.id) return false;
  if (offer.offerCash < 0 || offer.requestCash < 0) return false;
  if (offer.offerCash > 0 && from.cash < offer.offerCash) return false;
  if (!offer.offerProps.every((id) => state.properties[id]?.owner === from.id && state.properties[id]?.houses === 0)) return false;
  if (!offer.requestProps.every((id) => state.properties[id]?.owner === to.id && state.properties[id]?.houses === 0)) return false;
  state.pendingTrade = { ...offer };
  addLog(state, `${from.name} proposed a trade to ${to.name}.`);
  return true;
}

export function performTradeRespond(state, accept) {
  const t = state.pendingTrade;
  if (!t) return false;
  const from = getPlayer(state, t.fromId);
  const to = getPlayer(state, t.toId);
  state.pendingTrade = null;
  if (!accept || !from || !to) {
    addLog(state, `Trade between ${from?.name} and ${to?.name} was declined.`);
    return true;
  }
  if ((t.offerCash > 0 && from.cash < t.offerCash) || (t.requestCash > 0 && to.cash < t.requestCash)) {
    addLog(state, `Trade failed — insufficient cash.`);
    return false;
  }
  from.cash = from.cash - t.offerCash + t.requestCash;
  to.cash = to.cash + t.offerCash - t.requestCash;
  if (from.cash >= 0) from.lastCreditorId = null;
  if (to.cash >= 0) to.lastCreditorId = null;
  for (const id of t.offerProps) state.properties[id].owner = to.id;
  for (const id of t.requestProps) state.properties[id].owner = from.id;
  addLog(state, `🤝 Trade accepted between ${from.name} and ${to.name}!`);
  return true;
}

export function advanceTurn(state, force = false) {
  if (state.phase === 'gameover') return false;
  if (!force && state.phase !== 'end') return false;
  if (!force && currentPlayer(state)?.cash < 0) return false; // Must recover to ₹0+ first!
  state.pendingCard = null;
  state.pendingBuy = null;
  state.doublesCount = 0;

  let next = state.currentIdx;
  for (let i = 0; i < state.players.length; i++) {
    next = (next + 1) % state.players.length;
    if (next === 0) state.turnNumber += 1;
    if (!state.players[next].bankrupt) {
      state.currentIdx = next;
      break;
    }
  }
  state.phase = 'roll';
  state.turnStartedAt = Date.now();
  return true;
}

export function dismissCard(state) {
  state.pendingCard = null;
}

export function getOwnedTiles(state, playerId) {
  return TILES.filter((t) => state.properties[t.id]?.owner === playerId);
}
