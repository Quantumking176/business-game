// Reliable MQTT-over-WSS Multiplayer + Friends Presence & Direct Room Invites
// Uses TLS WebSocket port 443 — works on Jio/Airtel/4G/5G/WiFi & Android WebView!
import { MAX_PLAYERS, PLAYER_STYLES } from './data.js';

const MQTT_CDNS = [
  'https://cdn.jsdelivr.net/npm/mqtt@5.10.3/dist/mqtt.min.js',
  'https://unpkg.com/mqtt@5.10.3/dist/mqtt.min.js',
];

const BROKERS = [
  { name: 'EMQX',   url: 'wss://broker.emqx.io:8084/mqtt' },
  { name: 'HiveMQ', url: 'wss://broker.hivemq.com:8884/mqtt' },
];

const TOPIC_NS = 'qkbiz2';
const ROOM_CLAIM_SETTLE_MS = 900;

function loadMqttJS() {
  if (window.mqtt && typeof window.mqtt.connect === 'function') {
    return Promise.resolve(window.mqtt);
  }
  return new Promise((resolve, reject) => {
    let idx = 0;
    const tryNext = () => {
      if (idx >= MQTT_CDNS.length) {
        reject(new Error('Could not load multiplayer library (check internet).'));
        return;
      }
      const s = document.createElement('script');
      s.src = MQTT_CDNS[idx++];
      s.onload = () => {
        if (window.mqtt?.connect) resolve(window.mqtt);
        else tryNext();
      };
      s.onerror = () => {
        s.remove();
        tryNext();
      };
      document.head.appendChild(s);
    };
    tryNext();
  });
}

