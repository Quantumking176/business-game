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
import { rollFairDice, fairShuffle } from './rng.js';

export function createInitialState(playersConfig, mode = 'local') {
  const players = playersConfig.map((p, idx) => ({
    id: p.id || `p${idx}`,
    name: (p.name || `Player ${idx + 1}`).slice(0, 14),
    isBot: !!p.isBot,
    peerId: p.peerId || null,
    color: p.color || PLAYER_STYLES[idx % PLAYER_STYLES.length].color,
    emoji: p.emoji || PLAYER_STYLES[idx % PLAYER_STYLES.length].emoji,
    cash: STARTING_CASH,
    pos: 0,
    inJail: false,
    jailTurns: 0,
    jailCards: 0,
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
  if (amount <= 0) return;
  if (player.cash >= amount) {
    player.cash -= amount;
    if (creditorId) {
      const cred = getPlayer(state, creditorId);
      if (cred) cred.cash += amount;
    }
    return true;
  }
  // Check if player can liquidate enough to survive
  state.pendingDebt = { playerId: player.id, creditorId, amount, reason };
  state.phase = 'debt';
  addLog(state, `${player.name} owes ₹${amount} (${reason}) — sell, mortgage, or declare bankruptcy!`);
  return false;
}

export function resolveDebtIfPossible(state) {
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
  const creditorId = state.pendingDebt?.creditorId || null;
  const creditor = creditorId ? getPlayer(state, creditorId) : null;

  if (creditor) {
    creditor.cash += Math.max(0, player.cash);
  }
  player.cash = 0;
  player.bankrupt = true;

  for (const t of TILES) {
    const p = state.properties[t.id];
    if (p && p.owner === playerId) {
      if (creditor) {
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

function drawCard(state, deckName) {
  const isChance = deckName === 'chance';
  const deckKey = isChance ? 'chanceDeck' : 'chestDeck';
  const source = isChance ? CHANCE_CARDS : CHEST_CARDS;
  if (state[deckKey].length === 0) {
    state[deckKey] = fairShuffle(source.map((c) => c.id));
  }
  const cid = state[deckKey].shift();
  state[deckKey].push(cid);
  return source.find((c) => c.id === cid);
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
    events.push({ type: 'jail', playerId: player.id });
    sendToJail(state, player, events);
    return;
  } else if (tile.type === 'tax') {
    events.push({ type: 'pay', playerId: player.id, amount: tile.amount, reason: 'tax' });
    addLog(state, `${player.name} pays ${tile.name}: ₹${tile.amount}.`);
    if (chargePlayer(state, player, tile.amount, null, tile.name) === false) return;
  } else if (tile.type === 'chance' || tile.type === 'chest') {
    const card = drawCard(state, tile.type);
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
        addLog(state, `${tile.name} is mortgaged — no rent due.`);
      } else {
        const owner = getPlayer(state, prop.owner);
        const rent = calcRent(state, tileId, state.lastDice?.total || 0, !!opts.doubleStation);
        events.push({ type: 'pay', playerId: player.id, to: owner.id, amount: rent, tileId });
        addLog(state, `${player.name} pays ₹${rent} rent to ${owner.name} for ${tile.name}.`);
        if (chargePlayer(state, player, rent, owner.id, `Rent for ${tile.name}`) === false) return;
      }
    }
  }
  state.phase = state.lastDice?.isDouble && !player.inJail ? 'roll' : 'end';
}

function applyCard(state, player, card, events) {
  if (card.action === 'cash') {
    if (card.amount >= 0) {
      player.cash += card.amount;
      events.push({ type: 'cash', playerId: player.id, amount: card.amount });
    } else {
      events.push({ type: 'pay', playerId: player.id, amount: -card.amount });
      if (chargePlayer(state, player, -card.amount, null, card.text) === false) return;
    }
  } else if (card.action === 'jail') {
    events.push({ type: 'jail', playerId: player.id });
    sendToJail(state, player, events);
    return;
  } else if (card.action === 'jailCard') {
    player.jailCards += 1;
  } else if (card.action === 'moveTo') {
    const oldPos = player.pos;
    if ((card.collectGo && card.target < oldPos) || (card.target === 0 && oldPos !== 0)) {
      player.cash += GO_SALARY;
      addLog(state, `${player.name} passed GO and collected ₹${GO_SALARY}.`);
      events.push({ type: 'passGo', playerId: player.id, amount: GO_SALARY });
    }
    player.pos = card.target;
    events.push({ type: 'move', playerId: player.id, from: oldPos, to: card.target });
    applyLanding(state, player, card.target, events);
    return;
  } else if (card.action === 'moveBy') {
    const oldPos = player.pos;
    const newPos = (oldPos + card.steps + 40) % 40;
    player.pos = newPos;
    events.push({ type: 'move', playerId: player.id, from: oldPos, to: newPos });
    applyLanding(state, player, newPos, events);
    return;
  } else if (card.action === 'nearestStation') {
    const oldPos = player.pos;
    const target = STATION_TILES.find((s) => s > oldPos) ?? STATION_TILES[0];
    if (target < oldPos) {
      player.cash += GO_SALARY;
      events.push({ type: 'passGo', playerId: player.id, amount: GO_SALARY });
    }
    player.pos = target;
    events.push({ type: 'move', playerId: player.id, from: oldPos, to: target });
    applyLanding(state, player, target, events, { doubleStation: true });
    return;
  } else if (card.action === 'nearestUtility') {
    const oldPos = player.pos;
    const target = UTILITY_TILES.find((u) => u > oldPos) ?? UTILITY_TILES[0];
    if (target < oldPos) {
      player.cash += GO_SALARY;
      events.push({ type: 'passGo', playerId: player.id, amount: GO_SALARY });
    }
    player.pos = target;
    events.push({ type: 'move', playerId: player.id, from: oldPos, to: target });
    applyLanding(state, player, target, events);
    return;
  } else if (card.action === 'repairs') {
    let cost = 0;
    for (const t of TILES) {
      const p = state.properties[t.id];
      if (!p || p.owner !== player.id) continue;
      if (p.houses === 5) cost += card.hotel;
      else cost += p.houses * card.house;
    }
    if (cost > 0) {
      events.push({ type: 'pay', playerId: player.id, amount: cost });
      if (chargePlayer(state, player, cost, null, 'Property repairs') === false) return;
    }
  } else if (card.action === 'collectEach') {
    let total = 0;
    for (const other of state.players) {
      if (other.id === player.id || other.bankrupt) continue;
      const take = Math.min(other.cash, card.amount);
      other.cash -= take;
      total += take;
      if (take > 0) events.push({ type: 'pay', playerId: other.id, to: player.id, amount: take });
    }
    player.cash += total;
  } else if (card.action === 'payEach') {
    const others = state.players.filter((o) => o.id !== player.id && !o.bankrupt);
    const total = others.length * card.amount;
    if (player.cash >= total) {
      player.cash -= total;
      for (const o of others) {
        o.cash += card.amount;
        events.push({ type: 'pay', playerId: player.id, to: o.id, amount: card.amount });
      }
    } else {
      if (chargePlayer(state, player, total, null, 'Chairman payment') === false) return;
    }
  }

  state.phase = state.lastDice?.isDouble && !player.inJail ? 'roll' : 'end';
}

export function performRoll(state) {
  const events = [];
  if (state.phase !== 'roll') return events;
  const player = currentPlayer(state);
  if (!player || player.bankrupt) return events;

  const roll = rollFairDice();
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
      const oldPos = player.pos;
      const newPos = (oldPos + roll.total) % 40;
      player.pos = newPos;
      events.push({ type: 'move', playerId: player.id, from: oldPos, to: newPos });
      applyLanding(state, player, newPos, events);
      state.phase = 'end'; // no extra turn after jail escape
    } else {
      player.jailTurns += 1;
      if (player.jailTurns >= 3) {
        addLog(state, `${player.name} must pay ₹${JAIL_FINE} fine after 3 turns in Jail.`);
        player.inJail = false;
        player.jailTurns = 0;
        if (chargePlayer(state, player, JAIL_FINE, null, 'Jail fine') === false) return events;
        const oldPos = player.pos;
        const newPos = (oldPos + roll.total) % 40;
        player.pos = newPos;
        events.push({ type: 'move', playerId: player.id, from: oldPos, to: newPos });
        applyLanding(state, player, newPos, events);
      } else {
        addLog(state, `${player.name} stays in Jail (${player.jailTurns}/3).`);
        state.phase = 'end';
      }
    }
    return events;
  }

  if (roll.isDouble) {
    state.doublesCount += 1;
    if (state.doublesCount >= 3) {
      addLog(state, `${player.name} rolled 3 doubles in a row — Go to Jail!`);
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
  if (player.cash < JAIL_FINE) return false;
  player.cash -= JAIL_FINE;
  player.inJail = false;
  player.jailTurns = 0;
  addLog(state, `${player.name} paid ₹${JAIL_FINE} to leave Jail.`);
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
  const eligible = state.players.filter((p) => !p.bankrupt && p.cash > 0).map((p) => p.id);
  if (eligible.length === 0) {
    state.pendingBuy = null;
    state.phase = state.lastDice?.isDouble && !currentPlayer(state).inJail ? 'roll' : 'end';
    return false;
  }
  const startIdx = Math.max(0, eligible.indexOf(currentPlayer(state).id));
  state.pendingBuy = null;
  state.phase = 'auction';
  state.auction = {
    tileId,
    activeIds: eligible,
    bidderIdx: startIdx,
    highBid: 0,
    highBidderId: null,
    history: [],
  };
  addLog(state, `Auction started for ${tile.name}!`);
  return true;
}

export function placeAuctionBid(state, playerId, amount) {
  const a = state.auction;
  if (state.phase !== 'auction' || !a) return false;
  if (a.activeIds[a.bidderIdx] !== playerId) return false;
  const player = getPlayer(state, playerId);
  const bid = Math.floor(Number(amount));
  if (!player || bid <= a.highBid || bid > player.cash) return false;

  a.highBid = bid;
  a.highBidderId = playerId;
  a.history.unshift({ playerId, name: player.name, color: player.color, amount: bid });
  if (a.history.length > 6) a.history.pop();
  a.bidderIdx = (a.bidderIdx + 1) % a.activeIds.length;
  return true;
}

export function foldAuction(state, playerId) {
  const a = state.auction;
  if (state.phase !== 'auction' || !a) return false;
  const pos = a.activeIds.indexOf(playerId);
  if (pos === -1 || pos !== a.bidderIdx) return false;

  a.activeIds.splice(pos, 1);
  if (a.activeIds.length === 0) {
    finishAuction(state);
    return true;
  }
  if (a.activeIds.length === 1 && a.highBidderId) {
    finishAuction(state);
    return true;
  }
  a.bidderIdx = a.bidderIdx % a.activeIds.length;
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
      state.lastBought = { tileId: a.tileId, playerId: winner.id, price: a.highBid, ts: Date.now() };
    }
  } else {
    addLog(state, `No bids for ${tile.name}.`);
  }
  state.auction = null;
  const cp = currentPlayer(state);
  state.phase = state.lastDice?.isDouble && !cp.inJail ? 'roll' : 'end';
}

export function performBuild(state, tileId, actorId = null) {
  const pid = actorId || currentPlayer(state).id;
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
  const pid = actorId || currentPlayer(state).id;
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
  const pid = actorId || currentPlayer(state).id;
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
  const pid = actorId || currentPlayer(state).id;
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
  const from = getPlayer(state, offer.fromId);
  const to = getPlayer(state, offer.toId);
  if (!from || !to || from.bankrupt || to.bankrupt || from.id === to.id) return false;
  if (offer.offerCash < 0 || offer.requestCash < 0) return false;
  if (from.cash < offer.offerCash) return false;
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
  if (from.cash < t.offerCash || to.cash < t.requestCash) {
    addLog(state, `Trade failed — insufficient cash.`);
    return false;
  }
  from.cash = from.cash - t.offerCash + t.requestCash;
  to.cash = to.cash + t.offerCash - t.requestCash;
  for (const id of t.offerProps) state.properties[id].owner = to.id;
  for (const id of t.requestProps) state.properties[id].owner = from.id;
  addLog(state, `🤝 Trade accepted between ${from.name} and ${to.name}!`);
  return true;
}

export function advanceTurn(state, force = false) {
  if (state.phase === 'gameover') return;
  if (!force && state.phase !== 'end') return;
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
}

export function dismissCard(state) {
  state.pendingCard = null;
}

export function getOwnedTiles(state, playerId) {
  return TILES.filter((t) => state.properties[t.id]?.owner === playerId);
}