function randomHex(len = 8) {
  const arr = new Uint8Array(len);
  const c = (typeof globalThis !== 'undefined' && globalThis.crypto) || null;
  if (c?.getRandomValues) c.getRandomValues(arr);
  else for (let i = 0; i < len; i++) arr[i] = Math.floor(Math.random() * 256);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

function randomIndex(max) {
  const cryptoApi = (typeof globalThis !== 'undefined' && globalThis.crypto) || null;
  if (!Number.isInteger(max) || max < 1) return 0;
  if (!cryptoApi?.getRandomValues) return Math.floor(Math.random() * max);
  const limit = Math.floor(0x100000000 / max) * max;
  const arr = new Uint32Array(1);
  do { cryptoApi.getRandomValues(arr); } while (arr[0] >= limit);
  return arr[0] % max;
}

function getPersistentClientId() {
  try {
    // Keep the same multiplayer identity after an app restart so an existing
    // seat can reconnect to a game that is already in progress.
    let id = localStorage.getItem('biz_client_id') || sessionStorage.getItem('biz_client_id');
    if (!id) {
      id = 'c_' + randomHex(6);
    }
    localStorage.setItem('biz_client_id', id);
    sessionStorage.setItem('biz_client_id', id);
    return id;
  } catch {
    return 'c_' + randomHex(6);
  }
}

export function normalizeRoomCode(raw = '') {
  return String(raw || '').trim().replace(/\D/g, '');
}

export function normalizeUid(raw = '') {
  return String(raw || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

export function generateCode(len = 5) {
  // 32 chars divides 256 evenly (zero modulo bias)
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const arr = new Uint8Array(len);
  const c = (typeof globalThis !== 'undefined' && globalThis.crypto) || null;
  if (c?.getRandomValues) c.getRandomValues(arr);
  else for (let i = 0; i < len; i++) arr[i] = Math.floor(Math.random() * 256);
  return Array.from(arr, (b) => chars[b & 31]).join('');
}

export function generateRoomCode() {
  return String(randomIndex(10));
}

export function getOrCreatePlayerUid() {
  try {
    let uid = localStorage.getItem('biz_player_uid');
    if (!uid || uid.length < 6) {
      uid = generateCode(6);
      localStorage.setItem('biz_player_uid', uid);
    }
    return uid;
  } catch {
    return generateCode(6);
  }
}

export class NetManager {
  constructor(callbacks) {
    this.cb = callbacks;
    // Game room client
    this.client = null;
    this.clientId = getPersistentClientId();
    this.myUid = getOrCreatePlayerUid();
    this.isHost = false;
    this.inGame = false;
    this.roomCode = null;
    this.myPlayerId = null;
    this.lobbyPlayers = []; // [{ id, peerId, uid, avatarIdx, name, color, emoji, isHost }]
    this.lastState = null;
    this.stateSeq = 0;
    this.lastRecvSeq = 0;
    this.brokerIdx = 0;
    this.clockOffsetMs = 0;
    this.clockOffsetReady = false;
    this._hbTimer = null;
    this._visHandler = null;
    this._sessionGen = 0;

    // Persistent social / friends presence & direct-invite client
    this.socialClient = null;
    this.socialConnected = false;
    this.socialProfile = { name: '', avatarIdx: 0 };
    this.watchedUids = new Set();
    this._socialHbTimer = null;
    this._socialConnecting = false;
    this._socialVisHandler = null;
  }

  _topics(code = this.roomCode) {
    const base = `${TOPIC_NS}/${code}`;
    return {
      status: `${base}/status`,
      toHost: `${base}/to-host`,
      fromHost: `${base}/from-host`,
    };
  }

  _userTopics(uid) {
    return {
      presence: `${TOPIC_NS}/user/${uid}/presence`,
      inbox: `${TOPIC_NS}/user/${uid}/inbox`,
    };
  }

  async _claimAvailableRoomCode(client, candidates, myGen) {
    const owners = new Map(candidates.map((code) => [code, null]));
    const codeByTopic = new Map(candidates.map((code) => [this._topics(code).status, code]));
    const topics = [...codeByTopic.keys()];
    const onMessage = (topic, buffer) => {
      const code = codeByTopic.get(topic);
      if (code == null) return;
      let status;
      try { status = JSON.parse(buffer.toString()); } catch { return; }
      const age = Date.now() - Number(status?.ts);
      owners.set(code, status?.alive && status?.hostClientId && Number.isFinite(status.ts) && age >= -5000 && age <= 30000
        ? status.hostClientId
        : null);
    };

    client.on('message', onMessage);
    try {
      await new Promise((resolve, reject) => {
        client.subscribe(topics, { qos: 0 }, (err) => err ? reject(err) : resolve());
      });
      await new Promise((resolve) => setTimeout(resolve, ROOM_CLAIM_SETTLE_MS));
      if (myGen !== this._sessionGen) throw new Error('Cancelled');

      let available = candidates.filter((code) => !owners.get(code));
      while (available.length) {
        const code = available.splice(randomIndex(available.length), 1)[0];
        owners.set(code, this.clientId);
        this._publishJSON(client, this._topics(code).status, {
          alive: true,
          claiming: true,
          roomCode: code,
          hostClientId: this.clientId,
          count: 1,
          inGame: false,
          ts: Date.now(),
        }, { retain: true, qos: 0 });
        await new Promise((resolve) => setTimeout(resolve, ROOM_CLAIM_SETTLE_MS));
        if (myGen !== this._sessionGen) throw new Error('Cancelled');
        if (owners.get(code) === this.clientId) return code;
        available = available.filter((candidate) => !owners.get(candidate));
      }
      return null;
    } finally {
      client.removeListener('message', onMessage);
      try { client.unsubscribe(topics); } catch {}
    }
  }

  _clearTimers() {
    if (this._hbTimer) { clearInterval(this._hbTimer); this._hbTimer = null; }
    if (this._visHandler) {
      document.removeEventListener('visibilitychange', this._visHandler);
      this._visHandler = null;
    }
  }

  destroy() {
    this._sessionGen++;
    this._clearTimers();
    const oldClient = this.client;
    const oldCode = this.roomCode;
    const wasHost = this.isHost;
    this.client = null;
    this.isHost = false;
    this.inGame = false;
    this.roomCode = null;
    this.myPlayerId = null;
    this.lobbyPlayers = [];
    this.lastState = null;
    this.stateSeq = 0;
    this.lastRecvSeq = 0;
    this.clockOffsetMs = 0;
    this.clockOffsetReady = false;
    if (oldClient) {
      try {
        if (wasHost && oldCode && oldClient.connected) {
          oldClient.publish(`${TOPIC_NS}/${oldCode}/status`, '', { retain: true, qos: 0 });
        }
        oldClient.end(true);
      } catch {}
    }
    this._publishSocialPresence();
  }

  _connectBroker(broker, timeoutMs = 6000, tag = 'rm') {
    return new Promise((resolve, reject) => {
      const mqttId = `qkb_${tag}_${this.clientId}_${randomHex(3)}`;
      let settled = false;
      const client = window.mqtt.connect(broker.url, {
        clientId: mqttId,
        clean: true,
        connectTimeout: timeoutMs,
        reconnectPeriod: 2000,
        keepalive: 25,
        resubscribe: true,
        forceNativeWebSocket: true,
      });

      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          try { client.end(true); } catch {}
          reject(new Error(`${broker.name} server timed out.`));
        }
      }, timeoutMs + 500);

      client.once('connect', () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(client);
      });

      client.once('error', (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try { client.end(true); } catch {}
        reject(err || new Error(`Could not connect to ${broker.name}.`));
      });
    });
  }

  _publishJSON(client, topic, obj, opts = {}) {
    if (!client) return;
    try {
      client.publish(topic, JSON.stringify(obj), { qos: 0, ...opts });
    } catch {}
  }

  _publishHostStatus() {
    if (!this.isHost || !this.roomCode || !this.client) return;
    this._publishJSON(this.client, this._topics().status, {
      alive: true,
      roomCode: this.roomCode,
      hostClientId: this.clientId,
      count: this.lobbyPlayers.length,
      inGame: this.inGame,
      ts: Date.now(),
    }, { retain: true });
  }

  // ===== SOCIAL: FRIENDS PRESENCE, FRIEND REQUESTS & DIRECT ROOM INVITES =====
  _publishSocialPresence() {
    if (!this.socialClient || !this.socialConnected || !this.myUid) return;
    const t = this._userTopics(this.myUid);
    this._publishJSON(this.socialClient, t.presence, {
      online: true,
      uid: this.myUid,
      name: (this.socialProfile.name || 'Player').slice(0, 14),
      avatarIdx: this.socialProfile.avatarIdx || 0,
      inRoom: !!this.roomCode,
      ts: Date.now(),
    }, { retain: true });
  }

  async connectSocial(profile = {}) {
    if (profile.name != null) this.socialProfile.name = String(profile.name).slice(0, 14);
    if (typeof profile.avatarIdx === 'number') this.socialProfile.avatarIdx = profile.avatarIdx;

    if (this.socialConnected && this.socialClient) {
      this._publishSocialPresence();
      return true;
    }
    if (this._socialConnecting) return false;
    this._socialConnecting = true;

    try {
      await loadMqttJS();
      let client = null;
      for (let i = 0; i < BROKERS.length; i++) {
        try {
          client = await this._connectBroker(BROKERS[i], 6000, 'sc');
          break;
        } catch {}
      }
      if (!client) {
        this._socialConnecting = false;
        return false;
      }

      this.socialClient = client;
      this.socialConnected = true;
      this._socialConnecting = false;

      const myTopics = this._userTopics(this.myUid);
      client.subscribe(myTopics.inbox, { qos: 0 });
      if (this.watchedUids.size) {
        client.subscribe([...this.watchedUids].map((u) => this._userTopics(u).presence), { qos: 0 });
      }

      client.on('message', (topic, buf) => {
        let msg;
        try { msg = JSON.parse(buf.toString()); } catch { return; }
        if (topic === myTopics.inbox) {
          this.cb.onSocialMessage?.(msg);
          return;
        }
        const m = topic.match(new RegExp(`^${TOPIC_NS}/user/([A-Z0-9]+)/presence$`));
        if (m) {
          this.cb.onPresenceUpdate?.(m[1], msg);
        }
      });

      client.on('connect', () => {
        this.socialConnected = true;
        this._publishSocialPresence();
      });
      client.on('offline', () => { this.socialConnected = false; });

      this._publishSocialPresence();
      if (this._socialHbTimer) clearInterval(this._socialHbTimer);
      this._socialHbTimer = setInterval(() => this._publishSocialPresence(), 15000);

      if (!this._socialVisHandler) {
        this._socialVisHandler = () => {
          if (document.hidden || !this.socialClient) return;
          if (!this.socialClient.connected) {
            try { this.socialClient.reconnect(); } catch {}
          }
          this._publishSocialPresence();
        };
        document.addEventListener('visibilitychange', this._socialVisHandler);
      }

      window.addEventListener('beforeunload', () => {
        try {
          if (this.socialClient?.connected) {
            this.socialClient.publish(myTopics.presence, JSON.stringify({
              online: false, uid: this.myUid, ts: Date.now(),
            }), { retain: true, qos: 0 });
          }
        } catch {}
      }, { once: true });

      return true;
    } catch {
      this._socialConnecting = false;
      return false;
    }
  }

  watchFriends(uids = []) {
    const clean = uids.map(normalizeUid).filter((u) => u && u !== this.myUid);
    const toSub = [];
    for (const u of clean) {
      if (!this.watchedUids.has(u)) {
        this.watchedUids.add(u);
        toSub.push(this._userTopics(u).presence);
      }
    }
    if (toSub.length && this.socialClient && this.socialConnected) {
      try { this.socialClient.subscribe(toSub, { qos: 0 }); } catch {}
    }
  }

  _sendInbox(targetUid, payload) {
    const uid = normalizeUid(targetUid);
    if (!uid || !this.socialClient) return false;
    this._publishJSON(this.socialClient, this._userTopics(uid).inbox, {
      ...payload,
      fromUid: this.myUid,
      fromName: (this.socialProfile.name || 'Player').slice(0, 14),
      avatarIdx: this.socialProfile.avatarIdx || 0,
      ts: Date.now(),
    });
    return true;
  }

  sendFriendRequest(targetUid) {
    return this._sendInbox(targetUid, { type: 'friend_req' });
  }

  acceptFriendRequest(targetUid) {
    return this._sendInbox(targetUid, { type: 'friend_accept' });
  }

  sendRoomInvite(targetUid, roomCode) {
    return this._sendInbox(targetUid, { type: 'invite', roomCode });
  }

  // ===== GAME ROOMS (HOST / JOIN / SYNC) =====
  async hostRoom(playerName, avatarIdx = 0) {
    this.destroy();
    const myGen = this._sessionGen;
    await loadMqttJS();
    if (myGen !== this._sessionGen) throw new Error('Cancelled');

    let client = null;
    let roomCode = null;
    let lastErr = null;
    for (let i = 0; i < BROKERS.length; i++) {
      let brokerClient = null;
      try {
        this.cb.onStatus?.(`Connecting to ${BROKERS[i].name} relay...`);
        brokerClient = await this._connectBroker(BROKERS[i], 6000, 'ht');
        if (myGen !== this._sessionGen) { try { brokerClient.end(true); } catch {} throw new Error('Cancelled'); }
        const candidates = Array.from({ length: 10 }, (_, digit) => String(digit))
          .filter((code) => Number(code) % BROKERS.length === i);
        roomCode = await this._claimAvailableRoomCode(brokerClient, candidates, myGen);
        if (!roomCode) {
          try { brokerClient.end(true); } catch {}
          lastErr = new Error(`No free one-digit room code on ${BROKERS[i].name}.`);
          continue;
        }
        client = brokerClient;
        this.brokerIdx = i;
        break;
      } catch (err) {
        try { brokerClient?.end(true); } catch {}
        if (err?.message === 'Cancelled') throw err;
        lastErr = err;
      }
    }
    if (!client) throw lastErr || new Error('All one-digit room codes are in use. Try again later.');
    if (myGen !== this._sessionGen) { try { client.end(true); } catch {} throw new Error('Cancelled'); }

    this.client = client;
    this.isHost = true;
    this.inGame = false;
    this.roomCode = roomCode;
    this.myPlayerId = 'p0';
    this.stateSeq = 0;
    this.lobbyPlayers = [{
      id: 'p0',
      peerId: this.clientId,
      uid: this.myUid,
      avatarIdx,
      name: (playerName || 'Host').slice(0, 14),
      color: PLAYER_STYLES[0].color,
      emoji: PLAYER_STYLES[0].emoji,
      isHost: true,
    }];

    const topics = this._topics();
    client.on('message', (topic, buf) => {
      if (myGen !== this._sessionGen || topic !== topics.toHost) return;
      let msg;
      try { msg = JSON.parse(buf.toString()); } catch { return; }
      this._handleHostData(msg);
    });

    client.on('reconnect', () => {
      if (myGen !== this._sessionGen) return;
      this.cb.onStatus?.(`Reconnecting room ${this.roomCode}...`);
    });

    client.on('connect', () => {
      if (myGen !== this._sessionGen) return;
      this._publishHostStatus();
      this.cb.onStatus?.(`Room ${this.roomCode} ready — invite friends or share code!`);
    });

    await new Promise((resolve) => {
      client.subscribe(topics.toHost, { qos: 0 }, () => resolve());
    });
    if (myGen !== this._sessionGen) throw new Error('Cancelled');

    this._publishHostStatus();
    this._publishSocialPresence();
    this._hbTimer = setInterval(() => {
      if (myGen !== this._sessionGen) return;
      this._publishHostStatus();
    }, 10000);

    this._visHandler = () => {
      if (myGen !== this._sessionGen || document.hidden) return;
      if (this.client && !this.client.connected) {
        try { this.client.reconnect(); } catch {}
      }
      this._publishHostStatus();
    };
    document.addEventListener('visibilitychange', this._visHandler);

    this.cb.onStatus?.(`Room ${this.roomCode} ready — invite friends or share code!`);
    this.cb.onLobbyUpdate?.(this.lobbyPlayers, this.roomCode, true);
    return this.roomCode;
  }

  async _tryJoinOnBroker(broker, code, playerName, avatarIdx, myGen, waitMs) {
    const client = await this._connectBroker(broker, 5500, 'jn');
    if (myGen !== this._sessionGen) { try { client.end(true); } catch {} throw new Error('Cancelled'); }

    const topics = this._topics(code);
    return new Promise((resolve, reject) => {
      let done = false;
      let retryTimer = null;
      let overallTimer = null;
      let hostSeen = false;

      const cleanup = () => {
        if (retryTimer) { clearInterval(retryTimer); retryTimer = null; }
        if (overallTimer) { clearTimeout(overallTimer); overallTimer = null; }
      };

      const sendJoin = () => {
        if (done || myGen !== this._sessionGen || !client.connected) return;
        this._publishJSON(client, topics.toHost, {
          type: 'join',
          clientId: this.clientId,
          uid: this.myUid,
          avatarIdx,
          name: (playerName || 'Player').slice(0, 14),
          ts: Date.now(),
        });
      };

      const onMessage = (topic, buf) => {
        if (myGen !== this._sessionGen) return;
        let msg;
        try { msg = JSON.parse(buf.toString()); } catch { return; }

        if (topic === topics.status && !done) {
          if (msg && msg.alive) {
            hostSeen = true;
            this.cb.onStatus?.(`Found room ${code}! Joining host...`);
            sendJoin();
          }
          return;
        }

        if (topic === topics.fromHost) {
          if (!done && msg?.type === 'welcome' && msg.targetClientId === this.clientId) {
            done = true;
            cleanup();
            this.client = client;
            this.isHost = false;
            this.roomCode = msg.roomCode || code;
            this.myPlayerId = msg.playerId;
            this.lastRecvSeq = 0;
            this._publishSocialPresence();
            this.cb.onStatus?.(`Joined room ${this.roomCode}! Waiting for host to start...`);
            this._visHandler = () => {
              if (myGen !== this._sessionGen || document.hidden) return;
              if (this.client && !this.client.connected) {
                try { this.client.reconnect(); } catch {}
              }
            };
            document.addEventListener('visibilitychange', this._visHandler);
            resolve(this.roomCode);
            return;
          }
          if (!done && msg?.type === 'error' && (!msg.targetClientId || msg.targetClientId === this.clientId)) {
            done = true;
            cleanup();
            try { client.end(true); } catch {}
            reject(new Error(msg.message || 'Could not join room.'));
            return;
          }
          if (this.client === client) {
            this._handleClientData(msg);
          }
        }
      };

      client.on('message', onMessage);
      client.subscribe([topics.fromHost, topics.status], { qos: 0 }, (err) => {
        if (err && !done) {
          done = true;
          cleanup();
          try { client.end(true); } catch {}
          reject(err);
          return;
        }
        sendJoin();
        retryTimer = setInterval(sendJoin, 1700);
      });

      overallTimer = setTimeout(() => {
        if (done) return;
        done = true;
        cleanup();
        try { client.end(true); } catch {}
        reject(new Error(
          hostSeen
            ? `Host of ${code} did not respond. Ask host to keep the game open.`
            : `Room ${code} not found on ${broker.name}.`
        ));
      }, waitMs);
    });
  }

  async joinRoom(rawCode, playerName, avatarIdx = 0) {
    this.destroy();
    const myGen = this._sessionGen;
    const code = normalizeRoomCode(rawCode);
    if (!/^\d$/.test(code)) throw new Error('Enter a one-digit room code.');

    await loadMqttJS();
    if (myGen !== this._sessionGen) throw new Error('Cancelled');

    const brokerIdx = Number(code) % BROKERS.length;
    this.cb.onStatus?.(`Looking for room ${code} on ${BROKERS[brokerIdx].name}...`);
    try {
      const joined = await this._tryJoinOnBroker(BROKERS[brokerIdx], code, playerName, avatarIdx, myGen, 6500);
      this.brokerIdx = brokerIdx;
      return joined;
    } catch (err) {
      this.cb.onError?.(err?.message || `Could not join room ${code}.`);
      throw err || new Error(`Room ${code} not found. Check the code and ask the host to keep the room open.`);
    }
  }

  _handleHostData(msg) {
    if (!msg || typeof msg !== 'object' || !msg.clientId) return;
    const topics = this._topics();

    if (msg.type === 'join') {
      let existing = this.lobbyPlayers.find((p) => p.peerId === msg.clientId);
      if (!existing && msg.uid) {
        const uid = normalizeUid(msg.uid);
        existing = this.lobbyPlayers.find((p) => !p.isHost && p.uid && normalizeUid(p.uid) === uid);
        if (existing) existing.peerId = msg.clientId;
      }
      if (existing) {
        this._publishJSON(this.client, topics.fromHost, {
          type: 'welcome',
          targetClientId: msg.clientId,
          playerId: existing.id,
          roomCode: this.roomCode,
        });
        this._broadcastLobby();
        if (this.inGame && this.lastState) {
          this._publishJSON(this.client, topics.fromHost, {
            type: 'state',
            targetClientId: msg.clientId,
            seq: this.stateSeq,
            state: this.lastState,
            events: [],
            serverTs: Date.now(),
          });
        }
        return;
      }
      if (this.inGame) {
        this._publishJSON(this.client, topics.fromHost, {
          type: 'error',
          targetClientId: msg.clientId,
          message: 'Game already started in this room.',
        });
        return;
      }
      if (this.lobbyPlayers.length >= MAX_PLAYERS) {
        this._publishJSON(this.client, topics.fromHost, {
          type: 'error',
          targetClientId: msg.clientId,
          message: 'Room is full (max 7 players).',
        });
        return;
      }
      const slot = this.lobbyPlayers.length;
      const newPlayer = {
        id: 'p' + slot,
        peerId: msg.clientId,
        uid: normalizeUid(msg.uid || ''),
        avatarIdx: typeof msg.avatarIdx === 'number' ? msg.avatarIdx : slot,
        name: (msg.name || `Player ${slot + 1}`).slice(0, 14),
        color: PLAYER_STYLES[slot % PLAYER_STYLES.length].color,
        emoji: PLAYER_STYLES[slot % PLAYER_STYLES.length].emoji,
        isHost: false,
      };
      this.lobbyPlayers.push(newPlayer);
      this._publishJSON(this.client, topics.fromHost, {
        type: 'welcome',
        targetClientId: msg.clientId,
        playerId: newPlayer.id,
        roomCode: this.roomCode,
      });
      this._broadcastLobby();
      this._publishHostStatus();
      this.cb.onStatus?.(`${newPlayer.name} joined! (${this.lobbyPlayers.length}/${MAX_PLAYERS})`);
    } else if (msg.type === 'action') {
      const player = this.lobbyPlayers.find((p) => p.peerId === msg.clientId);
      if (!player) return;
      this.cb.onAction?.(player.id, msg.action, msg.payload || {});
    }
  }

  _handleClientData(msg) {
    if (!msg || typeof msg !== 'object') return;
    if (msg.targetClientId && msg.targetClientId !== this.clientId) return;

    if (msg.type === 'lobby' && Array.isArray(msg.players)) {
      this.lobbyPlayers = msg.players;
      this.cb.onLobbyUpdate?.(this.lobbyPlayers, this.roomCode, false);
    } else if (msg.type === 'state' && msg.state) {
      if (typeof msg.seq === 'number' && msg.seq > 0) {
        if (msg.seq <= this.lastRecvSeq) return;
        this.lastRecvSeq = msg.seq;
      }
      if (Number.isFinite(msg.serverTs)) {
        const sample = msg.serverTs - Date.now();
        this.clockOffsetMs = this.clockOffsetReady
          ? this.clockOffsetMs * 0.75 + sample * 0.25
          : sample;
        this.clockOffsetReady = true;
      }
      this.inGame = true;
      this.lastState = msg.state;
      this.cb.onStateUpdate?.(msg.state, msg.events || []);
    } else if (msg.type === 'error') {
      this.cb.onError?.(msg.message);
    }
  }

  _broadcastLobby() {
    this.cb.onLobbyUpdate?.(this.lobbyPlayers, this.roomCode, true);
    this._publishJSON(this.client, this._topics().fromHost, {
      type: 'lobby',
      players: this.lobbyPlayers,
    });
  }

  broadcastState(state, events = []) {
    this.inGame = true;
    this.lastState = state;
    this.stateSeq += 1;
    this._publishHostStatus();
    this._publishJSON(this.client, this._topics().fromHost, {
      type: 'state',
      seq: this.stateSeq,
      state,
      events,
      serverTs: Date.now(),
    });
  }

  sendAction(action, payload = {}) {
    if (this.isHost) {
      this.cb.onAction?.(this.myPlayerId, action, payload);
    } else if (this.client && this.roomCode) {
      this._publishJSON(this.client, this._topics().toHost, {
        type: 'action',
        clientId: this.clientId,
        action,
        payload,
        ts: Date.now(),
      });
    }
  }
}
